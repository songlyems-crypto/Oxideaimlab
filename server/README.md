# Wildland Survival Online Server

This Node.js WebSocket service provides server listing, player presence, world-state synchronization, account sessions and persistence for the Wildland Survival client. The older temporary room/matchmaking helpers are separate from the main survival-server flow.

## Deploy with Render

1. Open Render and choose **New → Blueprint**.
2. Connect the `songlyems-crypto/Oxideaimlab` repository.
3. Select the **`v2-rust-core`** branch. The `main` branch is an older project baseline and does not contain the current browser game.
4. Review `render.yaml`; it defines the web service and a PostgreSQL database.
5. Deploy the Blueprint and check the service health endpoint: `/health`.

The current client uses the fixed endpoint `wss://wildland-survival-server.onrender.com` in `js/network.js`. If the deployed Render service has a different hostname, update that client URL and rebuild the Android APK. The current game UI does not provide a field for pasting a server URL.

## Database layout

The current `render.yaml` provides one `DATABASE_URL`. Because `DATABASE_URL` takes precedence in `server/db.js`, all six logical server modes share this one physical PostgreSQL database. Their world/resource rows are separated using `server_id`; accounts and cross-server save records use shared tables. This does **not** mean six separate PostgreSQL databases are connected.

To operate six physically separate databases, leave `DATABASE_URL` unset and configure all six `DATABASE_URL_*` variables shown in `.env.example`.

## Operational notes

- The free service may sleep after inactivity; its first connection can take a little while.
- Private rooms and matchmaking queues in `server/rooms.js` are held in memory and reset when the service restarts.
- CI checks JavaScript syntax and builds the APK; it does not prove live PostgreSQL health or two-device multiplayer behavior.
- Never commit real database credentials or account secrets.

## WebSocket room helper messages

Client requests: `create_room`, `join_room`, `leave_room`, `join_queue`, `cancel_queue`, `player_state`, `ping`.

Server events: `connected`, `room_created`, `room_joined`, `room_updated`, `match_started`, `match_found`, `player_state`, `queue_joined`, `queue_cancelled`, `error`.

No public text chat is implemented.
