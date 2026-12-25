// Thay key của bạn vào đây
const API_KEY = "b4fcde4054684ee53c7d470cc10cf109";

function isUserLoggedIn() {
  const raw = localStorage.getItem("weatherCurrentUser");
  return raw ? JSON.parse(raw) : null;
}

function checkAccessOrRedirect() {
  // Không chặn khi đang ở trang auth.html
  if (window.location.pathname.endsWith("auth.html")) return;

  if (!isUserLoggedIn()) {
    sessionStorage.setItem(
      "authNotice",
      "Vui lòng đăng nhập hoặc đăng ký để vào trang thời tiết."
    );
    window.location.href = "auth.html";
  }
}

// ==========================================
// 1. CÁC HÀM CƠ BẢN (LOCALSTORAGE & ĐỔI ĐỘ)
// ==========================================
function getUnit() {
  return localStorage.getItem("unit") || "metric"; // "metric" là °C, "imperial" là °F
}

function setUnit(unit) {
  localStorage.setItem("unit", unit);
}

function getCity() {
  return localStorage.getItem("city") || "Hanoi";
}

function setCity(city) {
  localStorage.setItem("city", city);
}

function getFavorites() {
  const data = localStorage.getItem("favorites");
  return data ? JSON.parse(data) : [];
}

function setFavorites(list) {
  localStorage.setItem("favorites", JSON.stringify(list));
}

function showTemp(temp) {
  const symbol = getUnit() === "imperial" ? "°F" : "°C";
  return Math.round(temp) + symbol;
}

function showWind(speed) {
  // metric: m/s -> đổi sang km/h cho dễ nhìn; imperial: mph
  if (getUnit() === "imperial") {
    return Math.round(speed) + " mph";
  }
  return Math.round(speed * 3.6) + " km/h";
}

function getIcon(mainWeather) {
  const w = (mainWeather || "").toLowerCase();
  if (w.includes("clear")) return "☀️";
  if (w.includes("cloud")) return "☁️";
  if (w.includes("rain") || w.includes("drizzle")) return "🌧️";
  if (w.includes("thunder")) return "⛈️";
  if (w.includes("snow")) return "❄️";
  return "⛅";
}

function getWeatherAdvice(mainWeather, tempC) {
  const w = (mainWeather || "").toLowerCase();
  if (w.includes("rain") || w.includes("drizzle") || w.includes("thunder")) {
    return "Trời đang có mưa hoặc dông, nhớ mang theo áo mưa hoặc ô khi ra ngoài.";
  }
  if (w.includes("snow")) {
    return "Trời có tuyết và lạnh sâu, hãy mặc áo giữ nhiệt dày và hạn chế đi đường trơn.";
  }
  if (tempC <= 16) {
    return "Nhiệt độ khá thấp, nên mặc thêm áo khoác ấm khi di chuyển sáng sớm hoặc tối.";
  }
  if (tempC >= 33) {
    return "Trời khá nóng, nhớ uống đủ nước, đội mũ và tránh nắng gắt vào giữa trưa.";
  }
  return "Thời tiết khá dễ chịu, thuận lợi cho các hoạt động học tập và di chuyển.";
}

function setBodyTheme(mainWeather) {
  const body = document.getElementById("appBody");
  if (!body) return;
  body.classList.remove("sunny", "cloudy", "rainy");

  const w = (mainWeather || "").toLowerCase();
  if (w.includes("clear")) {
    body.classList.add("sunny");
  } else if (w.includes("rain") || w.includes("drizzle") || w.includes("thunder")) {
    body.classList.add("rainy");
  } else {
    body.classList.add("cloudy");
  }
}

// ==========================================
// 2. HÀM GỌI OPENWEATHER API
// ==========================================
async function fetchCurrentWeather(city, unit) {
  const url =
    "https://api.openweathermap.org/data/2.5/weather?q=" +
    encodeURIComponent(city) +
    "&units=" +
    unit +
    "&lang=vi&appid=" +
    API_KEY;

  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Không tìm thấy thành phố");
  }
  return data;
}

