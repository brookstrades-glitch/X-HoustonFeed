const { POLL_INTERVALS, RUSH_HOURS } = require('../config/constants');

let severeWeatherMode = false;

/**
 * Returns the current hour in CST (UTC-6, no DST adjustment — approximate).
 * For production accuracy, use a proper timezone library.
 */
function getCSTHour() {
  const now = new Date();
  // CST = UTC - 6 hours
  const utcHour = now.getUTCHours();
  return (utcHour - 6 + 24) % 24;
}

/**
 * Returns true if the given CST hour falls within a rush hour window.
 */
function isRushHour(hour) {
  return RUSH_HOURS.some(({ start, end }) => hour >= start && hour < end);
}

/**
 * Returns the appropriate poll interval in milliseconds based on current conditions.
 */
function getCurrentInterval() {
  if (severeWeatherMode) return POLL_INTERVALS.SEVERE_WEATHER;

  const hour = getCSTHour();

  // Overnight: midnight to 6 AM (0–5)
  if (hour >= 0 && hour < 6) return POLL_INTERVALS.OVERNIGHT;

  if (isRushHour(hour)) return POLL_INTERVALS.RUSH_HOUR;

  return POLL_INTERVALS.DAYTIME;
}

/**
 * Enables or disables severe weather mode, which forces the shortest poll interval.
 */
function setSevereWeatherMode(enabled) {
  severeWeatherMode = Boolean(enabled);
  console.log(`Severe weather mode: ${severeWeatherMode ? 'ON' : 'OFF'}`);
}

/**
 * Runs a task function on a dynamic schedule.
 * The interval is re-evaluated after each execution.
 * Returns a controller object with a stop() method.
 */
function startDynamicScheduler(task) {
  let timer = null;
  let running = false;

  async function runAndReschedule() {
    running = true;
    try {
      await task();
    } catch (err) {
      console.error('Scheduled task error:', err.message);
    } finally {
      running = false;
      const interval = getCurrentInterval();
      console.log(`Next poll in ${interval / 1000}s (${getModeName()})`);
      timer = setTimeout(runAndReschedule, interval);
    }
  }

  function getModeName() {
    if (severeWeatherMode) return 'SEVERE_WEATHER';
    const hour = getCSTHour();
    if (hour >= 0 && hour < 6) return 'OVERNIGHT';
    if (isRushHour(hour)) return 'RUSH_HOUR';
    return 'DAYTIME';
  }

  // Start immediately
  runAndReschedule();

  return {
    stop() {
      if (timer) clearTimeout(timer);
    },
    setSevereWeather: setSevereWeatherMode,
    getCurrentInterval,
  };
}

module.exports = { startDynamicScheduler, setSevereWeatherMode, getCurrentInterval };
