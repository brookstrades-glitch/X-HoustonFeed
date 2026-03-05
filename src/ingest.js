const fetch = require('node-fetch');
const { TRAFFIC_KEYWORDS, HOUSTON_ROADS } = require('../config/constants');

const BEARER_TOKEN = process.env.TWITTER_BEARER_TOKEN;

const SEARCH_QUERY = [
  '(accident OR crash OR flood OR "road closure" OR "lane closed" OR stalled OR construction OR debris OR "high water" OR "high winds")',
  '(Houston OR #Houston OR #HouTraffic OR #HoustonTraffic)',
  '-is:retweet',
  'lang:en',
].join(' ');

const TWITTER_SEARCH_URL = 'https://api.twitter.com/2/tweets/recent/search';

let sinceId = null;

/**
 * Pre-filters a tweet body to check it contains at least one traffic keyword
 * and at least one Houston road/area name reference.
 */
function preFilter(text) {
  const lower = text.toLowerCase();

  const hasKeyword = TRAFFIC_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));
  if (!hasKeyword) return false;

  const hasRoad = HOUSTON_ROADS.some((road) => lower.includes(road.toLowerCase()));
  return hasRoad;
}

/**
 * Fetches recent tweets matching the Houston traffic query.
 * Uses since_id pagination to avoid reprocessing old tweets.
 * Returns an array of tweet objects { id, text, created_at }.
 */
async function fetchTweets() {
  if (!BEARER_TOKEN) {
    throw new Error('TWITTER_BEARER_TOKEN is not set in environment');
  }

  const params = new URLSearchParams({
    query: SEARCH_QUERY,
    max_results: '100',
    'tweet.fields': 'created_at,text',
  });

  if (sinceId) {
    params.set('since_id', sinceId);
  }

  const url = `${TWITTER_SEARCH_URL}?${params.toString()}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${BEARER_TOKEN}`,
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Twitter API error ${res.status}: ${body}`);
  }

  const json = await res.json();
  const tweets = json.data || [];

  // Update since_id to the newest tweet id for next poll
  if (tweets.length > 0) {
    // Tweets are returned newest-first; first element has the largest id
    sinceId = tweets[0].id;
  }

  // Pre-filter by keywords + road names before handing off to OpenAI
  const filtered = tweets.filter((t) => preFilter(t.text));

  return filtered;
}

module.exports = { fetchTweets };
