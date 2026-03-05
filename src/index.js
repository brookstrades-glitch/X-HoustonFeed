require('dotenv').config();

const http = require('http');
const { fetchTweets } = require('./ingest');
const { extractIncidents } = require('./extract');
const { geocodeIncidents } = require('./geocode');
const { getPins, storePins } = require('./store');
const { startDynamicScheduler, setSevereWeatherMode } = require('./scheduler');

const PORT = process.env.PORT || 3001;

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------

async function runPipeline() {
  console.log(`[${new Date().toISOString()}] Running pipeline...`);

  // 1. Ingest
  let tweets;
  try {
    tweets = await fetchTweets();
  } catch (err) {
    console.error('Ingest error:', err.message);
    return;
  }
  console.log(`Fetched ${tweets.length} pre-filtered tweets`);
  if (tweets.length === 0) return;

  // 2. Extract
  let incidents;
  try {
    incidents = await extractIncidents(tweets);
  } catch (err) {
    console.error('Extract error:', err.message);
    return;
  }
  console.log(`Extracted ${incidents.length} incidents`);
  if (incidents.length === 0) return;

  // 3. Geocode
  let pins;
  try {
    pins = await geocodeIncidents(incidents);
  } catch (err) {
    console.error('Geocode error:', err.message);
    return;
  }
  console.log(`Geocoded ${pins.length} pins`);
  if (pins.length === 0) return;

  // 4. Store
  const added = storePins(pins);
  console.log(`Stored ${added} new pins`);
}

// ---------------------------------------------------------------------------
// HTTP Server
// ---------------------------------------------------------------------------

function sendJSON(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === '/pins' && req.method === 'GET') {
    try {
      const pins = getPins();
      sendJSON(res, 200, { success: true, count: pins.length, pins });
    } catch (err) {
      sendJSON(res, 500, { success: false, error: err.message });
    }
    return;
  }

  if (url.pathname === '/health' && req.method === 'GET') {
    sendJSON(res, 200, {
      success: true,
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // Severe weather toggle (simple internal endpoint)
  if (url.pathname === '/severe-weather' && req.method === 'GET') {
    const enable = url.searchParams.get('enable') === 'true';
    setSevereWeatherMode(enable);
    sendJSON(res, 200, { success: true, severeWeather: enable });
    return;
  }

  sendJSON(res, 404, { success: false, error: 'Not found' });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

server.listen(PORT, () => {
  console.log(`Houston traffic server listening on port ${PORT}`);
  console.log(`  GET /pins      — active traffic pins`);
  console.log(`  GET /health    — health check`);
  console.log(`  GET /severe-weather?enable=true|false — toggle severe weather mode`);
});

const scheduler = startDynamicScheduler(runPipeline);

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  scheduler.stop();
  server.close(() => process.exit(0));
});

process.on('SIGTERM', () => {
  scheduler.stop();
  server.close(() => process.exit(0));
});
