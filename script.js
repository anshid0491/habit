/**
 * Advanced Habit Tracker Logic
 * Handles mock data, rendering logic for gauges/charts, and interactivity.
 */

// --- State & Data ---
// Use dynamic date if possible, otherwise fall back to the fixed context
const dateObj = new Date();
const year = dateObj.getFullYear();
const month = String(dateObj.getMonth() + 1).padStart(2, '0');
const day = String(dateObj.getDate()).padStart(2, '0');
const TODAY = `${year}-${month}-${day}`;

let selectedDate = TODAY;

let userData = {
    productivity: 0,
    habits: [],
    // History: { 'YYYY-MM-DD': { habitId: boolean } }
    history: {
        // Mock data can be removed or kept as starter data if desired
        '2026-01-15': { 1: true, 2: true, 3: true },
        '2026-01-16': { 1: true, 2: true, 3: false },
        '2026-01-17': { 1: true, 2: true, 3: true },
    },
    calendar: {
        month: 'January 2026',
        days: 31,
        startDay: 4 // Jan 1 2026 is Thursday
    },
    theme: 'night' // Initial preference
};

let newHabitState = { color: '#0ea5e9', icon: 'ph-star' };




// --- Persistence ---

function saveData() {
    localStorage.setItem('habitTrackerData', JSON.stringify(userData));
}

function loadData() {
    const saved = localStorage.getItem('habitTrackerData');
    if (saved) {
        userData = JSON.parse(saved);
    }
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    applyInitialTheme();
    // Ensure history logic works for formatted dates
    updateAllViews();
});

function updateAllViews() {
    updateProductivityStats();
    renderHabitList();
    initProductivityGauge();
    initHabitsChart();
    initCalendar();
    updateHeaderDate();
    renderAnalyticsCharts();
    renderWeeklyGrid();
}

// --- Theme Logic ---
function toggleTheme() {
    const body = document.body;
    const icon = document.getElementById('theme-icon');

    if (body.classList.contains('day-mode')) {
        body.classList.remove('day-mode');
        icon.className = 'ph ph-sun-dim';
        userData.theme = 'night';
    } else {
        body.classList.add('day-mode');
        icon.className = 'ph ph-moon-stars';
        userData.theme = 'day';
    }
    saveData();
}

function applyInitialTheme() {
    if (userData.theme === 'day') {
        document.body.classList.add('day-mode');
        document.getElementById('theme-icon').className = 'ph ph-moon-stars';
    }
}

// --- Navigation ---
function switchView(viewName) {
    const dash = document.getElementById('view-dashboard');
    const ana = document.getElementById('view-analytics');

    // Toggle Views
    if (viewName === 'dashboard') {
        dash.classList.remove('hidden');
        ana.classList.add('hidden');
    } else if (viewName === 'analytics') {
        dash.classList.add('hidden');
        ana.classList.remove('hidden');
        renderAnalyticsCharts();
    } else if (viewName === 'calendar') {
        // New Calendar View
        dash.classList.add('hidden');
        ana.classList.add('hidden');
        document.getElementById('view-calendar').classList.remove('hidden');
        initCalendar();
    } else if (viewName === 'settings') {
        dash.classList.add('hidden');
        ana.classList.add('hidden');
        document.getElementById('view-calendar').classList.add('hidden');
        document.getElementById('view-settings').classList.remove('hidden');
    } else {
        // Fallback
        document.getElementById('view-calendar').classList.add('hidden');
        document.getElementById('view-settings').classList.add('hidden');
    }

    // Update Sidebar
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.innerText.toLowerCase().includes(viewName)) {
            item.classList.add('active');
        }
    });
}

function updateHeaderDate() {
    // Update the title of the list to show which date is selected
    const titleEl = document.querySelector('.actions-bar h2');
    if (titleEl) {
        if (selectedDate === TODAY) titleEl.innerText = "Today's Habits";
        else titleEl.innerText = `Habits for ${selectedDate}`;
    }
}

function updateProductivityStats() {
    // Calculate productivity for the SELECTED date
    const dayData = userData.history[selectedDate] || {};
    const total = userData.habits.length;

    let doneCount = 0;
    userData.habits.forEach(h => {
        if (dayData[h.id]) doneCount++;
    });

    userData.productivity = total === 0 ? 0 : Math.round((doneCount / total) * 100);
}

// --- Render Logic ---

