import { presentBoard, type BoardSource } from "./transition";
import { Chess, type Square, type PieceSymbol, type Color } from "chess.js";
import { carving, veneer } from "./wood";

type Move = { from: Square; to: Square };
type State = {
  type: "state";
  fen: string;
  lastMove: Move | null;
  version: number;
  status: "playing" | "checkmate" | "draw";
};
const names = {
  k: "king",
  q: "queen",
  n: "knight",
  b: "bishop",
  r: "rook",
  p: "pawn",
};
const side = (color: Color) => (color === "w" ? "White" : "Black");
const files = "abcdefgh";
const square = (index: number) =>
  (files[index % 8] + (8 - Math.floor(index / 8))) as Square;
const indexOf = (pos: Square) =>
  (8 - Number(pos[1])) * 8 + files.indexOf(pos[0]);

export function openChess(source?: () => BoardSource) {
  if (document.querySelector("#chess")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "chess";
  dialog.setAttribute("aria-label", "Shared chessboard");
  dialog.innerHTML = `
 <div class="game">
  <div class="game-head">
    <button class="game-close" aria-label="Close chess and return to shelf" autofocus>← shelf</button>
    <div><div class="game-turn" role="status">Connecting…</div></div>

  </div>
  <div class="game-frame">
    <div class="game-grid" role="group" aria-label="Chessboard" aria-describedby="game-help"></div>
    <div class="game-promote" role="group" aria-label="Choose promotion" hidden></div>
  </div>
  <div class="game-foot">
    <span id="game-help"><button type="button" class="game-info" aria-expanded="false" aria-controls="game-rules">IT’S CHAOS! ⓘ</button><span id="game-rules" hidden>Anyone can play either side.</span></span>
    <button class="game-flip" aria-pressed="false" aria-label="Flip board">⇄ flip</button>
    <button class="game-new" hidden>New game</button>
  </div>
 </div>`;
  document.body.append(dialog);
  const node = <T extends HTMLElement = HTMLElement>(name: string) =>
    dialog.querySelector<T>(".game-" + name)!;
  const grid = node("grid"),
    promote = node("promote"),
    again = node<HTMLButtonElement>("new"),
    turn = node("turn");
  const board = new Chess();
  const cells = Array.from({ length: 64 }, (_, i) => {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.tabIndex = i === 52 ? 0 : -1;
    cell.dataset.pos = square(i);
    cell.setAttribute("aria-label", square(i));
    cell.className = (i + Math.floor(i / 8)) % 2 ? "walnut" : "maple";
    grid.append(cell);
    return cell;
  });
  veneer(node("frame"), cells);
  let state: State | undefined;
  let selected: Square | undefined;
  let promotion: Move | undefined;
  let socket: WebSocket | undefined;
  let retry: number | undefined, timeout: number | undefined;
  let pending = false;
  let drag:
    | { id: number; x: number; y: number; from: Square; ghost?: HTMLElement }
    | undefined;
  let flipped = false;
  node("flip").onclick = () => {
    flipped = !flipped;
    node("flip").setAttribute("aria-pressed", String(flipped));
    for (const [i, cell] of cells.entries())
      cell.style.order = String(flipped ? 63 - i : i);
    for (const mark of grid.querySelectorAll<HTMLElement>(".game-mark")) {
      if (mark.dataset.rank)
        mark.dataset.rank = String(9 - Number(mark.dataset.rank));
      if (mark.dataset.file)
        mark.dataset.file =
          files[
            7 - files.indexOf(mark.dataset.file.toLowerCase())
          ].toUpperCase();
    }
  };
  let attempts = 0;
  const connected = () =>
    socket?.readyState === WebSocket.OPEN &&
    !!state &&
    dialog.dataset.online === "true";
  const playable = () =>
    connected() && !pending && state?.status === "playing" && !promotion;
  function focus(i: number) {
    for (const cell of cells) cell.tabIndex = -1;
    cells[i].tabIndex = 0;
    cells[i].focus({ preventScroll: true });
  }
  function render() {
    const origins = new Set(
      playable() ? board.moves({ verbose: true }).map((move) => move.from) : [],
    );
    const moves = selected
      ? board.moves({ square: selected, verbose: true })
      : [];
    for (const [i, cell] of cells.entries()) {
      const pos = square(i),
        piece = state && board.get(pos);
      const key = piece ? piece.color + piece.type : "";
      if (key !== cell.dataset.piece) {
        cell.dataset.piece = key;
        cell.innerHTML = piece ? carving(piece.type, piece.color) : "";
      }
      const legal = moves.some((m) => m.to === pos);
      cell.classList.toggle("target", legal);
      cell.classList.toggle("selected", selected === pos);
      cell.classList.toggle(
        "last",
        state?.lastMove?.from === pos || state?.lastMove?.to === pos,
      );
      cell.classList.toggle(
        "check",
        piece?.type === "k" && piece.color === board.turn() && board.isCheck(),
      );
      cell.classList.toggle("movable", origins.has(pos));
      cell.setAttribute(
        "aria-label",
        pos +
          (piece ? ` ${side(piece.color)} ${names[piece.type]}` : " empty") +
          (legal ? ", legal destination" : ""),
      );
      cell.setAttribute("aria-pressed", String(pos === selected));
    }
    node("flip").hidden = !!state && state.status !== "playing";
    again.hidden = !state || state.status === "playing";
    again.disabled = !connected() || pending;
    promote.hidden = !promotion;
    grid.inert = !!promotion;
    if (!connected()) {
      turn.textContent = state || attempts ? "Reconnecting…" : "Connecting…";
      return;
    }
    const mover = side(board.turn());
    turn.textContent = promotion
      ? "Choose a piece"
      : state?.status === "checkmate"
        ? `${board.turn() === "w" ? "Black" : "White"} wins · Checkmate`
        : state?.status === "draw"
          ? "Draw"
          : mover + " to move" + (board.isCheck() ? " · Check" : "");
  }
  function send(move?: Move, piece?: PieceSymbol) {
    if (!connected() || pending) return;
    pending = true;
    selected = undefined;
    promotion = undefined;
    socket!.send(
      JSON.stringify({
        type: move ? "move" : "reset",
        version: state?.version,
        ...move,
        promotion: piece,
      }),
    );
    timeout = window.setTimeout(() => socket?.close(), 7000);
    render();
  }
  function choose(pos: Square) {
    if (!playable()) return;
    if (selected) {
      const move = board
        .moves({ square: selected, verbose: true })
        .find((m) => m.to === pos);
      if (move) {
        const request = { from: selected, to: pos };
        if (!move.promotion) {
          send(request);
          return;
        }
        promotion = request;
        promote.replaceChildren();
        for (const kind of ["q", "r", "b", "n"] as const) {
          const option = document.createElement("button");
          option.innerHTML = carving(kind, board.turn());
          option.setAttribute("aria-label", names[kind]);
          option.onclick = () => {
            send(request, kind);
            focus(indexOf(pos));
          };
          promote.append(option);
        }
        render();
        promote.querySelector("button")!.focus();
        return;
      }
    }
    selected =
      selected !== pos && board.get(pos)?.color === board.turn()
        ? pos
        : undefined;
    render();
  }
  function clearDrag() {
    if (!drag) return;
    drag.ghost?.remove();
    cells[indexOf(drag.from)].classList.remove("dragging");
    drag = undefined;
  }
  function position(target: EventTarget | null) {
    return target instanceof Element
      ? (target.closest<HTMLButtonElement>("[data-pos]")?.dataset.pos as
          Square | undefined)
      : undefined;
  }
  grid.onpointerdown = (e) => {
    const from = position(e.target);
    if (!from || !playable() || e.button !== 0 || !e.isPrimary) return;
    focus(indexOf(from));
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from };
    grid.setPointerCapture(e.pointerId);
  };
  grid.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const from = drag.from;
    if (!drag.ghost) {
      if (
        Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6 ||
        board.get(from)?.color !== board.turn()
      )
        return;
      selected = from;
      render();
      const cell = cells[indexOf(from)];
      const ghost = document.createElement("span");
      ghost.className = "game-ghost";
      ghost.setAttribute("aria-hidden", "true");
      ghost.innerHTML = cell.innerHTML;
      ghost.style.width = cell.offsetWidth + "px";
      cell.classList.add("dragging");
      dialog.append(ghost);
      drag.ghost = ghost;
    }
    drag.ghost.style.left = e.clientX + "px";
    drag.ghost.style.top = e.clientY + "px";
  };
  grid.onpointerup = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const to = position(document.elementFromPoint(e.clientX, e.clientY));
    const { from, ghost } = drag;
    clearDrag();
    if (!to || (to === from && ghost)) return;
    focus(indexOf(to));
    choose(to);
  };
  grid.onlostpointercapture = clearDrag;
  grid.onclick = (e) => {
    const pos = position(e.target);
    if (pos && e.detail === 0) choose(pos);
  };
  grid.onkeydown = (e) => {
    const pos = position(e.target);
    if (!pos) return;
    const i = indexOf(pos);
    const step = (
      { ArrowUp: -8, ArrowDown: 8, ArrowRight: 1, ArrowLeft: -1 } as Record<
        string,
        number
      >
    )[e.key];
    if (!step) return;
    e.preventDefault();
    const j = i + (flipped ? -step : step);
    if (
      cells[j] &&
      (Math.abs(step) === 8 || Math.floor(i / 8) === Math.floor(j / 8))
    )
      focus(j);
  };
  function connect() {
    const ws = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/api/chess",
    );
    socket = ws;
    ws.onmessage = (e) => {
      const next = JSON.parse(e.data) as
        State | { type: "error"; message: string };
      clearTimeout(timeout);
      pending = false;
      if (next.type === "error") {
        render();
        turn.textContent = next.message;
        return;
      }
      attempts = 0;
      dialog.dataset.online = "true";
      if (next.version === state?.version) {
        render();
        return;
      }
      clearDrag();
      const previous = state;
      state = next;
      board.load(next.fen);
      selected = undefined;
      promotion = undefined;
      render();
      // A slow connection can deliver the first position after the
      // transition. Reveal the real pieces without staging a false position.
      if (
        !previous &&
        !dialog.hasAttribute("data-moving") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        for (const piece of grid.querySelectorAll("svg"))
          piece.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 150,
            easing: "ease-out",
          });
      }
      if (
        previous &&
        next.lastMove &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const { from, to } = next.lastMove;
        const a = cells[indexOf(from)].getBoundingClientRect();
        const b = cells[indexOf(to)].getBoundingClientRect();
        cells[indexOf(to)].firstElementChild?.animate(
          [
            { transform: `translate(${a.x - b.x}px,${a.y - b.y}px)` },
            { transform: "translate(0,0)" },
          ],
          { duration: 280, easing: "cubic-bezier(.15,.7,.25,1)" },
        );
      }
    };
    ws.onclose = () => {
      if (!dialog.open) return;
      clearTimeout(timeout);
      pending = false;
      dialog.dataset.online = "false";
      selected = undefined;
      promotion = undefined;
      clearDrag();
      retry = window.setTimeout(
        connect,
        Math.min(12000, 900 * 2 ** attempts++),
      );
      render();
    };
  }

  const info = node("info"),
    rules = dialog.querySelector<HTMLElement>("#game-rules")!;
  info.onclick = () => {
    rules.hidden = !rules.hidden;
    info.setAttribute("aria-expanded", String(!rules.hidden));
  };
  again.onclick = () => send();
  dialog.onclose = () => {
    clearTimeout(timeout);
    clearTimeout(retry);
    socket?.close();
    dialog.remove();
    document.dispatchEvent(new Event("boots:exit"));
  };
  node("close").onclick = presentBoard(dialog, grid, source);
  connect();
}
