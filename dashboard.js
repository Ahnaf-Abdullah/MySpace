// ============================================================
// MySpace Dashboard - Full Functionality
// ============================================================

(function () {
    'use strict';

    // --- Storage Helper (works in both chrome extension & regular browser) ---
    const DB = {
        get(key, fallback = null) {
            try {
                const val = localStorage.getItem('myspace_' + key);
                return val !== null ? JSON.parse(val) : fallback;
            } catch { return fallback; }
        },
        set(key, value) {
            try { localStorage.setItem('myspace_' + key, JSON.stringify(value)); } catch {}
        }
    };

    // ===== 1. STAR FIELD =====
    (function initStars() {
        const field = document.getElementById('star-field');
        const count = 60;
        for (let i = 0; i < count; i++) {
            const star = document.createElement('div');
            star.className = 'star';
            star.style.cssText = `
                left: ${Math.random() * 100}%;
                top: ${Math.random() * 100}%;
                --duration: ${2 + Math.random() * 4}s;
                --delay: ${Math.random() * 3}s;
                opacity: ${0.2 + Math.random() * 0.6};
                width: ${1 + Math.random() * 2}px;
                height: ${1 + Math.random() * 2}px;
            `;
            field.appendChild(star);
        }
    })();

    // ===== 2. CLOCK =====
    const hourHand = document.getElementById('hour-hand');
    const minuteHand = document.getElementById('minute-hand');
    const secondHand = document.getElementById('second-hand');
    const digitalTime = document.getElementById('digital-time');
    const digitalDate = document.getElementById('digital-date');

    // Render clock tick marks and numbers
    (function initClockFace() {
        const clock = document.getElementById('analog-clock');
        const numbers = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
        const radius = 108;

        numbers.forEach((num, i) => {
            const angle = (i * 30 - 90) * (Math.PI / 180);
            const x = 130 + radius * Math.cos(angle) - 8;
            const y = 130 + radius * Math.sin(angle) - 8;
            const el = document.createElement('div');
            el.className = 'clock-number';
            el.textContent = num;
            el.style.cssText = `left:${x}px; top:${y}px;`;
            clock.appendChild(el);
        });

        for (let i = 0; i < 60; i++) {
            const tick = document.createElement('div');
            tick.className = 'clock-tick' + (i % 5 === 0 ? ' major' : '');
            tick.style.transform = `translateX(-50%) rotate(${i * 6}deg)`;
            clock.appendChild(tick);
        }
    })();

    function updateClock() {
        const now = new Date();
        const s = now.getSeconds();
        const m = now.getMinutes();
        const h = now.getHours();

        const sDeg = s * 6;
        const mDeg = m * 6 + s * 0.1;
        const hDeg = (h % 12) * 30 + m * 0.5;

        secondHand.style.transform = `translateX(-50%) rotate(${sDeg}deg)`;
        minuteHand.style.transform = `translateX(-50%) rotate(${mDeg}deg)`;
        hourHand.style.transform = `translateX(-50%) rotate(${hDeg}deg)`;

        const pad = (n) => String(n).padStart(2, '0');
        digitalTime.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;

        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        digitalDate.textContent = `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
    }
    setInterval(updateClock, 1000);
    updateClock();

    // ===== 3. GREETING =====
    const greetingTime = document.getElementById('greeting-time');
    const greetingPrefix = document.getElementById('greeting-prefix');
    const greetingName = document.getElementById('greeting-name');

    function updateGreeting() {
        const h = new Date().getHours();
        let prefix, emoji;
        if (h < 5) { prefix = 'Good Night,'; emoji = '🌙'; }
        else if (h < 12) { prefix = 'Good Morning,'; emoji = '☀️'; }
        else if (h < 17) { prefix = 'Good Afternoon,'; emoji = '🌤️'; }
        else if (h < 21) { prefix = 'Good Evening,'; emoji = '🌆'; }
        else { prefix = 'Good Night,'; emoji = '🌙'; }

        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        greetingTime.textContent = `${emoji} ${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`;
        greetingPrefix.textContent = prefix;
    }

    function loadName() {
        const name = DB.get('username', '');
        if (name) {
            greetingName.textContent = name;
        } else {
            greetingName.textContent = 'Friend';
            // Show name modal on first visit
            setTimeout(() => openModal('name-modal'), 800);
        }
    }

    updateGreeting();
    loadName();
    setInterval(updateGreeting, 60000);

    // ===== 4. NAME MODAL =====
    function openModal(id) {
        document.getElementById(id).classList.add('active');
        const firstInput = document.getElementById(id).querySelector('input');
        if (firstInput) setTimeout(() => firstInput.focus(), 100);
    }
    function closeModalFn(id) {
        document.getElementById(id).classList.remove('active');
    }

    greetingName.addEventListener('click', () => {
        document.getElementById('name-input').value = DB.get('username', '');
        openModal('name-modal');
    });

    document.getElementById('name-save').addEventListener('click', () => {
        const name = document.getElementById('name-input').value.trim();
        if (name) {
            DB.set('username', name);
            greetingName.textContent = name;
        }
        closeModalFn('name-modal');
    });
    document.getElementById('name-cancel').addEventListener('click', () => closeModalFn('name-modal'));
    document.getElementById('name-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') document.getElementById('name-save').click();
    });

    // ===== 5. WEATHER (using Open-Meteo for high reliability) =====
    const weatherIcon = document.getElementById('weather-icon');
    const weatherTemp = document.getElementById('weather-temp');
    const weatherDesc = document.getElementById('weather-desc');
    const weatherDetails = document.getElementById('weather-details');
    const weatherCity = document.getElementById('weather-city');

    const weatherEmojis = {
        0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
        45: '🌫️', 48: '🌫️',
        51: '🌦️', 53: '🌦️', 55: '🌧️',
        56: '🌧️', 57: '🌧️',
        61: '🌧️', 63: '🌧️', 65: '🌧️',
        66: '🌧️', 67: '🌧️',
        71: '🌨️', 73: '🌨️', 75: '❄️', 77: '❄️',
        80: '🌧️', 81: '🌧️', 82: '⛈️',
        85: '🌨️', 86: '❄️',
        95: '⛈️', 96: '⛈️', 99: '⛈️'
    };

    function getWeatherDesc(code) {
        if (code === 0) return 'Clear';
        if (code <= 3) return 'Cloudy';
        if (code <= 48) return 'Foggy';
        if (code <= 57) return 'Drizzle';
        if (code <= 67 || (code >= 80 && code <= 82)) return 'Rain';
        if (code <= 77 || code === 85 || code === 86) return 'Snow';
        if (code >= 95) return 'Thunderstorm';
        return 'Unknown';
    }

    async function fetchWeather(city) {
        try {
            weatherCity.textContent = 'Locating...';
            
            let lat, lon, cityName, country;
            
            // Auto-detect if city is not provided
            if (!city) {
                try {
                    const ipRes = await fetch('https://ipapi.co/json/');
                    if (ipRes.ok) {
                        const ipData = await ipRes.json();
                        city = ipData.city;
                    }
                } catch (e) {
                    // Fallback to a default if ip ping fails
                    city = 'London';
                }
            }

            // 1. Geocode the city string
            const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);
            const geoData = await geoRes.json();
            
            if (!geoData.results || geoData.results.length === 0) {
                throw new Error('City not found');
            }
            
            lat = geoData.results[0].latitude;
            lon = geoData.results[0].longitude;
            cityName = geoData.results[0].name;
            country = geoData.results[0].country;

            // 2. Fetch the weather
            const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`);
            const weatherData = await weatherRes.json();
            const current = weatherData.current;

            const code = current.weather_code;
            weatherIcon.textContent = weatherEmojis[code] || '🌡️';
            weatherTemp.textContent = `${Math.round(current.temperature_2m)}°C`;
            weatherDesc.textContent = getWeatherDesc(code);
            
            weatherDetails.innerHTML = `
                <span>💧 ${current.relative_humidity_2m}%</span>
                <span>💨 ${current.wind_speed_10m} km/h</span>
                <span>🌡️ Feels ${Math.round(current.apparent_temperature)}°C</span>
            `;

            weatherCity.textContent = `${cityName}, ${country}`;
            
            DB.set('weather_city', cityName);
            DB.set('weather_cache', {
                data: { current, area: { cityName, country } },
                timestamp: Date.now()
            });

        } catch (err) {
            console.warn('Weather error:', err);
            weatherIcon.textContent = '⚠️';
            weatherTemp.textContent = '--°C';
            weatherDesc.textContent = 'Location not found';
            weatherDetails.innerHTML = '';
            weatherCity.textContent = 'Click to set location';
        }
    }

    // Load weather
    (function initWeather() {
        const cache = DB.get('weather_cache');
        const city = DB.get('weather_city', '');

        // Use cache if less than 30 minutes old
        if (cache && (Date.now() - cache.timestamp < 30 * 60 * 1000)) {
            const { current, area } = cache.data;
            const code = current.weather_code;
            weatherIcon.textContent = weatherEmojis[code] || '🌡️';
            weatherTemp.textContent = `${Math.round(current.temperature_2m)}°C`;
            weatherDesc.textContent = getWeatherDesc(code);
            weatherDetails.innerHTML = `
                <span>💧 ${current.relative_humidity_2m}%</span>
                <span>💨 ${current.wind_speed_10m} km/h</span>
                <span>🌡️ Feels ${Math.round(current.apparent_temperature)}°C</span>
            `;
            weatherCity.textContent = `${area.cityName}, ${area.country}`;
        } else {
            fetchWeather(city);
        }

        // Refresh every 30 minutes
        setInterval(() => fetchWeather(DB.get('weather_city', '')), 30 * 60 * 1000);
    })();

    // Location modal
    document.getElementById('weather-location').addEventListener('click', () => {
        document.getElementById('location-input').value = DB.get('weather_city', '');
        openModal('location-modal');
    });
    document.getElementById('location-save').addEventListener('click', () => {
        const city = document.getElementById('location-input').value.trim();
        if (city) {
            DB.set('weather_city', city);
            DB.set('weather_cache', null); // clear cache
            fetchWeather(city);
        }
        closeModalFn('location-modal');
    });
    document.getElementById('location-cancel').addEventListener('click', () => closeModalFn('location-modal'));
    document.getElementById('location-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') document.getElementById('location-save').click();
    });

    // ===== 6. FOCUS INPUT =====
    const mainFocus = document.getElementById('main-focus');

    // Load saved focus for today
    (function loadFocus() {
        const today = new Date().toDateString();
        const saved = DB.get('focus');
        if (saved && saved.date === today && saved.text) {
            mainFocus.textContent = saved.text;
        }
    })();

    mainFocus.addEventListener('blur', () => {
        DB.set('focus', {
            date: new Date().toDateString(),
            text: mainFocus.textContent.trim()
        });
    });
    mainFocus.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); mainFocus.blur(); }
    });

    // ===== 7. SEARCH BAR =====
    const searchBar = document.getElementById('search-bar');
    searchBar.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && searchBar.value.trim()) {
            const query = searchBar.value.trim();
            // Check if it's a URL
            const urlPattern = /^(https?:\/\/|www\.)/i;
            const domainPattern = /^[a-z0-9-]+\.[a-z]{2,}/i;
            if (urlPattern.test(query)) {
                window.location.href = query.startsWith('http') ? query : 'https://' + query;
            } else if (domainPattern.test(query)) {
                window.location.href = 'https://' + query;
            } else {
                window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
            }
        }
    });

    // ===== 8. QUICK LINKS =====
    const quickLinksContainer = document.getElementById('quick-links');

    const defaultLinks = [
        { name: 'Google', url: 'https://google.com', icon: '🔍' },
        { name: 'YouTube', url: 'https://youtube.com', icon: '▶️' },
        { name: 'GitHub', url: 'https://github.com', icon: '💻' },
    ];

    function getLinks() {
        return DB.get('quick_links', defaultLinks);
    }

    function getFaviconUrl(url) {
        try {
            const domain = new URL(url).hostname;
            return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
        } catch { return null; }
    }

    function renderLinks() {
        const links = getLinks();
        quickLinksContainer.innerHTML = '';

        links.forEach((link, index) => {
            const a = document.createElement('a');
            a.className = 'quick-link';
            a.href = link.url;
            a.target = '_self';
            a.title = link.name;

            const iconDiv = document.createElement('div');
            iconDiv.className = 'quick-link-icon';

            const favicon = getFaviconUrl(link.url);
            if (favicon) {
                const img = document.createElement('img');
                img.src = favicon;
                img.width = 20;
                img.height = 20;
                img.alt = '';
                img.style.borderRadius = '4px';
                img.onerror = () => { img.style.display = 'none'; iconDiv.textContent = link.icon || '🔗'; };
                iconDiv.appendChild(img);
            } else {
                iconDiv.textContent = link.icon || '🔗';
            }

            const label = document.createElement('div');
            label.className = 'quick-link-label';
            label.textContent = link.name;

            a.appendChild(iconDiv);
            a.appendChild(label);

            // Right-click to delete
            a.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                if (confirm(`Remove "${link.name}"?`)) {
                    links.splice(index, 1);
                    DB.set('quick_links', links);
                    renderLinks();
                }
            });

            quickLinksContainer.appendChild(a);
        });

        // Add button (max 8 links)
        if (links.length < 8) {
            const addBtn = document.createElement('div');
            addBtn.className = 'quick-link add-link';
            addBtn.innerHTML = `
                <div class="quick-link-icon" style="font-size:1.4rem;">+</div>
                <div class="quick-link-label">Add</div>
            `;
            addBtn.addEventListener('click', () => {
                document.getElementById('link-name-input').value = '';
                document.getElementById('link-url-input').value = '';
                openModal('link-modal');
            });
            quickLinksContainer.appendChild(addBtn);
        }
    }

    renderLinks();

    // Link modal
    document.getElementById('link-save').addEventListener('click', () => {
        const name = document.getElementById('link-name-input').value.trim();
        let url = document.getElementById('link-url-input').value.trim();
        if (name && url) {
            if (!url.startsWith('http')) url = 'https://' + url;
            const links = getLinks();
            links.push({ name, url, icon: '🔗' });
            DB.set('quick_links', links);
            renderLinks();
        }
        closeModalFn('link-modal');
    });
    document.getElementById('link-cancel').addEventListener('click', () => closeModalFn('link-modal'));
    document.getElementById('link-url-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') document.getElementById('link-save').click();
    });

    // ===== 9. TASKS =====
    const taskInput = document.getElementById('task-input');
    const taskList = document.getElementById('task-list');
    const tasksCount = document.getElementById('tasks-count');
    let currentFilter = 'all';
    let currentPriority = 'low';

    function getTasks() {
        return DB.get('tasks', []);
    }
    function saveTasks(tasks) {
        DB.set('tasks', tasks);
    }

    function renderTasks() {
        const tasks = getTasks();
        const filtered = tasks.filter(t => {
            if (currentFilter === 'active') return !t.completed;
            if (currentFilter === 'completed') return t.completed;
            return true;
        });

        taskList.innerHTML = '';

        if (filtered.length === 0) {
            const emptyMsg = document.createElement('div');
            emptyMsg.style.cssText = 'text-align:center; color:var(--text-dim); font-size:0.8rem; padding:30px 0;';
            emptyMsg.textContent = currentFilter === 'completed'
                ? 'No completed tasks yet'
                : currentFilter === 'active'
                    ? 'All tasks done! 🎉'
                    : 'No tasks yet. Add one below!';
            taskList.appendChild(emptyMsg);
        }

        filtered.forEach((task) => {
            const div = document.createElement('div');
            div.className = 'task-item' + (task.completed ? ' completed' : '');

            const checkbox = document.createElement('div');
            checkbox.className = 'task-checkbox' + (task.completed ? ' checked' : '');
            checkbox.addEventListener('click', () => {
                task.completed = !task.completed;
                if (task.completed) task.completedAt = new Date().toISOString();
                saveTasks(tasks);
                renderTasks();
                updateStats();
                renderProductivityChart();
            });

            const text = document.createElement('span');
            text.className = 'task-text';
            text.textContent = task.text;

            const priority = document.createElement('div');
            priority.className = `task-priority ${task.priority || 'low'}`;

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'task-delete';
            deleteBtn.textContent = '×';
            deleteBtn.addEventListener('click', () => {
                const idx = tasks.indexOf(task);
                if (idx > -1) tasks.splice(idx, 1);
                saveTasks(tasks);
                renderTasks();
                updateStats();
                renderProductivityChart();
            });

            div.appendChild(checkbox);
            div.appendChild(text);
            div.appendChild(priority);
            div.appendChild(deleteBtn);
            taskList.appendChild(div);
        });

        const active = tasks.filter(t => !t.completed).length;
        const total = tasks.length;
        tasksCount.textContent = `${active} active / ${total} total`;
    }

    // Priority selector
    document.querySelectorAll('.priority-dot').forEach(dot => {
        dot.addEventListener('click', () => {
            document.querySelector('.priority-dot.selected')?.classList.remove('selected');
            dot.classList.add('selected');
            currentPriority = dot.dataset.priority;
        });
    });

    // Add task
    taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && taskInput.value.trim()) {
            const tasks = getTasks();
            tasks.unshift({
                id: Date.now(),
                text: taskInput.value.trim(),
                priority: currentPriority,
                completed: false,
                createdAt: new Date().toISOString()
            });
            saveTasks(tasks);
            taskInput.value = '';
            renderTasks();
            updateStats();
            renderProductivityChart();
        }
    });

    // Filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelector('.filter-btn.active')?.classList.remove('active');
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    renderTasks();

    // ===== 10. STATS =====
    function updateStats() {
        const tasks = getTasks();
        const today = new Date().toDateString();

        const doneToday = tasks.filter(t =>
            t.completed && t.completedAt && new Date(t.completedAt).toDateString() === today
        ).length;

        const pending = tasks.filter(t => !t.completed).length;

        document.getElementById('stat-done').textContent = doneToday;
        document.getElementById('stat-pending').textContent = pending;

        // Calculate streak
        const streak = calculateStreak();
        document.getElementById('stat-streak').textContent = streak + (streak === 1 ? ' day' : ' days');
    }

    function calculateStreak() {
        const history = DB.get('productivity_history', {});
        let streak = 0;
        const d = new Date();
        
        // Check today first
        const todayKey = d.toISOString().split('T')[0];
        const todayTasks = getTasks();
        const todayCompleted = todayTasks.filter(t =>
            t.completed && t.completedAt && new Date(t.completedAt).toDateString() === d.toDateString()
        ).length;

        if (todayCompleted > 0 || history[todayKey] > 0) {
            streak = 1;
            d.setDate(d.getDate() - 1);
        }

        while (true) {
            const key = d.toISOString().split('T')[0];
            if (history[key] && history[key] > 0) {
                streak++;
                d.setDate(d.getDate() - 1);
            } else {
                break;
            }
        }

        return streak;
    }

    updateStats();

    // ===== 11. PRODUCTIVITY CHART =====
    function renderProductivityChart() {
        const history = DB.get('productivity_history', {});

        // Save today's completed count
        const tasks = getTasks();
        const today = new Date();
        const todayKey = today.toISOString().split('T')[0];
        const todayCompleted = tasks.filter(t =>
            t.completed && t.completedAt && new Date(t.completedAt).toDateString() === today.toDateString()
        ).length;
        history[todayKey] = todayCompleted;
        DB.set('productivity_history', history);

        const barsContainer = document.getElementById('chart-bars');
        const labelsContainer = document.getElementById('chart-labels');
        barsContainer.innerHTML = '';
        labelsContainer.innerHTML = '';

        const days = [];
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = d.toISOString().split('T')[0];
            days.push({
                key,
                count: history[key] || 0,
                label: dayNames[d.getDay()],
                isToday: i === 0
            });
        }

        const maxCount = Math.max(...days.map(d => d.count), 1);

        days.forEach(day => {
            const bar = document.createElement('div');
            bar.className = 'chart-bar' + (day.isToday ? ' today' : '');
            const height = Math.max(2, (day.count / maxCount) * 50);
            bar.style.height = height + 'px';
            bar.title = `${day.label}: ${day.count} tasks completed`;
            barsContainer.appendChild(bar);

            const label = document.createElement('span');
            label.textContent = day.label;
            if (day.isToday) label.style.color = 'var(--accent-teal)';
            labelsContainer.appendChild(label);
        });
    }

    renderProductivityChart();

    // ===== 12. QUOTES =====
    const quoteText = document.getElementById('quote-text');
    const quoteAuthor = document.getElementById('quote-author');

    // Fallback quotes in case API fails
    const fallbackQuotes = [
        { q: "The only way to do great work is to love what you do.", a: "Steve Jobs" },
        { q: "Innovation distinguishes between a leader and a follower.", a: "Steve Jobs" },
        { q: "Stay hungry, stay foolish.", a: "Steve Jobs" },
        { q: "Your time is limited, don't waste it living someone else's life.", a: "Steve Jobs" },
        { q: "The future belongs to those who believe in the beauty of their dreams.", a: "Eleanor Roosevelt" },
        { q: "It does not matter how slowly you go as long as you do not stop.", a: "Confucius" },
        { q: "Everything you've ever wanted is on the other side of fear.", a: "George Addair" },
        { q: "The best time to plant a tree was 20 years ago. The second best time is now.", a: "Chinese Proverb" },
        { q: "Believe you can and you're halfway there.", a: "Theodore Roosevelt" },
        { q: "Do what you can, with what you have, where you are.", a: "Theodore Roosevelt" },
        { q: "Success is the sum of small efforts, repeated day in and day out.", a: "Robert Collier" },
        { q: "Don't watch the clock; do what it does. Keep going.", a: "Sam Levenson" },
        { q: "The secret of getting ahead is getting started.", a: "Mark Twain" },
        { q: "It always seems impossible until it's done.", a: "Nelson Mandela" },
        { q: "The mind is everything. What you think you become.", a: "Buddha" },
        { q: "Simplicity is the ultimate sophistication.", a: "Leonardo da Vinci" },
        { q: "Act as if what you do makes a difference. It does.", a: "William James" },
        { q: "What lies behind us and what lies before us are tiny matters compared to what lies within us.", a: "Ralph Waldo Emerson" },
        { q: "In the middle of difficulty lies opportunity.", a: "Albert Einstein" },
        { q: "Discipline is the bridge between goals and accomplishment.", a: "Jim Rohn" },
    ];

    async function fetchQuote() {
        try {
            const response = await fetch('https://zenquotes.io/api/random');
            if (!response.ok) throw new Error('Quote fetch failed');
            const data = await response.json();
            const quote = { q: data[0].q, a: data[0].a };
            displayQuote(quote);
            DB.set('daily_quote', { quote, date: new Date().toDateString() });
        } catch (err) {
            // Use fallback
            const randomQuote = fallbackQuotes[Math.floor(Math.random() * fallbackQuotes.length)];
            displayQuote(randomQuote);
            DB.set('daily_quote', { quote: randomQuote, date: new Date().toDateString() });
        }
    }

    function displayQuote(quote) {
        quoteText.textContent = `"${quote.q}"`;
        quoteAuthor.textContent = `— ${quote.a}`;
    }

    // Load quote (one per day, or from cache)
    (function initQuote() {
        const saved = DB.get('daily_quote');
        if (saved && saved.date === new Date().toDateString()) {
            displayQuote(saved.quote);
        } else {
            fetchQuote();
        }
    })();

    document.getElementById('quote-refresh').addEventListener('click', fetchQuote);

    // ===== 13. NOTES / SCRATCHPAD =====
    const notesArea = document.getElementById('notes-area');

    notesArea.value = DB.get('scratchpad', '');

    let notesTimer;
    notesArea.addEventListener('input', () => {
        clearTimeout(notesTimer);
        notesTimer = setTimeout(() => {
            DB.set('scratchpad', notesArea.value);
        }, 500);
    });

    // ===== 14. CLOSE MODALS ON OVERLAY CLICK =====
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.classList.remove('active');
        });
    });

    // Close modals on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
        }
    });

    // ===== 15. AUTO-FOCUS SEARCH ON TYPING =====
    document.addEventListener('keydown', (e) => {
        // Don't capture if user is typing in an input, textarea, or contenteditable
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
        // Don't capture special keys
        if (e.ctrlKey || e.altKey || e.metaKey || e.key.length > 1) return;

        searchBar.focus();
    });

})();
