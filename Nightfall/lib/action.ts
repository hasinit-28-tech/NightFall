// Fixed 60 Hz simulation. Phone and server run exactly the same movement and
// contact checks. A replay contains only the ticks when a button was pressed.
export const HZ = 60;
export const MAX_TICKS = 60 * 50;
export const primary = 1,
  secondary = 2;
export type EventName =
  | ""
  | "hit"
  | "jump"
  | "slide"
  | "block"
  | "swing"
  | "dash"
  | "cut"
  | "clear";
export type Obstacle = { x: number; high: boolean; checked: boolean };
export interface State {
  level: number;
  seed: number;
  frame: number;
  road: number;
  speed: number;
  air: number;
  slide: number;
  timer: number;
  missed: number;
  success: boolean;
  done: boolean;
  cooldown: number;
  dash: number;
  gap: number;
  gate: number;
  obstacles: Obstacle[];
  shield: number;
  slash: number;
  cycle: number;
  enemyX: number;
  stunned: number;
  hits: number;
  defended: boolean;
  hurt: number;
  flash: number;
  event: EventName;
}
export const heroX = 171;
export const cycleEnd = 224;
export const chaseTime = 60 * 24;
export const runSpeed = 4.65;
export const chaseSpeed = 4.05;
export const strike = 106;
export const rangeEnd = 194;
export function fresh(level: number, seed: number): State {
  let x = heroX;
  const obstacles: Obstacle[] = [];
  if (level !== 1) {
    for (let i = 0; i < (level === 0 ? 6 : 17); i++) {
      const bits = (seed >>> (i * 3) % 22) & 7;
      x += (i === 0 ? 490 : level === 0 ? 568 : 640) + bits * 12;
      obstacles.push({
        x,
        high: level === 0 && (i === 1 || i === 4 || i === (seed & 1 ? 3 : 5)),
        checked: false,
      });
    }
  }
  return {
    level,
    seed,
    frame: 0,
    road: 0,
    speed: 0,
    air: 0,
    slide: 0,
    timer: chaseTime,
    missed: 0,
    success: false,
    done: false,
    cooldown: 0,
    dash: 0,
    gap: 425,
    gate: x + 385,
    obstacles,
    shield: 0,
    slash: 0,
    cycle: 0,
    enemyX: 602,
    stunned: 0,
    hits: 0,
    defended: false,
    hurt: 0,
    flash: 0,
    event: "",
  };
}
export const jumpHeight = (air: number) =>
  air <= 0 ? 0 : 131 * (1 - ((air - 31) / 31) ** 2);
