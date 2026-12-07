# Gathering Board

Gathering Board gives each gathering four shared tools for use before, during, and after meeting up. It is included in this repository and works with all six gathering scenes.

| Tool | What it does |
|---|---|
| **Icebreakers** | Question cards and group games |
| **Next stop** | Random activity ideas with filters and nearby map searches |
| **Split** | Shared expenses, balances, and repayment records |
| **Photos** | Photo posts with link-visible or members-only feeds, likes, and comments |

## Open a Board

- On the homepage, click **I'm in a gathering**. Select a gathering from your history or paste its invitation link or ID.
- After confirming a plan, click **Open the Board**. The copied plan message also includes a Board link, and the poster has a Board QR code in its upper-right corner.
- A gathering's Board URL is `/board.html#e-<gathering-id>`.
- Open `/board.html` without an ID to try the demo Board with a fictional roster.

The homepage accepts full invitation URLs, `#e-<id>`, organizer links, and plain IDs. It checks that the gathering exists in the current site's database before opening the Board. IDs contain 4–12 lowercase letters or digits.

Organizer links contain a private key after `~`. When entered through the homepage, the key is saved on that device; it is **never included in the destination Board URL, copied Board link, or poster QR code**. Keep organizer links private.

Use the same site and browser where you answered the gathering. Local test data and a separately configured Vercel database are not shared. A local invitation will not automatically work on the deployed site, or vice versa. Different deployments share records only if explicitly connected to the same database; browser identity is still specific to each origin.

## Identity and permissions

Gather uses browser storage instead of accounts:

- `gather.member` stores each gathering's `memberId` and `editKey`.
- `gather.admin` stores the organizer key for each gathering.
- `gather.events` stores recently opened gatherings for the homepage list.

Submit an answer on the gathering page before using member-only actions. Opening a link alone does not make a visitor a member. Organizers can use their saved organizer identity without submitting a separate answer. Server-side checks enforce write permissions.

| Action | Access |
|---|---|
| View Split and link-visible photo posts | Anyone with the gathering link |
| View members-only photo posts | Responding members and the organizer |
| Add expenses, post photos, like, or comment | Responding members and the organizer |
| Edit/delete an expense or photo post | Its author or the organizer |
| Record repayments | The payer or recipient; recipient confirmation is tracked |

## Tools

### Icebreakers

Six question decks and 15 group games are defined in `public/board/icebreakers.js`. Filter games by group size, table suitability, props, and duration. The roster starts with the gathering's participants; local attendance adjustments stay in the browser. This tool does not call an AI API.

### Next stop

Choose from 40 predefined activity ideas, including dessert, boba, karaoke, bars, trivia, bowling, escape rooms, and watching a movie at a friend's home. Filter by mood, budget, duration, location, late-night suitability, and reservation needs, then select **Spin**.

The tool reads the gathering's budget and final end time. A late ending enables the late-night filter, which uses the curated ideas' metadata; it does not verify any venue's live opening hours. **Find nearby** opens a regular Google Maps search link. It does not call Google Places or require a Google API key. Save ideas to a shortlist or exclude them for the current session.

### Split

Split supports equal shares, exact amounts, and item-by-item allocation. Itemized bills can use a receipt total or calculate tax and tip from percentages. Treat options let another person or the rest of the group cover an item or someone's share.

Amounts are calculated in integer cents. Browser and server share `public/board/split-calc.js`. The tool calculates balances and simplifies transfers; it records repayments but does not process payments or include payment links.

Entries use a separate Redis hash, `split:<id>`, with one field per entry. Locally, without Redis, they are saved in `.split-data.json`. The interface polls for updates every eight seconds without interrupting an active form.

Current limitations: each expense has one payer; records use participant names, so renaming a participant does not rename old entries; treat options do not support arbitrary subsets of people.

### Photos

Each post supports up to six photos, a caption, and either **Everyone with the link** or **Members only** visibility. Members can like, double-tap to like, and comment. Authorized users can change visibility or delete posts and comments.

Images are resized and re-encoded as JPEG in the browser before upload, removing original metadata such as GPS coordinates. Files use Vercel Blob online and `.photos-local/` locally. Posts, likes, and comments use Redis online or `.photos-data.json` locally. The feed polls every ten seconds, avoiding refreshes while a comment is being typed.

