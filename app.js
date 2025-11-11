// ==== CONFIG ====
const YOUR_WEATHERAPI_KEY = "4725663569c84ba98f0183238252510";
const YOUR_APITUBE_KEY    = "YOUR_APITUBE_KEY"; // Optional
const COINS_URL   = "https://api.allorigins.win/get?url=" + encodeURIComponent("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=24h,7d");
const GLOBAL_URL  = "https://api.allorigins.win/get?url=" + encodeURIComponent("https://api.coingecko.com/api/v3/global");
const DEFAULT_CITY = "Lagos";
const WALLET_ADDRESS = "YOUR_WALLET_ADDRESS_HERE";

// ==== DOM ELEMENTS ====
const themeToggle   = document.getElementById("themeToggle");
const cryptoToggle  = document.getElementById("cryptoToggle");
const weatherToggle = document.getElementById("weatherToggle");
const solModeBtn    = document.getElementById("solMode");
const cryptoPanel   = document.getElementById("cryptoPanel");
const weatherPanel  = document.getElementById("weatherPanel");
const searchBtn     = document.getElementById("searchBtn");
const cityInput     = document.getElementById("city");
const weatherInfo   = document.getElementById("weather-info");
const coinSearch    = document.getElementById("coinSearch");
const walletBtn     = document.getElementById("walletBtn");
const shareBtn      = document.getElementById("shareBtn");

// ==== THEME & SYSTEM ===
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
themeToggle.textContent = prefersDark ? 'Light' : 'Dark';

themeToggle.addEventListener("click", () => {
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  document.documentElement.setAttribute('data-theme', isLight ? "dark" : "light");
  themeToggle.textContent = isLight ? "Light" : "Dark";
  localStorage.setItem("theme", isLight ? "dark" : "light");
});

// ==== PANEL TOGGLES ===
const panels = {
  crypto:  { btn: cryptoToggle,  panel: cryptoPanel,  load: loadCrypto },
  weather: { btn: weatherToggle, panel: weatherPanel, load: () => getWeather(DEFAULT_CITY) }
};

Object.values(panels).forEach(p => {
  p.btn.addEventListener('click', () => {
    const willOpen = !p.panel.classList.contains('show');
    Object.values(panels).forEach(x => {
      x.panel.classList.remove('show');
      x.btn.classList.remove('active');
      x.btn.textContent = x.btn.dataset.label;
    });
    if (willOpen) {
      p.panel.classList.add('show');
      p.btn.classList.add('active');
      p.btn.textContent = 'Close';
      if (p.load) p.load();
    }
  });
  p.btn.dataset.label = p.btn.textContent;
});

cryptoPanel.classList.add('show');
cryptoToggle.classList.add('active');
cryptoToggle.textContent = 'Close';

// ==== SOL ONLY MODE ===
let solOnly = false;
solModeBtn.addEventListener('click', () => {
  solOnly = !solOnly;
  solModeBtn.textContent = solOnly ? 'All Coins' : 'SOL Only';
  loadCrypto();
});

// ==== CLOCK (WAT) ===
setInterval(() => {
  const wat = new Date().toLocaleString("en-US", {timeZone: "Africa/Lagos"});
  document.getElementById("clock").textContent = new Date(wat).toLocaleTimeString("en-GB");
}, 1000);

// ==== HELPERS ===
const fmt = n => n >= 1e9 ? `$${(n/1e9).toFixed(2)}B` : `$${(n/1e6).toFixed(2)}M`;
const pct = p => p.toFixed(2) + '%';
const cls = c => c >= 0 ? 'positive up' : 'negative down';

// ==== FALLBACK DATA ===
const fallbackGlobal = {
  total_market_cap: { usd: 2.45e12 },
  market_cap_percentage: { btc: 55.2 },
  total_volume: { usd: 1.2e11 }
};

