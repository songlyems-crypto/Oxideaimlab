# Wildland Survival Online Server

This Node.js WebSocket service provides temporary private rooms and random matchmaking for 1v1 through 5v5.

## Deploy with Render

1. Open the Render dashboard and choose **New → Blueprint**.
2. Connect the `songlyems-crypto/Oxideaimlab` GitHub repository.
3. Select the `main` branch and review the `render.yaml` service definition.
4. Deploy the Blueprint.
5. When the service is live, copy its public URL (for example, `https://your-service.onrender.com`).
6. In Wildland Survival, open **ONLINE**, paste that URL, and tap **Bağlan**. The game converts HTTPS to secure WebSocket automatically.

The free service may sleep after inactivity; its first connection after sleeping can take a little while. The room list is in memory, so rooms and queues reset whenever the service restarts.

## WebSocket messages

Client requests: `create_room`, `join_room`, `leave_room`, `join_queue`, `cancel_queue`, `player_state`, `ping`.

Server events: `connected`, `room_created`, `room_joined`, `room_updated`, `match_started`, `match_found`, `player_state`, `queue_joined`, `queue_cancelled`, `error`.

No public text chat is implemented.
