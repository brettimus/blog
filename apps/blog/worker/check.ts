// Run only against an isolated local cf dev server. Mutates the local chess board.
import assert from "node:assert/strict";
import { Chess } from "chess.js";
const origin = "http://127.0.0.1:" + Number(process.argv[2] || 8931);
function connect(room: string) {
  const ws = new WebSocket(origin.replace("http:", "ws:") + "/api/" + room, {
    headers: { origin },
  });
  const queue: string[] = [];
  ws.onmessage = (e) => queue.push(e.data);
  return {
    send: (data: object) => ws.send(JSON.stringify(data)),
    next: async () => {
      for (let i = 0; i < 200 && !queue.length; i++) await Bun.sleep(20);
      assert(queue.length, room + " timeout");
      return JSON.parse(queue.shift()!);
    },
    close: () => ws.close(),
  };
}
const a = connect("chess"),
  b = connect("chess");
let board = await a.next();
assert.deepEqual(board, await b.next());
assert.equal(board.type, "state");
if (board.status !== "playing") {
  a.send({ type: "reset", version: board.version });
  board = await a.next();
  assert.deepEqual(board, await b.next());
}
a.send({ type: "move", from: "a1", to: "a1", version: board.version });
assert.equal((await a.next()).type, "error");
const game = new Chess(board.fen);
const { from, to, promotion } = game.moves({ verbose: true })[0];
game.move({ from, to, promotion });
a.send({ type: "move", from, to, promotion, version: board.version });
const moved = await b.next();
assert.equal(moved.fen, game.fen());
assert.deepEqual(moved, await a.next());
b.send({ type: "move", from, to, version: board.version });
assert.deepEqual(await b.next(), moved);
assert.equal((await b.next()).type, "error");
a.close();
b.close();
console.log("Chess passed");
assert.equal((await fetch(origin + "/api/chat")).status, 404);
const retired = new WebSocket(origin.replace("http:", "ws:") + "/api/chat", {
  headers: { origin },
});
await new Promise<void>((resolve, reject) => {
  retired.onopen = () => reject(new Error("Chat still accepts connections"));
  retired.onerror = () => resolve();
  setTimeout(() => reject(new Error("Chat rejection timeout")), 4000);
});
console.log("Chat retired");
process.exit(0);