const fallbackCoins = [
  { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC', current_price: 68450, price_change_percentage_24h: 1.2, market_cap: 1.35e12, total_volume: 3.2e10, price_change_percentage_7d_in_currency: 3.5, image: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png', sparkline_in_7d: { price: Array(168).fill().map((_, i) => 68000 + Math.sin(i/10)*2000) } },
  { id: 'ethereum', name: 'Ethereum', symbol: 'ETH', current_price: 2850, price_change_percentage_24h: -0.5, market_cap: 3.43e11, total_volume: 1.5e10, price_change_percentage_7d_in_currency: 2.1, image: 'https://assets.coingecko.com/coins/images/279/large/ethereum.png', sparkline_in_7d: { price: Array(168).fill().map((_, i) => 2800 + Math.sin(i/12)*150) } },
  { id: 'tether', name: 'Tether', symbol: 'USDT', current_price: 1.00, price_change_percentage_24h: 0.0, market_cap: 9.5e10, total_volume: 5.8e10, price_change_percentage_7d_in_currency: 0.0, image: 'https://assets.coingecko.com/coins/images/325/large/Tether.png', sparkline_in_7d: { price: Array(168).fill(1) } },
  { id: 'binancecoin', name: 'BNB', symbol: 'BNB', current_price: 590, price_change_percentage_24h: 0.8, market_cap: 8.6e10, total_volume: 1.2e9, price_change_percentage_7d_in_currency: 4.2, image: 'https://assets.coingecko.com/coins/images/825/large/bnb._341.png', sparkline_in_7d: { price: Array(168).fill().map((_, i) => 580 + Math.sin(i/15)*30) } },
  { id: 'solana', name: 'Solana', symbol: 'SOL', current_price: 179, price_change_percentage_24h: 2.1, market_cap: 8.3e10, total_volume: 2.8e9, price_change_percentage_7d_in_currency: 5.8, image: 'https://assets.coingecko.com/coins/images/4128/large/solana.png', sparkline_in_7d: { price: Array(168).fill().map((_, i) => 170 + Math.sin(i/8)*15) } },
  { id: 'ripple', name: 'XRP', symbol: 'XRP', current_price: 0.53, price_change_percentage_24h: -1.2, market_cap: 3.0e10, total_volume: 1.1e9, price_change_percentage_7d_in_currency: -2.3, image: 'https://assets.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png', sparkline_in_7d: { price: Array(168).fill().map((_, i) => 0.52 + Math.sin(i/20)*0.05) } },
  { id: 'usd-coin', name: 'USDC', symbol: 'USDC', current_price: 1.00, price_change_percentage_24h: 0.0, market_cap: 2.5e10, total_volume: 4.2e9, price_change_percentage_7d_in_currency: 0.0, image: 'https://assets.coingecko.com/coins/images/6319/large/usdc.png', sparkline_in_7d: { price: Array(168).fill(1) } },
  { id: 'dogecoin', name: 'Dogecoin', symbol: 'DOGE', current_price: 0.14, price_change_percentage_24h: -0.8, market_cap: 2.1e10, total_volume: 7.5e8, price_change_percentage_7d_in_currency: -1.5, image: 'https://assets.coingecko.com/coins/images/5/large/dogecoin.png', sparkline_in_7d: { price: Array(168).fill().map((_, i) => 0.14 + Math.sin(i/18)*0.02) } },
  { id: 'cardano', name: 'Cardano', symbol: 'ADA', current_price: 0.38, price_change_percentage_24h: 0.5, market_cap: 1.4e10, total_volume: 3.2e8, price_change_percentage_7d_in_currency: 1.8, image: 'https://assets.coingecko.com/coins/images/975/large/cardano.png', sparkline_in_7d: { price: Array(168).fill().map((_, i) => 0.37 + Math.sin(i/14)*0.03) } },
  { id: 'tron', name: 'TRON', symbol: 'TRX', current_price: 0.16, price_change_percentage_24h: -0.3, market_cap: 1.4e10, total_volume: 3.8e8, price_change_percentage_7d_in_currency: 0.9, image: 'https://assets.coingecko.com/coins/images/1094/large/tron-logo.png', sparkline_in_7d: { price: Array(168).fill().map((_, i) => 0.16 + Math.sin(i/16)*0.01) } }
];

// ==== PUSH NOTIFICATION ===
async function sendPush(title, body) {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.ready;
  reg.showNotification(title, {
    body,
    icon: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>BTC</text></svg>',
    vibrate: [200, 100, 200]
  });
}

