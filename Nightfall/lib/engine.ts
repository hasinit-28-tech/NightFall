import { replay } from "./action.ts";
import { historyPages, unlockAt } from "./history.ts";
import { roles, ties, levels, targeted } from "./lore.ts";
import type { View, Kind, Msg, Secret } from "./lore.ts";
type User = {
  id: string;
  key: string;
  name: string;
  choice: number;
  tie: string;
  bot: boolean;
  hp: number;
  ward: boolean;
  clues: string[];
  s: Secret;
  lastChat: number;
};
type Room = {
  code: string;
  family: string;
  host: string;
  solo: boolean;
  phase: Kind;
  players: User[];
  villain: string;
  win: boolean;
  messages: Msg[];
  round: number;
  serial: number;
};
export type { Room, User };
export type Input = Record<string, unknown>;
export class GameError extends Error {
  status: number;
  constructor(msg: string, status = 400) {
    super(msg);
    this.status = status;
  }
}
function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new GameError(msg);
}
function clean(s: unknown, max: number, what: string) {
  const t =
    typeof s === "string"
      ? s
          .replace(
            /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,
            "",
          )
          .trim()
          .replace(/\s+/g, " ")
      : "";
  check(
    t && t.length <= max,
    "Enter " + what + " (up to " + max + " characters).",
  );
  return t;
}
const rand = (n: number) =>
  Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296) * n);
