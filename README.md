# Gather — group gathering planner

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

## Gathering scenes

Eat out, Coffee, and Drinks use the same three-step setup, shared availability grid, organizer recommendations, and final plan exports. Drinks offers Cocktail bar, Pub, Wine bar, Brewery, and No preference. Sports & outdoors, Movies, and Arts & hangouts now share the same complete invitation and final-plan flow.

The event `act` is `meal`, `coffee`, `drinks`, `outdoor`, `movie`, or `arts`; missing values mean `meal` for older invitations. For compatibility, `cuisines` stores the scene's preference options/votes and `rec.restaurants` stores its venue recommendations. Drinks searches Google using supported place-type filters, or OSM bar/pub amenities and drink/brewing tags. OSM subtype tags may be incomplete. No preference is neutral when other members vote for a specific style.

Run `npm test` for isolated lifecycle, legacy-event, frontend state/rendering, and mocked search-provider checks. No API keys or live database are used. This project has no build step. For local manual testing, run `PLACES_PROVIDER=demo npm run dev`, choose Drinks, create a gathering, submit a member answer in another browser, then close answers and confirm a bar and time.

### Coffee

Coffee asks one meetup question: Catch up with friends, Study or work together, Coffee and pastries, or No preference. No preference is exclusive in setup and member answers; members may always select it. The same availability, invitation, final plan, poster and calendar flow is reused.

- Google: strict café/coffee-shop searches, plus preference keywords and coffee-serving bakery candidates. Returned `dineIn` / `outdoorSeating`, `types`, `servesCoffee` and `servesDessert` are used as evidence. Desserts are labeled as desserts, not assumed to be pastries. Search text mentioning Wi-Fi does not prove it exists; no Wi-Fi badge is inferred from Google results.
- OpenStreetMap: `amenity=cafe`, plus `shop=bakery` with `drink:coffee=yes`. Optional `internet_access=wlan`, seating tags and cuisine tags provide evidence. Missing amenities do not exclude a café.
- Demo: fixed café candidates with varied seating, Wi-Fi and pastry metadata; switching preferences changes rankings against the same candidate set.

Coffee ranks evidence-backed preference matches before ratings. Unknown amenities stay unknown; explanations and labels use provider evidence, including when AI selects the shortlist. Local demo features are fictional and marked as demo.

Sources: [Google fields](https://developers.google.com/maps/documentation/places/web-service/data-fields), [OSM café tags](https://wiki.openstreetmap.org/wiki/Tag:amenity%3Dcafe).


### Movies, Arts & hangouts, Sports & outdoors

All six cards are enabled. Movies recommends **cinemas**, not movies or screenings. It skips the preference question because the current Google Places / OpenStreetMap sources do not supply date-specific film schedules. “Check showtimes” appears only when the source supplies a venue website. Times in the plan are meetup times, not screening times. No ticket prices or formats are inferred.

Arts asks “What sounds fun?” and searches museum/gallery, marketplace, or explicitly playable board-game venues. Open to anything mixes categories. Google board-game results require a board-game name plus a suitable venue type; OSM requires explicit play tags. Generic game retailers are excluded. Coverage is conservative and incomplete. These are venue listings, not dated exhibitions or scheduled markets; users must confirm market days and venue opening times on the website. No date-specific event inventory is available.

Sports supports walking parks/footways, hiking trails, running parks/tracks, and explicit pickleball, badminton, basketball or tennis venues. A generic sports centre is insufficient evidence for a particular ball sport. Gather does not reserve courts or verify availability. Budget is a planning target for these venue-only scenes; entry/rental prices are not inferred or filtered.

`public/scenes.js` shares scene configuration with APIs. `lib/activities.js` defines evidence filters and demo candidates. `api/update.js` lets the organizer change search area/preferences while retaining the invitation and member time answers; removed preference votes and stale recommendations are cleared. Empty results offer editing; service errors offer retry and editing. Recovery drafts are saved locally.

Verification: `npm test` covers all six lifecycles, frontend creation/invitation restoration, scene switching, provider query contracts with fixtures, Coffee preference rankings, Arts category differences/mixed results, and empty/error recovery. No build command is required. Provider fixture tests are not live provider availability tests. Demo names, addresses and ratings are fictional and explicitly marked as demo.

For deterministic local testing: `PLACES_PROVIDER=demo npm run dev`, open http://localhost:3000, Create a gathering → choose a scene → enter details and dates → Create. Open the member link in a private window, submit availability, then use the organizer link to close answers and select a venue/time. Use `PLACES_PROVIDER=osm` for real OSM venues (network required).
