# X-HoustonFeed

Real-time Houston traffic incident pipeline. Ingests tweets via Twitter API v2, extracts structured incident data with GPT-4o-mini, geocodes with Google Maps, and serves map-ready pins over HTTP.

## Setup

1. **Clone and install**
   ```bash
   git clone https://github.com/brookstrades-glitch/X-HoustonFeed.git
   cd X-HoustonFeed
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env and fill in your API keys
   ```

3. **Run**
   ```bash
   # Production
   npm start

   # Development (auto-restarts on file changes)
   npm run dev
   ```

The server starts on port `3001` by default (override with `PORT=` in `.env`).

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/pins` | Returns all active (non-expired) traffic pins as JSON |
| `GET` | `/health` | Health check — returns `{ status: "ok", timestamp }` |
| `GET` | `/severe-weather?enable=true` | Toggle severe weather polling mode |

### `/pins` response shape

```json
{
  "success": true,
  "count": 3,
  "pins": [
    {
      "tweet_id": "...",
      "created_at": "2024-01-01T12:00:00.000Z",
      "raw_text": "Major accident on I-10 westbound at Katy Freeway...",
      "street": "I-10",
      "cross_street": "Katy Freeway",
      "direction": "westbound",
      "event_type": "accident",
      "severity": "high",
      "lanes_blocked": 2,
      "confidence": 0.92,
      "lat": 29.7604,
      "lng": -95.3698,
      "icon": "🚨",
      "color": "#E53E3E",
      "expires_at": "2024-01-01T13:00:00.000Z"
    }
  ]
}
```

## Polling Schedule

| Mode | Interval | When |
|------|----------|------|
| Overnight | 15 min | 12:00 AM – 6:00 AM CST |
| Daytime | 5 min | 6:00 AM – 7:00 AM, 9:00 AM – 4:00 PM, 7:00 PM – midnight CST |
| Rush Hour | 3 min | 7:00 – 9:00 AM and 4:00 – 7:00 PM CST |
| Severe Weather | 2 min | When severe weather mode is toggled on |

## Folder Structure

```
X-HoustonFeed/
├── config/
│   └── constants.js        # Bounding box, keywords, roads, intervals, event styles
├── src/
│   ├── ingest.js           # Twitter API v2 fetch + pre-filtering
│   ├── extract.js          # GPT-4o-mini incident extraction
│   ├── geocode.js          # Google Maps geocoding + bounds validation
│   ├── store.js            # JSON persistence, deduplication, expiry
│   ├── scheduler.js        # Dynamic interval scheduler
│   └── index.js            # Orchestrator + HTTP server
├── data/                   # Runtime data (gitignored)
│   └── incidents.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Firebase Migration

`src/store.js` is designed for easy Firebase swap. Replace the two functions:

- **`loadPins()`** — swap `fs.readFileSync` read with a Firestore `collection.get()` query
- **`savePins(pins)`** — swap `fs.writeFileSync` write with Firestore batch writes

All other code remains unchanged.

```js
// Firebase example (replace loadPins / savePins in store.js)
const admin = require('firebase-admin');
const db = admin.firestore();

async function loadPins() {
  const snap = await db.collection('pins').get();
  return snap.docs.map(d => d.data());
}

async function savePins(pins) {
  const batch = db.batch();
  pins.forEach(pin => {
    const ref = db.collection('pins').doc(pin.tweet_id);
    batch.set(ref, pin);
  });
  await batch.commit();
}
```