// ==== CRYPTO DATA ===
let lastBtcPrice = 0;
async function loadCrypto() {
  console.log("Loading crypto data...");

  // Global Stats
  try {
    const r = await fetch(GLOBAL_URL);
    const proxyData = await r.json();
    const d = JSON.parse(proxyData.contents).data;
    document.getElementById("totalMarketCap").textContent = fmt(d.total_market_cap.usd);
    document.getElementById("btcDominance").textContent   = pct(d.market_cap_percentage.btc);
    document.getElementById("totalVolume").textContent   = fmt(d.total_volume.usd);
  } catch (e) {
    console.error("Global API failed:", e);
    const d = fallbackGlobal;
    document.getElementById("totalMarketCap").textContent = fmt(d.total_market_cap.usd);
    document.getElementById("btcDominance").textContent   = pct(d.market_cap_percentage.btc);
    document.getElementById("totalVolume").textContent   = fmt(d.total_volume.usd);
  }

  // Coins
  try {
    const r = await fetch(COINS_URL);
    const proxyData = await r.json();
    let coins = JSON.parse(proxyData.contents);
    if (solOnly) coins = coins.filter(c => c.id === 'solana');
    renderCoinsTable(coins);
    updateTrending(coins);
    loadNews();
  } catch (e) {
    console.error("Coins API failed:", e);
    let coins = fallbackCoins;
    if (solOnly) coins = coins.filter(c => c.id === 'solana');
    renderCoinsTable(coins);
    updateTrending(coins);
    loadNews();
  }
}

// ==== RENDER COINS TABLE (FIXED: No Chart for USDT/USDC) ====
function renderCoinsTable(coins) {
  const tbody = document.querySelector("#coinsTable tbody");
  tbody.innerHTML = coins.slice(0,10).map(c => {
    const isStable = ['tether', 'usd-coin'].includes(c.id);
    const chartCell = isStable ? '<td>—</td>' : `<td id="chart-${c.id}"><canvas width="80" height="30"></canvas></td>`;

    return `
      <tr data-symbol="${c.symbol}">
        <td>${c.market_cap_rank || (coins.indexOf(c)+1)}</td>
        <td><img src="${c.image}" width="20" height="20" style="border-radius:50%;margin-right:8px">${c.name} (${c.symbol.toUpperCase()})</td>
        <td>$${c.current_price.toLocaleString()}</td>
        <td><span class="change ${cls(c.price_change_percentage_24h)}">${pct(c.price_change_percentage_24h||0)}</span></td>
        <td>${fmt(c.market_cap)}</td>
        <td>${fmt(c.total_volume)}</td>
        ${chartCell}
      </tr>`;
  }).join('');

  // BTC Alert
  const btc = coins.find(c => c.id === 'bitcoin');
  if (btc) {
    if (lastBtcPrice === 0) lastBtcPrice = btc.current_price;
    const change = ((btc.current_price - lastBtcPrice) / lastBtcPrice) * 100;
    if (Math.abs(change) > 5 || btc.current_price > 100000) {
      const msg = `BTC: $${btc.current_price.toLocaleString()} (${change > 0 ? '+' : ''}${change.toFixed(1)}%)`;
      alert(msg);
      sendPush("BTC Price Alert", msg);
    }
    lastBtcPrice = btc.current_price;
  }

  // Draw sparklines (only for non-stablecoins)
  coins.slice(0,10).forEach(c => {
    if (!['tether', 'usd-coin'].includes(c.id) && c.sparkline_in_7d?.price) {
      drawSparkline(`chart-${c.id}`, c.sparkline_in_7d.price.slice(-24));
    }
  });
}

// ==== UPDATE GAINERS & LOSERS (7 each) ===
function updateTrending(coins) {
  const gain = coins.filter(c => c.price_change_percentage_7d_in_currency > 0)
                    .sort((a,b) => b.price_change_percentage_7d_in_currency - a.price_change_percentage_7d_in_currency)
                    .slice(0,7);
  const lose = coins.filter(c => c.price_change_percentage_7d_in_currency < 0)
                    .sort((a,b) => a.price_change_percentage_7d_in_currency - b.price_change_percentage_7d_in_currency)
                    .slice(0,7);

  document.getElementById("gainers").innerHTML = gain.map(c => 
    `<div class="trend-item"><span>${c.name}</span><span class="positive">${pct(c.price_change_percentage_7d_in_currency)}</span></div>`
  ).join('') || '<p>No gainers</p>';

  document.getElementById("losers").innerHTML = lose.map(c => 
    `<div class="trend-item"><span>${c.name}</span><span class="negative">${pct(c.price_change_percentage_7d_in_currency)}</span></div>`
  ).join('') || '<p>No losers</p>';
}

