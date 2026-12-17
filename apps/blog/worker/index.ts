import { DurableObject } from "cloudflare:workers";
import { Chess } from "chess.js";

const chat = "/api/chat";
const chess = "/api/chess";
const ttl = 2 * 60 * 60 * 1000;

export default {
  async fetch(request, _env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== chat && url.pathname !== chess)
      return new Response("Not found", { status: 404 });
    if (
      request.method !== "GET" ||
      request.headers.get("Upgrade")?.toLowerCase() !== "websocket"
    )
      return new Response("WebSocket required", { status: 426 });
    const origin = request.headers.get("Origin");
    const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if (origin !== url.origin || (!local && origin !== "https://boots.lol"))
      return new Response("Forbidden", { status: 403 });
    const { Room } = ctx.exports as { Room: DurableObjectNamespace };
    return Room.getByName(url.pathname).fetch(request);
  },
} satisfies ExportedHandler;

type Board = {
  fen: string;
  version: number;
  lastMove: { from: string; to: string } | null;
  status: "playing" | "draw" | "checkmate";
  positions: string[];
};
const key = (fen: string) => fen.split(" ").slice(0, 4).join(" ");
function initial(version: number): Board {
  const fen = new Chess().fen();
  return {
    fen,
    version,
    lastMove: null,
    status: "playing",
    positions: [key(fen)],
  };
}
function state({ fen, version, lastMove, status }: Board) {
  return { type: "state", fen, version, lastMove, status };
}
function fail(ws: WebSocket, message: string) {
  ws.send(JSON.stringify({ type: "error", message }));
}