async function fetchWeatherByCoords(lat, lon, unit) {
  const url =
    "https://api.openweathermap.org/data/2.5/weather?lat=" +
    encodeURIComponent(lat) +
    "&lon=" +
    encodeURIComponent(lon) +
    "&units=" +
    unit +
    "&lang=vi&appid=" +
    API_KEY;

  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Không lấy được thời tiết theo vị trí");
  }
  return data;
}

async function fetchForecastWeather(city, unit) {
  const url =
    "https://api.openweathermap.org/data/2.5/forecast?q=" +
    encodeURIComponent(city) +
    "&units=" +
    unit +
    "&lang=vi&appid=" +
    API_KEY;

  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Không tải được dự báo");
  }
  return data;
}

// ==========================================
// 3. TRANG CHỦ (index.html)
// ==========================================
function initHome() {
  const cityNameEl = document.getElementById("cityName");
  if (!cityNameEl) return;

  const cityInput = document.getElementById("cityInput");
  const searchBtn = document.getElementById("searchBtn");
  const gpsBtn = document.getElementById("gpsBtn");
  const descEl = document.getElementById("weatherDesc");
  const iconEl = document.getElementById("weatherIcon");
  const tempEl = document.getElementById("tempValue");
  const humidityEl = document.getElementById("humidityValue");
  const windEl = document.getElementById("windValue");
  const feelsLikeEl = document.getElementById("feelsLikeValue");
  const adviceEl = document.getElementById("weatherAdvice");
  const unitBtn = document.getElementById("unitToggleBtn");
  const favBtn = document.getElementById("saveFavBtn");

  function updateFavButtonText(city) {
    const favs = getFavorites();
    const exists = favs.some((c) => c.toLowerCase() === city.toLowerCase());
    favBtn.textContent = exists ? "💔 Bỏ yêu thích" : "❤️ Lưu yêu thích";
  }

  function updateUnitButtonText() {
    unitBtn.textContent = getUnit() === "metric" ? "Đổi sang °F" : "Đổi sang °C";
  }

  function renderHomeFavorites() {
    const favBox = document.getElementById("homeFavList");
    if (!favBox) return;

    const favs = getFavorites();
    if (favs.length === 0) {
      favBox.innerHTML = '<span class="empty-fav-text">Chưa có thành phố nào được lưu.</span>';
      return;
    }

    favBox.innerHTML = "";
    for (let i = 0; i < favs.length; i++) {
      const cityName = favs[i];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn fav-chip";
      btn.textContent = "⭐ " + cityName;
      btn.addEventListener("click", function () {
        loadHomeWeather(cityName);
      });
      favBox.appendChild(btn);
    }
  }

  function renderHomeWeatherData(data) {
    const actualCity = data.name || "Vị trí hiện tại";
    setCity(actualCity);

    cityNameEl.textContent = actualCity;
    descEl.textContent = data.weather[0].description;
    iconEl.textContent = getIcon(data.weather[0].main);
    tempEl.textContent = showTemp(data.main.temp);
    humidityEl.textContent = data.main.humidity + "%";
    windEl.textContent = showWind(data.wind.speed);

    if (feelsLikeEl && data.main.feels_like !== undefined) {
      feelsLikeEl.textContent = showTemp(data.main.feels_like);
    }

    if (adviceEl) {
      const tempInC =
        getUnit() === "imperial"
          ? ((data.main.temp - 32) * 5) / 9
          : data.main.temp;
      adviceEl.textContent = getWeatherAdvice(data.weather[0].main, tempInC);
    }

    setBodyTheme(data.weather[0].main);
    updateUnitButtonText();
    updateFavButtonText(actualCity);
    renderHomeFavorites();
    // Chuyển dữ liệu từ OpenWeatherMap (/weather) sang bộ gợi ý chi tiết
function buildSmartSuggestionsFromApi(data) {
  const unit = getUnit();
  const toC = (val) => (unit === "imperial" ? ((val - 32) * 5) / 9 : val);

  const tempC = toC(data.main.temp);
  const feelsC = data.main.feels_like !== undefined ? toC(data.main.feels_like) : tempC;
  const humidity = data.main.humidity ?? 60;
  const windKmh = unit === "imperial" ? (data.wind?.speed || 0) * 1.609 : (data.wind?.speed || 0) * 3.6;

  // Ước lượng xác suất mưa từ trạng thái thời tiết / lượng mưa nếu API không có pop
  const mainW = (data.weather?.[0]?.main || "").toLowerCase();
  const hasRainVol = Boolean(data.rain && (data.rain["1h"] || data.rain["3h"]));
  let rainProb = 10;
  if (mainW.includes("thunder")) rainProb = 85;
  else if (mainW.includes("rain") || hasRainVol) rainProb = 75;
  else if (mainW.includes("drizzle")) rainProb = 55;
  else if (mainW.includes("cloud")) rainProb = 25;

  // 1. Trang phục theo nhiệt độ cảm nhận (°C)
  let outfit = "";
  if (feelsC >= 32) {
    outfit = "Áo thun mỏng, quần short/váy thoáng mát, ưu tiên vải cotton hoặc linen sáng màu.";
  } else if (feelsC >= 25) {
    outfit = "Trang phục thoải mái như áo phông, sơ mi mỏng, quần kaki hoặc jeans nhẹ.";
  } else if (feelsC >= 18) {
    outfit = "Trời mát se lạnh: áo dài tay hoặc áo thun kết hợp áo khoác mỏng/cardigan.";
  } else if (feelsC >= 12) {
    outfit = "Trời lạnh: nên mặc nhiều lớp (layer), áo len/hoodie kèm áo khoác gió.";
  } else {
    outfit = "Trời lạnh sâu: áo giữ nhiệt, áo len dày, áo khoác dày/áo phao và tất ấm.";
  }

  // 2. Phụ kiện đi kèm
  const accessories = [];
  if (rainProb >= 40) accessories.push("Ô / Áo mưa");
  if (mainW.includes("clear") && feelsC >= 28) accessories.push("Kính râm, mũ & kem chống nắng");
  if (feelsC < 16) accessories.push("Khăn quàng cổ");
  if (feelsC < 10) accessories.push("Găng tay & mũ len");

  // 3. Hoạt động & đồ ăn/thức uống
  const laundry =
    rainProb >= 50 || humidity >= 85
      ? "Hạn chế phơi đồ (độ ẩm cao hoặc có khả năng mưa)."
      : windKmh >= 10 && humidity < 70
      ? "Rất tốt để phơi quần áo (khô ráo, có gió)."
      : "Phù hợp để phơi quần áo.";

  const carWash =
    rainProb >= 40
      ? "Nên cân nhắc hoãn rửa xe vì sắp có mưa."
      : "Thuận lợi để rửa xe.";

  const foodDrink =
    feelsC >= 30
      ? "Nên ưu tiên nước mát, nước ép hoặc món canh thanh nhiệt."
      : rainProb >= 50 || feelsC < 18
      ? "Thích hợp cho đồ ăn/thức uống ấm nóng như trà gừng, súp hoặc phở."
      : "Uống đủ nước lọc hoặc trà nhẹ nhàng trong ngày.";

  return { outfit, accessories, laundry, carWash, foodDrink };
}

function renderSmartSuggestions(data) {
  const box = document.getElementById("weatherSmartGuide");
  if (!box) return;

  const s = buildSmartSuggestionsFromApi(data);
  const accText = s.accessories.length ? s.accessories.join(" • ") : "Không cần phụ kiện đặc biệt";

  box.innerHTML = `
    <p style="margin: 4px 0;"><strong>Trang phục:</strong> ${s.outfit}</p>
    <p style="margin: 4px 0;"><strong>Phụ kiện:</strong> ${accText}</p>
    <p style="margin: 4px 0;"><strong>Phơi đồ & Rửa xe:</strong> ${s.laundry} — ${s.carWash}</p>
    <p style="margin: 4px 0;"><strong>Ăn uống:</strong> ${s.foodDrink}</p>
  `;
}

  }

  async function loadHomeWeather(city) {
    try {
      const data = await fetchCurrentWeather(city, getUnit());
      renderHomeWeatherData(data);
    } catch (error) {
      alert("Lỗi: " + error.message);
    }
  }

  function searchCity() {
    const keyword = cityInput.value.trim();
    if (!keyword) return;
    loadHomeWeather(keyword);
    cityInput.value = "";
  }

  searchBtn.addEventListener("click", searchCity);
  cityInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") searchCity();
  });

  if (gpsBtn) {
    gpsBtn.addEventListener("click", function () {
      if (!navigator.geolocation) {
        alert("Trình duyệt của bạn không hỗ trợ định vị GPS.");
        return;
      }

      const oldText = gpsBtn.textContent;
      gpsBtn.disabled = true;
      gpsBtn.textContent = "⏳ Đang định vị...";

      navigator.geolocation.getCurrentPosition(
        async function (position) {
          try {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            const data = await fetchWeatherByCoords(lat, lon, getUnit());
            renderHomeWeatherData(data);
          } catch (error) {
            alert("Lỗi lấy thời tiết GPS: " + error.message);
          } finally {
            gpsBtn.disabled = false;
            gpsBtn.textContent = oldText;
          }
        },
        function (err) {
          gpsBtn.disabled = false;
          gpsBtn.textContent = oldText;
          if (err.code === err.PERMISSION_DENIED) {
            alert("Bạn đã từ chối quyền truy cập vị trí.");
          } else {
            alert("Không thể xác định vị trí hiện tại.");
          }
        }
      );
    });
  }

  unitBtn.addEventListener("click", function () {
    const nextUnit = getUnit() === "metric" ? "imperial" : "metric";
    setUnit(nextUnit);
    loadHomeWeather(getCity());
  });

  favBtn.addEventListener("click", function () {
    const current = getCity();
    let favs = getFavorites();
    const exists = favs.some((c) => c.toLowerCase() === current.toLowerCase());

    if (exists) {
      favs = favs.filter((c) => c.toLowerCase() !== current.toLowerCase());
    } else {
      favs.push(current);
    }

    setFavorites(favs);
    updateFavButtonText(current);
    renderHomeFavorites();
  });

  const chipButtons = document.querySelectorAll("#quickCities .chip-btn");
  for (let i = 0; i < chipButtons.length; i++) {
    chipButtons[i].addEventListener("click", function () {
      const selectedCity = this.getAttribute("data-city");
      if (selectedCity) {
        loadHomeWeather(selectedCity);
      }
    });
  }

  renderHomeFavorites();
  loadHomeWeather(getCity());
}

