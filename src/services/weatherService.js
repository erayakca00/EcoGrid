const axios = require('axios');

let cachedCloudCover = 20;
let lastFetchTime = 0;
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes in milliseconds

async function getCloudCoverage() {
  const API_KEY = process.env.WEATHER_API_KEY;
  const now = Date.now();

  // 1. If we have fresh data in the cache, use it!
  if (now - lastFetchTime < CACHE_DURATION) {
    return cachedCloudCover;
  }

  // 2. Otherwise, try to fetch new data
  try {
    if (!API_KEY || API_KEY.includes('your_real_key')) throw new Error('No Key');

    const lat = 38.61;
    const lon = 27.42;
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}`;

    const response = await axios.get(url);
    cachedCloudCover = response.data.clouds.all;
    lastFetchTime = now;

    console.log(`🌤️ Weather Service: Fresh data fetched (${cachedCloudCover}%)`);
    return cachedCloudCover;

  } catch (error) {
    // If API 401s or fails, we use the last known value (or 20)
    console.log('☁️ Weather Service: Using cached/baseline data.');
    return cachedCloudCover; 
  }
}

module.exports = { getCloudCoverage };