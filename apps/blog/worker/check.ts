// Run only against an isolated local cf dev server. Mutates both local rooms.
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
const c = connect("chat"),
  d = connect("chat");
assert.equal((await c.next()).type, "history");
assert.equal((await d.next()).type, "history");
const text = crypto.randomUUID();
const msg = { type: "message", text, name: "local-test", nonce: "test" };
for (const name of [" BoOtS ", "1234567890123"]) {
  c.send({ ...msg, name });
  const denied = await c.next();
  assert.equal(denied.message, "Invalid name or message.");
  await Bun.sleep(2050);
}
c.send(msg);
const echo = await c.next(),
  other = await d.next();
assert.equal(echo.nonce, msg.nonce);
assert.equal(other.text, text);
assert.equal(other.id, echo.id);
assert(!("nonce" in other));
c.send(msg);
assert.equal((await c.next()).type, "error");
c.close();
d.close();
const e = connect("chat");
assert.equal((await e.next()).messages.at(-1).id, echo.id);
e.close();
console.log("Chat passed");
process.exit(0);
