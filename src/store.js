const fs = require('fs');
const path = require('path');
const { MAX_SEEN_TWEETS } = require('../config/constants');

const DATA_DIR = path.join(__dirname, '..', 'data');
const INCIDENTS_FILE = path.join(DATA_DIR, 'incidents.json');

// In-memory state
let seenTweetIds = [];

/**
 * Ensures data directory exists.
 */
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

// ---------------------------------------------------------------------------
// Save / load — swap these two functions for Firebase later
// ---------------------------------------------------------------------------

/**
 * Loads pins from disk. Returns [] on error or missing file.
 */
function loadPins() {
  try {
    const raw = fs.readFileSync(INCIDENTS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/**
 * Saves pins array to disk.
 */
function savePins(pins) {
  ensureDataDir();
  fs.writeFileSync(INCIDENTS_FILE, JSON.stringify(pins, null, 2), 'utf8');
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Returns all non-expired pins from storage.
 * Automatically purges expired entries and persists the cleaned list.
 */
function getPins() {
  const now = Date.now();
  const all = loadPins();
  const active = all.filter((pin) => new Date(pin.expires_at).getTime() > now);

  // Persist cleaned list if any pins were removed
  if (active.length !== all.length) {
    savePins(active);
  }

  return active;
}

/**
 * Adds new pins to storage, deduplicating by tweet_id.
 * Also tracks seen tweet IDs (capped at MAX_SEEN_TWEETS).
 */
function storePins(newPins) {
  const existing = loadPins();
  const existingIds = new Set(existing.map((p) => p.tweet_id));

  const toAdd = newPins.filter((pin) => {
    if (existingIds.has(pin.tweet_id)) return false;
    if (seenTweetIds.includes(pin.tweet_id)) return false;
    return true;
  });

  if (toAdd.length === 0) return 0;

  const merged = [...existing, ...toAdd];
  savePins(merged);

  // Track seen IDs, cap at MAX_SEEN_TWEETS
  seenTweetIds.push(...toAdd.map((p) => p.tweet_id));
  if (seenTweetIds.length > MAX_SEEN_TWEETS) {
    seenTweetIds = seenTweetIds.slice(seenTweetIds.length - MAX_SEEN_TWEETS);
  }

  return toAdd.length;
}

module.exports = { getPins, storePins };