function renderHabitList() {
    const listContainer = document.getElementById('habits-list-container');
    const dayData = userData.history[selectedDate] || {};

    listContainer.innerHTML = userData.habits.map((habit, index) => {
        const isDone = !!dayData[habit.id];
        return `
        <div class="habit-item glass" style="animation-delay: ${index * 0.1}s">
            <div class="habit-left">
                <div class="habit-icon" style="background: ${habit.color}20; color: ${habit.color};">
                    <i class="ph-fill ${habit.icon}"></i>
                </div>
                <div class="habit-text">
                    ${habit.name}
                </div>
            </div>
            <div class="habit-right">
                <button class="delete-btn" onclick="deleteHabit(${habit.id})">
                    <i class="ph ph-trash"></i>
                </button>
                <div class="checkbox-container ${isDone ? 'checked' : ''}" onclick="toggleHabit(${habit.id})">
                    <div class="custom-checkbox">
                        <i class="ph-bold ph-check"></i>
                    </div>
                </div>
            </div>
        </div>
    `}).join('');

    // Also render quick grid if popup is open or for future use
    renderQuickHabitGrid();
}

// --- Quick Actions ---

function completeAllToday() {
    if (!userData.history[selectedDate]) userData.history[selectedDate] = {};

    userData.habits.forEach(habit => {
        userData.history[selectedDate][habit.id] = true;
    });

    saveData();
    updateAllViews();
}

function toggleQuickHabits() {
    const popup = document.getElementById('quick-habit-popup');
    popup.classList.toggle('hidden');
    if (!popup.classList.contains('hidden')) {
        renderQuickHabitGrid();
    }
}

function renderQuickHabitGrid() {
    const grid = document.getElementById('quick-habit-grid');
    if (!grid) return;

    const dayData = userData.history[selectedDate] || {};

    grid.innerHTML = userData.habits.map(habit => {
        const isDone = !!dayData[habit.id];
        return `
            <div class="quick-habit-item ${isDone ? 'done' : ''}" 
                 style="background: ${habit.color}20; color: ${habit.color}; border-color: ${habit.color}40;"
                 onclick="toggleHabit(${habit.id})"
                 title="${habit.name}">
                <i class="ph-fill ${habit.icon}"></i>
            </div>
        `;
    }).join('');
}

function scrollToList() {
    const el = document.getElementById('habits-list-container');
    if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // Pulse effect on the list
        el.classList.add('pulse-highlight');
        setTimeout(() => el.classList.remove('pulse-highlight'), 1000);
    }
}

function deleteHabit(id) {
    if (!confirm('Are you sure you want to delete this habit?')) return;

    userData.habits = userData.habits.filter(h => h.id !== id);
    saveData();
    updateAllViews();
}

function toggleHabit(id) {
    if (!userData.history[selectedDate]) userData.history[selectedDate] = {};

    // Toggle
    userData.history[selectedDate][id] = !userData.history[selectedDate][id];

    saveData(); // Save on change
    updateAllViews();
}

// --- Charts ---

function initProductivityGauge() {
    const gaugeEl = document.querySelector('.gauge-body');
    const scoreEl = document.getElementById('productivity-score');

    const percentage = userData.productivity;
    scoreEl.innerText = `${percentage}%`;

    const degrees = (percentage / 100) * 180;
    gaugeEl.style.background = `conic-gradient(from 270deg, var(--primary-green) 0deg, var(--primary-green) ${degrees}deg, #2a2a30 ${degrees}deg, #2a2a30 180deg)`;
}

function initHabitsChart() {
    const ringsContainer = document.getElementById('habits-rings');
    const dayData = userData.history[selectedDate] || {};

    let gradientString = '';
    let startPercent = 0;
    const share = 100 / (userData.habits.length || 1);

    userData.habits.forEach(habit => {
        const endPercent = startPercent + share;
        const isDone = !!dayData[habit.id];
        const color = isDone ? habit.color : '#2a2a30';

        gradientString += `${color} ${startPercent}% ${endPercent}%, `;
        startPercent = endPercent;
    });

    if (userData.habits.length === 0) gradientString = '#2a2a30 0% 100%';
    else gradientString = gradientString.slice(0, -2);

    ringsContainer.style.background = `conic-gradient(${gradientString})`;
    ringsContainer.style.borderRadius = '50%';
}

// --- Calendar State ---
let currentCalendarDate = new Date(); // Tracks the currently viewed month

function initCalendar() {
    updateCalendarGrid('calendar-grid', 'calendar-card');
    updateCalendarGrid('full-calendar-grid', 'calendar-full-card');
}

