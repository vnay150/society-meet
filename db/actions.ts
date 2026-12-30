import {
  messageError,
  profileError,
  reasons,
  type Profile,
  type Person,
  type Room,
} from "../app/model";

type Input = {
  action: string;
  profile?: Profile;
  label?: string;
  code?: string;
  target?: string;
  body?: string;
  reason?: string;
  before?: number;
  report?: string;
};
type Row = Omit<Profile, "topics"> & { room: string; topics: string };
type Circle = {
  id: string;
  admin: string;
  label: string;
  invite: string | null;
  expires: number;
};
const profile = (p: Row): Profile => ({
  id: p.id,
  name: p.name,
  bio: p.bio,
  face: p.face,
  topics: JSON.parse(p.topics),
});
const fail = (s: string): never => {
  throw new RangeError(s);
};
export async function processRequest(
  db: D1Database,
  account: string,
  d: Input,
) {
  const q = (sql: string, ...args: (string | number)[]) =>
    args.length ? db.prepare(sql).bind(...args) : db.prepare(sql);
  const a = d.action,
    now = Date.now();
  const self = await q(
    "SELECT id,name,room,bio,face,topics FROM members WHERE account=?",
    account,
  ).first<Row>();
  if (a === "create" || a === "join" || a === "edit") {
    const p = d.profile ?? fail("Profile required.");
    const error = profileError(p);
    if (error) fail(error);
    const values = [
      p.name.trim(),
      p.face,
      p.bio.trim(),
      JSON.stringify(p.topics),
    ];
    if (a === "edit") {
      if (!self) return fail("Join a circle first.");
      await q(
        "UPDATE members SET name=?,face=?,bio=?,topics=? WHERE id=?",
        ...values,
        self.id,
      ).run();
      return { ok: true };
    }
    if (self) fail("You already belong to a circle.");
    const id = crypto.randomUUID();
    if (a === "create") {
      const label = typeof d.label === "string" ? d.label.trim() : "";
      if (!/^[\p{L}\p{M}][\p{L}\p{M} &'-]{2,31}$/u.test(label))
        fail("Choose a group name with 3–32 letters. Skip addresses.");
      const group = crypto.randomUUID();
      await db.batch([
        q(
          "INSERT INTO circles(id,label,admin) VALUES(?,?,?)",
          group,
          label,
          id,
        ),
        q(
          "INSERT INTO members(id,account,name,face,bio,topics,room) VALUES(?,?,?,?,?,?,?)",
          id,
          account,
          ...values,
          group,
        ),
      ]);
    } else {
      const code =
        typeof d.code === "string" ? d.code.trim().toUpperCase() : "";
      if (!/^[A-F0-9]{16}$/.test(code))
        fail("Enter the 16-character invitation code.");
      const [ins] = await db.batch([
        q(
          `INSERT INTO members(id,account,name,face,bio,topics,room)
           SELECT ?,?,?,?,?,?,id FROM circles c WHERE invite=? AND expires>?
           AND (SELECT count(*) FROM members WHERE room=c.id)<50`,
          id,
          account,
          ...values,
          code,
          now,
        ),
        q(
          "UPDATE circles SET invite=NULL,expires=0 WHERE invite=? AND EXISTS (SELECT 1 FROM members WHERE id=? AND room=circles.id)",
          code,
          id,
        ),
      ]);
      if (!ins.meta.changes)
        fail("Invitation expired, used or invalid, or the circle is full.");
    }
    return { ok: true };
  }
  if (!self) {
    if (a === "home") return { room: null };
    return fail("Join a circle first.");
  }
  const { id, room } = self;
  const c =
    (await q("SELECT * FROM circles WHERE id=?", room).first<Circle>()) ??
    fail("Circle no longer exists.");
  const admin = c.admin === id;
  if (a === "home") {
    const rows = await q(
      `SELECT m.id,m.name,m.bio,m.face,m.topics,p.state,p.sender,
      b.actor as blocked,
      (SELECT count(*) FROM chats WHERE sender=m.id AND target=? AND seen=0) as unread,
      (SELECT body FROM chats WHERE (sender=m.id AND target=?) OR (sender=? AND target=m.id) ORDER BY id DESC LIMIT 1) as last,
      (SELECT at FROM chats WHERE (sender=m.id AND target=?) OR (sender=? AND target=m.id) ORDER BY id DESC LIMIT 1) as time
      FROM members m
      LEFT JOIN pairs p ON p.lo=min(?,m.id) AND p.hi=max(?,m.id)
      LEFT JOIN blocks b ON b.actor=? AND b.target=m.id
      WHERE m.room=? AND m.id!=? AND NOT EXISTS(SELECT 1 FROM blocks r WHERE r.actor=m.id AND r.target=?)
      ORDER BY m.rowid DESC`,
      id,
      id,
      id,
      id,
      id,
      id,
      id,
      id,
      room,
      id,
      id,
    ).all<
      Row & {
        state: string;
        sender: string;
        blocked: string;
        unread: number;
        last: string;
        time: number;
      }
    >();
    const people: Person[] = rows.results.map((p) =>
      p.blocked
        ? {
            id: p.id,
            name: p.name,
            bio: "",
            face: 10,
            topics: [],
            status: "blocked",
          }
        : {
            ...profile(p),
            admin: p.id === c.admin,
            ...(p.state === "friend"
              ? {
                  status: "friend" as const,
                  unread: p.unread,
                  last: p.last,
                  time: p.time,
                }
              : {
                  status:
                    p.state === "pending"
                      ? p.sender === id
                        ? "sent"
                        : "incoming"
                      : "new",
                }),
          },
    );
    const result: Room = {
      label: c.label,
      admin,
      me: profile(self),
      people,
      reports: [],
    };
    if (admin) {
      if (c.invite && c.expires > now) {
        result.invite = c.invite;
        result.expires = c.expires;
      }
      result.reports = (
        await q(
          "SELECT r.id,r.target,r.reason,m.name FROM reports r JOIN members m ON m.id=r.target WHERE r.room=?",
          room,
        ).all<Room["reports"][number]>()
      ).results;
    }
    return { room: result };
  }
  if (a === "invite" || a === "revoke") {
    if (!admin) fail("Only the circle creator can invite.");
    const code = crypto
      .randomUUID()
      .replaceAll("-", "")
      .slice(0, 16)
      .toUpperCase();
    await (
      a === "invite"
        ? q(
            "UPDATE circles SET invite=?,expires=? WHERE id=?",
            code,
            now + 86400000,
            room,
          )
        : q("UPDATE circles SET invite=NULL,expires=0 WHERE id=?", room)
    ).run();
    return { ok: true };
  }
  if (a === "dismiss") {
    if (!admin || typeof d.report !== "string") return fail("Invalid review.");
    await q("DELETE FROM reports WHERE room=? AND id=?", room, d.report).run();
    return { ok: true };
  }
  const delMember = (u: string) => [
    q("DELETE FROM chats WHERE sender=? OR target=?", u, u),
    q("DELETE FROM pairs WHERE lo=? OR hi=?", u, u),
    q("DELETE FROM blocks WHERE actor=? OR target=?", u, u),
    q("DELETE FROM reports WHERE target=? OR actor=?", u, u),
    q("DELETE FROM members WHERE id=? AND room=?", u, room),
  ];
  if (a === "leave") {
    if (admin) {
      const group = "(SELECT id FROM members WHERE room=?)";
      await db.batch([
        q("DELETE FROM chats WHERE sender IN " + group, room),
        q("DELETE FROM pairs WHERE lo IN " + group, room),
        q("DELETE FROM blocks WHERE actor IN " + group, room),
        q("DELETE FROM reports WHERE room=?", room),
        q("DELETE FROM members WHERE room=?", room),
        q("DELETE FROM circles WHERE id=?", room),
      ]);
    } else await db.batch(delMember(id));
    return { ok: true };
  }
  const t = d.target;
  if (
    typeof t !== "string" ||
    t === id ||
    !(await q("SELECT id FROM members WHERE id=? AND room=?", t, room).first())
  )
    return fail("Member unavailable.");
  if (a === "remove" && admin) {
    await db.batch([
      ...delMember(t),
      q("UPDATE circles SET invite=NULL,expires=0 WHERE id=?", room),
    ]);
    return { ok: true };
  }
  const [lo, hi] = [id, t].sort();
  const clear = [
    q("DELETE FROM pairs WHERE lo=? AND hi=?", lo, hi),
    q(
      "DELETE FROM chats WHERE (sender=? AND target=?) OR (sender=? AND target=?)",
      id,
      t,
      t,
      id,
    ),
  ];
  if (a === "unblock") {
    await q("DELETE FROM blocks WHERE actor=? AND target=?", id, t).run();
    return { ok: true };
  }
  if (a === "block" || a === "report") {
    const statements = [
      ...clear,
      q("INSERT OR IGNORE INTO blocks VALUES(?,?)", id, t),
    ];
    if (a === "report") {
      if (!d.reason || !reasons.includes(d.reason) || t === c.admin)
        return fail("Choose a reason or block this member.");
      statements.push(
        q(
          "INSERT INTO reports(id,room,actor,target,reason) VALUES(?,?,?,?,?)",
          crypto.randomUUID(),
          room,
          id,
          t,
          d.reason,
        ),
      );
    }
    await db.batch(statements);
    return { ok: true };
  }
  const allowed = `NOT EXISTS (SELECT 1 FROM blocks WHERE (actor=? AND target=?) OR (actor=? AND target=?))
     AND EXISTS (SELECT 1 FROM members WHERE room=? AND id=?) AND EXISTS (SELECT 1 FROM members WHERE room=? AND id=?)`;
  const args = [id, t, t, id, room, id, room, t];
  if (a === "request") {
    const sent = await q(
      "INSERT OR IGNORE INTO pairs(lo,hi,sender,state) SELECT ?,?,?,'pending' WHERE " +
        allowed,
      lo,
      hi,
      id,
      ...args,
    ).run();
    if (!sent.meta.changes) fail("Request unavailable. Refresh your circle.");
  } else if (a === "accept") {
    const res = await q(
      "UPDATE pairs SET state='friend' WHERE lo=? AND hi=? AND sender=? AND state='pending' AND " +
        allowed,
      lo,
      hi,
      t,
      ...args,
    ).run();
    if (!res.meta.changes) fail("Request no longer available.");
  } else if (a === "cancel" || a === "decline") {
    await q(
      "DELETE FROM pairs WHERE lo=? AND hi=? AND sender=? AND state='pending'",
      lo,
      hi,
      a === "cancel" ? id : t,
    ).run();
  } else if (a === "unfriend") {
    await db.batch(clear);
  } else if (a === "send" || a === "read") {
    const mutual =
      "EXISTS (SELECT 1 FROM pairs WHERE lo=? AND hi=? AND state='friend') AND " +
      allowed;
    if (a === "send") {
      const msg = d.body ?? "";
      const err = messageError(msg);
      if (err) fail(err);
      const sent = await q(
        `INSERT INTO chats(sender,target,body,at) SELECT ?,?,?,? WHERE ` +
          mutual +
          " AND (SELECT count(*) FROM chats WHERE sender=? AND at>?)<15",
        id,
        t,
        msg.trim(),
        now,
        lo,
        hi,
        ...args,
        id,
        now - 10000,
      ).run();
      if (!sent.meta.changes)
        fail("Only friends can chat. If you are friends, wait a few seconds.");
    } else {
      if (!(await q("SELECT 1 WHERE " + mutual, lo, hi, ...args).first()))
        return fail("This chat is unavailable.");
      const before = Number.isSafeInteger(d.before)
        ? d.before!
        : Number.MAX_SAFE_INTEGER;
      const messages = await q(
        `SELECT id,sender,body,at FROM chats WHERE id<? AND ((sender=? AND target=?) OR (sender=? AND target=?)) ORDER BY id DESC LIMIT 61`,
        before,
        id,
        t,
        t,
        id,
      ).all<{ id: number; sender: string; at: number; body: string }>();
      if (!d.before && messages.results.length)
        await q(
          "UPDATE chats SET seen=1 WHERE target=? AND sender=? AND seen=0 AND id<=?",
          id,
          t,
          messages.results[0].id,
        ).run();
      return {
        more: messages.results.length > 60,
        messages: messages.results
          .slice(0, 60)
          .reverse()
          .map(({ sender, ...msg }) => ({ ...msg, mine: sender === id })),
      };
    }
  } else return fail("Unknown action.");
  return { ok: true };
}
