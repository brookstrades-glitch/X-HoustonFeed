// Houston bounding box (SW corner to NE corner)
const HOUSTON_BOUNDS = {
  south: 29.5237,
  north: 30.1105,
  west: -95.7835,
  east: -94.9143,
};

// City center fallback coords
const HOUSTON_CENTER = { lat: 29.7604, lng: -95.3698 };

// Traffic/incident keywords for pre-filtering tweets
const TRAFFIC_KEYWORDS = [
  'accident', 'crash', 'wreck', 'collision',
  'flood', 'flooding', 'high water',
  'road closure', 'lane blocked', 'lanes blocked', 'lane closed',
  'construction', 'work zone',
  'stalled', 'stalled vehicle', 'disabled vehicle',
  'high winds', 'debris',
  'traffic', 'backup', 'congestion', 'gridlock',
  'fender bender', 'rollover', 'overturned',
];

// Houston major roads and highways for pre-filtering
const HOUSTON_ROADS = [
  // Interstates
  'I-10', 'I-45', 'I-69', 'I-610', 'I-290', 'I-59',
  // Beltways / loops
  'Beltway 8', 'Sam Houston Tollway', 'Loop 610', 'West Loop', 'South Loop', 'North Loop', 'East Loop',
  // US/State highways
  'US-59', 'US-90', 'US-290', 'TX-6', 'TX-8', 'TX-35', 'TX-99', 'Grand Parkway',
  'Hwy 6', 'Highway 6', 'Hwy 59', 'Highway 59', 'Hwy 90', 'Highway 90',
  // Named freeways
  'Katy Freeway', 'Gulf Freeway', 'Southwest Freeway', 'North Freeway', 'East Freeway',
  'Eastex Freeway', 'Bellaire', 'Westheimer', 'Memorial Drive', 'Richmond',
  // Major surface streets
  'Main St', 'Kirby', 'Montrose', 'Shepherd', 'Durham', 'Washington Ave',
  'Fannin', 'Travis', 'Louisiana', 'Smith St',
  'Wayside', 'Telephone Rd', 'Broadway', 'Harrisburg',
  // Common area names in traffic context
  'Houston', 'Heights', 'Galleria', 'Greenway', 'Midtown', 'Montrose',
  'Memorial', 'Katy', 'Sugar Land', 'Pasadena', 'Pearland', 'The Woodlands',
  'Spring', 'Humble', 'Baytown', 'Clear Lake', 'Missouri City',
];

// Poll intervals in milliseconds
const POLL_INTERVALS = {
  SEVERE_WEATHER: 2 * 60 * 1000,   // 2 minutes
  RUSH_HOUR:      3 * 60 * 1000,   // 3 minutes
  DAYTIME:        5 * 60 * 1000,   // 5 minutes
  OVERNIGHT:     15 * 60 * 1000,   // 15 minutes
};

// Rush hour windows (CST hour ranges, 24h)
const RUSH_HOURS = [
  { start: 7, end: 9 },    // morning 7–9 AM
  { start: 16, end: 19 },  // evening 4–7 PM
];

// Event icons and colors per event type
const EVENT_STYLES = {
  accident: {
    icon: '🚨',
    color: '#E53E3E',   // red
  },
  flood: {
    icon: '🌊',
    color: '#3182CE',   // blue
  },
  road_closure: {
    icon: '🚧',
    color: '#D69E2E',   // amber
  },
  construction: {
    icon: '🏗️',
    color: '#ED8936',   // orange
  },
  stalled_vehicle: {
    icon: '🚗',
    color: '#718096',   // gray
  },
  high_winds: {
    icon: '💨',
    color: '#805AD5',   // purple
  },
  debris: {
    icon: '⚠️',
    color: '#DD6B20',   // dark orange
  },
  other: {
    icon: '📍',
    color: '#2D3748',   // dark gray
  },
};

// Pin expiry durations in milliseconds by severity
const EXPIRY_DURATIONS = {
  high:   60 * 60 * 1000,   // 1 hour
  medium: 45 * 60 * 1000,   // 45 minutes
  low:    30 * 60 * 1000,   // 30 minutes
};

// Max seen tweet IDs to track
const MAX_SEEN_TWEETS = 5000;

module.exports = {
  HOUSTON_BOUNDS,
  HOUSTON_CENTER,
  TRAFFIC_KEYWORDS,
  HOUSTON_ROADS,
  POLL_INTERVALS,
  RUSH_HOURS,
  EVENT_STYLES,
  EXPIRY_DURATIONS,
  MAX_SEEN_TWEETS,
};
