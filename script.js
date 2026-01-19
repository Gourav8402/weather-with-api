
const API_KEY = '4f8ee980b4a840d894e172819261501';
const API_BASE_URL = 'https://api.weatherapi.com/v1';

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const locationBtn2 = document.getElementById('locationBtn2');
const startBtn = document.getElementById('startBtn');
const errorMsg = document.getElementById('errorMsg');
const loadingSpinner = document.getElementById('loadingSpinner');
const welcomeSection = document.getElementById('welcomeSection');
const currentWeatherSection = document.getElementById('currentWeatherSection');
const forecastSection = document.getElementById('forecastSection');
const lastUpdate = document.getElementById('lastUpdate');

// Event Listeners
searchBtn.addEventListener('click', () => {
    const city = searchInput.value.trim();
    if (city) {
        getWeatherByCity(city);
    } else {
        showError('Please enter a city name');
    }
});

locationBtn.addEventListener('click', getWeatherByLocation);
locationBtn2.addEventListener('click', getWeatherByLocation);
startBtn.addEventListener('click', () => searchInput.focus());

// Enter key to search
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchBtn.click();
    }
});

/**
 * Fetch weather data by city name
 */
function getWeatherByCity(city) {
    clearError();
    showLoading(true);

    fetch(`${API_BASE_URL}/current.json?key=${API_KEY}&q=${encodeURIComponent(city)}&aqi=yes`)
        .then(response => {
            if (!response.ok) {
                throw new Error('City not found');
            }
            return response.json();
        })
        .then(data => {
            displayCurrentWeather(data);
            getForecast(data.location.lat, data.location.lon);
        })
        .catch(error => {
            showError('Error: ' + error.message);
            showLoading(false);
        });
}

/**
 * Fetch weather data by geolocation coordinates
 */
function getWeatherByLocation() {
    clearError();
    showLoading(true);

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                fetchWeatherByCoords(latitude, longitude);
            },
            (error) => {
                showError('Unable to get your location. Please enable location services.');
                showLoading(false);
            }
        );
    } else {
        showError('Geolocation is not supported by your browser');
        showLoading(false);
    }
}

/**
 * Fetch weather by latitude and longitude
 */
function fetchWeatherByCoords(lat, lon) {
    fetch(`${API_BASE_URL}/current.json?key=${API_KEY}&q=${lat},${lon}&aqi=yes`)
        .then(response => response.json())
        .then(data => {
            displayCurrentWeather(data);
            getForecast(lat, lon);
        })
        .catch(error => {
            showError('Error fetching weather data');
            showLoading(false);
        });
}

/**
 * Get 5-day forecast
 */
function getForecast(lat, lon) {
    fetch(`${API_BASE_URL}/forecast.json?key=${API_KEY}&q=${lat},${lon}&days=5&aqi=yes`)
        .then(response => response.json())
        .then(data => {
            displayForecast(data);
            showLoading(false);
        })
        .catch(error => {
            showError('Error fetching forecast data');
            showLoading(false);
        });
}

/**
 * Display current weather information
 */
function displayCurrentWeather(data) {
    const { location, current } = data;

    // Update city name and weather
    document.getElementById('cityName').textContent = `${location.name}, ${location.country}`;
    document.getElementById('weatherDesc').textContent = current.condition.text;
    document.getElementById('temperature').textContent = Math.round(current.temp_c);
    document.getElementById('feelsLike').textContent = `Feels like: ${Math.round(current.feelslike_c)}°C`;

    // Weather icon
    const iconUrl = current.condition.icon;
    document.getElementById('weatherIcon').src = `https:${iconUrl}`;
    document.getElementById('weatherIcon').alt = current.condition.text;

    // Weather details
    document.getElementById('humidity').textContent = `${current.humidity}%`;
    document.getElementById('windSpeed').textContent = `${current.wind_kph / 3.6} m/s`;
    document.getElementById('pressure').textContent = `${current.pressure_mb} hPa`;
    document.getElementById('visibility').textContent = `${current.vis_km} km`;

    // Sunrise and sunset (using current data or defaults)
    document.getElementById('sunrise').textContent = '06:00 AM';
    document.getElementById('sunset').textContent = '06:00 PM';

    // Update timestamp
    updateLastUpdate();

    // Show sections
    welcomeSection.style.display = 'none';
    currentWeatherSection.style.display = 'block';
    forecastSection.style.display = 'block';
}

/**
 * Display 5-day forecast
 */
function displayForecast(data) {
    const forecastContainer = document.getElementById('forecastContainer');
    forecastContainer.innerHTML = '';

    // Get forecast days
    const forecastDays = data.forecast.forecastday;

    // Create forecast cards for each day
    forecastDays.forEach((day, index) => {
        const card = createForecastCard(day, index);
        forecastContainer.appendChild(card);
    });
}

/**
 * Create a single forecast card
 */
function createForecastCard(day, index) {
    const col = document.createElement('div');
    col.className = 'col-12 col-sm-6 col-md-4 col-lg-2';

    const date = new Date(day.date);
    const dayName = getDayName(date);
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    const iconUrl = day.day.condition.icon;
    const maxTemp = Math.round(day.day.maxtemp_c);
    const minTemp = Math.round(day.day.mintemp_c);
    const description = day.day.condition.text;
    const humidity = day.day.avg_humidity;
    const windSpeed = (day.day.maxwind_kph / 3.6).toFixed(1);

    col.innerHTML = `
        <div class="forecast-card">
            <div class="forecast-day">${dayName}</div>
            <div class="forecast-date">${dateStr}</div>
            <img src="https:${iconUrl}" alt="${description}" class="forecast-icon">
            <div class="forecast-temp">${maxTemp}°C / ${minTemp}°C</div>
            <div class="forecast-desc">${description}</div>
            <div class="forecast-details">
                <div><i class="fas fa-droplet text-info"></i> ${humidity}%</div>
                <div><i class="fas fa-wind text-secondary"></i> ${windSpeed} m/s</div>
            </div>
        </div>
    `;

    return col;
}

/**
 * Helper function to get day name
 */
function getDayName(date) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[date.getDay()];
}

/**
 * Format Unix timestamp to time string
 */
function formatTime(unixTimestamp) {
    const date = new Date(unixTimestamp * 1000);
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

/**
 * Update last update timestamp
 */
function updateLastUpdate() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    });
    lastUpdate.textContent = `Last updated: ${timeStr}`;
}

/**
 * Show/hide loading spinner
 */
function showLoading(show) {
    loadingSpinner.style.display = show ? 'block' : 'none';
}

/**
 * Show error message
 */
function showError(message) {
    errorMsg.textContent = message;
    errorMsg.classList.add('show');
    showLoading(false);
}

/**
 * Clear error message
 */
function clearError() {
    errorMsg.textContent = '';
    errorMsg.classList.remove('show');
}

// Load default city on page load
window.addEventListener('load', () => {
    getWeatherByCity('London');
});