function updateCalendarGrid(gridId, cardClass) {
    const grid = document.getElementById(gridId);
    if (!grid) return;

    // Different title selector based on which view we are in logic?
    // Actually simplicity: Update the specific title for the Full view if ID exists
    if (gridId === 'full-calendar-grid') {
        const fullTitle = document.getElementById('full-calendar-title');
        if (fullTitle) fullTitle.innerText = getMonthYearTitle(currentCalendarDate);
    } else {
        const miniTitle = document.querySelector('.calendar-card h3');
        if (miniTitle) miniTitle.innerText = getMonthYearTitle(currentCalendarDate);
    }

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDay = new Date(year, month, 1).getDay();

    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    let html = days.map(d => `<div class="cal-header">${d}</div>`).join('');

    for (let i = 0; i < startDay; i++) html += `<div></div>`;

    for (let i = 1; i <= daysInMonth; i++) {
        const mStr = String(month + 1).padStart(2, '0');
        const dStr = String(i).padStart(2, '0');
        const dateKey = `${year}-${mStr}-${dStr}`;

        let statusClass = '';
        const dayHistory = userData.history[dateKey];
        if (dayHistory) {
            const completedCount = Object.values(dayHistory).filter(v => v).length;
            const total = userData.habits.length;
            if (total > 0 && completedCount === total) statusClass = 'done';
            else if (completedCount > 0) statusClass = 'partial';
        }

        let activeClass = (dateKey === selectedDate) ? 'active-day' : '';
        const todayStr = new Date().toISOString().split('T')[0];
        if (dateKey === todayStr) activeClass += ' today-day';

        html += `
            <div class="cal-day ${activeClass}" onclick="selectDate(${i})">
                <span>${i}</span>
                ${statusClass ? `<span class="status-dot ${statusClass}"></span>` : ''}
            </div>
        `;
    }
    grid.innerHTML = html;
}

function getMonthYearTitle(date) {
    const monthNames = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"];
    return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
}

function selectDate(day) {
    const year = currentCalendarDate.getFullYear();
    const month = String(currentCalendarDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    selectedDate = `${year}-${month}-${dayStr}`;
    updateAllViews();
}

function changeMonth(delta, type) {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + delta);

    // Animation Logic
    const animClass = delta > 0 ? 'anim-slide-left' : 'anim-slide-right';
    const grids = [document.getElementById('calendar-grid'), document.getElementById('full-calendar-grid')];

    grids.forEach(g => {
        if (g) {
            g.classList.remove('anim-slide-left', 'anim-slide-right');
            void g.offsetWidth; // Trigger reflow
            g.classList.add(animClass);
        }
    });

    initCalendar();
}

// --- Modal Logic ---

function openModal() {
    document.getElementById('add-habit-modal').classList.add('active');
    document.querySelectorAll('.color-circle').forEach(c => c.classList.remove('selected'));
    document.querySelectorAll('.sticker-opt').forEach(s => s.classList.remove('selected'));
    document.getElementById('habit-name').value = '';
}

function closeModal() {
    document.getElementById('add-habit-modal').classList.remove('active');
}

function selectColor(el, color) {
    document.querySelectorAll('.color-circle').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
    newHabitState.color = color;
}

function selectIcon(el, icon) {
    document.querySelectorAll('.sticker-opt').forEach(s => s.classList.remove('selected'));
    el.classList.add('selected');
    newHabitState.icon = icon;
}

function saveNewHabit() {
    const name = document.getElementById('habit-name').value;
    if (!name) {
        alert('Please enter a habit name');
        return;
    }

    const newHabit = {
        id: Date.now(),
        name: name,
        color: newHabitState.color,
        icon: newHabitState.icon,
        target: 1
    };

    userData.habits.push(newHabit);
    // No history for new habit yet

    saveData(); // Save on change
    updateAllViews();
    closeModal();
}

// --- Analytics Logic ---
function renderAnalyticsCharts() {
    renderWeeklyChart();
    renderMonthlyChart();
}

