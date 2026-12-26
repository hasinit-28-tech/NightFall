"use client";
import { useEffect, useRef, useState } from "react";
import {
  Crown,
  Copy,
  Share2,
  Shuffle,
  LockKeyhole,
  Check,
  MessageCircle,
  SendHorizontal,
  MapPin,
  ShieldCheck,
  KeyRound,
  Sunrise,
  Moon,
  Eye,
  EyeOff,
} from "lucide-react";
import { roles, levels, type View } from "../lib/lore";
import {
  Action,
  Life,
  Portrait,
  Relatives,
  type Open,
  type Send,
} from "./common";
import { Vervain } from "./extras";
type FamilyProps = { g: View; open: Open; send: Send; busy: boolean };
export function Lobby({
  g,
  open,
  send,
  busy,
  remove,
  notify,
}: {
  remove: (id: string) => void;
  notify: (s: string) => void;
} & FamilyProps) {
  const host = g.me === g.host;
  const role = g.private.role;
  async function share(link: boolean) {
    const url = location.origin + "/?room=" + g.code;
    if (link && navigator.share) {
      try {
        await navigator.share({
          title: "Nightfall",
          text: "Join the " + g.family + " family in Nightfall. Room " + g.code,
          url,
        });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link ? url : g.code);
      notify(link ? "Invite link copied" : "Room code copied");
    } catch {
      window.prompt(
        link ? "Copy your invite link" : "Copy the code",
        link ? url : g.code,
      );
    }
  }
  return (
    <section className="panel lobby">
      <div className="eyebrow">Your room</div>
      <h2>The {g.family} family</h2>
      <div className="roomCode">
        <small>Room code</small>
        <button title="Copy room code" onClick={() => share(false)}>
          {g.code}
          <Copy />
        </button>
        <button className="textbtn" onClick={() => share(true)}>
          <Share2 /> Invite friends
        </button>
      </div>
      <div className="lineTitle">
        <h4>Family · {g.people.length}/8</h4>
        <button className="textbtn" onClick={() => open("roles")}>
          <Shuffle />
          {roles[role]?.name ?? "Random"}
        </button>
      </div>
      <Relatives g={g} remove={host ? remove : undefined} />
      <p className="muted">
        {g.people.length < 2
          ? "Send the code to a friend to begin."
          : g.people.length < 5
            ? "The game will add players."
            : "The family is ready."}
      </p>
      {host ? (
        <Action
          className="primary"
          disabled={busy || g.people.length < 2}
          onClick={() => send("start")}
        >
          <Crown />
          Start game
        </Action>
      ) : (
        <p className="gold">Waiting for the host to start…</p>
      )}
    </section>
  );
}
export function Secret({ g, enter }: { g: View; enter?: () => void }) {
  const s = g.private;
  const me = g.people.find((p) => p.id === g.me)!;
  return (
    <div className="reveal">
      <div className="eyebrow">
        <LockKeyhole /> Your secret
      </div>
      <Portrait role={s.role} />
      <h2>{roles[s.role].name}</h2>
      <div className="identity">
        {me.name} {g.family} · {me.tie}
      </div>
      <h3 className={s.traitor ? "red" : "gold"}>
        {s.traitor ? "You opened the gate!" : "Who opened the gate?"}
      </h3>
      <p>
        {s.traitor
          ? "You let the monsters in. Act like you’re helping. Don’t get caught!"
          : "Someone let a vampire in. Get 3 clues. Find out who did it."}
      </p>
      <div className="gift">
        <b>{roles[s.role].reward}</b>
        <p>{roles[s.role].detail}</p>
      </div>
      {enter && (
        <Action className="primary" onClick={enter}>
          See map
        </Action>
      )}
    </div>
  );
}
export function Village({
  g,
  go,
  open,
  plant,
}: {
  plant: (id: number) => void;
  g: View;
  go: () => void;
  open: Open;
}) {
  const i = g.private.level;
  const place = levels[i];
  const me = g.people.find((p) => p.id === g.me)!;
  const ready = g.people.filter((p) => !p.bot && p.level === 3);
  return (
    <section className="village panel">
      <div className="mapHead">
        <div className="eyebrow">The {g.family} family</div>
        <h2>Blackthorn Village</h2>
        <div className="vitals">
          <button className="textbtn" onClick={() => open("secret")}>
            <LockKeyhole />
            My role
          </button>
          <i />
          <Life player={me} />
          <i />
          {i}/3 games
        </div>
      </div>
      <div className="map">
        {levels.map((l, n) => (
          <button
            className={"pin pin" + n + (n === i ? " active" : "")}
            key={n}
            disabled={n !== i}
            onClick={go}
            aria-label={l.name}
          >
            <span>
              {n < i ? <Check /> : n > i ? <LockKeyhole /> : <MapPin />}
            </span>
            <b>{l.name}</b>
          </button>
        ))}
        {[0, 1, 2].map((n) =>
          g.private.herbs.includes(n) || i === 3 ? null : (
            <button
              key={n}
              className={"herb herb" + n}
              aria-label={"Gather roadside vervain " + (n + 1)}
              title="Roadside vervain"
              onClick={() => plant(n)}
            >
              <Vervain />
            </button>
          ),
        )}
      </div>
      {i !== 3 && (
        <div className="road">
          <Vervain /> Flowers · {g.private.herbs.length}/3 found ·{" "}
          {g.private.herbs.length - g.private.spent} left
        </div>
      )}
      <div className="mapFoot">
        {place ? (
          <>
            <div>
              <div className="eyebrow">
                Level {i + 1} · {place.name}
              </div>
              <h3>{g.private.solved ? "You won!" : place.task}</h3>
            </div>
            <Action className="primary" onClick={go}>
              {g.private.solved ? "Get prize" : ["Run", "Fight", "Chase"][i]}
            </Action>
          </>
        ) : (
          <>
            <div>
              <div className="eyebrow">Waiting for family</div>
              <p>
                {ready.length} of {g.people.filter((p) => !p.bot).length}{" "}
                players ready for the vote.
              </p>
            </div>
            <Action onClick={() => open("chat")}>
              <MessageCircle />
              Family chat
            </Action>
          </>
        )}
      </div>
    </section>
  );
}
export function Chat({
  g,
  send,
  busy,
}: {
  g: View;
  send: Send;
  busy: boolean;
}) {
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [g.messages.at(-1)?.n]);
  return (
    <div className="chat">
      <p className="muted">Everyone here can see this chat.</p>
      <div className="talk" ref={box}>
        {g.messages.length === 0 && (
          <p className="muted">Share a clue or say hi.</p>
        )}
        <Messages g={g} />
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (text.trim() && (await send("chat", { text }))) setText("");
        }}
      >
        <input
          placeholder="Message family…"
          aria-label="Message family"
          maxLength={200}
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          className="round"
          disabled={busy || !text.trim()}
          aria-label="Send message"
        >
          <SendHorizontal />
        </button>
      </form>
    </div>
  );
}
function Messages({ g }: { g: View }) {
  return (
    <>
      {g.messages.map((m) => {
        const p = g.people.find((x) => x.id === m.id);
        return (
          <p className="msg" key={m.n}>
            <b>
              {p?.name ?? "Relative"}
              {m.id === g.me ? " · You" : p?.bot ? " · Bot" : ""}
            </b>
            {m.text}
          </p>
        );
      })}
    </>
  );
}
export function Council({ g, open, send, busy }: FamilyProps) {
  const [vote, setVote] = useState("");
  const s = g.private;
  const voters = g.people.filter((p) => !p.bot);
  return (
    <section className="panel council">
      <div className="eyebrow">Last step</div>
      <h2>Who did it?</h2>
      {s.vote ? (
        <>
          <p className="gold">You voted.</p>
          <p>
            {voters.filter((x) => x.voted).length} of {voters.length} votes
            received. Waiting for your family.
          </p>
        </>
      ) : (
        <>
          <p>
            {s.traitor
              ? "You did it. Vote for someone else."
              : g.solo
                ? "Look for a name on both lists. Skip the name in the first clue."
                : "Who is on both lists? Ask your family. One player can lie."}
          </p>
        </>
      )}
      <details open={g.solo}>
        <summary>Your {s.traitor ? "fake clues" : "clues"}</summary>
        {s.notes.map((t) => (
          <p className="lead" key={t}>
            {t}
          </p>
        ))}
      </details>
      {g.solo ? (
        <details>
          <summary>What they said</summary>
          <p className="muted">One of them is lying.</p>
          <Messages g={g} />
        </details>
      ) : (
        <button className="textbtn" onClick={() => open("chat")}>
          <MessageCircle />
          Chat with family
        </button>
      )}
      {!s.vote ? (
        <>
          <Relatives g={g} choose={setVote} value={vote} votes />
          <Action
            className="primary"
            disabled={busy || !vote}
            onClick={() => send("vote", { target: vote })}
          >
            Vote
          </Action>
          <p className="caption">
            {g.solo
              ? "You get the only vote."
              : "A tie lets the guilty player go free."}
          </p>
        </>
      ) : (
        <Relatives g={g} />
      )}
    </section>
  );
}
export function Ending({
  g,
  open,
  send,
  busy,
  home,
}: FamilyProps & { home: () => void }) {
  const villain = g.people.find((p) => p.id === g.villain)!;
  const success = g.private.traitor ? !g.win : g.win;
  const count = g.people.filter((p) => p.vote === villain.id).length;
  return (
    <section className="panel ending">
      <div className="eyebrow">Blackthorn · Sunrise</div>
      {g.win ? <Sunrise /> : <Moon />}
      <h2>
        {g.private.traitor
          ? success
            ? "You got away"
            : "Your family caught you"
          : g.win
            ? "You saved the village"
            : "They got away"}
      </h2>
      <p>
        <strong>
          {villain.name} {g.family}
        </strong>{" "}
        opened the gate.{" "}
        {g.win ? "The sun is up. Your family is safe." : "They got away."}
      </p>
      <p className="muted">
        {count} of {g.people.filter((p) => p.vote).length} votes went to{" "}
        {villain.name}.
      </p>
      {g.win && g.people.every((p) => p.hp >= 3) && (
        <div className="gold perfect">
          <ShieldCheck /> Everyone is safe!
        </div>
      )}
      <Relatives g={g} />
      <details>
        <summary>See the votes</summary>
        {g.people
          .filter((p) => p.vote)
          .map((p) => (
            <p className="lead" key={p.id}>
              {p.name} voted for {g.people.find((v) => v.id === p.vote)?.name}.
            </p>
          ))}
      </details>
      {g.host === g.me ? (
        <Action
          className="primary"
          disabled={busy}
          onClick={() => (g.solo ? open("rematch") : send("reset"))}
        >
          {g.solo ? "Play again" : "Reopen room"}
        </Action>
      ) : (
        <p className="muted">The host can reopen the room to play again.</p>
      )}
      <button className="textbtn" onClick={home}>
        Main menu
      </button>
    </section>
  );
}
