"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Sword,
  Shield,
  Zap,
  Pause,
  Play,
  KeyRound,
  Bell,
  Map,
  Heart,
  RotateCcw,
} from "lucide-react";
import { fresh, step, hint, HZ, type State } from "../lib/action";
import { levels, type View } from "../lib/lore";
import { Action, type Send } from "./common";
import { draw } from "./paint";
type Mode = "ready" | "live" | "paused" | "retry" | "save" | "offline";
const slowRate = 0.68;
const actions = [
  ["Jump", "Slide"],
  ["Hit", "Block"],
  ["Jump", "Dash"],
];
const icons = [
  [ArrowUp, ArrowDown],
  [Sword, Shield],
  [ArrowUp, Zap],
];
const starts = ["Start run", "Start fight", "Start chase"];
const feedback = [
  "Tap Jump for boxes. Tap Slide for bats.",
  "Tap Block first. Then tap Hit.",
  "Tap Dash each time it lights up. Jump over boxes.",
];
const still = (s: State) => {
  const title = hint(s);
  return {
    title,
    active: actions[s.level].indexOf(title.replace("!", "")),
    misses: s.missed,
    progress:
      s.level === 0
        ? Math.min(100, Math.floor((s.road * 100) / s.gate))
        : s.level === 1
          ? (s.hits * 100) / 3
          : Math.min(100, Math.max(0, ((425 - s.gap) * 100) / (425 - 66))),
    timer: s.timer,
    hits: s.hits,
    ready: s.cooldown <= 0,
    sound: s.hurt > 8 ? "hurt" : s.flash > 0 ? "flash" : "",
  };
};
type Props = {
  g: View;
  send: Send;
  back: () => void;
  paused: boolean;
  busy: boolean;
};
export function Arena({ g, send, back, paused, busy }: Props) {
  const { level, role } = g.private;
  const seed = g.private.seed ?? 1;
  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useRef<HTMLImageElement | null>(null);
  const run = useRef(fresh(level, seed));
  const moves = useRef<number[]>([]);
  const pending = useRef(0);
  const [phase, setPhase] = useState<Mode>("ready");
  const [slow, setSlow] = useState(true);
  const [hud, setHud] = useState(() => still(run.current));
  const live = phase === "live" && !paused;
  const task = levels[level];
  const Icon = [Bell, Sword, KeyRound][level];
  const pause = useCallback(
    () => setPhase((q) => (q === "live" ? "paused" : q)),
    [],
  );
  const paint = useCallback(() => {
    const c = canvas.current?.getContext("2d");
    if (!c || !art.current) return;
    c.setTransform(2, 0, 0, 2, 0, 0);
    draw(c, run.current, art.current, role);
  }, [role]);
  useEffect(() => {
    const img = new Image();
    art.current = img;
    img.onload = paint;
    img.src = "/roads.webp";
    paint();
    function hide() {
      if (document.hidden) pause();
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", pause);
    return () => {
      img.onload = null;
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", pause);
    };
  }, [paint, pause]);
  useEffect(() => {
    if (paused) pause();
  }, [paused, pause]);
  const save = useCallback(async () => {
    setPhase("save");
    const res = await send("attempt", { seed, moves: moves.current });
    if (!res) setPhase("offline");
    else if (!res.private.solved) setPhase("retry");
  }, [send, seed]);
  const start = useCallback(() => {
    if (phase !== "paused") {
      run.current = fresh(level, seed);
      moves.current = [];
      setHud(still(run.current));
    }
    pending.current = 0;
    setPhase("live");
  }, [phase, level, seed]);
  const press = useCallback(
    (i: number) => {
      if (live && !run.current.done) pending.current |= 1 << i;
    },
    [live],
  );
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (paused || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      if (e.code === "KeyP" || e.code === "Escape") {
        if (live) pause();
        else if (phase === "paused") start();
        return;
      }
      if (!live) return;
      const btn = ["ArrowUp", "KeyA", "Space"].includes(e.code)
        ? 0
        : ["ArrowDown", "KeyD", "ShiftLeft", "ShiftRight"].includes(e.code)
          ? 1
          : -1;
      if (btn !== -1) {
        e.preventDefault();
        press(btn);
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [live, phase, paused, pause, start, press]);
  useEffect(() => {
    if (!live) return;
    let prev = performance.now(),
      acc = 0,
      raf = 0,
      lastPaint = -1;
    const s = run.current;
    function tick(now: number) {
      acc +=
        (Math.max(0, Math.min(80, now - prev)) * (slow ? slowRate : 1) * HZ) /
        1000;
      prev = now;
      while (acc >= 1 && !s.done) {
        let m = pending.current;
        pending.current = 0;
        // Keep the replay small even if a button is tapped repeatedly.
        if (
          m &&
          (moves.current.length >= 300 ||
            (moves.current.length &&
              s.frame - (moves.current.at(-1)! >> 2) < 3))
        )
          m = 0;
        if (m) moves.current.push((s.frame << 2) | m);
        step(s, m);
        acc--;
      }
      if (s.frame !== lastPaint) {
        paint();
        lastPaint = s.frame;
        if (s.frame % 2 === 0 || s.done || s.event) setHud(still(s));
      }
      if (s.done) {
        void save();
        return;
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, paint, save, slow]);
  const active = phase === "live" || phase === "paused";
  const tip = live
    ? hud.title
    : phase === "paused"
      ? "Paused"
      : phase === "save"
        ? run.current.success
          ? task.win
          : "Saving…"
        : phase === "offline"
          ? "Check your connection"
          : phase === "retry"
            ? level === 2 && hud.timer <= 0
              ? "Time’s up!"
              : "Try again"
            : task.task;
  return (
    <section className={"panel arena " + hud.sound}>
      <div className="arenaHead">
        <div className="arenaTitle">
          <Icon />
          <span>Level {level + 1} of 3</span>
        </div>
        {active && (
          <button className="pauseBtn" onClick={live ? pause : start}>
            {live ? <Pause /> : <Play />}
            {live ? "Pause" : "Play"}
          </button>
        )}
        {!active && (
          <div className="pace" aria-label="Game speed">
            {["Slow", "Fast"].map((v, i) => (
              <button
                key={v}
                disabled={busy}
                aria-pressed={slow === (i === 0)}
                onClick={() => setSlow(i === 0)}
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="playfield">
        <canvas
          width={1536}
          height={700}
          ref={canvas}
          aria-label={task.task + ". " + task.text}
          role="img"
        />
        <div className="arcStats">
          <div className="arcLife" aria-label={3 - hud.misses + " tries left"}>
            {[0, 1, 2].map((i) => (
              <Heart key={i} className={i < 3 - hud.misses ? "full" : ""} />
            ))}
          </div>
          <div className="arcMeter">
            <div style={{ width: hud.progress + "%" }} />
          </div>
          <b>
            {level === 0
              ? Math.floor(hud.progress) + "%"
              : level === 1
                ? hud.hits + "/3 hits"
                : Math.ceil(hud.timer / HZ / (slow ? slowRate : 1)) + "s"}
          </b>
        </div>
        {phase === "ready" && <span className="you">You</span>}
        {phase === "paused" && (
          <div className="pauseShade">
            <Pause />
          </div>
        )}
      </div>
      <div className="arenaBody">
        <div
          className={"gamePrompt " + (live && hud.active !== -1 ? "cue" : "")}
          role="status"
        >
          {tip}
        </div>
        {active ? (
          <div className="controls">
            {actions[level].map((title, i) => {
              const Glyph = icons[level][i];
              return (
                <button
                  key={title}
                  disabled={!live}
                  className={
                    (i === hud.active ? "glowBtn " : "") +
                    (level === 2 && i === 1 && !hud.ready ? "charging" : "")
                  }
                  onPointerDown={(e) => {
                    if (e.button === 0) {
                      e.preventDefault();
                      press(i);
                    }
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) press(i);
                  }}
                  aria-label={title}
                >
                  <Glyph />
                  {title}
                  <kbd>{i ? "D" : "A"}</kbd>
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <p>
              {phase === "retry"
                ? feedback[level]
                : phase === "offline"
                  ? "Tap to save your game."
                  : phase === "save"
                    ? ""
                    : task.text}
            </p>
            {phase === "retry" && g.private.hit && (
              <p className="warn">{g.private.hit}</p>
            )}
            <Action
              className="primary"
              disabled={busy || phase === "save"}
              onClick={phase === "offline" ? save : start}
            >
              {phase === "save" ? (
                "Saving…"
              ) : phase === "retry" ? (
                <>
                  <RotateCcw />
                  Try again
                </>
              ) : phase === "offline" ? (
                "Save again"
              ) : (
                <>
                  <Play />
                  {starts[level]}
                </>
              )}
            </Action>
          </>
        )}
        {phase === "paused" && (
          <Action className="primary" onClick={start}>
            <Play />
            Keep playing
          </Action>
        )}
        {live ? (
          <p className="arcHint">
            {level === 1
              ? "Block first. Then hit."
              : level === 0
                ? "Jump over boxes. Slide under bats."
                : "Jump over boxes. Dash to go faster."}
          </p>
        ) : (
          <button
            className="textbtn"
            disabled={busy || phase === "save"}
            onClick={back}
          >
            <Map />
            Back to map
          </button>
        )}
      </div>
    </section>
  );
}
