import { roomExit } from "../room-dialog";
import { deal, digits, mismatch, solution } from "./rules";
const shapes = [
  "M3 21V11a9 9 0 0 1 18 0v10Z",
  "M12 1 22 6.5v11L12 23 2 17.5v-11Z",
  "M12 1Q14 10 23 12Q14 14 12 23Q10 14 1 12Q10 10 12 1Z",
];
const key = "boots.trio.found";
let hand = deal(),
  found = 0;
try {
  found = Number(localStorage.getItem(key)) || 0;
} catch {}
export function openTrio() {
  const dialog = document.createElement("dialog");
  dialog.id = "trio";
  dialog.setAttribute("aria-label", "Trio, solo practice");
  dialog.innerHTML = `<section><header><button class="leave">← shelf</button><h2>Trio</h2><button class="hint">hint</button></header>
<p>Pick three tiles. For each feature, all three must be the same or all different.</p>
<div class="features">shape · ink · finish · count</div>
<div class="tiles"></div><footer><span role="status"></span><span class="found"></span></footer></section>`;
  document.body.append(dialog);
  const leave = roomExit(dialog);
  dialog.querySelector<HTMLButtonElement>(".leave")!.onclick = leave;
  const grid = dialog.querySelector<HTMLElement>(".tiles")!;
  const note = dialog.querySelector<HTMLElement>("[role=status]")!;
  const count = dialog.querySelector<HTMLElement>(".found")!;
  const hint = dialog.querySelector<HTMLButtonElement>(".hint")!;
  let picked: number[] = [],
    locked = false;
  let timer: number | undefined;
  const tiles = hand.map(() => {
    const tile = document.createElement("button");
    grid.append(tile);
    tile.onclick = () => select(Number(tile.dataset.id));
    return tile;
  });
  function render() {
    count.textContent = found + " found";
    tiles.forEach((tile, i) => {
      const id = hand[i];
      tile.setAttribute("aria-pressed", String(picked.includes(id)));
      if (tile.dataset.id === String(id)) return;
      tile.dataset.id = String(id);
      const [shape, ink, finish, n] = digits(id);
      tile.setAttribute(
        "aria-label",
        [
          n + 1,
          ["indigo", "rust", "pine"][ink],
          ["solid", "striped", "outline"][finish],
          ["arch", "hexagon", "star"][shape],
        ].join(" "),
      );
      tile.style.color = ["#40358a", "#b73c1d", "#006758"][ink];
      tile.innerHTML = `<svg aria-hidden="true" viewBox="${n === 2 ? "0 0 84 32" : "11 0 62 32"}"><defs><pattern id="stripe${i}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="2.25" height="5" fill="currentColor"/></pattern></defs>${Array.from({ length: n + 1 }, (_, j) => `<path transform="translate(${30 + 27 * (j - n / 2)} 4)" d="${shapes[shape]}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="${["currentColor", "url(#stripe" + i + ")", "none"][finish]}"/>`).join("")}</svg>`;
    });
  }
  function select(id: number) {
    if (locked) return;
    picked = picked.includes(id)
      ? picked.filter((x) => x !== id)
      : [...picked, id];
    note.textContent = "";
    render();
    if (picked.length < 3) return;
    locked = true;
    const error = mismatch(picked);
    grid.dataset.result = error ? "miss" : "match";
    note.textContent = error
      ? "Check " + error + " — two match."
      : "Nice trio!";
    if (!error) {
      hand = deal(hand, picked);
      found++;
      try {
        localStorage.setItem(key, String(found));
      } catch {}
    }
    timer = window.setTimeout(
      () => {
        locked = false;
        picked = [];
        delete grid.dataset.result;
        render();
      },
      error ? 850 : 480,
    );
  }
  hint.onclick = () => {
    if (locked) return;
    picked = solution(hand)!.slice(0, 2);
    note.textContent = "Find the third tile.";
    render();
  };
  dialog.onclose = () => {
    clearTimeout(timer);
    dialog.remove();
    document.dispatchEvent(new Event("boots:exit"));
  };
  render();
  dialog.showModal();
}
