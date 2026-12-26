"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  LogOut,
  BookOpen,
  MessageCircle,
  Users,
  ScrollText,
  CircleHelp,
  LockKeyhole,
} from "lucide-react";
import { type View, type Session } from "../lib/lore";
import {
  Menu,
  Modal,
  Soundbar,
  Setup,
  Rules,
  RoleGuide,
  Relatives,
  RoleSelector,
  Action,
  type Mode,
  type Help,
  type Send,
} from "./common";
import { Chat, Lobby, Secret, Village, Council, Ending } from "./family";
import { Task, Notebook } from "./tasks";
import { History, Gather, Threshold } from "./extras";

const titles = {
  guide: "Role guide",
  rules: "How to play",
  leave: "Leave the game?",
  roles: "Choose a role",
  family: "Your family",
  journal: "Your clues",
  chat: "Family chat",
  remove: "Remove player?",
  secret: "Your secret",
  rematch: "Play again",
  herb: "Purple flower",
  book: "Village stories",
  newclue: "New clue",
};
const keyName = "nightfall-room-v1";
function cacheSet(key: string, value: unknown) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {}
}
function cacheGet(key: string) {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}
function progress(): (string | null)[] {
  try {
    return JSON.parse(localStorage.getItem("nightfall-histories") ?? "[]");
  } catch {
    return [];
  }
}
function RoleDialog({
  g,
  reset,
  send,
  close,
  busy,
}: {
  g: View;
  reset: boolean;
  send: Send;
  close: () => void;
  busy: boolean;
}) {
  const [role, set] = useState(reset ? -1 : g.private.role);
  return (
    <>
      <RoleSelector value={role} set={set} />
      <Action
        className="primary"
        disabled={busy}
        onClick={async () => {
          if (await send(reset ? "reset" : "role", { role })) close();
        }}
      >
        {reset ? "Begin again" : "Save role"}
      </Action>
    </>
  );
}
export default function Game() {
  const [mode, setMode] = useState<Mode>("home");
  const [help, setHelp] = useState<Help>(null);
  const [game, setGame] = useState<View | null>(null);
  const [scene, setScene] = useState<"intro" | "village" | "task" | "door">(
    "intro",
  );
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [unread, setUnread] = useState(0);
  const [code, setCode] = useState("");
  const [person, setPerson] = useState("");
  const [plant, setPlant] = useState(0);
  const [pages, setPages] = useState<(string | null)[]>([]);
  const [offline, setOffline] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const session = useRef<Session | null>(null);
  const last = useRef<View | null>(null);
  const locked = useRef(false);
  const seen = useRef(0);
  const opening = useRef(false);
  const notify = useCallback((s: string) => {
    setToast(s);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 3600);
  }, []);
  const clear = useCallback(() => {
    cacheSet(keyName, null);
    session.current = null;
    last.current = null;
    setGame(null);
    setMode("home");
    setHelp(null);
    setScene("intro");
    setOffline(false);
    setCode("");
    window.history.replaceState(null, "", location.pathname);
  }, []);
  const receive = useCallback((g: View) => {
    const prev = last.current;
    if (prev && prev.code === g.code && prev.version >= g.version) return;
    if (
      !prev ||
      prev.round !== g.round ||
      (g.phase === "lobby" && prev.phase !== "lobby")
    ) {
      const entered = cacheGet("nightfall-entered") === g.me + "-" + g.round;
      setScene(entered || g.private.level > 0 ? "village" : "intro");
      setHelp(null);
      seen.current = 0;
    }
    if (prev?.phase !== g.phase) window.scrollTo(0, 0);
    if (g.phase === "end") setHelp(null);
    const gathered = progress();
    g.pages.forEach((t, i) => {
      if (t) gathered[i] = t;
    });
    if (gathered.length) {
      setPages(gathered);
      try {
        localStorage.setItem("nightfall-histories", JSON.stringify(gathered));
      } catch {}
    }
    last.current = g;
    setGame(g);
    setUnread(
      g.messages.filter((m) => m.n > seen.current && m.id !== g.me).length,
    );
  }, []);
  const send: Send = useCallback(
    async (action: string, data: Record<string, unknown> = {}) => {
      const sync = action === "sync";
      if (!sync && locked.current) return null;
      if (!sync) {
        locked.current = true;
        setBusy(true);
      }
      const curr = session.current;
      const prev = last.current;
      try {
        const resp = await fetch("/api/game", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...curr,
            action,
            version: prev?.version,
            round: prev?.round,
            level: prev?.private.level,
            ...data,
          }),
          signal: AbortSignal.timeout(12500),
        });
        const info = (await resp.json()) as {
          game: View;
          key?: string;
          error?: string;
          same?: boolean;
          left?: boolean;
        };
        if (curr !== session.current) return null;
        setOffline(false);
        if (!resp.ok) {
          if ((resp.status === 401 || resp.status === 404) && curr) clear();
          if (!sync || resp.status !== 503)
            notify(info.error ?? "That move could not be saved.");
          if (sync && resp.status === 503) setOffline(true);
          return null;
        }
        if (info.left) {
          clear();
          return null;
        }
        if (info.same) return prev;
        if (info.key) {
          session.current = { code: info.game.code, key: info.key };
          cacheSet(keyName, session.current);
          window.history.replaceState(null, "", location.pathname);
        }
        receive(info.game);
        return info.game;
      } catch {
        if (sync) {
          setOffline(true);
        } else
          notify(
            "Couldn’t reach the village. Check your connection and try again.",
          );
        return null;
      } finally {
        if (!sync) {
          locked.current = false;
          setBusy(false);
        }
      }
    },
    [clear, notify, receive],
  );
  useEffect(() => {
    if (!opening.current) {
      opening.current = true;
      setPages(progress());
      const invite = new URLSearchParams(location.search)
        .get("room")
        ?.slice(0, 6)
        .toUpperCase();
      const old = cacheGet(keyName);
      if (old && (!invite || old.code === invite)) {
        session.current = old;
        send("sync");
      } else if (invite) {
        setCode(invite);
        setMode("join");
      }
    }
    let polling = false;
    async function tick() {
      if (
        document.hidden ||
        !session.current ||
        locked.current ||
        polling ||
        last.current?.solo
      )
        return;
      polling = true;
      await send("sync");
      polling = false;
    }
    const id = setInterval(tick, 2300);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [send]);
  useEffect(() => {
    if (help === "chat" && game) {
      seen.current = game.messages.at(-1)?.n ?? 0;
      setUnread(0);
    }
  }, [help, game]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [scene, mode]);
  const g = game;
  const s = g?.private;
  const inGame = g && g.phase !== "lobby";
  const args = g ? { g, open: setHelp, send, busy } : null;
  function remove(id: string) {
    setPerson(id);
    setHelp("remove");
  }
  const leave = async () => {
    await send("leave");
    if (last.current) clear();
  };
  const close = () => setHelp(null);
  const reveal = () => {
    setScene("village");
    cacheSet("nightfall-entered", g!.me + "-" + g!.round);
  };
  const go = () => {
    if (s!.level === 2 && [0, 6].includes(s!.role) && !s!.invited)
      setScene("door");
    else setScene("task");
  };
  const share = async (text: string) => {
    if (await send("chat", { text })) setHelp("chat");
  };
  const home = !g && mode === "home";
  return (
    <div
      className={
        "world " +
        (g?.phase === "play" && scene === "task" && !s?.solved
          ? "inAction "
          : "") +
        (home ? "mainMenu" : g ? "room" : "preGame")
      }
    >
      <div className="scenery" aria-hidden="true" />
      <div className="shade" aria-hidden="true" />
      <div className="sparks" aria-hidden="true">
        {Array.from({ length: 23 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              bottom: ((i * 73) % 66) + "%",
              animationDelay: -((i * 3.4) % 14) + "s",
              animationDuration: 9 + (i % 7) + "s",
            }}
          />
        ))}
      </div>
      <Soundbar
        notify={notify}
        track={
          g?.phase === "end"
            ? "dawn"
            : g?.phase === "council"
              ? "council"
              : scene === "door"
                ? "manor"
                : scene === "task" && s
                  ? (["chapel", "apothecary", "manor"][s.level] ?? "village")
                  : "village"
        }
      />
      {!g ? (
        home ? (
          <Menu mode={setMode} open={setHelp} />
        ) : (
          <Setup
            mode={mode}
            back={() => {
              clear();
            }}
            code={code}
            send={send}
            busy={busy}
          />
        )
      ) : null}
      {g && s && args && (
        <>
          <header className="top">
            <button
              className="round"
              aria-label="Leave game"
              title="Leave game"
              onClick={() => setHelp("leave")}
            >
              <LogOut />
            </button>
            <button
              className="round"
              aria-label="How to play"
              title="How to play"
              onClick={() => setHelp("rules")}
            >
              <CircleHelp />
            </button>
          </header>
          <main className={"stage playing " + (inGame ? "withDock" : "")}>
            {g.phase === "lobby" ? (
              <Lobby {...args} remove={remove} notify={notify} />
            ) : g.phase === "end" ? (
              <Ending {...args} home={leave} />
            ) : g.phase === "council" ? (
              <Council {...args} />
            ) : scene === "intro" ? (
              <section className="panel intro">
                <Secret g={g} enter={reveal} />
              </section>
            ) : scene === "task" && s.level < 3 ? (
              <Task
                key={g.round + "-" + s.level}
                paused={!!help}
                g={g}
                send={send}
                busy={busy}
                back={() => setScene("village")}
                finish={() => {
                  setScene("village");
                  setHelp("newclue");
                }}
              />
            ) : scene === "door" ? (
              <Threshold
                g={g}
                busy={busy}
                send={send}
                enter={() => setScene("task")}
              />
            ) : (
              <Village
                g={g}
                go={go}
                open={setHelp}
                plant={(n) => {
                  setPlant(n);
                  setHelp("herb");
                }}
              />
            )}
          </main>
          {inGame && (
            <nav className="dock">
              <button onClick={() => setHelp("family")}>
                <Users />
                Family
              </button>
              <button onClick={() => setHelp("journal")}>
                <ScrollText />
                Clues
              </button>
              <button onClick={() => setHelp("book")}>
                <BookOpen />
                Stories
              </button>
              {!g.solo && g.phase !== "end" && (
                <button onClick={() => setHelp("chat")}>
                  <MessageCircle />
                  Chat{unread > 0 && <i>{unread}</i>}
                </button>
              )}
              <button onClick={() => setHelp("secret")}>
                <LockKeyhole />
                My role
              </button>
            </nav>
          )}
        </>
      )}
      {help && (
        <Modal key={help} title={titles[help]} close={close}>
          {(toast || offline) && (
            <div className="alert" role="status">
              {toast || "Reconnecting…"}
            </div>
          )}
          {help === "guide" && (
            <>
              <button
                className="textbtn bookLink"
                onClick={() => setHelp("book")}
              >
                <BookOpen /> Village stories · {pages.filter(Boolean).length}
                /8
              </button>
              <RoleGuide />
            </>
          )}
          {help === "rules" && <Rules />}
          {help === "book" && <History pages={pages} />}
          {g && s && (
            <>
              {help === "secret" && <Secret g={g} />}
              {help === "herb" && (
                <Gather
                  g={g}
                  busy={busy}
                  collect={async () => {
                    const res = await send("herb", { plant });
                    if (res) {
                      close();
                      notify(
                        res.private.herbs.length === 3
                          ? "New flower story!"
                          : "You got a flower!",
                      );
                    }
                  }}
                />
              )}
              {help === "newclue" && (
                <>
                  <Notebook g={g} latest share={share} />
                  <button
                    className="textbtn bookLink"
                    onClick={() => setHelp("book")}
                  >
                    <BookOpen /> Read stories
                  </button>
                  <Action className="primary" onClick={close}>
                    {s.level === 3
                      ? g.phase === "council"
                        ? "Family vote"
                        : "Meet your family"
                      : "Back to map"}
                  </Action>
                </>
              )}
              {help === "journal" && <Notebook g={g} share={share} />}
              {help === "chat" && <Chat g={g} send={send} busy={busy} />}
              {help === "family" && (
                <>
                  <p className="gold">
                    The {g.family} family{!g.solo ? " · " + g.code : ""}
                  </p>
                  <Relatives
                    g={g}
                    remove={
                      g.host === g.me && g.phase !== "end" ? remove : undefined
                    }
                  />
                </>
              )}
              {(help === "roles" || help === "rematch") && (
                <RoleDialog
                  g={g}
                  reset={help === "rematch"}
                  send={send}
                  close={close}
                  busy={busy}
                />
              )}
              {help === "remove" && (
                <>
                  <p>
                    Remove {g.people.find((x) => x.id === person)?.name} from
                    the room?{" "}
                    {g.phase !== "lobby" && "The game will play for them."}
                  </p>
                  <Action
                    disabled={busy}
                    className="primary"
                    onClick={async () => {
                      if (await send("remove", { target: person })) close();
                    }}
                  >
                    Remove player
                  </Action>
                </>
              )}
              {help === "leave" && (
                <>
                  <p>
                    {g.solo
                      ? "This ends your current game."
                      : g.phase === "lobby"
                        ? "You can rejoin while the room is open."
                        : "You won’t be able to rejoin this round."}{" "}
                    Your stories stay on this device.
                  </p>
                  <Action className="primary" disabled={busy} onClick={leave}>
                    Leave game
                  </Action>
                  <button className="textbtn" onClick={close}>
                    Stay here
                  </button>
                </>
              )}
            </>
          )}
        </Modal>
      )}
      {!help && (toast || offline) && (
        <div role="status" className="toast">
          {toast || "Reconnecting to your family…"}
        </div>
      )}
    </div>
  );
}