function shuffle<T>(a: T[]) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
function choose<T>(a: T[]) {
  return a[rand(a.length)];
}
export function makeCode() {
  return Array.from({ length: 6 }, () =>
    choose([..."ABCDEFGHJKLMNPQRSTUVWXYZ23456789"]),
  ).join("");
}
const blank = (): Secret => ({
  herbs: [],
  spent: 0,
  invited: false,
  level: 0,
  role: -1,
  traitor: false,
  solved: false,
  hit: "",
  notes: [],
  prizes: [],
  seed: 0,
  vote: "",
});
function parseRole(choice: unknown) {
  check(
    typeof choice === "number" &&
      Number.isInteger(choice) &&
      choice >= -1 &&
      choice < roles.length,
    "Pick a role or choose Random.",
  );
  return choice;
}
function member(input: Input, bot = false): User {
  const name = clean(input.name, 18, "your name");
  const tie = ties.includes(String(input.tie)) ? String(input.tie) : "Cousin";
  return {
    id: crypto.randomUUID().slice(0, 12),
    key: bot ? "" : crypto.randomUUID(),
    bot,
    name,
    choice: parseRole(input.role),
    tie,
    hp: 3,
    ward: false,
    s: blank(),
    clues: [],
    lastChat: 0,
  };
}
export function create(input: Input) {
  const u = member(input);
  const r: Room = {
    code: makeCode(),
    family: clean(input.family, 18, "a family name"),
    host: u.id,
    solo: input.solo === true,
    players: [u],
    phase: "lobby",
    win: false,
    villain: "",
    messages: [],
    serial: 0,
    round: 0,
  };
  if (r.solo) start(r);
  return { r, u };
}
export function join(r: Room, b: Input) {
  check(!r.solo, "This is a solo game.");
  check(
    r.phase === "lobby",
    "This family has already started. Ask the host to open a new round.",
  );
  check(r.players.length < 8, "This room is full.");
  const u = member(b);
  check(
    !r.players.some((p) => p.name.toLowerCase() === u.name.toLowerCase()),
    "Pick a different name.",
  );
  r.players.push(u);
  return u;
}
function add(r: Room, p: User, text: string) {
  r.messages.push({ id: p.id, text, n: ++r.serial });
  r.messages = r.messages.slice(-60);
}
function prep(s: Secret) {
  s.hit = "";
  s.solved = false;
  s.seed = rand(1 << 24) + 1;
}
function start(r: Room) {
  r.players = r.players.filter((p) => !p.bot);
  const names = shuffle([
    "Mara",
    "Finn",
    "Iris",
    "Jude",
    "Ember",
    "Vera",
    "Rowan",
    "Silas",
    "Wren",
    "Nico",
    "Ruth",
    "Noor",
    "Blair",
    "Zara",
  ]);
  while (r.players.length < 5) {
    const name = names.pop()!;
    if (!r.players.some((p) => p.name.toLowerCase() === name.toLowerCase()))
      r.players.push(
        member(
          {
            name,
            role: -1,
            tie: choose(["Cousin", "Sibling", "Aunt", "Uncle"]),
          },
          true,
        ),
      );
  }
  r.phase = "play";
  r.round++;
  r.messages = [];
  r.win = false;
  const onlyFamily = r.players.filter((p) => !p.bot).length <= 2;
  const villain = choose(r.players.filter((p) => !onlyFamily || p.bot));
  r.villain = villain.id;
  const humans = r.players.filter((p) => !p.bot);
  const atRandom = shuffle(
    roles
      .map((_, i) => i)
      .filter((i) => !r.players.some((p) => p.choice === i)),
  );
  const innocents = shuffle(r.players.filter((p) => p !== villain));
  for (const p of r.players) {
    p.s = blank();
    p.hp = 3;
    p.ward = false;
    p.s.role = p.choice < 0 ? (atRandom.pop() ?? rand(roles.length)) : p.choice;
    p.s.traitor = p === villain;
    // A loyal player's evidence always fits the real culprit. In a group, two
    // candidates remain per investigator, with different decoys across relatives.
    const culprit = p === villain ? choose(innocents) : villain;
    const pool = shuffle(r.players.filter((x) => x !== p && x !== culprit));
    const b =
      p === villain
        ? pool[0]
        : innocents[(innocents.indexOf(p) + 1) % innocents.length];
    const [a, c] = pool.filter((x) => x !== b);
    const list = (players: User[]) =>
      shuffle(players)
        .map((x) => x.name)
        .join(" · ");
    p.clues = [
      "It wasn’t " + a.name + ".",
      "One of these three helped the vampire. " + list([culprit, a, b]) + ".",
      "One of these three opened the gate. " +
        list([culprit, c, humans.length === 1 ? a : b]) +
        ".",
    ];
    if (p.bot) p.s.level = 3;
    else prep(p.s);
  }
}
function checkCouncil(r: Room) {
  if (r.phase === "play" && r.players.every((p) => p.s.level === 3)) {
    r.phase = "council";
    for (const p of shuffle(r.players.filter((p) => p.bot)))
      add(r, p, p.clues[p.s.traitor ? 1 + rand(2) : rand(3)]);
  }
  if (r.phase === "council" && r.players.every((p) => p.bot || p.s.vote)) {
    const votes = new Map<string, number>();
    for (const p of r.players)
      if (!p.bot) votes.set(p.s.vote, (votes.get(p.s.vote) ?? 0) + 1);
    const rank = [...votes].sort((a, b) => b[1] - a[1]);
    r.win = rank[0]?.[0] === r.villain && rank[0]?.[1] > (rank[1]?.[1] ?? 0);
    r.phase = "end";
  }
}
function heal(p: User) {
  if (p.hp < 3) p.hp++;
}
function wound(p: User) {
  const s = p.s;
  if (s.hit) return;
  const foe = levels[s.level].foe;
  if (foe === "vampire" && s.herbs.length > s.spent) {
    s.spent++;
    s.hit = "Your vervain stopped a vampire bite.";
  } else if (p.ward) {
    s.hit = "Your shield blocked a " + foe + " bite.";
    p.ward = false;
  } else if (p.hp > 1) {
    s.hit = "A " + foe + " bit you. You lost one heart.";
    p.hp--;
  } else s.hit = "You escaped a " + foe + " with your last heart.";
}
function finishTask(p: User, input: Input) {
  const s = p.s;
  check(input.seed === (s.seed ?? 1), "Your level changed. Try again.");
  const attempt = replay(s.level, s.seed ?? 1, input.moves);
  check(attempt, "Try this level again.");
  if (!attempt.success) wound(p);
  else s.solved = true;
}
function usePower(r: Room, p: User, b: Input) {
  const s = p.s;
  const t = r.players.find((u) => u.id === b.target && u !== p);
  if (targeted(s.role)) check(t, "Pick someone in your family.");
  let result = roles[s.role].result;
  switch (s.role) {
    case 0:
      p.hp++;
      result += " You got an extra heart.";
      break;
    case 1:
      r.players.forEach(heal);
      break;
    case 2:
      heal(p);
      p.ward = true;
      break;
    case 3:
      heal(p);
      heal(t!);
      p.ward = true;
      t!.ward = true;
      result += " You and " + t!.name + " are protected.";
      break;
    case 4:
      heal(p);
      result += " " + t!.name + " is a " + roles[t!.s.role].name + ".";
      break;
    case 6:
      p.hp++;
      p.ward = true;
      break;
    case 5:
      heal(p);
      t!.hp++;
      result += " " + t!.name + " gained a heart.";
      break;
  }
  s.prizes.push(result);
  s.notes.push(p.clues[s.level]);
  s.level++;
  prep(s);
  checkCouncil(r);
}
export function change(r: Room, p: User, b: Input) {
  const owner = p.id === r.host;
  if (b.action === "leave" || b.action === "remove") {
    const who =
      b.action === "leave"
        ? p
        : r.players.find(
            (x) => owner && x.id === b.target && x !== p && !x.bot,
          );
    check(who, "Choose a family member.");
    if (r.phase === "lobby" || r.phase === "end") {
      if (r.phase === "end") {
        who.bot = true;
        who.key = "";
      } else r.players = r.players.filter((x) => x !== who);
    } else {
      who.bot = true;
      who.key = "";
      who.s.level = 3;
      who.s.vote = "";
      checkCouncil(r);
    }
    if (who.id === r.host) r.host = r.players.find((x) => !x.bot)?.id ?? "";
    return;
  }
  if (b.action === "chat") {
    check(!r.solo && r.phase !== "lobby", "The family chat is closed.");
    check(Date.now() - p.lastChat >= 700, "Give your family a moment to read.");
    add(r, p, clean(b.text, 200, "a message"));
    p.lastChat = Date.now();
    return;
  }
  if (b.action === "reset") {
    check(owner && r.phase === "end", "Only the host can start again.");
    if (r.solo) {
      p.choice = parseRole(b.role);
      start(r);
    } else {
      r.players = r.players.filter((x) => !x.bot);
      for (const u of r.players) {
        u.hp = 3;
        u.ward = false;
        u.s = blank();
        u.clues = [];
      }
      r.messages = [];
      r.phase = "lobby";
      r.villain = "";
    }
    return;
  }
  if (r.phase === "lobby") {
    if (b.action === "role") {
      p.choice = parseRole(b.role);
      return;
    }
    check(b.action === "start" && owner, "Wait for the host to start.");
    check(r.players.length >= 2, "Invite at least one friend to start.");
    start(r);
    return;
  }
  const s = p.s;
  check(b.round === r.round, "A new round has started.");
  if (b.action === "vote") {
    check(r.phase === "council" && !s.vote, "Your vote is locked.");
    check(
      typeof b.target === "string" &&
        r.players.some((x) => x.id === b.target && x !== p),
      "Choose another family member.",
    );
    s.vote = b.target;
    checkCouncil(r);
    return;
  }
  check(
    r.phase === "play" && s.level === b.level && s.level < 3,
    "This level is over. Check your clues.",
  );
  if (b.action === "herb") {
    check(
      typeof b.plant === "number" &&
        [0, 1, 2].includes(b.plant) &&
        !s.herbs.includes(b.plant),
      "You picked this flower already.",
    );
    s.herbs.push(b.plant);
    return;
  }
  if (s.level === 2 && [0, 6].includes(s.role) && !s.invited) {
    check(b.action === "knock", "Wait for Lady Marlowe to invite you in.");
    s.invited = true;
    return;
  }
  if (b.action === "claim" && s.solved) {
    usePower(r, p, b);
    return;
  }
  check(!s.solved, "You won! Take your prize.");

  check(b.action === "attempt", "Unknown move.");
  finishTask(p, b);
}
export function view(r: Room, p: User, version: number): View {
  const end = r.phase === "end";
  return {
    pages: historyPages.map((text, i) =>
      (i === 7 ? p.s.herbs.length === 3 : p.s.level >= unlockAt[i])
        ? text
        : null,
    ),
    code: r.code,
    solo: r.solo,
    host: r.host,
    family: r.family,
    phase: r.phase,
    me: p.id,
    round: r.round,
    version,
    private:
      r.phase === "lobby"
        ? { ...blank(), role: p.choice }
        : p.s.level === 2 && [0, 6].includes(p.s.role) && !p.s.invited
          ? { ...p.s, seed: 0 }
          : { ...p.s, seed: p.s.seed ?? 1 },
    people: r.players.map((x) => ({
      id: x.id,
      bot: x.bot,
      name: x.name,
      tie: x.tie,
      hp: x.hp,
      ward: x.ward,
      level: x.s.level,
      voted: !!x.s.vote,
      ...(end ? { role: x.s.role, vote: x.s.vote } : {}),
    })),
    messages: r.messages,
    ...(end ? { villain: r.villain, win: r.win } : {}),
  };
}
