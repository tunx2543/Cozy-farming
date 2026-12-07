# Supabase persistence setup

This branch adds a server-only Supabase persistence adapter for Cozy Farming.

## Render environment variables

Set these on the Cozy-farming Render web service (merge with existing variables; do not replace all variables):

- `SUPABASE_URL=https://fkrvgnabnjcwcxgaufjm.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY=<server-side secret from Supabase Dashboard → Project Settings → API Keys>`

Never put the service-role key in Vite variables, browser code, GitHub, or `.env.example`.

## API

- `GET /api/persistence/status` reports whether the server has its Supabase credentials. It never returns secrets.
- `GET /api/player/save` loads the authenticated user's save.
- `PUT /api/player/save` writes `{ "saveData": { ... } }` for the authenticated user.

Save endpoints require `Authorization: Bearer <Supabase access token>`. The server validates the token with Supabase Auth and derives the user ID from the verified response. It never trusts a user ID supplied by the browser. Save payloads are limited to 256 KiB.

## Current integration boundary

The existing game still uses its legacy browser `localStorage` save key (`sunvale_harvest_player_v1`) and the multiplayer world store still uses `data/sunvale-world.json`. This change does not silently migrate or delete either source. The UI must be connected to Supabase Auth and these endpoints in a separate, tested change before player saves move to the cloud.

World rooms, global state, guilds, market listings, and room chat are not yet moved from the JSON world store. They remain server-side only. Do not expose service-role credentials to the client.

## Safe rollout

1. Add the two Render environment variables.
2. Deploy this branch after review.
3. Confirm `/api/persistence/status` returns `configured: true`.
4. Complete and test the browser Auth + save synchronization flow.
5. Back up the current JSON world file before implementing world-state migration.
