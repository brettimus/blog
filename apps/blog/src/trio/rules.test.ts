import { expect, test } from "bun:test";
import { deal, solution, mismatch } from "./rules";
test("each feature is independent", () => {
  expect(mismatch([0, 40, 80])).toBeUndefined();
  expect(mismatch([0, 1, 2])).toBeUndefined();
  for (const [i, name] of ["shape", "ink", "finish", "count"].entries()) {
    expect(mismatch([0, 40, 80 - 3 ** i])).toBe(name);
  }
});
test("practice keeps nine tiles in place and always offers a match", () => {
  let hand = deal();
  for (let n = 0; n < 100; n++) {
    const trio = solution(hand)!;
    expect(trio).toHaveLength(3);
    const next = deal(hand, trio);
    expect(new Set(next).size).toBe(12);
    expect(next.filter((id, i) => hand[i] === id)).toEqual(
      hand.filter((id) => !trio.includes(id)),
    );
    hand = next;
  }
});
