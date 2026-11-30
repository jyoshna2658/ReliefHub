/**
 * Weather Adapter Interface & Mock Implementation
 * 
 * Replace with OpenWeatherMap / IMD API in production:
 * `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${API_KEY}`
 */

class WeatherAdapter {
  /**
   * Get current disaster weather conditions & flood advisory
   * @param {number} [lat=13.0827]
   * @param {number} [lng=80.2707]
   * @returns {Promise<Object>}
   */
  async getCurrentWeather(lat = 13.0827, lng = 80.2707) {
    return {
      location: 'Chennai Met Area, Tamil Nadu',
      coordinates: { lat, lng },
      condition: 'Heavy Cyclonic Rain & Inundation',
      severity: 'RED_ALERT',
      rainfallRateMmPerHour: 68.5,
      windSpeedKmh: 75,
      waterLevelAlert: 'Adyar & Cooum Rivers Overflow Warning',
      forecastSummary: 'Continuous heavy rainfall expected for next 18 hours due to Bay of Bengal deep depression. Low-lying areas vulnerable to severe waterlogging.',
      updatedAt: new Date().toISOString()
    };
  }
}

const weatherAdapter = new WeatherAdapter();

module.exports = {
  weatherAdapter,
  WeatherAdapter
};
