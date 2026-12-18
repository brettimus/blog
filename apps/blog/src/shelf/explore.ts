import type { BoardSource } from "../chess/transition";
import { atlas } from "./atlas";
type Focus = (activity?: "terminal") => Promise<void>;
export function explore() {
  const menu = document.getElementById("explore")!;
  const trigger = document.getElementById("discover")!;
  const list = document.getElementById("shelf-links")!;
  const map = atlas(list);
  const hint = document.getElementById("hint")!;
  let focus: Focus = async () => {};
  let board: (() => BoardSource) | undefined;
  let grain: HTMLImageElement | undefined;
  const chessModule = "/chess.js";
  function warmChess() {
    if (grain) return;
    grain = new Image();
    grain.src = "/shelf/chess-grain.jpg";
    void grain.decode().catch(() => {});
    void import(chessModule).catch(() => {});
  }
  let busy = false;
  let mac = false;
  let token = 0;
  function expand(open: boolean) {
    if (open === !list.inert) return;
    trigger.setAttribute("aria-expanded", String(open));
    trigger.querySelector("span")!.textContent = open ? "close" : "explore";
    if (open) hint.hidden = true;
    map.toggle(open);
  }
  menu.hidden = false;
  trigger.onclick = () => {
    if (!busy) expand(list.inert);
  };
  list.onclick = (event) => {
    if (event.target === list) {
      expand(false);
      trigger.focus({ preventScroll: true });
    }
  };
  menu.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget as Node))
      expand(false);
  });
  document.addEventListener("pointerdown", (event) => {
    if (!menu.contains(event.target as Node)) expand(false);
  });
  let returning = false;
  document.addEventListener("boots:return", () => {
    returning = true;
    void focus();
  });
  function exit() {
    if (!busy) return;
    token++;
    busy = false;
    menu.removeAttribute("aria-busy");
    if (mac && !returning) void focus();
    returning = false;
  }
  document.addEventListener("boots:exit", exit);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!list.inert) {
      expand(false);
      trigger.focus({ preventScroll: true });
    }
    if (menu.hasAttribute("aria-busy")) exit();
  });
  async function launch(action: string) {
    if (busy) return;
    hint.hidden = true;
    hint.removeAttribute("style");
    if (!list.inert) {
      expand(false);
      trigger.focus({ preventScroll: true });
    }
    if (action !== "trio" && action !== "terminal" && action !== "chess") {
      document.dispatchEvent(
        new CustomEvent("boots:photos", { detail: { filter: action } }),
      );
      return;
    }
    busy = true;
    const current = ++token;
    menu.setAttribute("aria-busy", "true");
    try {
      mac = action === "terminal";
      if (action === "trio") {
        const path = "/" + action + ".js";
        const [client] = await Promise.all([import(path), map.settle()]);
        if (current !== token) return;
        menu.removeAttribute("aria-busy");
        client.openTrio();
        return;
      }
      if (action === "chess") {
        warmChess();
        const [client] = await Promise.all([import(chessModule), map.settle()]);
        if (current !== token) return;
        menu.removeAttribute("aria-busy");
        client.openChess(board);
        return;
      }
      const path = "/" + action + ".js";
      const [client] = await Promise.all([import(path), focus(action)]);
      if (current !== token) return;
      menu.removeAttribute("aria-busy");
      await client.openTerminal();
    } catch (error) {
      if (current !== token) return;
      exit();
      console.error(error);
      hint.textContent = "Couldn’t open " + action + ". Try again.";
      hint.hidden = false;
    }
  }
  for (const button of list.querySelectorAll<HTMLButtonElement>(
    "[data-action]",
  )) {
    if (button.dataset.action === "chess") {
      button.onpointerenter = button.onfocus = warmChess;
    }
    button.onclick = () => void launch(button.dataset.action!);
  }
  return {
    map,
    launch,
    warmChess,
    setBoard(fn: (() => BoardSource) | undefined) {
      board = fn;
    },
    setFocus(fn: Focus) {
      focus = fn;
    },
    get busy() {
      return busy;
    },
  };
}
