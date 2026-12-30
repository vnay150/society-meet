// Run with Node 24 and the project's TypeScript dependency.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { strict as assert } from "node:assert";
const asModule = (src) =>
  "data:text/javascript;base64," +
  Buffer.from(stripTypeScriptTypes(src)).toString("base64");
const model = asModule(readFileSync("app/model.ts", "utf8"));
const { processRequest } = await import(
  asModule(readFileSync("db/actions.ts", "utf8").replace("../app/model", model))
);
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("drizzle/0000_easy_wolf_cub.sql", "utf8"));
function stmt(text, values = []) {
  const s = sql.prepare(text);
  return {
    bind: (...args) => stmt(text, args),
    run: () => ({ meta: s.run(...values) }),
    all: () => ({ results: s.all(...values) }),
    first: () => s.get(...values),
  };
}
const db = {
  prepare: stmt,
  batch(arr) {
    sql.exec("BEGIN");
    try {
      const r = arr.map((x) => x.run());
      sql.exec("COMMIT");
      return r;
    } catch (e) {
      sql.exec("ROLLBACK");
      throw e;
    }
  },
};
const req = (user, action, extra = {}) =>
  processRequest(db, user, { action, ...extra });
const home = async (id) => (await req(id, "home")).room;
const profile = { name: "Hero", bio: "Hobby", face: 1, topics: ["Cricket"] };
const create = { label: "Chess club", profile };
const join = async (id, admin = "admin") => {
  await req(admin, "invite");
  const code = (await home(admin)).invite;
  await req(id, "join", { code, profile: { ...profile, name: id } });
  assert.equal((await home(admin)).invite, undefined);
  await assert.rejects(req("Imposter", "join", { profile, code }), /expired/);
  return (await home(id)).me.id;
};
try {
  await req("admin", "create", create);
  await req("outside", "create", create);
  const x = await join("Player"),
    y = await join("Batter"),
    o = (await home("outside")).me.id;
  assert.equal((await home("Player")).people.length, 2);
  assert.equal((await home("Player")).invite, undefined);
  await assert.rejects(req("Player", "request", { target: o }));
  await assert.rejects(req("Player", "invite"));
  await req("Player", "request", { target: y });
  assert.equal(
    (await home("Batter")).people.find((p) => p.id === x).status,
    "incoming",
  );
  await assert.rejects(req("Player", "accept", { target: y }));
  await assert.rejects(req("Player", "send", { target: y, body: "Hi" }));
  await req("Batter", "accept", { target: x });
  await assert.rejects(
    req("Player", "send", { target: y, body: "Phone 9999999999" }),
  );
  await req("Player", "send", { target: y, body: "Good game" });
  await assert.rejects(req("admin", "read", { target: x }));
  assert.equal((await home("Batter")).people.find((p) => p.id === x).unread, 1);
  const chats = await req("Batter", "read", { target: x });
  assert.equal(chats.messages[0].body, "Good game");
  assert.equal(chats.messages[0].mine, false);
  assert.equal((await home("Batter")).people.find((p) => p.id === x).unread, 0);
  await req("Batter", "report", { target: x, reason: "Spam" });
  assert.equal((await home("admin")).reports.length, 1);
  assert.equal((await home("Player")).reports.length, 0);
  assert.ok(!(await home("Player")).people.some((p) => p.id === y));
  await assert.rejects(req("Player", "send", { target: y, body: "Hi" }));
  await assert.rejects(req("Player", "request", { target: y }));
  assert.equal(sql.prepare("SELECT count(*) as c FROM chats").get().c, 0);
  await req("admin", "remove", { target: x });
  assert.equal(await home("Player"), null);
  await req("admin", "leave");
  assert.equal(await home("Batter"), null);
  assert.equal((await home("outside")).label, create.label);
  console.log(
    "PASS: private groups, single-use invites, mutual consent, isolation, messages, unread state, contact checks, reporting, blocking, removal and deletion.",
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
