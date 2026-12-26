import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { create, join, view, change } from "../lib/engine.ts";

import { fresh, hint, step, replay, MAX_TICKS } from "../lib/action.ts";
// Follow only the visible prompts, with a short reaction time.
function solve({ level, seed }, delay = 16) {
  const s = fresh(level, seed);
  const log = [];
  let press = null;
  while (!s.done) {
    const cue = hint(s);
    if (
      !press &&
      ((cue === "Jump!" && !s.air) ||
        (cue === "Slide!" && !s.slide) ||
        cue === "Block!" ||
        (cue === "Hit!" && !s.slash) ||
        cue === "Dash!")
    )
      press = {
        frame: s.frame + delay,
        input: cue === "Hit!" || cue === "Jump!" ? 1 : 2,
      };
    let cmd = 0;
    if (press && press.frame === s.frame) {
      cmd = press.input;
      press = null;
      log.push((s.frame << 2) | cmd);
    }
    step(s, cmd);
  }
  assert.equal(
    s.success,
    true,
    "Following prompts should finish level " +
      level +
      " with delay " +
      delay +
      " and seed " +
      seed,
  );
  return { seed, moves: log };
}
test("Run, fight and chase all need input and support retries", () => {
  for (const level of [0, 1, 2]) {
    const missed = replay(level, 123, []);
    assert(!missed.success);
    assert.equal(missed.missed, 3);
    const { moves } = solve({ level, seed: 123 });
    const win = replay(level, 123, moves);
    assert(win.success);
    if (level === 1) assert.equal(win.hits, 3);
    if (level === 2) assert(win.gap <= 66 && win.timer > 0);
    for (const only of [1, 2])
      assert(
        !replay(
          level,
          123,
          moves.filter((n) => (n & 3) === only),
        )?.success,
      );
    assert.equal(replay(level, 123, [-1]), null);
    assert.equal(replay(level, 123, [4, 4]), null);
    assert.equal(replay(level, 123, [MAX_TICKS * 4 + 1]), null);
  }
});
test("Both speed settings give time to follow the gold buttons", () => {
  for (const level of [0, 1, 2])
    for (const seed of [1, 200, 9201, 76822, 125315, 0xffffff])
      for (const delay of [4, 12, 19, 28]) {
        const result = replay(level, seed, solve({ level, seed }, delay).moves);
        assert(result.success);
      }
});
const start = { name: "Rue", role: 0, family: "Ashford", tie: "Sibling" };
const play = (r, p, action, data = {}) =>
  change(r, p, { level: p.s.level, round: r.round, action, ...data });
function complete(r, p) {
  const relative = r.players.find((x) => x !== p);
  if (p.s.level === 2 && [0, 6].includes(p.s.role)) {
    assert.equal(view(r, p, 0).private.seed, 0);
    assert.throws(() => play(r, p, "attempt", solve(p.s)), /invite/);
    play(r, p, "knock");
    assert(p.s.invited);
  }
  play(r, p, "attempt", solve(p.s));
  assert(p.s.solved);
  play(r, p, "claim", { target: relative.id });
}
test("All seven roles, random assignment, solo deductions, lore and manor access", () => {
  for (let i = 0; i < 80; i++) {
    const choice = (i % 8) - 1;
    const { r, u } = create({ ...start, solo: true, role: choice });
    assert.equal(r.players.length, 5);
    assert(!u.s.traitor);
    assert(u.s.role >= 0 && u.s.role < 7);
    if (choice >= 0) assert.equal(u.s.role, choice);
    assert.equal(view(r, u, 0).pages.filter(Boolean).length, 0);
    for (let n = 0; n < 3; n++) {
      complete(r, u);
      assert.equal(u.s.level, n + 1);
      assert.equal(view(r, u, 0).pages.filter(Boolean).length, [2, 4, 7][n]);
    }
    if (choice === 0 || choice === 6) assert.equal(u.hp, 6);
    assert.equal(r.phase, "council");
    const [first, second, last] = u.s.notes;
    const suspects = r.players.filter(
      (p) =>
        p !== u &&
        !first.endsWith("It wasn’t " + p.name + ".") &&
        second.includes(p.name) &&
        last.includes(p.name),
    );
    assert.deepEqual(
      suspects.map((p) => p.id),
      [r.villain],
    );
    play(r, u, "vote", { target: r.villain });
    assert(r.win);
    assert.equal(r.phase, "end");
    play(r, u, "reset", { role: 3 });
    assert.equal(u.s.level, 0);
    assert.equal(u.s.role, 3);
  }
});
test("Only a win gives a prize and a clue, even after several retries", () => {
  const { r, u } = create({ ...start, solo: true });
  const seed = u.s.seed;
  assert.throws(() => play(r, u, "attempt", { seed: seed + 1, moves: [] }));
  assert.throws(() => play(r, u, "attempt", { seed, moves: [2, 1] }));
  assert.throws(() => play(r, u, "claim"));
  assert.equal(u.hp, 3);
  for (let i = 0; i < 4; i++) play(r, u, "attempt", { seed, moves: [] });
  assert.equal(u.hp, 2);
  assert.equal(u.s.solved, false);
  assert.equal(u.s.notes.length, 0);
  assert.throws(() => play(r, u, "claim"));
  complete(r, u);
  assert.equal(u.hp, 3);
  assert.equal(u.s.level, 1);
  assert.equal(u.s.notes.length, 1);
  assert.equal(u.s.prizes.length, 1);
  assert.throws(() => play(r, u, "claim"));
});
test("Vervain can be gathered only once per patch and only protects against vampires", () => {
  const { r, u } = create({ ...start, solo: true });
  for (let plant = 0; plant < 3; plant++) play(r, u, "herb", { plant });
  assert.throws(() => play(r, u, "herb", { plant: 0 }));
  assert(view(r, u, 0).pages[7]);
  play(r, u, "attempt", { seed: u.s.seed, moves: [] });
  assert.equal(u.hp, 3);
  assert.equal(u.s.spent, 1);
  complete(r, u);
  play(r, u, "attempt", { seed: u.s.seed, moves: [] });
  assert.equal(u.hp, 3);
  assert.equal(u.s.spent, 1);
});
test("Human safeguard protects two relatives and can repel either predator", () => {
  const { r, u } = create({ ...start, role: 3 });
  const f = join(r, { name: "Max", role: 1 });
  play(r, u, "start");
  complete(r, u);
  assert(u.ward && f.ward);
  for (const p of [u, f]) {
    play(r, p, "attempt", { seed: p.s.seed, moves: [] });
    assert.equal(p.hp, 3);
    assert(!p.ward);
  }
});
test("Room size, roles, per-player privacy, voting and replay", () => {
  for (let n = 2; n <= 8; n++) {
    const { r, u } = create(start);
    const people = [u];
    for (let k = 1; k < n; k++)
      people.push(join(r, { name: "Guest " + k, role: k - 1 }));
    if (n === 8)
      assert.throws(() => join(r, { name: "Overflow", role: 0 }), /full/);
    assert.throws(() => play(r, people[1], "start"));
    play(r, u, "start");
    if (n === 2) assert(!people.some((x) => x.s.traitor));
    for (const p of people) {
      const v = view(r, p, 2);
      assert(!v.villain);
      assert(!v.people.some((x) => "role" in x || "vote" in x));
      for (const other of people)
        assert(!JSON.stringify(v).includes(other.key));
      for (let i = 0; i < 3; i++) complete(r, p);
    }
    assert.equal(r.phase, "council");
    for (const p of people)
      play(r, p, "vote", {
        target: p.s.traitor ? people.find((o) => o !== p).id : r.villain,
      });
    assert(r.win);
    assert.equal(r.phase, "end");
    assert(view(r, u, 3).people.every((p) => p.role !== undefined));
    play(r, u, "reset");
    assert.equal(r.phase, "lobby");
    assert.equal(r.players.length, n);
  }
});

