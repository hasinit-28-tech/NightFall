"use client";
import { BookOpen, LockKeyhole, KeyRound, Flower2 } from "lucide-react";
import { roles, levels, type View } from "../lib/lore";
import { Portrait, Action, type Send } from "./common";
export function History({ pages }: { pages: (string | null)[] }) {
  return (
    <div className="history">
      <p className="muted">
        {pages.filter(Boolean).length} of 8 stories unlocked
      </p>
      {[...roles.map((r) => r.name), "Vervain"].map((name, i) => {
        const entry = pages[i];
        const avatar =
          i === 7 ? (
            <span className="portrait plant">
              <Flower2 />
            </span>
          ) : (
            <Portrait role={i} />
          );
        const content = (
          <>
            {avatar}
            <span className="grow">
              <b>{name}</b>
              <small>
                {entry
                  ? "Read story"
                  : i === 7
                    ? "Pick 3 purple flowers"
                    : "Win level " + [1, 2, 2, 1, 3, 3, 3][i]}
              </small>
            </span>
            {entry ? <BookOpen /> : <LockKeyhole />}
          </>
        );
        return entry ? (
          <details key={i}>
            <summary>{content}</summary>
            <p>{entry}</p>
          </details>
        ) : (
          <div className="locked" key={i}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
export function Threshold({
  g,
  enter,
  send,
  busy,
}: {
  g: View;
  enter: () => void;
  send: Send;
  busy: boolean;
}) {
  const s = g.private;
  const me = g.people.find((p) => p.id === g.me)!;
  return (
    <section className="panel reveal threshold">
      <div className="eyebrow">
        <KeyRound />
        Big House
      </div>
      <Portrait role={7} />
      <h2>Lady Marlowe</h2>
      <div className="identity">She owns this house</div>
      {s.invited ? (
        <>
          <blockquote>
            “Come in, {me.name}! A vampire has the key. Catch him!”
          </blockquote>
          <Action className="primary" onClick={enter}>
            Go inside
          </Action>
        </>
      ) : (
        <>
          <p>Wait for her to say “Come in.”</p>
          <blockquote>“Who’s there?”</blockquote>
          <Action
            className="primary"
            disabled={busy}
            onClick={() => send("knock")}
          >
            Can I come in?
          </Action>
        </>
      )}
    </section>
  );
}
export function Vervain() {
  return (
    <svg viewBox="0 0 60 62" fill="none" aria-hidden="true">
      <path
        d="M30 58Q31 42 28 8M30 56Q21 44 15 23M31 56Q33 38 46 16"
        stroke="#a3c891"
        strokeWidth="2"
      />
      <path
        d="M30 57Q19 51 5 51Q21 42 30 57M31 54Q44 35 55 37Q53 48 31 54M30 54Q21 47 23 34Q30 35 30 54M31 59Q46 47 54 55Q47 58 31 59"
        fill="#80bc84"
      />
      {[
        [-16, 11, -16],
        [0, 0, -4],
        [18, 8, 17],
      ].map(([x, y, r], i) => (
        <g
          key={i}
          transform={"translate(" + x + " " + y + ") rotate(" + r + " 30 12)"}
        >
          {[0, 1, 2, 3, 4].map((n) => (
            <g
              key={n}
              transform={
                "translate(" + (n % 2 ? 26 : 30) + " " + (6 + n * 5) + ")"
              }
            >
              <circle r="4.1" fill="#a870e8" />
              <circle cx="-1" cy="-1" r="2.1" fill="#f6dbff" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
export function Gather({
  g,
  collect,
  busy,
}: {
  g: View;
  collect: () => void;
  busy: boolean;
}) {
  const vampire = [0, 6].includes(g.private.role);
  return (
    <div className="gather">
      <Vervain />
      <p>
        {vampire
          ? "Vervain can burn you. Use the tongs."
          : "This purple flower is called vervain."}
      </p>
      <p className="muted">One flower stops one vampire bite.</p>
      <Action disabled={busy} className="primary" onClick={collect}>
        {vampire ? "Use tongs" : "Pick flower"}
      </Action>
    </div>
  );
}
