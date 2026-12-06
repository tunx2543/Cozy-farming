# Online Multiplayer Readiness

This repository already contains a WebSocket multiplayer prototype. The current implementation is **not production-ready for a public online launch**.

## Existing prototype capabilities

- WebSocket connection at `/ws`
- Room join/leave and player movement broadcasts
- Shared room farm tiles and animal actions
- Room chat, festival attendance, guilds, and a global market UI
- A local JSON world snapshot written to `data/sunvale-world.json`

## Hardening included in this branch

- Reject WebSocket messages larger than 8 KiB
- Close connections that exceed 30 messages per second
- Apply a 650 ms per-connection chat cooldown

These limits reduce accidental flooding; they do not establish player identity or prevent economy exploits.

## Launch blockers to resolve before inviting public players

1. **Authentication and identity:** `join_room` currently trusts client-supplied player IDs and names. Add verified account tokens and derive player identity on the server.
2. **Private farm ownership:** the current room model shares farm tiles and animals among everyone in a room. Introduce owner-scoped farm instances and explicit visitor permissions.
3. **Server-authoritative inventory/economy:** player inventory is currently stored in browser local storage. Market listing, buying, guild contribution, and animal purchase messages must be validated against server-owned balances and inventories. Never accept client-supplied prices, quantities, gold, or crop contributions as proof of ownership.
4. **Durable database:** `WorldStore` currently writes a JSON file to the local filesystem. Render free web services use an ephemeral filesystem, so this is not durable across service restarts/redeploys. Move player, farm, guild, market, and transaction state to a managed database before launch.
5. **Concurrency and transactions:** market purchase/listing and inventory transfers must be atomic to prevent double purchases or item duplication.
6. **Abuse controls:** add per-account action limits, payload schemas, room capacity limits, moderation tools, and audit logs.
7. **Operational readiness:** test reconnects, simultaneous farm actions, backup/restore, database failure, and mobile network interruptions.

## Recommended rollout

- Phase 1: verified accounts, persistent database, per-player farms, server-authoritative inventory and economy.
- Phase 2: friends, visitor permissions, room presence, chat moderation, and cooperative farm actions.
- Phase 3: public market, guild progression, events, matchmaking/room capacity, backups, and load testing.

Keep the current single-player/local save path available during migration. Do not delete existing local saves or reset world data as part of the online conversion.
