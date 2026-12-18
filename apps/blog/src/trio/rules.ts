export const traits = ["shape", "ink", "finish", "count"];
export const digits = (id: number) =>
  traits.map((_, i) => Math.floor(id / 3 ** i) % 3);
export function mismatch(ids: number[]) {
  const cards = ids.map(digits);
  return traits.find(
    (_, i) => new Set(cards.map((card) => card[i])).size === 2,
  );
}
export function solution(ids: number[]) {
  for (let a = 0; a < ids.length; a++)
    for (let b = a + 1; b < ids.length; b++)
      for (let c = b + 1; c < ids.length; c++) {
        const hand = [ids[a], ids[b], ids[c]];
        if (!mismatch(hand)) return hand;
      }
}
// Endless practice. Leave unselected tiles in place and guarantee a playable hand.
export function deal(previous: number[] = [], replace: number[] = []) {
  const pool = Array.from({ length: 81 }, (_, i) => i).filter(
    (i) => !previous.includes(i),
  );
  const draw = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  const next = Array.from({ length: 12 }, (_, i) =>
    previous[i] === undefined || replace.includes(previous[i])
      ? draw()
      : previous[i],
  );
  if (!solution(next)) {
    const slots = replace.length
      ? replace.map((id) => previous.indexOf(id))
      : [0, 1, 2];
    const guaranteed = solution(pool)!;
    slots.forEach((slot, i) => (next[slot] = guaranteed[i]));
  }
  return next;
}
