# Gather — group dinner planner

One link for the whole group: members say which cuisines they like, their dietary needs, and when they're free (When2meet-style). The organizer closes answers, Gather finds well-rated restaurants with **OpenStreetMap** (free), **Gemini** (free tier) narrows them to 5, the organizer picks one and gets a shareable plan plus a JPG poster with a map QR code.

Members need **no account**. With no keys at all it still works: real restaurants from OpenStreetMap, ranked by rules. Add a free Gemini key for AI ranking.

## Flow

1. **Organizer** creates the gathering: area, budget, meal length, time zone, cuisine options, candidate days, and time range. No restaurant search yet.
2. Gather creates a **member link** (share in the group chat) and a private **organizer link**.
3. **Members** open the link: name, cuisines they like, dietary needs or allergies, an optional restaurant suggestion, and their free times on a drag grid. They can edit until answers close.
4. **Organizer** clicks "Close answers and get 5 restaurants":
   - **Places:** OpenStreetMap search around the area for restaurants matching the voted cuisines and member suggestions.
   - **Matching:** code finds the time windows (the meal's length) where the most people are free.
   - **AI:** Gemini picks 5 from that list only and writes a summary. Any place it names that isn't in the list is dropped.
5. Organizer picks 1 restaurant and 1 time → **final plan** for everyone: JPG poster (restaurant, address, date, time, map QR code), calendar file, copyable message.

## Run it on your computer (2 minutes, no keys)

Needs Node.js 18 or newer (https://nodejs.org).

```bash
cd gather-app
node dev-server.js        # then open http://localhost:3000
```

To simulate members, open the member link in another browser or a private window.

## Free setup: Gemini + OpenStreetMap (no credit card)

- **Restaurants** come from **OpenStreetMap** by default. It is free and needs no key: Gather looks up the area, then lists nearby restaurants with matching cuisines, plus addresses, websites, opening hours and diet tags where mappers added them. OpenStreetMap has **no star ratings**, so the AI ranks by cuisine votes, diet fit and how complete each listing is.
- **AI** uses **Google Gemini's free tier**:
  1. Go to https://aistudio.google.com/apikey and sign in with any Google account.
  2. Click **Create API key** and copy it. No billing is needed for the free tier; check current limits at https://ai.google.dev/gemini-api/docs/rate-limits
  3. Set `GEMINI_API_KEY=<your key>`. Optionally change `GEMINI_MODEL` (default `gemini-2.5-flash`).
- Set `CONTACT_EMAIL=<your email>`. OpenStreetMap asks apps to identify themselves; the email is only sent to them.
- Without a Gemini key, the 5 picks are ranked by rules instead.
- For offline testing with fake restaurants, set `PLACES_PROVIDER=demo`.

### Using an OpenAI key (e.g. from CBS)
Set `OPENAI_API_KEY=<key>` (and `OPENAI_BASE_URL` only if your key came with its own endpoint). Default model `gpt-4o-mini`; change with `OPENAI_MODEL`. If set, OpenAI is used before Gemini.

### Optional paid alternatives
- `GOOGLE_PLACES_API_KEY` switches restaurants to Google Places, which adds star ratings. It needs a card; about 1,000 free calls per month.
- `ANTHROPIC_API_KEY` uses Claude for ranking (prepaid credits). If both AI keys are set, Gemini is used first.

### C. Storage (needed when deployed)

Locally, data is saved in `.data.json`. Vercel's servers can't keep files, so add Redis:

1. In your Vercel project: **Storage → Create / Marketplace → Upstash (Redis)** → create a free database → **Connect** it to the project.
2. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`; Gather accepts either).

## Deploy (free) so friends can open the link

1. Create a GitHub repository and upload this folder (or run `git init`, commit, and push).
2. Go to https://vercel.com → **Add New → Project →** import the repository → **Deploy** (no build settings needed).
3. Add Redis (Storage section above) and `GEMINI_API_KEY` + `CONTACT_EMAIL` under **Settings → Environment Variables**, then run `npx vercel --prod` again.
4. Open `https://<your-project>.vercel.app`, create a gathering, and send the member link to your group.

## Files

| Path | What it does |
|---|---|
| `public/index.html` | The whole web app (HTML, CSS, JS in one file) |
| `api/create.js` | Create a gathering → id + organizer key |
| `api/event.js` | Read a gathering (organizer key hidden) |
| `api/respond.js` | Save or update a member's answer (member id + edit key kept in their browser) |
| `api/close.js` | Close answers → Places search → Claude picks 5 → time options |
| `api/finalize.js` | Organizer confirms restaurant and time |
| `lib/places.js` | OpenStreetMap (Nominatim + Overpass), optional Google Places, demo data |
| `lib/ai.js` | Gemini (default) or Claude call + prompt |
| `lib/logic.js` | Aggregation, time overlap, rule-based ranking, input cleaning |
| `lib/store.js` | Upstash Redis or local file storage |
| `dev-server.js` | Local server that runs `public/` and `api/` like Vercel |

## Limits

- **Menus:** Places gives the restaurant's website (menu link) but not menu items.
- **Ratings:** OpenStreetMap has none; listings can be incomplete or out of date, so check the map link before booking.
- **Bookings:** Gather doesn't book tables.
- **Privacy:** anyone with the member link can see members' names and answers. The organizer link must stay private.
- **Updates:** pages refresh every 5 seconds while answers are open.