// ==========================================
// 4. TRANG DỰ BÁO (forecast.html)
// ==========================================
async function initForecast() {
  const hourlyBox = document.getElementById("hourlyContainer");
  const dailyBox = document.getElementById("dailyContainer");
  const titleEl = document.getElementById("forecastCityTitle");
  if (!hourlyBox || !dailyBox) return;

  const city = getCity();
  titleEl.textContent = city;

  try {
    const data = await fetchForecastWeather(city, getUnit());
    if (data.list && data.list.length > 0) {
      setBodyTheme(data.list[0].weather[0].main);
    }

    // Lấy 6 mốc 3 giờ gần nhất (18 giờ tới)
    hourlyBox.innerHTML = "";
    const nextHours = data.list.slice(0, 6);
    for (let i = 0; i < nextHours.length; i++) {
      const item = nextHours[i];
      const timeText = item.dt_txt.slice(11, 16);
      hourlyBox.innerHTML += `
        <div class="mini-card">
          <p><strong>${timeText}</strong></p>
          <div style="font-size: 28px; margin: 6px 0;">${getIcon(item.weather[0].main)}</div>
          <p style="font-weight: bold;">${showTemp(item.main.temp)}</p>
          <small style="color: #64748b;">${item.weather[0].description}</small>
        </div>
      `;
    }

    // Gom nhóm theo ngày (lấy nhiệt độ min/max trong ngày)
    const daysMap = {};
    for (let i = 0; i < data.list.length; i++) {
      const item = data.list[i];
      const dateStr = item.dt_txt.slice(0, 10); // YYYY-MM-DD
      if (!daysMap[dateStr]) {
        daysMap[dateStr] = {
          date: dateStr,
          min: item.main.temp_min,
          max: item.main.temp_max,
          main: item.weather[0].main,
          desc: item.weather[0].description
        };
      } else {
        if (item.main.temp_min < daysMap[dateStr].min) {
          daysMap[dateStr].min = item.main.temp_min;
        }
        if (item.main.temp_max > daysMap[dateStr].max) {
          daysMap[dateStr].max = item.main.temp_max;
        }
      }
    }

    dailyBox.innerHTML = "";
    const dayKeys = Object.keys(daysMap).slice(0, 5);
    for (let i = 0; i < dayKeys.length; i++) {
      const d = daysMap[dayKeys[i]];
      dailyBox.innerHTML += `
        <div class="daily-row">
          <span style="width: 110px; font-weight: bold;">${d.date}</span>
          <span style="font-size: 22px;">${getIcon(d.main)}</span>
          <span style="flex: 1; margin-left: 12px; color: #475569;">${d.desc}</span>
          <span><strong>${showTemp(d.min)}</strong> / ${showTemp(d.max)}</span>
        </div>
      `;
    }
  } catch (error) {
    hourlyBox.innerHTML = "<p>Lỗi tải dự báo: " + error.message + "</p>";
  }
}