const finish = (s: State, win: boolean) => {
  s.done = true;
  s.success = win;
};
function hit(s: State) {
  s.missed++;
  s.event = "hit";
  s.hurt = 25;
  if (s.level === 2) {
    s.gap = Math.min(542, s.gap + 58);
    s.dash = 0;
  }
  if (s.missed >= 3) finish(s, false);
}
function fight(s: State, mask: number) {
  const t = s.cycle;
  if (t === 0) {
    s.defended = false;
    s.stunned = 0;
  }
  // The wolf dips to set up, leaps into range, then retreats.
  const fall = Math.max(0, Math.min(1, (t - 66) / 40));
  const flee = Math.max(0, Math.min(1, (t - 175) / 49));
  s.enemyX = 602 - 308 * fall * fall + 308 * Math.sin((flee * Math.PI) / 2);
  if (s.defended) s.enemyX += 30 * (1 - flee);
  if (s.hits > 0 && s.stunned > 0)
    s.enemyX += Math.sin(((34 - s.stunned) / 34) * Math.PI) * 90;
  if (mask & secondary && s.hurt === 0 && s.slash < 12) {
    s.shield = 64;
    s.event = "block";
  }
  if (mask & primary && s.slash === 0 && s.hurt === 0) {
    s.slash = 24;
    s.shield = 0;
    s.event = "swing";
  }
  if (t === strike) {
    if (s.shield > 0) {
      s.defended = true;
      s.flash = 15;
      s.event = "block";
      s.shield = 0;
    } else hit(s);
  }
  if (
    t > strike &&
    t <= rangeEnd &&
    s.defended &&
    s.slash >= 10 &&
    s.slash <= 21 &&
    s.enemyX - heroX <= 230 &&
    s.stunned === 0
  ) {
    s.hits++;
    s.stunned = 34;
    s.defended = false;
    s.event = "cut";
    s.flash = 22;
    s.cycle = 174;
    if (s.hits === 3) finish(s, true);
  }
  s.cycle = (s.cycle + 1) % cycleEnd;
}
function travel(s: State, mask: number) {
  const chase = s.level === 2;
  if (mask & primary && !s.air && s.hurt < 12) {
    s.air = 62;
    s.slide = 0;
    s.event = "jump";
  }
  if (mask & secondary) {
    if (chase) {
      if (!s.cooldown && s.hurt < 12) {
        s.dash = 36;
        s.cooldown = 103;
        s.event = "dash";
      }
    } else if (!s.air) {
      s.slide = 62;
      s.event = "slide";
    }
  }
  s.speed = chase ? chaseSpeed : runSpeed;
  if (s.dash > 0) s.speed += 2.28;
  if (s.hurt > 0) s.speed *= 0.65;
  s.road += s.speed;
  if (chase) {
    s.timer--;
    s.gap = Math.min(553, s.gap + chaseSpeed + 0.13 - s.speed);
  }
  for (const item of s.obstacles) {
    if (item.checked) continue;
    const d = item.x - s.road - heroX;
    if (d > 25) break;
    const safe = item.high ? s.slide > 0 : jumpHeight(s.air) > 29;
    if (!safe) {
      item.checked = true;
      hit(s);
    } else if (d < -20) {
      item.checked = true;
      s.event = "clear";
    }
    break;
  }
  if (s.done) return;
  if (!chase && s.road >= s.gate) finish(s, true);
  if (chase && s.gap <= 66) finish(s, true);
  else if (chase && s.timer <= 0) finish(s, false);
}
export function step(s: State, mask: number) {
  if (s.done) return;
  s.event = "";
  for (const k of [
    "air",
    "slide",
    "cooldown",
    "dash",
    "shield",
    "slash",
    "stunned",
    "hurt",
    "flash",
  ] as const)
    if (s[k] > 0) s[k]--;
  if (s.level === 1) fight(s, mask);
  else travel(s, mask);
  if (++s.frame >= MAX_TICKS && !s.done) finish(s, false);
}
export function hint(s: State): string {
  if (s.done)
    return s.success
      ? ["You rang the bell!", "You beat the wolf!", "You got the key!"][
          s.level
        ]
      : "Try again";
  if (s.hurt > 7) return "Ouch!";
  if (s.level === 1) {
    if (s.stunned) return "Nice hit!";
    if (s.cycle > strike && s.defended && s.cycle < 184) return "Hit!";
    if (s.cycle >= 51 && s.cycle <= strike)
      return s.shield ? "Safe!" : "Block!";
    return "Watch the wolf";
  }
  const next = s.obstacles.find((x) => !x.checked);
  if (next) {
    const d = next.x - s.road - heroX;
    const estimate =
      (s.level === 2 ? chaseSpeed : runSpeed) * 45 +
      Math.min(s.dash, 45) * 2.28;
    if (d < estimate && d >= 0) {
      if (next.high ? s.slide > 0 : s.air > 0) return "Keep going!";
      return next.high ? "Slide!" : "Jump!";
    }
  }
  if (s.level === 2 && !s.cooldown) return "Dash!";
  return s.level === 0 ? "Run to the bell" : "Catch the thief";
}
export function replay(
  level: number,
  seed: number,
  log: unknown,
): State | null {
  if (!Array.isArray(log) || log.length > 320) return null;
  let prev = -1;
  for (const n of log) {
    if (
      !Number.isInteger(n) ||
      n < 1 ||
      n >= MAX_TICKS * 4 ||
      !(n & 3) ||
      n >> 2 <= prev
    )
      return null;
    prev = n >> 2;
  }
  const s = fresh(level, seed);
  let i = 0;
  while (!s.done) {
    const n = log[i];
    if (n !== undefined && n >> 2 === s.frame) {
      step(s, n & 3);
      i++;
    } else step(s, 0);
  }
  return i === log.length ? s : null;
}
