const fetch = require('node-fetch');
const { HOUSTON_BOUNDS, HOUSTON_CENTER, EVENT_STYLES, EXPIRY_DURATIONS } = require('../config/constants');

const GOOGLE_MAPS_KEY = process.env.GOOGLE_MAPS_KEY;
const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

/**
 * Returns true if coords fall within Houston bounding box.
 */
function inHoustonBounds(lat, lng) {
  return (
    lat >= HOUSTON_BOUNDS.south &&
    lat <= HOUSTON_BOUNDS.north &&
    lng >= HOUSTON_BOUNDS.west &&
    lng <= HOUSTON_BOUNDS.east
  );
}

/**
 * Calls Google Maps Geocoding API for a street address in Houston, TX.
 * Returns { lat, lng } or null.
 */
async function geocodeAddress(address) {
  if (!GOOGLE_MAPS_KEY) {
    throw new Error('GOOGLE_MAPS_KEY is not set in environment');
  }

  const query = `${address}, Houston, TX`;
  const params = new URLSearchParams({ address: query, key: GOOGLE_MAPS_KEY });
  const url = `${GEOCODE_URL}?${params.toString()}`;

  const res = await fetch(url);
  if (!res.ok) {
    console.error(`Geocode HTTP error ${res.status}`);
    return null;
  }

  const json = await res.json();
  if (json.status !== 'OK' || !json.results?.length) {
    return null;
  }

  const loc = json.results[0].geometry.location;
  return { lat: loc.lat, lng: loc.lng };
}

/**
 * Builds the address string from incident data.
 */
function buildAddress(incident) {
  if (incident.street && incident.cross_street) {
    return `${incident.street} and ${incident.cross_street}`;
  }
  if (incident.street) {
    return incident.street;
  }
  return null;
}

/**
 * Geocodes an incident and builds the final map pin object.
 * Falls back to city center for high-confidence incidents with no geocodable address.
 * Returns null if we can't determine a valid Houston location.
 */
async function buildPin(incident) {
  const address = buildAddress(incident);
  let coords = null;

  if (address) {
    coords = await geocodeAddress(address);

    // Validate coords are inside Houston bounds
    if (coords && !inHoustonBounds(coords.lat, coords.lng)) {
      console.warn(`Geocoded coords out of Houston bounds for "${address}": ${coords.lat}, ${coords.lng}`);
      coords = null;
    }
  }

  // Fallback to city center for high-confidence incidents
  if (!coords) {
    if (incident.confidence >= 0.8) {
      coords = { lat: HOUSTON_CENTER.lat, lng: HOUSTON_CENTER.lng };
    } else {
      return null;
    }
  }

  const eventStyle = EVENT_STYLES[incident.event_type] || EVENT_STYLES.other;
  const expiryMs = EXPIRY_DURATIONS[incident.severity] || EXPIRY_DURATIONS.low;
  const expiresAt = new Date(Date.now() + expiryMs).toISOString();

  return {
    tweet_id: incident.tweet_id,
    created_at: incident.created_at,
    raw_text: incident.raw_text,
    street: incident.street,
    cross_street: incident.cross_street,
    direction: incident.direction,
    event_type: incident.event_type,
    severity: incident.severity,
    lanes_blocked: incident.lanes_blocked,
    confidence: incident.confidence,
    lat: coords.lat,
    lng: coords.lng,
    icon: eventStyle.icon,
    color: eventStyle.color,
    expires_at: expiresAt,
  };
}

/**
 * Geocodes an array of incidents, returning successfully pinned ones.
 */
async function geocodeIncidents(incidents) {
  const pins = [];
  for (const incident of incidents) {
    try {
      const pin = await buildPin(incident);
      if (pin) pins.push(pin);
    } catch (err) {
      console.error('Geocode error for incident:', incident.tweet_id, err.message);
    }
  }
  return pins;
}

module.exports = { geocodeIncidents };
