"use client";
import { useState } from "react";
import {
  Eye,
  ShieldCheck,
  Sparkles,
  Droplet,
  Music2,
  PawPrint,
  BadgeCheck,
  LockKeyhole,
} from "lucide-react";
import { levels, roles, targeted, type View } from "../lib/lore";
import { Action, Relatives, type Send } from "./common";
import { Arena } from "./arena";
const prizes = [Droplet, Sparkles, PawPrint, ShieldCheck, Eye, Music2, Droplet];
type Props = {
  g: View;
  send: Send;
  busy: boolean;
  paused: boolean;
  back: () => void;
  finish: () => void;
};
export function Task({ g, send, busy, paused, back, finish }: Props) {
  const s = g.private,
    level = s.level;
  const role = roles[s.role],
    Prize = prizes[s.role];
  const [pick, setPick] = useState("");
  if (level === 3) return null;
  if (!s.solved)
    return <Arena g={g} back={back} busy={busy} send={send} paused={paused} />;
  return (
    <section className="panel task">
      <div className="eyebrow">Level {level + 1} done</div>
      <div className="prize">
        <div className="prizeMedal">
          <Prize />
        </div>
        <p className="gold">
          <BadgeCheck />
          {levels[level].win}
        </p>
        <h2>{role.reward}</h2>
        <p>{role.detail}</p>
        {targeted(s.role) && (
          <>
            <h4>Pick a family member</h4>
            <Relatives g={g} choose={setPick} value={pick} />
          </>
        )}
        <Action
          className="primary"
          disabled={busy || (targeted(s.role) && !pick)}
          onClick={async () => {
            const res = await send("claim", { target: pick });
            if (res) finish();
          }}
        >
          {role.action}
        </Action>
        <p className="caption">Use your prize to get a clue.</p>
      </div>
      <button className="textbtn" onClick={back} disabled={busy}>
        Back to map
      </button>
    </section>
  );
}
export function Notebook({
  g,
  latest = false,
  share,
}: {
  g: View;
  latest?: boolean;
  share?: (s: string) => void;
}) {
  const s = g.private;
  return (
    <div className="notebook">
      {s.traitor && (
        <p className="warn">
          You did it. Use these clues to trick your family.
        </p>
      )}
      {!s.notes.length && <p className="muted">Win a game to get a clue.</p>}
      {s.notes.map((n, i) =>
        latest && i !== s.notes.length - 1 ? null : (
          <article key={i}>
            <div className="eyebrow">{levels[i].name}</div>
            <p>{s.prizes[i]}</p>
            <div className="clue">
              <b>
                <LockKeyhole /> {s.traitor ? "Fake clue" : "Your clue"}
              </b>
              <p>{n}</p>
              {share && !g.solo && g.phase !== "end" && (
                <button className="textbtn" onClick={() => share(n)}>
                  Share clue
                </button>
              )}
            </div>
          </article>
        ),
      )}
    </div>
  );
}
