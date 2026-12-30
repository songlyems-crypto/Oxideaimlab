const crypto = require("node:crypto");

const VALID_TEAM_SIZES = new Set([1, 2, 3, 4, 5]);
const rooms = new Map();
const queues = new Map();

function makeRoomCode() {
  let code;
  do { code = crypto.randomBytes(3).toString("hex").toUpperCase(); }
  while (rooms.has(code));
  return code;
}

function createRoom(ownerId, teamSize, isPrivate = true) {
  if (!VALID_TEAM_SIZES.has(teamSize)) throw new Error("INVALID_TEAM_SIZE");
  const room = { code: makeRoomCode(), teamSize, isPrivate, players: [ownerId], started: false, createdAt: Date.now() };
  rooms.set(room.code, room);
  return room;
}

function joinRoom(code, playerId) {
  const room = rooms.get(String(code || "").toUpperCase());
  if (!room) throw new Error("ROOM_NOT_FOUND");
  if (room.started) throw new Error("MATCH_ALREADY_STARTED");
  if (room.players.includes(playerId)) return room;
  if (room.players.length >= room.teamSize * 2) throw new Error("ROOM_FULL");
  room.players.push(playerId);
  return room;
}

function leaveRoom(code, playerId) {
  const room = rooms.get(String(code || "").toUpperCase());
  if (!room) return null;
  room.players = room.players.filter(id => id !== playerId);
  if (!room.players.length) { rooms.delete(room.code); return null; }
  return room;
}

function joinQueue(playerId, teamSize) {
  if (!VALID_TEAM_SIZES.has(teamSize)) throw new Error("INVALID_TEAM_SIZE");
  const key = String(teamSize);
  if (!queues.has(key)) queues.set(key, []);
  const queue = queues.get(key);
  if (!queue.includes(playerId)) queue.push(playerId);
  const needed = teamSize * 2;
  if (queue.length < needed) return null;
  const players = queue.splice(0, needed);
  const room = createRoom(players[0], teamSize, false);
  room.players = players;
  room.started = true;
  return room;
}

function removeFromQueues(playerId) {
  for (const queue of queues.values()) {
    const index = queue.indexOf(playerId);
    if (index !== -1) queue.splice(index, 1);
  }
}

module.exports = { rooms, createRoom, joinRoom, leaveRoom, joinQueue, removeFromQueues };
