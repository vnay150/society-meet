import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { processRequest } from "../../../db/actions";
export const dynamic = "force-dynamic";
async function handle(req: Request) {
  const user = await getChatGPTUser();
  const json = (data: unknown, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (!user) return json({ error: "Please sign in first." }, 401);
  if (!env.DB) return json({ error: "Circle storage is unavailable." }, 503);
  const write = req.method === "POST";
  if (
    write &&
    (req.headers.get("x-society-meet") !== "1" ||
      req.headers.get("sec-fetch-site") === "cross-site")
  )
    return json({ error: "Use this site to make changes." }, 403);
  try {
    const body = write ? await req.text() : "";
    if (body.length > 4500) return json({ error: "Request too large." }, 413);
    const data = write ? JSON.parse(body) : { action: "home" };
    if (
      !data ||
      typeof data !== "object" ||
      (write && typeof data.action !== "string")
    )
      return json({ error: "Invalid request." }, 400);
    return json(await processRequest(env.DB, user.userId, data));
  } catch (e) {
    if (e instanceof RangeError) return json({ error: e.message }, 400);
    if (e instanceof SyntaxError)
      return json({ error: "Invalid request." }, 400);
    return json(
      { error: "Could not save this change. Please refresh and try again." },
      500,
    );
  }
}
export { handle as GET, handle as POST };
