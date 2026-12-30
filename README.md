<p align="center">
  <img src="public/favicon.svg" width="64" alt="Society Meet logo">
</p>

<h1 align="center">Society Meet</h1>

<p align="center"><strong>Find someone in your club who shares your favourite hobby.</strong></p>

<p align="center">
  <a href="#try-the-demo">Try the demo</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#privacy-and-moderation">Privacy and moderation</a> ·
  <a href="#project-guide">Project guide</a>
</p>

Society Meet is a mobile-friendly web app for local clubs and community groups. Members join an invite-only circle, discover shared interests and exchange friend requests. A conversation opens when both people agree. The app uses circle membership to define who is nearby, without collecting GPS coordinates.

![Society Meet discovery screen showing illustrated member profiles and interest filters](docs/discover.png)

## Try the demo

When you open the app for the first time, you can explore the fictional **Gulmohar Club** before making a real circle.

1. Choose **Music** on Discover or search for a member by nickname.
2. Open **Friends → Requests** and accept Anaya’s sample request.
3. Open **Messages** and send a greeting. The demo responds with a scripted reply.
4. Choose **Create or join → Reset demo** to start over.

Demo activity stays in the current browser. All names, profiles and conversations pictured here are fictional.

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/mobile.png" width="270" alt="Mobile view of the local club discovery page"></td>
    <td align="center" width="50%"><img src="docs/chat.png" width="270" alt="A sample conversation after accepting a friend request"></td>
  </tr>
  <tr>
    <td align="center"><strong>Discover</strong><br>Filter the circle by a shared interest.</td>
    <td align="center"><strong>Messages</strong><br>Start a conversation with an accepted friend.</td>
  </tr>
</table>

## Run locally

Use **Node.js 24** and **npm**. The app uses React, TypeScript, Vinext and a local Cloudflare D1 database.

```sh
git clone https://github.com/vnay150/society-meet.git
cd society-meet
npm ci
npm run build
npm run db:local
npm run dev -- --host 127.0.0.1 --port 5192
```

Open [http://127.0.0.1:5192/](http://127.0.0.1:5192/). The build creates the Wrangler configuration used by the database command. Run `npm run db:local` **once per fresh local database**. On later visits, just run the last command.

In VS Code, open the project folder after setup. Press **Ctrl+Shift+B** to start the local server, then **F5** to open it in Chrome. To preview inside VS Code, use **Open Integrated Browser** from the Command Palette and enter the local address above.

| Check | Command |
| --- | --- |
| Exercise friendship, message and moderation rules with in-memory SQLite | `npm test` |
| Check TypeScript | `npm run typecheck` |
| Build the client and server | `npm run build` |

## Create a circle

On a hosted instance, each member needs a signed-in account with access to the site. The public repository contains the application source. It grants no access to a running circle.

- **Creator** · Choose **Create or join**, create a circle, and open **My circle** to generate a single-use invitation. Each code expires after 24 hours. Share it privately with one trusted member.
- **Member** · Choose **Join with a code**, enter the code and pick an avatar, nickname and up to five interests.
- **Friends** · Send a request from a member’s card. The recipient can accept or decline. Only accepted friends can read and send messages in their conversation.

Each account can belong to one circle at a time. A circle can have up to 50 members.

## Privacy and moderation

- The app does not request location access. Profiles use illustrated avatars and nicknames.
- The server checks circle membership, friendship and blocks before allowing messages. Basic input filters catch some links and contact details. Avoid sharing personal information.
- Blocking removes the friendship and deletes the conversation for both people. Reporting also sends the reported nickname and a reason to the circle creator. The creator can remove a member.
- Messages are stored in the database as text. They are **not end-to-end encrypted**.

## Project guide

| Path | Purpose |
| --- | --- |
| [app/society-meet.tsx](app/society-meet.tsx) | Discovery, profiles, requests, chat and circle controls |
| [app/model.ts](app/model.ts) | Shared data types, validation and fictional demo profiles |
| [app/globals.css](app/globals.css) | Layout, typography and phone breakpoints |
| [app/api/circle/route.ts](app/api/circle/route.ts) | Authenticated API entry point |
| [db/actions.ts](db/actions.ts) | Membership, chat access, moderation and storage |
| [db/schema.ts](db/schema.ts) | Drizzle schema for the six database tables |
| [tests/circle.mjs](tests/circle.mjs) | Local tests with separate simulated accounts |

### Hosting notes

Local development simulates one signed-in identity on loopback. Use the demo for sample conversations or the tests to exercise several identities. The deployed app needs a server runtime, a D1 binding named `DB`, the [database migration](drizzle/0000_easy_wolf_cub.sql) and a trusted authentication layer. GitHub Pages alone cannot run the API.

This project uses the Sites sign-in integration. Its gateway supplies identity headers to the server. If adapting it for a different host, replace the identity helper with verified server-side authentication and prevent visitors from supplying identity headers. Supply your own deployment configuration separately.

The bundled [DM Sans font](public/dm-sans-LICENSE.txt) and vendored [Sites Vite plugin](scripts/vite/sites-vite-plugin.LICENSE) include their respective licenses.

