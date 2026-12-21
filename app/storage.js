// All saved data goes through this file, so it can be swapped for a database later.
// localStorage is per browser: an ID used on one phone is not known to another.

const KEY = "treasureHunt.v2";
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I/L

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && data.players) return data;
  } catch {
    // Unreadable data: start fresh.
  }
  return { activeId: null, players: {} };
}

function write(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

function newGiftCode(players) {
  const used = Object.values(players).map((p) => p.code);
  let code;
  do {
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    code = "GIFT-" + Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
  } while (used.includes(code));
  return code;
}

export function getActivePlayer() {
  const { activeId, players } = read();
  return activeId && players[activeId] ? { id: activeId, ...players[activeId] } : null;
}

// Starts a new player, or resumes an unfinished one. Returns an error message or null.
export function startPlayer(input) {
  const trimmed = input.trim();
  if (!/^\d{1,6}$/.test(trimmed)) return "Enter your ID using numbers only, up to 6 digits.";
  const id = String(Number(trimmed)); // 007 and 7 are the same ID
  if (id === "0") return "Enter an ID higher than 0.";

  const data = read();
  if (data.players[id]?.code) return `ID ${id} has already played. Please use a different ID.`;
  data.players[id] ??= { done: [], code: null, collectedAt: null };
  data.activeId = id;
  write(data);
  return null;
}

export function completeStop(playerId, stopId, totalStops) {
  const data = read();
  const player = data.players[playerId];
  if (!player || player.done.includes(stopId)) return;
  player.done.push(stopId);
  if (player.done.length === totalStops) player.code = newGiftCode(data.players);
  write(data);
}

export function markCollected(playerId) {
  const data = read();
  const player = data.players[playerId];
  if (!player?.code || player.collectedAt) return;
  player.collectedAt = new Date().toISOString();
  write(data);
}

export function signOut() {
  write({ ...read(), activeId: null });
}