// ==== DRAW SPARKLINE CHART ===
function drawSparkline(id, prices) {
  const canvas = document.querySelector(`#${id} canvas`);
  if (!canvas || prices.length === 0) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 80, 30);
  ctx.strokeStyle = '#14f195';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const max = Math.max(...prices), min = Math.min(...prices);
  prices.forEach((p, i) => {
    const x = (i / (prices.length - 1)) * 80;
    const y = 30 - ((p - min) / (max - min)) * 30;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
}

// ==== LIVE RSS NEWS (CoinTelegraph) ===
async function loadNews() {
  const newsPanel = document.getElementById('newsPanel');
  newsPanel.innerHTML = `<div class="loading"><span class="spinner"></span>Loading news...</div>`;

  try {
    const res = await fetch('https://api.allorigins.win/get?url=' + encodeURIComponent('https://cointelegraph.com/rss'));
    const proxyData = await res.json();
    const parser = new DOMParser();
    const xml = parser.parseFromString(proxyData.contents, 'text/xml');
    const items = xml.querySelectorAll('item');
    
    if (items.length > 0) {
      newsPanel.innerHTML = `<h3 class="section-title">Latest Crypto News</h3>`;
      Array.from(items).slice(0, 5).forEach(item => {
        const title = item.querySelector('title').textContent;
        const link = item.querySelector('link').textContent;
        const pubDate = new Date(item.querySelector('pubDate').textContent).toLocaleDateString();
        newsPanel.innerHTML += `
          <div style="padding:10px;border-bottom:1px solid #333;margin:5px 0;">
            <a href="${link}" target="_blank" style="color:#14f195;font-weight:600">${title}</a>
            <p style="font-size:0.9em;color:#aaa">CoinTelegraph • ${pubDate}</p>
          </div>
        `;
      });
      return;
    }
  } catch (e) {
    console.error("RSS failed:", e);
  }

  // Fallback
  newsPanel.innerHTML = `
    <h3 class="section-title">Latest Crypto News</h3>
    <div style="padding:10px;border-bottom:1px solid #333;margin:5px 0;">
      <a href="https://cointelegraph.com/" target="_blank" style="color:#14f195;font-weight:600">Bitcoin Nears $109K All-Time High</a>
      <p style="font-size:0.9em;color:#aaa">CoinTelegraph • Nov 12, 2025</p>
    </div>
    <div style="padding:10px;border-bottom:1px solid #333;margin:5px 0;">
      <a href="https://newsbtc.com/" target="_blank" style="color:#14f195;font-weight:600">Ethereum Scaling Upgrades Live</a>
      <p style="font-size:0.9em;color:#aaa">NewsBTC • Nov 12, 2025</p>
    </div>
    <div style="padding:10px;border-bottom:1px solid #333;margin:5px 0;">
      <a href="https://cryptopotato.com/" target="_blank" style="color:#14f195;font-weight:600">Solana Breakpoint Highlights</a>
      <p style="font-size:0.9em;color:#aaa">CryptoPotato • Nov 12, 2025</p>
    </div>
  `;
}

// ==== COIN SEARCH ===
coinSearch.addEventListener('input', () => {
  const query = coinSearch.value.toLowerCase();
  document.querySelectorAll('#coinsTable tbody tr').forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(query) ? '' : 'none';
  });
});

// ==== WEATHER ===
const bgMap = {
  "Sunny":"sunny","Clear":"clear","Partly cloudy":"partly-cloudy","Cloudy":"cloudy","Overcast":"overcast",
  "Mist":"mist","Fog":"fog","Haze":"haze","Patchy rain possible":"rainy","Light rain":"rainy","Moderate rain":"rainy","Heavy rain":"rainy",
  "Light drizzle":"drizzle","Drizzle":"drizzle","Light rain shower":"showers","Moderate or heavy rain shower":"showers",
  "Rain":"rain","Thunderstorm":"thunderstorm","Snow":"snow","Light snow":"snow","Heavy snow":"snow","Sleet":"sleet","Blizzard":"blizzard"
};

