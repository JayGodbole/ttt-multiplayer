# Tic-Tac-Toe — Multiplayer

Real-time, room-based multiplayer Tic-Tac-Toe. One player **creates a room** and
gets a 4-letter code; a friend **joins** with that code and they play live.

Built with **Node.js + Express + WebSockets (`ws`)**. The server is authoritative
(validates every move), so cheating from the client is not possible.

## Features

- Create / join rooms with short codes (e.g. `JB6A`)
- Real-time moves over WebSockets
- Turn enforcement & win/draw detection on the server
- Winning line highlighted
- Rematch (both players must agree)
- In-room chat
- Disconnect handling + keep-alive ping

## Run locally

```bash
cd ttt-multiplayer
npm install
npm start
```

Then open **http://localhost:3000** in two browser tabs (or two devices on the
same network). Create a room in one, copy the code, join from the other.

Change the port with an env var:

```bash
PORT=8080 npm start
```

## Project structure

```
ttt-multiplayer/
├── server.js          # Express + WebSocket game server (authoritative)
├── package.json
├── public/
│   └── index.html     # Self-contained client (UI + WebSocket logic)
└── README.md
```

## How it works

| Client → Server | Purpose                       |
|-----------------|-------------------------------|
| `create`        | Make a new room, become X     |
| `join`          | Join a room by code, become O |
| `move`          | Play cell `index` (0–8)       |
| `rematch`       | Vote to start a new game      |
| `chat`          | Send a chat message           |

| Server → Client    | Purpose                                 |
|--------------------|-----------------------------------------|
| `created`/`joined` | Confirm room + your symbol              |
| `state`            | Full game state (board, turn, winner…)  |
| `chat`             | Broadcast chat                          |
| `opponent_joined` / `opponent_left` | Presence updates       |
| `error`            | e.g. room not found / full              |

## Deploying

Any Node host works (Render, Railway, Fly.io, a VPS, etc.). The server reads
`process.env.PORT`. WebSockets auto-upgrade to `wss://` when served over HTTPS.
