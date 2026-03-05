const fetch = require('node-fetch');

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';
const DELAY_MS = 250;

const SYSTEM_PROMPT = `You are a Houston traffic incident extractor.
Given a tweet, extract structured incident information.
Respond ONLY with a valid JSON object — no markdown, no extra text.

JSON schema:
{
  "street": string | null,
  "cross_street": string | null,
  "direction": string | null,
  "event_type": "accident" | "flood" | "road_closure" | "construction" | "stalled_vehicle" | "high_winds" | "debris" | "other",
  "severity": "high" | "medium" | "low",
  "lanes_blocked": number | null,
  "is_houston": boolean,
  "confidence": number  // 0.0 to 1.0
}

Rules:
- is_houston must be true only if the incident is clearly in Houston or greater Houston metro area
- confidence reflects how certain you are this is a real, locatable Houston traffic incident
- severity "high" = major crash / road closure / flooding; "medium" = partial blockage; "low" = minor stall or debris`;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calls OpenAI GPT-4o-mini to extract incident data from tweet text.
 * Returns null if extraction fails, confidence is low, or not Houston.
 */
async function extractIncident(tweet) {
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not set in environment');
  }

  const body = {
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: tweet.text },
    ],
    temperature: 0,
    max_tokens: 300,
  };

  const res = await fetch(OPENAI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error(`OpenAI error ${res.status}: ${err}`);
    return null;
  }

  const json = await res.json();
  const raw = json.choices?.[0]?.message?.content?.trim();
  if (!raw) return null;

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.error('Failed to parse OpenAI JSON:', raw);
    return null;
  }

  // Drop non-Houston results
  if (!parsed.is_houston) return null;

  // Drop low-confidence results (threshold: 0.6)
  if (parsed.confidence < 0.6) return null;

  return {
    tweet_id: tweet.id,
    created_at: tweet.created_at,
    raw_text: tweet.text,
    ...parsed,
  };
}

/**
 * Processes an array of tweets through OpenAI with 250ms delay between calls.
 * Returns array of successfully extracted incidents.
 */
async function extractIncidents(tweets) {
  const results = [];

  for (const tweet of tweets) {
    const incident = await extractIncident(tweet);
    if (incident) {
      results.push(incident);
    }
    await delay(DELAY_MS);
  }

  return results;
}

module.exports = { extractIncidents };
