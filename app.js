const CITIES = {
  sarajevo: { name: "Sarajevo", latitude: 43.8563, longitude: 18.4131 },
  "banja-luka": { name: "Banja Luka", latitude: 44.7722, longitude: 17.191 },
  tuzla: { name: "Tuzla", latitude: 44.5384, longitude: 18.6671 },
  zenica: { name: "Zenica", latitude: 44.2034, longitude: 17.9077 },
  mostar: { name: "Mostar", latitude: 43.3438, longitude: 17.8078 },
  bijeljina: { name: "Bijeljina", latitude: 44.7569, longitude: 19.2161 },
  prijedor: { name: "Prijedor", latitude: 44.9799, longitude: 16.714 },
  brcko: { name: "Brcko", latitude: 44.8728, longitude: 18.8083 },
};

const TIMEZONE = "Europe/Sarajevo";

const weatherCodeMap = new Map([
  [0, ["Clear sky", "sun"]],
  [1, ["Mainly clear", "sun"]],
  [2, ["Partly cloudy", "cloud"]],
  [3, ["Overcast", "cloud"]],
  [45, ["Fog", "fog"]],
  [48, ["Rime fog", "fog"]],
  [51, ["Light drizzle", "rain"]],
  [53, ["Drizzle", "rain"]],
  [55, ["Dense drizzle", "rain"]],
  [56, ["Freezing drizzle", "rain"]],
  [57, ["Freezing drizzle", "rain"]],
  [61, ["Light rain", "rain"]],
  [63, ["Rain", "rain"]],
  [65, ["Heavy rain", "rain"]],
  [66, ["Freezing rain", "rain"]],
  [67, ["Freezing rain", "rain"]],
  [71, ["Light snow", "snow"]],
  [73, ["Snow", "snow"]],
  [75, ["Heavy snow", "snow"]],
  [77, ["Snow grains", "snow"]],
  [80, ["Rain showers", "rain"]],
  [81, ["Rain showers", "rain"]],
  [82, ["Heavy showers", "rain"]],
  [85, ["Snow showers", "snow"]],
  [86, ["Heavy snow showers", "snow"]],
  [95, ["Thunderstorm", "rain"]],
  [96, ["Thunderstorm with hail", "rain"]],
  [99, ["Thunderstorm with hail", "rain"]],
]);

const els = {
  cityTitle: document.querySelector("#city-title"),
  citySelect: document.querySelector("#citySelect"),
  themeButton: document.querySelector("#themeButton"),
  refreshButton: document.querySelector("#refreshButton"),
  currentIcon: document.querySelector("#currentIcon"),
  currentCondition: document.querySelector("#currentCondition"),
  updatedAt: document.querySelector("#updatedAt"),
  currentTemp: document.querySelector("#currentTemp"),
  currentHumidity: document.querySelector("#currentHumidity"),
  feelsLike: document.querySelector("#feelsLike"),
  forecastGrid: document.querySelector("#forecastGrid"),
  summaryText: document.querySelector("#summaryText"),
};

const savedTheme = localStorage.getItem("bosnia-weather-theme");
const savedCity = localStorage.getItem("bosnia-weather-city");
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  els.themeButton.setAttribute("aria-pressed", String(isDark));
  els.themeButton.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
}

function toggleTheme() {
  const nextTheme = document.body.classList.contains("dark-mode") ? "light" : "dark";
  localStorage.setItem("bosnia-weather-theme", nextTheme);
  applyTheme(nextTheme);
}

const formatDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "2-digit",
  month: "short",
});

const formatTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});

function weatherInfo(code) {
  return weatherCodeMap.get(code) ?? ["Mixed weather", "cloud"];
}

function round(value) {
  return Math.round(Number(value));
}

function setLoading(isLoading) {
  els.refreshButton.disabled = isLoading;
  els.refreshButton.setAttribute("aria-busy", String(isLoading));
}

function selectedCity() {
  return CITIES[els.citySelect.value] ?? CITIES.sarajevo;
}

function updateCityHeading(city) {
  els.cityTitle.textContent = `${city.name} Weather`;
  document.title = `${city.name} Weather`;
}

function buildUrl(city) {
  const params = new URLSearchParams({
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: TIMEZONE,
    forecast_days: "8",
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean",
    temperature_unit: "celsius",
  });

  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

function renderCurrent(current) {
  const [condition, iconClass] = weatherInfo(current.weather_code);
  els.currentIcon.className = `weather-mark ${iconClass}`;
  els.currentCondition.textContent = condition;
  els.currentTemp.innerHTML = `${round(current.temperature_2m)}<span>\u00b0C</span>`;
  els.currentHumidity.textContent = `${round(current.relative_humidity_2m)}%`;
  els.feelsLike.textContent = `${round(current.apparent_temperature)}\u00b0C`;
  els.updatedAt.textContent = `Updated ${formatTime.format(new Date(current.time))}`;
}

function renderForecast(daily) {
  const today = daily.time[0];
  const cards = daily.time.map((date, index) => {
    const [condition] = weatherInfo(daily.weather_code[index]);
    const dateObj = new Date(`${date}T12:00:00`);
    const dayLabel = index === 0 ? "Today" : formatDate.format(dateObj).split(",")[0];

    return `
      <article class="forecast-card ${date === today ? "today" : ""}">
        <div>
          <p class="forecast-day">${dayLabel}</p>
          <p class="forecast-date">${formatDate.format(dateObj)}</p>
          <p class="forecast-condition">${condition}</p>
        </div>
        <div>
          <p class="forecast-temp">${round(daily.temperature_2m_max[index])}\u00b0 / ${round(daily.temperature_2m_min[index])}\u00b0</p>
          <div class="forecast-meta">
            <span>Humidity</span>
            <strong>${round(daily.relative_humidity_2m_mean[index])}%</strong>
          </div>
        </div>
      </article>
    `;
  });

  els.forecastGrid.innerHTML = cards.join("");
  els.summaryText.textContent = `${formatDate.format(new Date(`${today}T12:00:00`))} onward`;
}

function renderError() {
  const city = selectedCity();
  els.currentCondition.textContent = "Weather unavailable";
  els.updatedAt.textContent = "Please try refreshing in a moment";
  els.currentTemp.innerHTML = `--<span>\u00b0C</span>`;
  els.currentHumidity.textContent = "--%";
  els.feelsLike.textContent = "--\u00b0C";
  els.forecastGrid.innerHTML = `<div class="error">Could not load the forecast for ${city.name} right now.</div>`;
}

async function loadWeather() {
  const city = selectedCity();
  updateCityHeading(city);
  setLoading(true);

  try {
    const response = await fetch(buildUrl(city));
    if (!response.ok) {
      throw new Error(`Weather request failed: ${response.status}`);
    }

    const data = await response.json();
    renderCurrent(data.current);
    renderForecast(data.daily);
  } catch (error) {
    console.error(error);
    renderError();
  } finally {
    setLoading(false);
  }
}

applyTheme(savedTheme ?? (prefersDark ? "dark" : "light"));
if (savedCity && CITIES[savedCity]) {
  els.citySelect.value = savedCity;
}

els.themeButton.addEventListener("click", toggleTheme);
els.refreshButton.addEventListener("click", loadWeather);
els.citySelect.addEventListener("change", () => {
  localStorage.setItem("bosnia-weather-city", els.citySelect.value);
  loadWeather();
});
loadWeather();