// Run the actual API against an in-memory adapter for the D1 methods it uses.
const db = new DatabaseSync(":memory:");
for (const f of readdirSync("drizzle")
  .filter((f) => f.endsWith(".sql"))
  .sort())
  db.exec(readFileSync("drizzle/" + f, "utf8"));
globalThis.nightfallTestDB = {
  prepare(sql) {
    return {
      bind(...values) {
        const q = db.prepare(sql);
        return {
          async first() {
            return q.get(...values);
          },
          async run() {
            return { meta: q.run(...values) };
          },
        };
      },
    };
  },
};
registerHooks({
  resolve(name, ctx, next) {
    if (name === "cloudflare:workers")
      return {
        shortCircuit: true,
        url: "data:text/javascript,export const env={DB:globalThis.nightfallTestDB}",
      };
    return next(name, ctx);
  },
});
const { POST } = await import("../app/api/game/route.ts");
async function api(action, body, status = 200) {
  const res = await POST(
    new Request("https://test.local/api/game", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...body }),
    }),
  );
  const j = await res.json();
  assert.equal(res.status, status, j.error);
  return j;
}
test("API supports concurrent joins, session refresh, role isolation and a full online match", async () => {
  const host = await api("create", start);
  const code = host.game.code;
  assert.match(code, /^[A-Z2-9]{6}$/);
  const users = [
    host,
    ...(await Promise.all(
      ["Mae", "Bo", "Wes"].map((name, i) =>
        api("join", { code, name, role: i + 1 }),
      ),
    )),
  ];
  const session = ({ key }) => ({ code, key });
  await api("sync", { code, key: "invalid" }, 401);
  await api("start", session(host));
  await api("join", { code, role: 1, name: "Late" }, 400);
  const a = await Promise.all(
    users.map(async (user, i) => {
      const auth = session(user);
      let g = (await api("sync", auth)).game;
      assert.equal(g.people.length, 5);
      assert.equal(g.private.role, i);
      assert(!JSON.stringify(g).includes(users[2].key));
      await api("chat", { ...auth, text: "Hello " + i });
      for (let level = 0; level < 3; level++) {
        const args = { ...auth, level, round: g.round };
        if (level === 2 && !i) g = (await api("knock", args)).game;
        g = (await api("attempt", { ...args, ...solve(g.private) })).game;
        assert(g.private.solved);
        g = (
          await api("claim", {
            ...args,
            target: g.people.find((x) => x.id !== g.me).id,
          })
        ).game;
      }
      return g;
    }),
  );
  const v = (await api("sync", session(users[2]))).game;
  assert.equal(v.phase, "council");
  assert(v.messages.length >= 4);
  const traitor =
    a.find((x) => x.private.traitor)?.me ?? v.people.find((p) => p.bot).id;
  for (const user of users)
    await api("vote", {
      ...session(user),
      round: v.round,
      target:
        user.game.me === traitor
          ? v.people.find((p) => p.id !== traitor).id
          : traitor,
    });
  const end = (await api("sync", session(host))).game;
  assert.equal(end.phase, "end");
  assert(end.win);
  assert.equal(end.villain, traitor);
  await api("reset", session(host));
  await api("leave", session(host));
  assert.equal(
    (await api("sync", session(users[1]))).game.host,
    users[1].game.me,
  );
});