function renderWeeklyChart() {
    const container = document.getElementById('weekly-chart');
    if (!container) return; // Guard for view switching

    // 1. Prepare Data
    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const dataPoints = [];
    const today = new Date(); // Use real today for analytics or mock

    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(today.getDate() - i);

        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dayNum = String(d.getDate()).padStart(2, '0');
        const key = `${y}-${m}-${dayNum}`;

        const dayHistory = userData.history[key] || {};
        const doneCount = Object.values(dayHistory).filter(v => v).length;
        const total = userData.habits.length || 1;
        const percent = Math.round((doneCount / total) * 100);

        dataPoints.push({
            label: days[d.getDay()],
            value: percent,
            date: key
        });
    }

    // 2. SVG Config
    const padding = 30; // space for labels
    const width = container.clientWidth || 600;
    const height = 250;
    const chartHeight = height - padding * 2;
    const chartWidth = width - padding * 2;

    // 3. Grid Lines (Y-Axis: 0, 50, 100)
    let svgContent = `
        <defs>
            <linearGradient id="gradientPurple" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style="stop-color:var(--primary-purple);stop-opacity:0.5" />
                <stop offset="100%" style="stop-color:var(--primary-purple);stop-opacity:0" />
            </linearGradient>
        </defs>
    `;

    [0, 50, 100].forEach(val => {
        const y = padding + chartHeight - (val / 100) * chartHeight;
        svgContent += `
            <line x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}" class="chart-grid-line" />
            <text x="${padding - 10}" y="${y + 3}" text-anchor="end" class="chart-axis-text">${val}%</text>
        `;
    });

    // 4. Line Path & Area
    const stepX = chartWidth / (dataPoints.length - 1);

    let pathD = "";
    let areaD = `M ${padding} ${height - padding} `; // Start bottom-left

    const pointsHtml = dataPoints.map((pt, i) => {
        const x = padding + (i * stepX);
        const y = padding + chartHeight - (pt.value / 100) * chartHeight;

        if (i === 0) {
            pathD += `M ${x} ${y}`;
            areaD += `L ${x} ${y}`;
        } else {
            pathD += ` L ${x} ${y}`;
            areaD += ` L ${x} ${y}`;
        }

        // Add X-Axis Label
        svgContent += `<text x="${x}" y="${height - 5}" text-anchor="middle" class="chart-axis-text">${pt.label}</text>`;

        // Return point circle
        return `<circle cx="${x}" cy="${y}" class="chart-point" data-val="${pt.value}%" data-date="${pt.date}">
                    <title>${pt.date}: ${pt.value}%</title>
                </circle>`;
    }).join('');

    areaD += ` L ${width - padding} ${height - padding} Z`;

    svgContent += `<path d="${areaD}" class="chart-area" />`;
    svgContent += `<path d="${pathD}" class="chart-line" />`;
    svgContent += pointsHtml;

    container.innerHTML = `<svg class="svg-chart" viewBox="0 0 ${width} ${height}">${svgContent}</svg>`;
}

function renderMonthlyChart() {
    const container = document.getElementById('monthly-chart');
    if (!container) return;

    // Switch container to block for SVG if it was grid
    container.style.display = 'block';
    container.style.height = '250px';
    container.innerHTML = ''; // clear

    // 1. Prepare Data
    const daysInMonth = userData.calendar.days;
    const dataPoints = [];

    for (let i = 1; i <= daysInMonth; i++) {
        const key = `2026-01-${i < 10 ? '0' + i : i}`;

        const dayHistory = userData.history[key] || {};
        const doneCount = Object.values(dayHistory).filter(v => v).length;
        const total = userData.habits.length || 1;
        const percent = Math.round((doneCount / total) * 100);

        dataPoints.push({
            label: i, // just day number
            value: percent,
            date: key
        });
    }

    // 2. SVG Config
    const padding = 30; // space for labels
    const width = container.clientWidth || 800; // wider for month
    const height = 250;
    const chartHeight = height - padding * 2;
    const chartWidth = width - padding * 2;

    // 3. Grid Lines
    let svgContent = `
        <defs>
            <linearGradient id="gradientMonth" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style="stop-color:var(--primary-green);stop-opacity:0.5" />
                <stop offset="100%" style="stop-color:var(--primary-green);stop-opacity:0" />
            </linearGradient>
        </defs>
    `;

    [0, 50, 100].forEach(val => {
        const y = padding + chartHeight - (val / 100) * chartHeight;
        svgContent += `
            <line x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}" class="chart-grid-line" />
            <text x="${padding - 10}" y="${y + 3}" text-anchor="end" class="chart-axis-text">${val}%</text>
        `;
    });

    // 4. Line Path
    const stepX = chartWidth / (dataPoints.length - 1);

    let pathD = "";
    let areaD = `M ${padding} ${height - padding} `;

    const pointsHtml = dataPoints.map((pt, i) => {
        const x = padding + (i * stepX);
        const y = padding + chartHeight - (pt.value / 100) * chartHeight;

        if (i === 0) {
            pathD += `M ${x} ${y}`;
            areaD += `L ${x} ${y}`;
        } else {
            pathD += ` L ${x} ${y}`;
            areaD += ` L ${x} ${y}`;
        }

        // Show X-axis label only for every 5th day to avoid clutter
        let labelSvg = '';
        if (pt.label === 1 || pt.label % 5 === 0) {
            labelSvg = `<text x="${x}" y="${height - 5}" text-anchor="middle" class="chart-axis-text">${pt.label}</text>`;
        }

        // Green points for month
        return `${labelSvg}
                <circle cx="${x}" cy="${y}" class="chart-point" style="stroke: var(--primary-green)" data-val="${pt.value}%" data-date="${pt.date}">
                    <title>${pt.date}: ${pt.value}%</title>
                </circle>`;
    }).join('');

    areaD += ` L ${width - padding} ${height - padding} Z`;

    // Green Styling Override for Month Chart
    svgContent += `<path d="${areaD}" class="chart-area" style="fill: url(#gradientMonth)" />`;
    svgContent += `<path d="${pathD}" class="chart-line" style="stroke: var(--primary-green)" />`;
    svgContent += pointsHtml;

    container.innerHTML = `<svg class="svg-chart" viewBox="0 0 ${width} ${height}">${svgContent}</svg>`;
}