export class Room extends DurableObject<unknown> {
  private sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env);
    this.sql
      .exec(`CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, name TEXT, text TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS game (id INTEGER PRIMARY KEY, board TEXT);
      CREATE TABLE IF NOT EXISTS limits (id TEXT PRIMARY KEY, until INTEGER, count INTEGER)`);
  }
  private board(): Board {
    const row = this.sql
      .exec<{ board: string }>("SELECT board FROM game WHERE id=1")
      .toArray()[0];
    return row ? JSON.parse(row.board) : initial(0);
  }
  private allowed(id: string, period: number, max: number) {
    const now = Date.now();
    const row = this.sql
      .exec<{ until: number; count: number }>(
        "SELECT until,count FROM limits WHERE id=?",
        id,
      )
      .toArray()[0];
    if (row && row.until > now) {
      if (row.count >= max) return false;
      this.sql.exec("UPDATE limits SET count=count+1 WHERE id=?", id);
    } else {
      this.sql.exec(
        "INSERT OR REPLACE INTO limits VALUES(?,?,1)",
        id,
        now + period,
      );
    }
    return true;
  }
  async fetch(request: Request) {
    const isChat = new URL(request.url).pathname === chat;
    // Rotate the connection key and retain no raw addresses in room storage.
    const ip = request.headers.get("CF-Connecting-IP") ?? "local";
    const bytes = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(Math.floor(Date.now() / 3600000) + ":" + ip),
    );
    const id = btoa(String.fromCharCode(...new Uint8Array(bytes)));
    if (
      this.ctx.getWebSockets().length >= 100 ||
      this.ctx.getWebSockets(id).length >= 6 ||
      !this.allowed("join:" + id, 60000, 12) ||
      !this.allowed("connections", 60000, 100)
    )
      return new Response("Try later", { status: 429 });
    this.ctx.waitUntil(this.ensureCleanup());
    const [client, ws] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(ws, [id, isChat ? chat : chess]);
    const payload = isChat
      ? {
          type: "history",
          messages: this.sql
            .exec(
              "SELECT * FROM messages WHERE at>? ORDER BY rowid",
              Date.now() - ttl,
            )
            .toArray(),
        }
      : state(this.board());
    ws.send(JSON.stringify(payload));
    return new Response(null, { status: 101, webSocket: client });
  }
  async alarm() {
    const now = Date.now();
    this.sql.exec("DELETE FROM limits WHERE until<=?", now);
    this.sql.exec("DELETE FROM messages WHERE at<=?", now - ttl);
    const { next } = this.sql
      .exec<{ next: number | null }>(
        "SELECT min(t) AS next FROM (SELECT min(until) AS t FROM limits UNION ALL SELECT min(at)+? FROM messages)",
        ttl,
      )
      .one();
    if (next !== null)
      await this.ctx.storage.setAlarm(Math.max(now + 60000, next));
  }
  webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string" || raw.length > 2048)
      return ws.close(1009, "Unsupported message");
    const [id, path] = this.ctx.getTags(ws);
    const isChat = path === chat;
    if (
      !this.allowed("post:" + id, isChat ? 2000 : 5000, isChat ? 1 : 6) ||
      !this.allowed("room", 1000, 20)
    ) {
      const strikes = (ws.deserializeAttachment() ?? 0) + 1;
      if (strikes > 5) return ws.close(1008, "Slow down");
      ws.serializeAttachment(strikes);
      return fail(ws, "Please slow down.");
    }
    ws.serializeAttachment(0);
    // Re-arm cleanup if the room was idle past its previous alarm.
    this.ctx.waitUntil(this.ensureCleanup());
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return fail(ws, "Invalid JSON.");
    }
    if (!data || typeof data !== "object") return fail(ws, "Invalid message.");
    if (isChat) {
      const { name, text, type, nonce } = data;
      if (
        type !== "message" ||
        typeof name !== "string" ||
        typeof text !== "string" ||
        !/^[\p{L}\p{N} _.-]{1,24}$/u.test(name) ||
        !name.trim() ||
        !text.trim() ||
        text.length > 280 ||
        /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(text)
      )
        return fail(ws, "Invalid name or message.");
      const message = {
        type,
        id: crypto.randomUUID(),
        name: name.trim(),
        text: text.trim(),
        at: Date.now(),
      };
      this.sql.exec(
        "INSERT INTO messages VALUES(?,?,?,?)",
        message.id,
        message.name,
        message.text,
        message.at,
      );
      this.sql.exec(
        "DELETE FROM messages WHERE rowid IN (SELECT rowid FROM messages ORDER BY rowid DESC LIMIT -1 OFFSET 50)",
      );
      this.broadcast(message, ws, nonce);
      return;
    }
    let board = this.board();
    if (data.version !== board.version) {
      ws.send(JSON.stringify(state(board)));
      return fail(ws, "The position changed.");
    }
    if (data.type === "reset" && board.status !== "playing") {
      board = initial(board.version + 1);
    } else {
      const { from, to, promotion = "q" } = data;
      if (
        data.type !== "move" ||
        board.status !== "playing" ||
        ![from, to].every(
          (v) => typeof v === "string" && /^[a-h][1-8]$/.test(v),
        ) ||
        typeof promotion !== "string" ||
        !/^[qrbn]$/.test(promotion)
      )
        return fail(ws, "Invalid move.");
      const game = new Chess(board.fen);
      try {
        game.move({ from, to, promotion });
      } catch {
        return fail(ws, "Illegal move.");
      }
      board.fen = game.fen();
      board.lastMove = { from, to };
      board.version++;
      // A pawn move or capture makes every prior position unreachable.
      if (board.fen.split(" ")[4] === "0") board.positions = [];
      const position = key(board.fen);
      board.positions.push(position);
      const repeated =
        board.positions.filter((p) => p === position).length >= 3;
      board.status = game.isCheckmate()
        ? "checkmate"
        : game.isDraw() || repeated
          ? "draw"
          : "playing";
    }
    this.sql.exec(
      "INSERT OR REPLACE INTO game VALUES(1,?)",
      JSON.stringify(board),
    );
    this.broadcast(state(board));
  }
  private async ensureCleanup() {
    const next = await this.ctx.storage.getAlarm();
    if (next === null || next > Date.now() + 60000)
      await this.ctx.storage.setAlarm(Date.now() + 60000);
  }
  private broadcast(message: object, sender?: WebSocket, nonce?: unknown) {
    const shared = JSON.stringify(message);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      try {
        ws.send(
          ws === sender && typeof nonce === "string" && nonce.length <= 64
            ? JSON.stringify({ ...message, nonce })
            : shared,
        );
      } catch {
        // A disappearing peer must not interrupt delivery to the rest of the room.
        continue;
      }
    }
  }
}
