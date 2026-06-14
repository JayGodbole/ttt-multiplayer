// Multiplayer Tic-Tac-Toe server
// Express serves the client; ws handles real-time room-based gameplay.

import express from "express";
import http from "http";
import { WebSocketServer } from "ws";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.static(path.join(__dirname, "public")));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 3000;

// rooms: code -> { code, players: [{ws, symbol, name}], board, turn, winner, rematchVotes:Set }
const rooms = new Map();

const EMPTY_BOARD = () => Array(9).fill(null);

function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars
  let code;
  do {
    code = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  } while (rooms.has(code));
  return code;
}

function send(ws, type, payload = {}) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify({ type, ...payload }));
}

function broadcast(room, type, payload = {}) {
  room.players.forEach((p) => send(p.ws, type, payload));
}

function checkWinner(b) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  for (const [a, c, d] of lines) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line: [a, c, d] };
  }
  if (b.every((x) => x !== null)) return { winner: "draw", line: null };
  return null;
}

function roomState(room) {
  return {
    code: room.code,
    board: room.board,
    turn: room.turn,
    players: room.players.map((p) => ({ symbol: p.symbol, name: p.name })),
    winner: room.winner ? room.winner.winner : null,
    line: room.winner ? room.winner.line : null,
    full: room.players.length >= 2,
  };
}

function pushState(room) {
  room.players.forEach((p) => send(p.ws, "state", { ...roomState(room), you: p.symbol }));
}

function startGame(room) {
  room.board = EMPTY_BOARD();
  room.turn = "X";
  room.winner = null;
  room.rematchVotes = new Set();
}

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.on("pong", () => (ws.isAlive = true));

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === "create") {
      const code = genCode();
      const room = { code, players: [], board: EMPTY_BOARD(), turn: "X", winner: null, rematchVotes: new Set() };
      rooms.set(code, room);
      const player = { ws, symbol: "X", name: (msg.name || "Player 1").slice(0, 16) };
      room.players.push(player);
      ws.roomCode = code;
      send(ws, "created", { code, you: "X" });
      pushState(room);
      return;
    }

    if (msg.type === "join") {
      const code = (msg.code || "").toUpperCase().trim();
      const room = rooms.get(code);
      if (!room) return send(ws, "error", { message: "Room not found." });
      if (room.players.length >= 2) return send(ws, "error", { message: "Room is full." });
      const player = { ws, symbol: "O", name: (msg.name || "Player 2").slice(0, 16) };
      room.players.push(player);
      ws.roomCode = code;
      startGame(room);
      send(ws, "joined", { code, you: "O" });
      broadcast(room, "opponent_joined", {});
      pushState(room);
      return;
    }

    if (msg.type === "move") {
      const room = rooms.get(ws.roomCode);
      if (!room || room.winner) return;
      if (room.players.length < 2) return;
      const player = room.players.find((p) => p.ws === ws);
      if (!player || player.symbol !== room.turn) return;
      const i = msg.index;
      if (typeof i !== "number" || i < 0 || i > 8 || room.board[i]) return;
      room.board[i] = player.symbol;
      room.winner = checkWinner(room.board);
      if (!room.winner) room.turn = room.turn === "X" ? "O" : "X";
      pushState(room);
      return;
    }

    if (msg.type === "rematch") {
      const room = rooms.get(ws.roomCode);
      if (!room || !room.winner) return;
      room.rematchVotes.add(ws);
      if (room.rematchVotes.size >= room.players.length && room.players.length === 2) {
        startGame(room);
        broadcast(room, "rematch_started", {});
        pushState(room);
      } else {
        broadcast(room, "rematch_requested", { count: room.rematchVotes.size });
      }
      return;
    }

    if (msg.type === "chat") {
      const room = rooms.get(ws.roomCode);
      if (!room) return;
      const player = room.players.find((p) => p.ws === ws);
      const text = String(msg.text || "").slice(0, 200);
      if (!text.trim()) return;
      broadcast(room, "chat", { name: player ? player.name : "?", text });
      return;
    }
  });

  ws.on("close", () => {
    const room = rooms.get(ws.roomCode);
    if (!room) return;
    room.players = room.players.filter((p) => p.ws !== ws);
    if (room.players.length === 0) {
      rooms.delete(room.code);
    } else {
      room.winner = null;
      broadcast(room, "opponent_left", {});
      pushState(room);
    }
  });
});

// Keep-alive ping to drop dead connections
const interval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);
wss.on("close", () => clearInterval(interval));

server.listen(PORT, () => {
  console.log(`Tic-Tac-Toe server running on http://localhost:${PORT}`);
});
