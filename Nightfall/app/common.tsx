"use client";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ButtonHTMLAttributes,
} from "react";
import {
  VolumeX,
  Volume2,
  Maximize,
  Minimize,
  Users,
  KeyRound,
  UserRound,
  BookOpen,
  VenetianMask,
  Shuffle,
  X,
  Check,
  ChevronDown,
  Heart,
  ShieldCheck,
  ScrollText,
  MapPinned,
  Vote,
} from "lucide-react";
import { roles, ties, type View, type PublicPlayer } from "../lib/lore";

export function Portrait({ role }: { role: number }) {
  return role > 5 ? (
    <span className={"portrait manorFace p" + role} />
  ) : role < 0 ? (
    <span className="portrait random">
      <Shuffle />
    </span>
  ) : (
    <span
      className="portrait"
      style={{
        backgroundPosition:
          (role % 3) * 50 + "% " + Math.floor(role / 3) * 100 + "%",
      }}
    />
  );
}
export function Action({
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={"action " + className} {...props}>
      <i aria-hidden="true" />
      {children}
      <i aria-hidden="true" />
    </button>
  );
}
export function Sigil() {
  return (
    <svg aria-hidden="true" className="sigil" viewBox="0 0 430 84" fill="none">
      <defs>
        <linearGradient
          id="metal"
          x1="0"
          y1="0"
          x2="0"
          y2="1"
          gradientUnits="objectBoundingBox"
        >
          <stop stopColor="#fff3c5" />
          <stop offset=".48" stopColor="#dcb579" />
          <stop offset="1" stopColor="#966134" />
        </linearGradient>
        <linearGradient id="ruby">
          <stop stopColor="#5f0010" />
          <stop offset=".55" stopColor="#fa3145" />
          <stop offset="1" stopColor="#680113" />
        </linearGradient>
        <g
          id="wing"
          stroke="url(#metal)"
          strokeLinejoin="round"
          strokeWidth="1.45"
        >
          <path
            d="M215 48C207 47 203 39 201 31C196 34 195 39 195 42C182 39 164 16 128 19C141 23 151 32 152 43C163 39 176 44 177 55C189 51 200 58 203 65L215 80"
            fill="#0a0d14"
          />
          <path
            d="M141 22Q166 25 195 47Q175 37 158 41Q154 29 141 22ZM170 36Q192 44 201 55Q188 49 180 52Q179 43 170 36"
            fill="url(#metal)"
            stroke="none"
          />
          <path
            d="M160 36Q169 36 175 38M191 47L182 45L185 49M193 51Q205 53 215 75M202 38Q206 51 215 56"
            strokeWidth="1"
          />
          <path
            d="M141 48H50M38 48H9M100 52L133 52L139 55L145 52L154 52M43 44L47 48L43 52L39 48Z"
            strokeWidth=".8"
          />
          <path d="M222 26L215 8L208 26L215 44Z" strokeWidth="1" />
          <path
            d="M159 14l1.5-5 1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5zM134 47l6-2 7 3-7 3zM185 16l1-3 1 3 3 1-3 1-1 3-1-3-3-1z"
            stroke="none"
            fill="url(#metal)"
          />
        </g>
      </defs>
      <use href="#wing" />
      <use href="#wing" transform="translate(430 0) scale(-1 1)" />
      <path d="M215 22L217 27L215 35L213 27Z" fill="#eac48f" />
      <path
        d="M215 40C209 50 205 52 207 59Q215 72 223 59C225 52 221 50 215 40Z"
        fill="url(#ruby)"
        stroke="#e4be83"
      />
      <path d="M215 46L210 55L211 58" stroke="#ff9484" />
    </svg>
  );
}
export function Soundbar({
  notify,
  track,
}: {
  notify: (s: string) => void;
  track: string;
}) {
  const player = useRef<HTMLAudioElement>(null);
  const ambience = useRef<HTMLAudioElement>(null);
  const enabled = useRef(false);
  const manuallySet = useRef(false);

  const [sound, setSound] = useState(false);
  const [full, setFull] = useState(false);
  const [canFull, setCanFull] = useState(false);
  useEffect(() => {
    setCanFull(!!document.fullscreenEnabled);
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  function play() {
    const a = player.current!,
      bg = ambience.current!;
    enabled.current = true;
    a.volume = 0.65;
    bg.volume = 0.17;
    if (track === "village") bg.play().catch(() => {});
    a.play()
      .then(() => {
        if (enabled.current) setSound(true);
      })
      .catch((e) => {
        if (e?.name === "AbortError" || !enabled.current) return;
        enabled.current = false;
        setSound(false);
        bg.pause();
        if (manuallySet.current)
          notify("Tap the sound button again to enable music.");
      });
  }
  useEffect(() => {
    const begin = () => {
      if (!manuallySet.current && !enabled.current) play();
    };
    document.addEventListener("click", begin, { once: true });
    return () => document.removeEventListener("click", begin);
  }, []);
  useEffect(() => {
    const a = player.current!;
    a.src = "/" + track + ".mp3";
    if (track !== "village") ambience.current?.pause();
    if (enabled.current) play();
  }, [track]);
  const title = sound ? "Mute music" : "Play music";
  return (
    <div className="sound">
      <audio loop preload="none" ref={player} />
      <audio loop preload="none" ref={ambience} src="/lake.mp3" />
      <button
        className="round"
        title={title}
        aria-label={title}
        onClick={() => {
          manuallySet.current = true;
          if (enabled.current) {
            enabled.current = false;
            player.current?.pause();
            ambience.current?.pause();
            setSound(false);
          } else play();
        }}
      >
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      {canFull && (
        <button
          className="round expand"
          aria-label="Toggle full screen"
          title="Toggle full screen"
          onClick={async () => {
            try {
              if (full) await document.exitFullscreen();
              else await document.documentElement.requestFullscreen();
            } catch {
              notify("Full screen is unavailable here.");
            }
          }}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      )}
    </div>
  );
}
export type Mode = "home" | "join" | "create" | "solo";
export type Help =
  | "guide"
  | "rules"
  | "leave"
  | "roles"
  | "family"
  | "journal"
  | "chat"
  | "remove"
  | "secret"
  | "rematch"
  | "herb"
  | "book"
  | "newclue"
  | null;
export type Send = (
  action: string,
  data?: Record<string, unknown>,
) => Promise<View | null>;
export type Open = (h: Help) => void;
export function Menu({ mode, open }: { mode: (s: Mode) => void; open: Open }) {
  return (
    <main className="home">
      <section className="menu">
        <Sigil />
        <h1 className="wordmark" aria-label="Nightfall">
          <span>N</span>IGHTFAL<span>L</span>
        </h1>
        <p className="tagline">Run. Fight. Catch the thief.</p>
        <nav className="choices">
          <Action className="primary" onClick={() => mode("create")}>
            <Users />
            Make a room
          </Action>
          <Action onClick={() => mode("join")}>
            <KeyRound />
            Join a room
          </Action>
          <Action onClick={() => mode("solo")}>
            <UserRound />
            Play alone
          </Action>
        </nav>
        <div className="guides">
          <button onClick={() => open("rules")}>
            <BookOpen />
            How to play
          </button>
          <i />
          <button onClick={() => open("guide")}>
            <VenetianMask />
            Role guide
          </button>
        </div>
      </section>
    </main>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="panel modal"
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="interior">
        <button className="close" aria-label="Close" onClick={close}>
          <X />
        </button>
        <h2 id="modal-title">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
export function RoleSelector({
  value,
  set,
}: {
  value: number;
  set: (n: number) => void;
}) {
  return (
    <div className="picker">
      <div className="roleTitle">
        <label>Secret role</label>
        <span>{roles[value]?.name ?? "Random"}</span>
      </div>
      <div className="roleGrid">
        <button
          type="button"
          aria-pressed={value === -1}
          onClick={() => set(-1)}
        >
          <Portrait role={-1} />
          <span>Random</span>
          {value === -1 && <Check className="picked" />}
        </button>
        {roles.map((r, i) => (
          <button
            type="button"
            aria-pressed={value === i}
            key={r.name}
            onClick={() => set(i)}
          >
            <Portrait role={i} />
            <span>{r.name}</span>
            {value === i && <Check className="picked" />}
          </button>
        ))}
      </div>
      <p className="muted pickHint">
        {value === -1 ? "We’ll pick for you." : roles[value].detail}
      </p>
    </div>
  );
}
export function Setup({
  mode,
  back,
  code,
  send,
  busy,
}: {
  mode: Mode;
  back: () => void;
  code: string;
  send: Send;
  busy: boolean;
}) {
  const [name, setName] = useState("");
  const [family, setFamily] = useState("Ashford");
  const [room, setRoom] = useState(code);
  const [role, setRole] = useState(-1);
  const [tie, setTie] = useState(ties[0]);
  const solo = mode === "solo",
    join = mode === "join";
  const title = solo ? "Play alone" : join ? "Join a room" : "Make a room";
  return (
    <main className="stage">
      <form
        className="panel setup"
        onSubmit={(e) => {
          e.preventDefault();
          send(join ? "join" : "create", {
            name: name.trim() || (solo ? "Raven" : ""),
            family,
            role,
            tie,
            solo,
            code: room.trim().toUpperCase(),
          });
        }}
      >
        <button
          type="button"
          className="close"
          aria-label="Back to menu"
          onClick={back}
        >
          <X />
        </button>
        <div className="eyebrow">Blackthorn Village</div>
        <h2>{title}</h2>
        <div className="inputs">
          <label>
            Your name
            <input
              autoComplete="off"
              maxLength={18}
              required={!solo}
              placeholder={solo ? "Raven" : "Name"}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {join ? (
            <label>
              Room code
              <input
                aria-label="Room code"
                className="codeinput"
                autoComplete="off"
                maxLength={6}
                required
                minLength={6}
                placeholder="6 letters or digits"
                value={room}
                onChange={(e) =>
                  setRoom(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                  )
                }
              />
            </label>
          ) : (
            <label>
              Family name
              <input
                autoComplete="off"
                maxLength={18}
                required
                placeholder="Ashford"
                value={family}
                onChange={(e) => setFamily(e.target.value)}
              />
            </label>
          )}
        </div>
        <div className="relation">
          <label htmlFor="relation">Who are you?</label>
          <div>
            <select
              id="relation"
              value={tie}
              onChange={(e) => setTie(e.target.value)}
            >
              {ties.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <ChevronDown />
          </div>
        </div>
        <RoleSelector value={role} set={setRole} />
        <Action className="primary" disabled={busy} type="submit">
          {busy
            ? "Entering…"
            : solo
              ? "Start game"
              : join
                ? "Join a room"
                : "Make a room"}
        </Action>
        <p className="caption">
          {solo
            ? "You play with 4 game characters"
            : join
              ? "Only you see your role."
              : "2–8 players · Get a code for your friends"}
        </p>
      </form>
    </main>
  );
}
export function Rules() {
  return (
    <div className="rules">
      <p>Someone opened the gate. Who did it?</p>
      {[
        [Users, "Play", "Play alone or give your friends the room code."],
        [
          MapPinned,
          "Run, fight and chase",
          "Tap the gold button when it lights up. Pick Slow for more time.",
        ],
        [ScrollText, "Get clues", "Win a level. Use your prize to get a clue."],
        [
          Vote,
          "Vote",
          "Pick the person who opened the gate. If it was you, hide your secret!",
        ],
      ].map(([Icon, title, body]) => (
        <section key={String(title)}>
          <Icon />
          <div>
            <h3>{String(title)}</h3>
            <p>{String(body)}</p>
          </div>
        </section>
      ))}
      <p className="muted">
        Purple flowers stop vampire bites. A shield stops any bite.
      </p>
    </div>
  );
}
export function RoleGuide() {
  return (
    <div className="roleGuide">
      {roles.map((r, i) => (
        <div key={r.name}>
          <Portrait role={i} />
          <div>
            <h3>{r.name}</h3>
            <p>{r.detail}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
export function Life({ player }: { player: PublicPlayer }) {
  return (
    <span
      className="life"
      aria-label={player.hp + " hearts" + (player.ward ? ", protected" : "")}
    >
      <Heart fill="currentColor" />
      {player.hp}{" "}
      {player.ward && <ShieldCheck className="ward" aria-label="Protected" />}
    </span>
  );
}
export function Relatives({
  g,
  choose,
  value,
  remove,
  votes = false,
}: {
  g: View;
  choose?: (v: string) => void;
  value?: string;
  remove?: (v: string) => void;
  votes?: boolean;
}) {
  return (
    <div className="list">
      {g.people.map((p) => {
        const self = p.id === g.me,
          end = g.phase === "end",
          lobby = g.phase === "lobby";
        if (choose && self) return null;
        const body = (
          <>
            <span className="monogram">
              {end ? (
                <Portrait role={p.role!} />
              ) : (
                Array.from(p.name)[0].toUpperCase()
              )}
            </span>
            <div className="grow">
              <b>
                {p.name}
                {self ? " (you)" : ""}
              </b>
              <small>
                {end ? roles[p.role!].name : p.tie}
                {p.bot ? " · Bot" : p.id === g.host && !g.solo ? " · Host" : ""}
              </small>
            </div>
            {end ? (
              <span className={p.id === g.villain ? "red" : "gold"}>
                {p.id === g.villain ? "Guilty" : "Safe"}
              </span>
            ) : (
              !lobby &&
              !choose && (
                <span className="muted">
                  {p.voted
                    ? "Voted"
                    : p.level === 3
                      ? "Ready"
                      : "Level " + (p.level + 1)}
                </span>
              )
            )}
            {!lobby && !votes && !end && <Life player={p} />}
            {choose && (
              <span className="radio">{p.id === value && <Check />}</span>
            )}
            {!self && !p.bot && remove && (
              <button
                className="kick"
                title={"Remove " + p.name}
                aria-label={"Remove " + p.name}
                onClick={() => remove(p.id)}
              >
                <X />
              </button>
            )}
          </>
        );
        return choose ? (
          <button
            key={p.id}
            className="relative"
            aria-pressed={value === p.id}
            onClick={() => choose(p.id)}
          >
            {body}
          </button>
        ) : (
          <div className="relative" key={p.id}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
