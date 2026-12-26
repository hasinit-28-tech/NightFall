import { env } from "cloudflare:workers";
import {
  change,
  create,
  join,
  view,
  GameError,
  type Input,
  type Room,
} from "../../../lib/engine.ts";
export const dynamic = "force-dynamic";
const lifetime = 1000 * 60 * 60 * 6;
const send = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  try {
    if (!request.headers.get("Content-Type")?.startsWith("application/json"))
      return send({ error: "Expected a game move." }, 415);
    if (request.headers.get("sec-fetch-site") === "cross-site")
      return send({ error: "Please open the game directly." }, 403);
    const raw = await request.text();
    if (raw.length > 3000) return send({ error: "Move too large." }, 400);
    let b: Input;
    try {
      b = JSON.parse(raw);
    } catch {
      return send({ error: "Invalid move." }, 400);
    }
    if (!b || typeof b.action !== "string")
      return send({ error: "Invalid move." }, 400);
    const db = env.DB!;
    const now = Date.now();
    if (b.action === "create") {
      const { r, u } = create(b);
      await db
        .prepare("DELETE FROM rooms WHERE activity < ?")
        .bind(now - lifetime)
        .run();
      await db
        .prepare(
          "INSERT INTO rooms (code,version,activity,state) VALUES (?,1,?,?)",
        )
        .bind(r.code, now, JSON.stringify(r))
        .run();
      return send({ key: u.key, game: view(r, u, 1) });
    }
    const code = typeof b.code === "string" ? b.code.trim().toUpperCase() : "";
    if (!/^[A-Z2-9]{6}$/.test(code))
      return send({ error: "Enter a six-character room code." }, 400);
    for (let i = 0; i < 6; i++) {
      const row = await db
        .prepare(
          "SELECT version, state FROM rooms WHERE code=? AND activity>=?",
        )
        .bind(code, now - lifetime)
        .first<{ version: number; state: string }>();
      if (!row)
        return send(
          { error: "Room not found. Check the code or ask for a new one." },
          404,
        );
      const r: Room = JSON.parse(row.state);
      const entering = b.action === "join";
      const u = entering
        ? join(r, b)
        : r.players.find((p) => !p.bot && p.key && p.key === b.key);
      if (!u) return send({ error: "You’re no longer in this room." }, 401);
      if (b.action === "sync")
        return send(
          row.version === b.version
            ? { same: true }
            : { game: view(r, u, row.version) },
        );
      if (!entering) change(r, u, b);
      const save = r.host
        ? db
            .prepare(
              "UPDATE rooms SET state=?,version=version+1,activity=? WHERE code=? AND version=?",
            )
            .bind(JSON.stringify(r), now, code, row.version)
        : db
            .prepare("DELETE FROM rooms WHERE code=? AND version=?")
            .bind(code, row.version);
      const saved = await save.run();
      if (saved.meta.changes === 1) {
        if (b.action === "leave") return send({ left: true });
        return send({
          game: view(r, u, row.version + 1),
          ...(entering ? { key: u.key } : {}),
        });
      }
    }
    return send(
      { error: "Your family just made a move. Please try again." },
      409,
    );
  } catch (err) {
    if (err instanceof GameError)
      return send({ error: err.message }, err.status);
    console.error(
      "Game storage error",
      err instanceof Error ? err.message : "unknown",
    );
    return send(
      { error: "The village is out of reach. Please try again." },
      503,
    );
  }
}