async function getWeather(city) {
  weatherInfo.innerHTML = `<div class="loading"><span class="spinner"></span> Loading...</div>`;
  try {
    const res = await fetch(`https://api.weatherapi.com/v1/current.json?key=${YOUR_WEATHERAPI_KEY}&q=${city}&aqi=no`);
    if (!res.ok) throw new Error(res.status === 400 ? "City not found" : "Error");
    const d = await res.json();
    const cond = d.current.condition.text;
    document.body.className = bgMap[cond] || "";
    weatherInfo.innerHTML = `
      <h3>${d.location.name}, ${d.location.country}</h3>
      <img src="https:${d.current.condition.icon}" alt="${cond}"/>
      <p>Temperature: <strong>${d.current.temp_c} °C</strong></p>
      <p>Feels Like: <strong>${d.current.feelslike_c} °C</strong></p>
      <p>Wind: <strong>${d.current.wind_kph} km/h</strong></p>
      <p>Humidity: <strong>${d.current.humidity}%</strong></p>
      <p>Condition: <strong>${cond}</strong></p>
      <p>Local Time: <strong>${d.location.localtime}</strong></p>`;

    if (d.location.name.toLowerCase().includes('lagos') && cond.toLowerCase().includes('rain')) {
      sendPush("Rain in Lagos", `It's raining! Temp: ${d.current.temp_c}°C`);
    }
    cityInput.value = "";
  } catch (e) {
    weatherInfo.innerHTML = `<p style="color:#ff6384">Error: ${e.message}</p>`;
    document.body.className = "";
  }
}
searchBtn.addEventListener("click", () => { const c = cityInput.value.trim() || DEFAULT_CITY; getWeather(c); });
cityInput.addEventListener("keypress", e => { if (e.key === "Enter") { const c = cityInput.value.trim() || DEFAULT_CITY; getWeather(c); }});

weatherToggle.addEventListener('click', () => {
  if (!weatherPanel.classList.contains('show')) return;
  navigator.geolocation.getCurrentPosition(
    pos => getWeather(`${pos.coords.latitude},${pos.coords.longitude}`),
    () => getWeather(DEFAULT_CITY)
  );
});

// ==== WALLET & SHARE ===
walletBtn.addEventListener('click', () => {
  navigator.clipboard.writeText(WALLET_ADDRESS);
  alert('Wallet address copied!');
});
shareBtn.addEventListener('click', () => {
  if (navigator.share) {
    navigator.share({ title: 'Crypto Dashboard', url: location.href });
  } else {
    prompt('Copy this link:', location.href);
  }
});

// ==== DOWNLOAD & INSTALL GUIDE ===
const fileContent = `<!DOCTYPE html>` + document.documentElement.outerHTML;
const blob = new Blob([fileContent], {type: 'text/html'});
const url = URL.createObjectURL(blob);
const fileName = 'CryptoWeather.html';

document.getElementById('dlMobile').addEventListener('click', () => {
  const a = document.createElement('a'); a.href = url; a.download = fileName; a.click();
  document.getElementById('guideTitle').textContent = 'Install on Android';
  document.getElementById('guideText').innerHTML = `1. Open <code>${fileName}</code> in <strong>Chrome</strong>.<br>2. Tap <strong>Menu → Add to Home screen</strong>.`;
  document.getElementById('installGuide').style.display = 'flex';
});

document.getElementById('dlLaptop').addEventListener('click', () => {
  const a = document.createElement('a'); a.href = url; a.download = fileName; a.click();
  document.getElementById('guideTitle').textContent = 'Install on Laptop';
  document.getElementById('guideText').innerHTML = `1. Save <code>${fileName}</code>.<br>2. Double-click to open in browser.<br>3. Pin to taskbar (optional).`;
  document.getElementById('installGuide').style.display = 'flex';
});

// ==== PWA INSTALL BUTTON ===
let deferredPrompt;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredPrompt = e;
  const btn = document.createElement("button");
  btn.textContent="Install"; btn.style="position:fixed;bottom:20px;right:20px;padding:10px;background:var(--primary);color:#000;border:none;border-radius:50%;cursor:pointer;font-size:1.2em;z-index:100";
  btn.onclick=()=>{ deferredPrompt.prompt(); btn.remove(); };
  document.body.appendChild(btn);
});

// ==== AUTO START ===
loadCrypto();
setInterval(loadCrypto, 5*60*1000);