// --- Weekly Grid Logic ---

function renderWeeklyGrid() {
    const container = document.getElementById('weekly-grid');
    if (!container) return; // Guard

    // 1. Get Dates (Last 7 Days + Today)
    const dates = [];
    const dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    // We want 7 days ending today? Or usually 7 days visible.
    // Let's show today + previous 6 days.
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(today.getDate() - i);
        dates.push({
            dateObj: d,
            dayName: dayNames[d.getDay()],
            dayNum: d.getDate(),
            fullDate: d.toISOString().split('T')[0] // YYYY-MM-DD
        });
    }

    // 2. Build Table Header
    let html = `
        <table class="weekly-table">
            <thead>
                <tr>
                    <th>Habit</th>
                    ${dates.map(d => `<th>${d.dayName}<br>${d.dayNum}</th>`).join('')}
                </tr>
            </thead>
            <tbody>
    `;

    // 3. Build Rows
    userData.habits.forEach(habit => {
        html += `<tr>`;

        // Habit Name Column
        html += `
            <td>
                <div class="weekly-habit-info">
                    <div class="weekly-habit-icon" style="background: ${habit.color}20; color: ${habit.color};">
                        <i class="ph-fill ${habit.icon}"></i>
                    </div>
                    <div class="weekly-habit-name">${habit.name}</div>
                </div>
            </td>
        `;

        // Days Columns
        dates.forEach(d => {
            const dayHistory = userData.history[d.fullDate] || {};
            const isDone = !!dayHistory[habit.id];

            html += `
                <td>
                    <button class="grid-check-btn ${isDone ? 'checked' : ''}" 
                            onclick="toggleHabitDate(${habit.id}, '${d.fullDate}')">
                        <i class="ph-bold ph-check"></i>
                    </button>
                </td>
            `;
        });

        html += `</tr>`;
    });

    html += `</tbody></table>`;

    if (userData.habits.length === 0) {
        html = `<div style="padding: 2rem; text-align: center; color: var(--text-secondary);">No habits yet. Create one to see the grid!</div>`;
    }

    container.innerHTML = html;
}

function toggleHabitDate(id, dateStr) {
    if (!userData.history[dateStr]) userData.history[dateStr] = {};

    userData.history[dateStr][id] = !userData.history[dateStr][id];

    saveData();
    updateAllViews(); // Refreshes both grid and dashboard stats
}

// --- Settings Logic ---

function exportData() {
    const dataStr = JSON.stringify(userData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

    const exportFileDefaultName = 'habit-tracker-backup.json';

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

function importData(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const contents = e.target.result;
            const parsedData = JSON.parse(contents);

            // Basic Validation
            if (parsedData.habits && parsedData.history) {
                userData = parsedData;
                saveData();
                updateAllViews();
                alert('Data restored successfully!');
            } else {
                throw new Error('Invalid Data Structure');
            }
        } catch (error) {
            alert('Error importing data: ' + error.message);
        }
    };
    reader.readAsText(file);
}

function resetData() {
    if (confirm('Are you sure you want to delete ALL data? This cannot be undone.')) {
        localStorage.removeItem('habitTrackerData');
        location.reload();
    }
}
