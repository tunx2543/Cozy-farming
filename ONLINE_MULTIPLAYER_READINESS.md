# Multiplayer Readiness

The game currently has a WebSocket multiplayer prototype and Supabase-backed player-save HTTP endpoints when Supabase is configured. The WebSocket world/economy path is still a prototype and must not be treated as safe for an open public launch.

## Protection added

- Reject WebSocket messages larger than 8 KiB.
- Close connections exceeding 30 messages per second.
- Apply a 650 ms per-connection chat cooldown.
- Limit each room to 32 connected sockets.
- Clamp player coordinates to the current 28 × 18 map bounds and validate movement directions.
- Validate farm actions, animal actions, and supported animal kinds before passing them to the world store.
- Sanitize player names and validate avatar color values.

## Remaining public-launch blockers

1. **Verified WebSocket identity:** room joins still accept a client-supplied player ID and display name. Authenticate the socket with a verified Supabase access token and derive identity from the token.
2. **Per-player farm ownership:** rooms currently share a room-level world state; add owner-scoped farms and explicit visitor permissions.
3. **Server-authoritative economy:** inventory, gold, animal purchases, market listing/buying, and guild contributions are not yet atomically checked against an authenticated player's saved inventory and balance.
4. **Durable shared world state:** the world store persists its world snapshot locally, separately from Supabase player saves. Move shared rooms, guilds, market listings, and transactions into durable database tables before relying on multiplayer persistence.
5. **Atomic transactions and auditability:** use database transactions for item transfers, purchases, listings, and guild contributions; add audit records and abuse/moderation tools.
6. **Operational validation:** test reconnects, concurrent farm actions, backup/restore, database outages, and mobile network interruptions.

Keep the single-player/local save path intact during this migration. Do not reset or delete existing player saves.