**Photo privacy:** this implementation uses **Public Blob** storage. Members-only visibility restricts who receives the photo URLs through the Board API, but anyone who obtains a direct image URL can open that image. It is not private file storage.

The current limits are 200 posts and 300 comments per gathering. Uploads interrupted before a post is shared may leave unreferenced files in storage.

## Architecture and files

Board is a separate HTML page with independent JavaScript modules. `public/board.html` supplies shared styles, tabs, context, and helpers through `window.Board`. Modules register with `Board.add({ id, mount })`. The homepage and final-plan integration live in `public/index.html`.

| File | Purpose |
|---|---|
| `public/board.html` | Page shell, tabs, identity, and shared helpers |
| `public/board/icebreakers.js` | Question cards and games |
| `public/board/nextstop.js` | Activity ideas and map links |
| `public/board/split.js` | Expense interface |
| `public/board/split-calc.js` | Shared client/server expense calculations |
| `public/board/photos.js` | Photo feed and browser image preparation |
| `api/split.js` | Expense API and permission checks |
| `api/photos.js` | Photo API and permission checks |
| `lib/boardstore.js` | Shared Board storage layer |
| `lib/splitstore.js` | Split storage adapter |
| `lib/blob.js` | Blob HTTP integration and local photo storage |
| `BOARD.md` | Original detailed technical notes (Chinese) |

There are no npm dependencies. The Blob integration uses HTTP directly rather than importing `@vercel/blob`. Local Board data paths are already excluded in `.gitignore`:

```text
.split-data.json
.photos-data.json
.photos-local/
```

## Main-site integration contract

- Member links use `#e-<id>`; private organizer links use `#e-<id>~<key>`.
- Board's **Back to plan** link points to `/#e-<id>` without an organizer key.
- `GET /api/event?id=<id>&admin=<key>` supplies `title`, `area`, `budget`, `organizerName`, `responses` (an array containing `name` and `memberId`), `final` (including `restaurant.name` and `end` when finalized), `isAdmin`, and `act`.
- `lib/store.js` exports `getEvent(id)`. The stored record includes `adminKey`, `organizerName`, and a `responses` object keyed by member ID, with each response containing `editKey` and `name`.
- `lib/http.js` exports `send`, `body`, and `query`.

If these contracts change, review Board compatibility before deploying.

## Run locally

From the repository directory containing `dev-server.js`, run:

```bash
node dev-server.js
```

- Homepage: http://localhost:3000
- Demo Board: http://localhost:3000/board.html
- Gathering Board: `http://localhost:3000/board.html#e-<gathering-id>`

No keys are required for local Board testing. Without configured cloud storage, data and photo files stay on your computer. Demo Board data stays in the browser. For an offline gathering-planning test, start with `PLACES_PROVIDER=demo node dev-server.js` to use fictional venues.

## Deploy your own copy

Configure resources for **your own Vercel project**; forking or downloading this repository does not copy the original project's credentials or data.

1. **Redis:** connect an Upstash Redis database. Gather and Board use the same connection: `KV_REST_API_URL` and `KV_REST_API_TOKEN`, or the supported `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` equivalents.
2. **Photos:** in the project, open **Storage → Create → Blob**. Choose **Public** access to match the current implementation, keep the `BLOB` prefix, and enable **Add a read-write token env var to this connection** if offered. Verify that `BLOB_READ_WRITE_TOKEN` is available in the environments you plan to deploy, such as Preview and Production.
3. Deploy the latest code through the connected GitHub branch. After changing environment variables, create a new deployment so it uses the updated configuration.
4. Create a gathering on that deployed site, open its Board, and test Split and a photo upload. Test the invitation in a signed-out browser to check visitor access.

Without Blob configured, other features remain available, but deployed photo uploads are refused with a setup message. Do not commit tokens, `.env` files, or local data.

## Validation

The original Board handoff reports standalone calculation tests (including 3,000 randomized bills), permission tests, mocked Blob requests, and desktop/390px browser checks. Those standalone test suites were not included in the merge ZIP and are not part of `npm test` in this repository.

Integration checks performed during the merge covered local HTTP assets, module registration, member/organizer context, homepage link parsing and error handling, final-plan links, and QR payloads without organizer keys. The existing `npm test` suite covers gathering lifecycles and recommendation behavior.

Before releasing changes, manually check all four tabs, 390px layout, browser console errors, photo upload, and the Board QR code in both the displayed poster and downloaded JPG.
