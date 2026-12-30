"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Compass,
  Users,
  MessageCircle,
  Plus,
  MapPin,
  Search,
  X,
  Check,
  UserPlus,
  MoreHorizontal,
  Clock,
  Send,
  ArrowLeft,
  LockKeyhole,
  Music2,
  Gamepad2,
  Palette,
  BookOpen,
  Camera,
  Bike,
  CodeXml,
  Volleyball,
  Clapperboard,
  Layers,
  Copy,
  ShieldCheck,
  UserRound,
  Flag,
  Ban,
  Trash2,
  SlidersHorizontal,
  Pencil,
  MessagesSquare,
  Smile,
  ChevronDown,
  RotateCcw,
  LogOut,
  KeyRound,
  CheckCheck,
} from "lucide-react";
import Avatar from "./avatar";
import {
  sampleRoom,
  sampleMe,
  topics,
  profileError,
  messageError,
  reasons,
  type Profile,
  type Person,
  type Room,
  type Message,
} from "./model";

type Page = "Discover" | "Friends" | "Messages";
type Modal =
  | ""
  | "circle"
  | "create"
  | "join"
  | "profile"
  | "person"
  | "block"
  | "report"
  | "unfriend"
  | "leave"
  | "remove"
  | "reset";
type History = Record<string, Message[]>;
type Demo = { room: Room; logs: History };
const demoKey = "society-meet-demo-v1";
const start: Demo = {
  room: sampleRoom,
  logs: {
    e: [
      {
        id: 1,
        mine: false,
        body: "Hey! What have you been playing lately?",
        at: 0,
      },
    ],
  },
};
const icons = [
  Volleyball,
  Music2,
  Gamepad2,
  Palette,
  BookOpen,
  Camera,
  Bike,
  CodeXml,
  Volleyball,
  Clapperboard,
];
const sections = [
  ["Discover", Compass],
  ["Friends", Users],
  ["Messages", MessageCircle],
] as const;
const empty: Profile = { id: "", face: 0, name: "", bio: "", topics: [] };
const time = (at: number) =>
  at
    ? new Date(at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
function Topic({ name }: { name: string }) {
  const i = topics.findIndex((t) => t === name),
    Icon = icons[i] || Layers;
  return (
    <>
      <Icon size={17} className={"i" + i} />
      {name}
    </>
  );
}
function Tags({ list }: { list: string[] }) {
  return (
    <div className="tags">
      {list.map((t) => (
        <span key={t}>
          <Topic name={t} />
        </span>
      ))}
    </div>
  );
}
function Loading() {
  return (
    <div role="status" className="empty">
      <div className="spinner" />
      Opening your circle…
    </div>
  );
}
function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty">
      <Smile size={40} />
      <h3>{title}</h3>
      {children}
    </div>
  );
}
function Dialog({
  close,
  children,
}: {
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      aria-labelledby="dialog-title"
    >
      <div className="sheet">
        <button className="plain close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
async function api(data?: Record<string, unknown>) {
  const r = await fetch("/api/circle", {
    cache: "no-store",
    ...(data
      ? {
          method: "POST",
          headers: { "content-type": "application/json", "x-society-meet": "1" },
          body: JSON.stringify(data),
        }
      : {}),
  });
  if (!r.headers.get("content-type")?.includes("application/json"))
    throw Error("Connection interrupted. Reload to sign in again.");
  const v = (await r.json()) as {
    room: Room | null;
    messages: Message[];
    more: boolean;
    error?: string;
  };
  if (!r.ok) throw Error(v.error || "Please try again.");
  return v;
}
function demoUpdate(
  prev: Demo,
  action: string,
  target: string,
  body?: string,
): Demo {
  if (action === "reset") return start;
  const logs = { ...prev.logs };
  const people = prev.room.people.map((p) => {
    if (p.id !== target) return p;
    if (action === "send") {
      const msgs = logs[target] || [],
        at = Date.now();
      const replies = [
        "Sounds fun! Which hobbies do you enjoy the most?",
        "Nice! I like " + p.topics[0].toLowerCase() + ". What got you into it?",
        "Thanks for trying Society Meet! This is a sample reply.",
      ];
      const last = replies[msgs.filter((m) => m.mine).length % replies.length];
      logs[target] = [
        ...msgs,
        { body: body!, id: msgs.length + 1, mine: true, at },
        { body: last, id: msgs.length + 2, mine: false, at },
      ];
      return { ...p, last, time: at };
    }
    if (["unfriend", "block", "report"].includes(action)) delete logs[target];
    const status: Person["status"] =
      action === "request"
        ? "sent"
        : action === "accept"
          ? "friend"
          : ["block", "report"].includes(action)
            ? "blocked"
            : "new";
    return { ...p, status, last: "", time: 0 };
  });
  return { room: { ...prev.room, people }, logs };
}

export default function SocietyMeet({
  signedIn,
  signIn,
}: {
  signedIn: boolean;
  signIn: string;
}) {
  const [demo, setDemo] = useState<Demo>(start),
    [real, setReal] = useState<Room | null>(null),
    [ready, setReady] = useState(false);
  const [page, setPage] = useState<Page>("Discover"),
    [dialog, setDialog] = useState<Modal>(""),
    [pick, setPick] = useState("");
  const [q, setQ] = useState(""),
    [topic, setTopic] = useState("All"),
    [shared, setShared] = useState(false);
  const [editing, setEditing] = useState<Profile>(empty),
    [code, setCode] = useState(""),
    [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false),
    [toast, setToast] = useState(""),
    [error, setError] = useState(""),
    [offline, setOffline] = useState(false);
  const [chat, setChat] = useState(""),
    [draft, setDraft] = useState(""),
    [history, setHistory] = useState<Message[]>([]),
    [more, setMore] = useState(false);
  const [reason, setReason] = useState(reasons[0]),
    [tab, setTab] = useState("Friends");
  const feed = useRef<HTMLDivElement>(null),
    toastId = useRef(0),
    seq = useRef(0),
    draftRef = useRef<HTMLInputElement>(null);
  const isDemo = !real,
    room = real || demo.room,
    me = room.me,
    people = room.people,
    target = people.find((p) => p.id === pick);
  const friends = people
    .filter((p) => p.status === "friend")
    .sort((a, b) => (b.time || 0) - (a.time || 0));
  const incoming = people.filter((p) => p.status === "incoming"),
    sent = people.filter((p) => p.status === "sent");
  const unread = friends.reduce((n, p) => n + (p.unread || 0), 0);
  const active = friends.find((p) => p.id === chat);
  const msgs = isDemo ? demo.logs[chat] || [] : history;
  const common = (p: Person) =>
    p.topics.filter((t) => me.topics.includes(t)).length;
  const shown = people.filter(
    (p) =>
      p.status !== "blocked" &&
      (!shared || common(p) > 0) &&
      (topic === "All" || p.topics.includes(topic)) &&
      [p.name, ...p.topics]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  function notify(s: string) {
    setToast(s);
    window.clearTimeout(toastId.current);
    toastId.current = window.setTimeout(() => setToast(""), 3500);
  }
  function modal(m: Modal, id = "") {
    setError("");
    setDialog(m);
    if (id) setPick(id);
    setReason(reasons[0]);
    if (m === "profile") setEditing(me);
    if (m === "join" || m === "create") {
      setEditing(empty);
      setCode("");
      setLabel("");
    }
  }
  function go(p: Page, i = "") {
    setPage(p);
    setChat(i);
    setDraft("");
    setHistory([]);
    setMore(false);
    setDialog("");
    setError("");
    if (p === "Friends") setTab(incoming.length ? "Requests" : "Friends");
    window.scrollTo(0, 0);
  }
  function clear() {
    setQ("");
    setTopic("All");
    setShared(false);
  }
  async function refresh() {
    const id = ++seq.current;
    try {
      const { room } = await api();
      if (id === seq.current) {
        if (real?.me.id && room?.me.id !== real.me.id) {
          setHistory([]);
          setChat("");
          setDraft("");
          setDialog("");
          setPage("Discover");
        }
        setReal(room);
        setOffline(false);
        setReady(true);
      }
    } catch {
      if (id === seq.current) {
        setOffline(true);
        setReady(true);
      }
    }
  }
  useEffect(() => {
    try {
      const value = JSON.parse(localStorage.getItem(demoKey) || "null");
      if (value?.room?.people && value?.logs) setDemo(value);
    } catch {}
    if (signedIn) void refresh();
    else setReady(true);
  }, [signedIn]);
  useEffect(() => {
    if (!signedIn || !ready) return;
    const poll = () => {
      if (!document.hidden && !busy) void refresh();
    };
    const timer = window.setInterval(poll, page === "Messages" ? 5500 : 12000);
    window.addEventListener("focus", poll);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", poll);
    };
  }, [signedIn, ready, busy, page, real?.me.id]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(demoKey, JSON.stringify(demo));
    } catch {}
  }, [demo, ready]);
  useEffect(() => {
    if (!chat || isDemo || !active) return;
    let use = true;
    const read = async () => {
      if (document.hidden) return;
      try {
        const v = await api({ action: "read", target: chat });
        if (!use) return;
        setHistory((prev) => [
          ...prev.filter((m) => m.id < (v.messages[0]?.id ?? 0)),
          ...v.messages,
        ]);
        setMore((prev) => v.more && (!feed.current?.dataset.older || prev));
      } catch (e) {
        if (use) {
          notify((e as Error).message);
          setChat("");
          void refresh();
        }
      }
    };
    void read();
    const timer = setInterval(read, 3200);
    return () => {
      use = false;
      clearInterval(timer);
    };
  }, [chat, active?.id, isDemo, busy]);
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [chat, msgs.at(-1)?.id]);
  async function older() {
    const f = feed.current;
    if (!f || !msgs.length) return;
    const h = f.scrollHeight;
    try {
      const v = await api({ action: "read", target: chat, before: msgs[0].id });
      if (feed.current !== f) return;
      f.dataset.older = "1";
      setHistory((prev) => [...v.messages, ...prev]);
      setMore(v.more);
      requestAnimationFrame(() => (f.scrollTop = f.scrollHeight - h));
    } catch (e) {
      notify((e as Error).message);
    }
  }
  async function act(
    action: string,
    id = pick,
    extra: Record<string, unknown> = {},
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (isDemo && !["create", "join"].includes(action)) {
        setDemo((prev) =>
          action === "edit"
            ? { ...prev, room: { ...prev.room, me: editing } }
            : demoUpdate(prev, action, id, extra.body as string),
        );
      } else {
        await api({ action, target: id, ...extra });
        await refresh();
      }
      if (action === "send") {
        setDraft("");
        requestAnimationFrame(() => draftRef.current?.focus());
        return;
      }
      if (["join", "create", "leave", "reset"].includes(action)) {
        clear();
        go("Discover");
      }
      if (
        ["unfriend", "block", "report", "remove"].includes(action) &&
        chat === id
      )
        go("Messages");
      if (action === "accept") setTab("Friends");
      if (
        !["invite", "revoke", "unblock", "dismiss", "remove"].includes(action)
      )
        modal("");
      else if (action === "remove") modal("circle");
      const note: Record<string, string> = {
        request: isDemo
          ? "Demo request sent. Try accepting one in Friends."
          : "Friend request sent",
        cancel: "Request cancelled",
        accept: "You’re friends! You can message each other now.",
        decline: "Request declined",
        edit: "Profile saved",
        block: "Member blocked",
        unblock: "Member unblocked",
        report: isDemo
          ? "Demo member blocked. No report was sent."
          : "Blocked and reported to your circle admin.",
        create: "Your private circle is ready!",
        join: "Welcome to your circle!",
        unfriend: "Friend removed",
        remove: "Member removed",
        reset: "Demo reset",
        leave: "Circle data removed",
      };
      if (note[action]) notify(note[action]);
      if (action === "create") modal("circle");
    } catch (e) {
      if (dialog) setError((e as Error).message);
      else notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function actions(p: Person) {
    if (p.status === "friend")
      return (
        <button className="soft" onClick={() => go("Messages", p.id)}>
          <MessageCircle />
          Message
        </button>
      );
    if (p.status === "sent")
      return (
        <button
          className="neutral"
          disabled={busy}
          onClick={() => act("cancel", p.id)}
        >
          <Clock />
          Cancel request
        </button>
      );
    if (p.status === "incoming")
      return (
        <div className="row">
          <button
            className="primary"
            disabled={busy}
            onClick={() => act("accept", p.id)}
          >
            <Check />
            Accept request
          </button>
          <button
            className="neutral square"
            disabled={busy}
            onClick={() => act("decline", p.id)}
            aria-label={"Decline " + p.name}
          >
            <X />
          </button>
        </div>
      );
    return (
      <button
        className="primary"
        disabled={busy}
        onClick={() => act("request", p.id)}
      >
        <UserPlus />
        Add friend
      </button>
    );
  }
  function card(p: Person) {
    const count = common(p);
    return (
      <article key={p.id} className="card">
        <div className="cardtop">
          <button className="person" onClick={() => modal("person", p.id)}>
            <Avatar face={p.face} size={76} />
            <span>
              <strong>{p.name}</strong>
              <small>
                {count ? (
                  <>
                    <Layers />
                    {count} {count === 1 ? "interest" : "interests"} in common
                  </>
                ) : (
                  <>
                    <Users />
                    Same circle
                  </>
                )}
              </small>
            </span>
          </button>
          <button
            className="plain dots"
            onClick={() => modal("person", p.id)}
            aria-label={p.name + " options"}
          >
            <MoreHorizontal />
          </button>
        </div>
        <p className="bio">{p.bio || "A new member of " + room.label + "."}</p>
        <Tags list={p.topics} />
        <div className="cardaction">{actions(p)}</div>
      </article>
    );
  }
  function editor() {
    const create = dialog === "create",
      join = dialog === "join";
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const issue = profileError(editing);
          if (issue) {
            setError(issue);
            return;
          }
          void act(create ? "create" : join ? "join" : "edit", "", {
            profile: editing,
            code,
            label,
          });
        }}
      >
        <h2 id="dialog-title">
          {create
            ? "Create a circle"
            : join
              ? "Join a circle"
              : isDemo
                ? "Your demo profile"
                : "Edit your profile"}
        </h2>
        {create && (
          <label>
            Circle name
            <input
              required
              maxLength={32}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Sunday Cricket Club"
            />
            <small>Use your local club’s name. Leave out addresses.</small>
          </label>
        )}
        {join && (
          <label>
            One-time invite code
            <input
              value={code}
              autoCapitalize="characters"
              onChange={(e) =>
                setCode(e.target.value.toUpperCase().replace(/\s/g, ""))
              }
              required
              maxLength={16}
              placeholder="16 characters from your admin"
            />
          </label>
        )}
        <fieldset>
          <legend>Choose an avatar</legend>
          <div className="avatarGrid">
            {Array.from({ length: 12 }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={"Avatar " + (i + 1)}
                aria-pressed={editing.face === i}
                onClick={() => setEditing({ ...editing, face: i })}
              >
                <Avatar face={i} size={46} />
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          Nickname
          <input
            required
            maxLength={20}
            placeholder="Your first name or nickname"
            value={editing.name}
            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
          />
        </label>
        <label>
          Bio <small>Optional</small>
          <textarea
            maxLength={92}
            rows={2}
            value={editing.bio}
            onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
            placeholder="Share a hobby, skip contact details."
          />
        </label>
        <fieldset>
          <legend>Interests · choose 1–5</legend>
          <div className="chips">
            {topics.map((t) => (
              <button
                type="button"
                key={t}
                aria-pressed={editing.topics.includes(t)}
                onClick={() => {
                  const seen = editing.topics.includes(t);
                  if (!seen && editing.topics.length >= 5) {
                    setError("Choose up to 5 interests.");
                    return;
                  }
                  setError("");
                  setEditing({
                    ...editing,
                    topics: seen
                      ? editing.topics.filter((v) => v !== t)
                      : [...editing.topics, t],
                  });
                }}
              >
                <Topic name={t} />
              </button>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="primary wide" disabled={busy}>
          <Check />
          {create
            ? "Create private circle"
            : join
              ? "Join circle"
              : "Save profile"}
        </button>
      </form>
    );
  }
  function manage() {
    return (
      <>
        <h2 id="dialog-title">{isDemo ? "Your local circle" : room.label}</h2>
        {isDemo ? (
          <>
            <p>
              You’re exploring a demo. Profiles and replies are fictional. Demo
              chats are saved in this browser.
            </p>
            <div className="callout">
              <LockKeyhole />
              Create a group for your school club or neighbourhood. No GPS or
              public directory.
            </div>
            {signedIn ? (
              <>
                <button
                  className="primary wide"
                  disabled={offline}
                  onClick={() => modal("create")}
                >
                  <Plus />
                  Create a circle
                </button>
                <button
                  className="neutral wide"
                  disabled={offline}
                  onClick={() => modal("join")}
                >
                  <KeyRound />
                  Join with a code
                </button>
              </>
            ) : (
              <a className="primary wide" target="_top" href={signIn}>
                Sign in to create or join
              </a>
            )}
            {offline && (
              <button className="neutral wide" onClick={refresh}>
                Retry connection
              </button>
            )}
            <button className="link" onClick={() => modal("reset")}>
              <RotateCcw />
              Reset demo
            </button>
          </>
        ) : (
          <>
            <p>
              {people.length + 1} members ·{" "}
              {room.admin ? "You manage this circle" : "Invite only"}
            </p>
            {room.admin ? (
              <>
                <div className="callout">
                  <ShieldCheck />
                  Only people with access to this site can join. Give a
                  different code to each trusted club member. Each expires in 24
                  hours.
                </div>
                {room.invite ? (
                  <>
                    <div className="code">{room.invite}</div>
                    <div className="row">
                      <button
                        className="primary"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              location.origin + "\nInvite code: " + room.invite,
                            );
                            notify("Link and code copied");
                          } catch {
                            setError("Select and copy the code above.");
                          }
                        }}
                      >
                        <Copy />
                        Copy invite
                      </button>
                      <button
                        className="neutral"
                        disabled={busy}
                        onClick={() => act("revoke")}
                      >
                        Revoke
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    className="primary wide"
                    disabled={busy || people.length >= 49}
                    onClick={() => act("invite")}
                  >
                    <Plus />
                    Create one-time invite
                  </button>
                )}
                {room.reports.length > 0 && <h3>Member reports</h3>}
                {room.reports.map((r) => (
                  <div key={r.id} className="review">
                    <p>
                      <b>{r.name}</b> · {r.reason}
                    </p>
                    <div className="row">
                      <button
                        className="neutral"
                        onClick={() => act("dismiss", "", { report: r.id })}
                      >
                        Dismiss
                      </button>
                      <button
                        className="danger"
                        onClick={() => modal("remove", r.target)}
                      >
                        Remove member
                      </button>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <p>
                Ask the creator for a personal invite code for another trusted
                member.
              </p>
            )}
            <button className="link red" onClick={() => modal("leave")}>
              <LogOut />
              {room.admin ? "Delete circle" : "Leave circle"}
            </button>
          </>
        )}
        {people.some((p) => p.status === "blocked") && <h3>Blocked members</h3>}
        {people
          .filter((p) => p.status === "blocked")
          .map((p) => (
            <div className="row blocked" key={p.id}>
              <span>
                {p.name} {isDemo ? "" : "· " + p.id.slice(0, 4)}
              </span>
              <button
                className="neutral"
                disabled={busy}
                onClick={() => act("unblock", p.id)}
              >
                Unblock
              </button>
            </div>
          ))}
      </>
    );
  }
  function dialogContents() {
    if (dialog === "circle") return manage();
    if (["create", "join", "profile"].includes(dialog)) return editor();
    if (dialog === "person" && target)
      return (
        <>
          <Avatar face={target.face} size={88} />
          <h2 id="dialog-title">{target.name}</h2>
          <p>{target.bio}</p>
          <Tags list={target.topics} />
          <div className="cardaction">{actions(target)}</div>
          <hr />
          {target.status === "friend" && (
            <button className="link" onClick={() => modal("unfriend")}>
              <UserRound />
              Remove friend
            </button>
          )}
          <button className="link" onClick={() => modal("block")}>
            <Ban />
            Block member
          </button>
          {target.admin ? (
            <p>
              This member manages the circle. You can block them or leave the
              circle.
            </p>
          ) : (
            <button className="link red" onClick={() => modal("report")}>
              <Flag />
              Report and block
            </button>
          )}
          {room.admin && (
            <button className="link red" onClick={() => modal("remove")}>
              <Trash2 />
              Remove from circle
            </button>
          )}
        </>
      );
    const info: Record<string, string[]> = {
      reset: [
        "Reset demo?",
        "Demo chats, friendships and edits in this browser will be erased.",
        "Reset demo",
      ],
      leave: room.admin
        ? [
            "Delete this circle?",
            "All members, requests, messages and reports in this circle will be permanently deleted.",
            "Delete circle",
          ]
        : [
            "Leave this circle?",
            "Your profile, friendships and chat history will be erased. You’ll need a new code to rejoin.",
            "Leave circle",
          ],
      remove: [
        "Remove this member?",
        "Their profile, chats and friendships will be deleted. Any active invitation will expire.",
        "Remove member",
      ],
      unfriend: [
        "Remove friend?",
        "Your chat history will be erased for both of you.",
        "Remove friend",
      ],
      block: [
        "Block this member?",
        "Both profiles will be hidden from each other. Your chats and requests will be deleted.",
        "Block",
      ],
      report: [
        "Report and block?",
        isDemo
          ? "Demo only. No report will be sent."
          : "Your circle admin will see the member’s nickname and reason. Chats will be deleted. If the admin is the problem, block them and talk to someone you trust.",
        "Report and block",
      ],
    };
    const selected = info[dialog];
    if (!selected) return <h2 id="dialog-title">Member unavailable</h2>;
    return (
      <>
        <h2 id="dialog-title">{selected[0]}</h2>
        <p>{selected[1]}</p>
        {dialog === "report" && (
          <fieldset>
            <legend>Reason</legend>
            {reasons.map((r) => (
              <label key={r} className="choice">
                <input
                  type="radio"
                  name="reason"
                  checked={reason === r}
                  onChange={() => setReason(r)}
                />
                {r}
              </label>
            ))}
          </fieldset>
        )}
        <div className="row">
          <button className="neutral" onClick={() => modal("")}>
            Cancel
          </button>
          <button
            className="danger"
            disabled={busy}
            onClick={() => act(dialog, pick, { reason })}
          >
            {selected[2]}
          </button>
        </div>
      </>
    );
  }
  const nav = (
    <nav aria-label="Main">
      {sections.map(([p, I]) => {
        const n =
          p === "Friends" ? incoming.length : p === "Messages" ? unread : 0;
        return (
          <button
            key={p}
            aria-current={page === p ? "page" : undefined}
            onClick={() => go(p)}
          >
            <I />
            {p}
            {n > 0 && <b>{n}</b>}
          </button>
        );
      })}
    </nav>
  );
  const fList = tab === "Requests" ? incoming : tab === "Sent" ? sent : friends;
  return (
    <>
      <header>
        <div className="wrap top">
          <button
            className="brand"
            onClick={() => {
              go("Discover");
              clear();
            }}
          >
            <img src="/favicon.svg" alt="" />
            <span>Society <span className="brandAccent">Meet</span></span>
          </button>
          {nav}
          <div className="tools">
            <button className="circleButton" onClick={() => modal("circle")}>
              <Users />
              {isDemo ? "Create or join" : "My circle"}
              {room.reports.length > 0 && <b>{room.reports.length}</b>}
            </button>
            <button
              className="profile"
              aria-label="Edit profile"
              onClick={() => modal("profile")}
            >
              <Avatar face={me.face} size={42} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {offline && (
          <div className="notice">
            Couldn’t refresh your circle.{" "}
            <button onClick={refresh}>Retry</button>
          </div>
        )}
        {!ready ? (
          <Loading />
        ) : page === "Discover" ? (
          <>
            <section className="hero">
              <div className="scene" />
              <div className="intro">
                <button className="pin" onClick={() => modal("circle")}>
                  <MapPin />
                  {room.label}
                  {isDemo && <span>Demo</span>}
                  <ChevronDown />
                </button>
                <h1>
                  Find your people<span>.</span>
                </h1>
                <p>Meet friends who share your interests.</p>
                <div className="search">
                  <Search />
                  <input
                    type="search"
                    aria-label="Search by name or interest"
                    placeholder="Search by name or interest"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </div>
              </div>
            </section>
            <div className="heading">
              <h2>
                People in your circle <span>{shown.length}</span>
              </h2>
              <button
                className="filter"
                aria-label="Shared interests"
                title="Shared interests"
                aria-pressed={shared}
                onClick={() => setShared(!shared)}
              >
                <SlidersHorizontal />
                Shared interests
              </button>
            </div>
            <div className="chips scroll">
              {["All", ...topics].map((t) => (
                <button
                  key={t}
                  onClick={() => setTopic(t)}
                  aria-pressed={topic === t}
                >
                  <Topic name={t} />
                </button>
              ))}
            </div>
            {shown.length ? (
              <div className="grid">{shown.map(card)}</div>
            ) : people.length ? (
              <Empty title="No matching members">
                <button className="soft" onClick={clear}>
                  Clear filters
                </button>
              </Empty>
            ) : (
              <Empty title="Your circle starts here">
                <p>
                  {room.admin
                    ? "Invite someone from your club with a one-time code."
                    : "Come back when more members have joined."}
                </p>
                <button className="primary" onClick={() => modal("circle")}>
                  {room.admin ? "Invite a member" : "Circle details"}
                </button>
              </Empty>
            )}
          </>
        ) : page === "Friends" ? (
          <>
            <div className="heading title">
              <h1>Friends</h1>
              {isDemo && <span className="badge">Demo circle</span>}
            </div>
            <div className="chips tabs">
              {[
                ["Friends", friends.length],
                ["Requests", incoming.length],
                ["Sent", sent.length],
              ].map(([t, n]) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => setTab(String(t))}
                >
                  {t} · {n}
                </button>
              ))}
            </div>
            {fList.length ? (
              <div className="grid">{fList.map(card)}</div>
            ) : (
              <Empty
                title={
                  tab === "Friends"
                    ? "Your friends will appear here"
                    : "No requests here"
                }
              >
                <button className="soft" onClick={() => go("Discover")}>
                  Explore your circle
                </button>
              </Empty>
            )}
          </>
        ) : (
          <>
            <div className="heading title">
              <h1>Messages</h1>
              {isDemo && <span className="badge">Demo · Sample replies</span>}
            </div>
            <div className={"messages " + (active ? "opened" : "")}>
              <aside>
                {!friends.length && (
                  <Empty title="No chats yet">
                    <button className="soft" onClick={() => go("Friends")}>
                      See requests
                    </button>
                  </Empty>
                )}
                {friends.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => go("Messages", p.id)}
                    aria-pressed={p.id === chat}
                  >
                    <Avatar face={p.face} size={48} />
                    <span>
                      <strong>{p.name}</strong>
                      <small>
                        {p.last ||
                          demo.logs[p.id]?.at(-1)?.body ||
                          "Say hello!"}
                      </small>
                    </span>
                    {!!p.unread && <b>{p.unread}</b>}
                  </button>
                ))}
              </aside>
              <section className="chat">
                {!active ? (
                  <div className="placeholder">
                    <MessagesSquare size={46} />
                    <h3>Choose a friend to chat</h3>
                    <p>Only accepted friends can message you.</p>
                  </div>
                ) : (
                  <>
                    <div className="chathead">
                      <button
                        className="plain back"
                        aria-label="Back to chats"
                        onClick={() => go("Messages")}
                      >
                        <ArrowLeft />
                      </button>
                      <Avatar face={active.face} size={44} />
                      <strong>{active.name}</strong>
                      <button
                        className="plain"
                        aria-label="Chat options"
                        onClick={() => modal("person", active.id)}
                      >
                        <MoreHorizontal />
                      </button>
                    </div>
                    <div className="feed" key={chat} ref={feed}>
                      {more ? (
                        <button className="link" onClick={older}>
                          Load earlier messages
                        </button>
                      ) : (
                        <div className="reminder">
                          <ShieldCheck />
                          {isDemo
                            ? "Demo chat with sample replies."
                            : "Keep your phone number and address private."}
                        </div>
                      )}
                      {!msgs.length && (
                        <Empty title={"Say hi to " + active.name + "!"}>
                          <Tags list={active.topics} />
                        </Empty>
                      )}
                      {msgs.map((m) => (
                        <div
                          key={m.id}
                          className={"bubble " + (m.mine ? "mine" : "")}
                        >
                          {m.body}
                          <small>
                            {time(m.at)}
                            {m.mine && <CheckCheck size={14} />}
                          </small>
                        </div>
                      ))}
                    </div>
                    <form
                      className="compose"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const issue = messageError(draft);
                        if (issue) {
                          notify(issue);
                          return;
                        }
                        void act("send", chat, { body: draft.trim() });
                      }}
                    >
                      <input
                        ref={draftRef}
                        aria-label="Message"
                        value={draft}
                        maxLength={600}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Write a message…"
                        autoComplete="off"
                        disabled={busy}
                      />
                      <button
                        className="primary square"
                        disabled={!draft.trim() || busy}
                        aria-label="Send"
                      >
                        <Send />
                      </button>
                    </form>
                  </>
                )}
              </section>
            </div>
          </>
        )}
        {ready && page !== "Messages" && (
          <footer>
            <LockKeyhole />
            {isDemo
              ? "Demo circle · Sample profiles and replies"
              : "Invite only · Your location is never tracked"}
          </footer>
        )}
      </main>
      {dialog && (
        <Dialog close={() => modal("")}>
          {dialogContents()}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {toast && (
            <div className="feedback" role="status">
              {toast}
            </div>
          )}
        </Dialog>
      )}
      {toast && !dialog && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </>
  );
}
