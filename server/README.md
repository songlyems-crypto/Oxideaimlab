# WILDLAND SURVIVAL Online Server

This Node.js WebSocket service provides the online server browser, temporary private rooms, and random matchmaking for 1v1 through 5v5.

## Deploy with Render

The root `render.yaml` Blueprint defines the web service and one PostgreSQL database. The service receives the database connection automatically through `DATABASE_URL`. The six logical game servers (Official 1X, 2X, 3X, 5X, 10X, and 50X) share this database while their saved player profiles are tagged by server ID.

1. Open the Render Dashboard and open the Blueprint connected to this repository and branch.
2. Sync the Blueprint and review the proposed changes. It should add the `wildland-survival-db` PostgreSQL resource and connect it to the web service.
3. Apply the Blueprint changes and wait for the database and web service to become available.
4. Check `/health` and confirm that the database reports all six logical server connections as configured and connected.
5. Check `/servers`; it returns the six configured server entries.

If the existing Render service is not managed by this Blueprint, create a PostgreSQL database in Render and add its **Internal Database URL** to the web service as `DATABASE_URL`, then redeploy.

Render's free PostgreSQL plan is temporary and expires after its trial period. Use a suitable paid database plan before the free database expires if the game needs uninterrupted persistent storage. The web service can remain on its free compute plan.

The free web service may sleep after inactivity; its first connection after sleeping can take a little while. Room lists and matchmaking queues are in memory, so they reset whenever the service restarts.

## WebSocket messages

Client requests: `create_room`, `join_room`, `leave_room`, `join_queue`, `cancel_queue`, `player_state`, `ping`.

Server events: `connected`, `room_created`, `room_joined`, `room_updated`, `match_started`, `match_found`, `player_state`, `queue_joined`, `queue_cancelled`, `error`.

No public text chat is implemented.