// ==========================================
// 5. TRANG YÊU THÍCH (favorites.html)
// ==========================================
async function initFavorites() {
  const container = document.getElementById("favoritesContainer");
  if (!container) return;

  const favs = getFavorites();
  if (favs.length === 0) {
    container.innerHTML = "<p style='color: #64748b;'>Chưa có thành phố yêu thích nào.</p>";
    return;
  }

  container.innerHTML = "";
  for (let i = 0; i < favs.length; i++) {
    const city = favs[i];
    try {
      const data = await fetchCurrentWeather(city, getUnit());
      container.innerHTML += `
        <div class="mini-card">
          <h3>${data.name}</h3>
          <div style="font-size: 32px; margin: 8px 0;">${getIcon(data.weather[0].main)}</div>
          <p style="font-size: 20px; font-weight: bold;">${showTemp(data.main.temp)}</p>
          <p style="color: #64748b; margin-bottom: 10px;">${data.weather[0].description}</p>
          <div style="display: flex; gap: 6px; justify-content: center;">
            <button class="btn" onclick="openCity('${data.name}')">Xem</button>
            <button class="btn btn-secondary" onclick="deleteFav('${data.name}')">Xóa</button>
          </div>
        </div>
      `;
    } catch (error) {
      container.innerHTML += `
        <div class="mini-card">
          <h3>${city}</h3>
          <p style="color: #ef4444;">Không tải được</p>
          <button class="btn btn-secondary" onclick="deleteFav('${city}')">Xóa</button>
        </div>
      `;
    }
  }
}

function openCity(city) {
  setCity(city);
  window.location.href = "index.html";
}

function deleteFav(city) {
  const updated = getFavorites().filter((c) => c.toLowerCase() !== city.toLowerCase());
  setFavorites(updated);
  initFavorites();
}

// ==========================================
// 6. TRANG CÀI ĐẶT (about.html)
// ==========================================
function initAbout() {
  const cBtn = document.getElementById("setCelsiusBtn");
  const fBtn = document.getElementById("setFahrenheitBtn");
  const statusEl = document.getElementById("settingStatus");
  if (!cBtn || !fBtn) return;

  function renderUnitText() {
    statusEl.textContent =
      "Đơn vị hiện tại: " + (getUnit() === "metric" ? "Độ C (°C)" : "Độ F (°F)");
  }

  cBtn.addEventListener("click", function () {
    setUnit("metric");
    renderUnitText();
  });

  fBtn.addEventListener("click", function () {
    setUnit("imperial");
    renderUnitText();
  });

  renderUnitText();
}

function updateAuthNavLink() {
  const link = document.getElementById("authNavLink");
  if (!link) return;
  const raw = localStorage.getItem("weatherCurrentUser");
  if (raw) {
    const user = JSON.parse(raw);
    link.textContent = "👤 " + user.username;
  } else {
    link.textContent = "Đăng nhập";
  }
}

// Chạy khi trang tải xong
document.addEventListener("DOMContentLoaded", function () {
  checkAccessOrRedirect();
  updateAuthNavLink();
  initHome();
  initForecast();
  initFavorites();
  initAbout();
});


