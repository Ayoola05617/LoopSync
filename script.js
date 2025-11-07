document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'microhabits_v1';
const SETTINGS_KEY = 'microhabits_settings_v1';
const el = {
  habitList: document.getElementById('habitList'),
  addForm: document.getElementById('addForm'),
  habitName: document.getElementById('habitName'),
  addBtn: document.getElementById('addBtn'),
  empty: document.getElementById('empty'),
  summary: document.getElementById('summary'),
  toggleTheme: document.getElementById('toggle-theme'),
  notifyRequest: document.getElementById('notify-request')
};
let state = {
  habits: [],
  settings: { theme: 'light' }
};
// Utility functions
const uid = () => 'h_' + Math.random().toString(36).slice(2, 9);
function localDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function dateNDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDateStr(d);
}
function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  state.habits = raw ? JSON.parse(raw) : [];
  const sraw = localStorage.getItem(SETTINGS_KEY);
  state.settings = sraw ? JSON.parse(sraw) : { theme: 'light' };
}
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.habits));
}
function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
}
// Reset streaks if days missed
function normalizeStreaks() {
  const today = localDateStr();
  const yesterday = dateNDaysAgo(1);
  let changed = false;
  state.habits.forEach(h => {
    if (!h.lastCompleted) {
      if (h.streak !== 0) { h.streak = 0; changed = true; }
    } else if (h.lastCompleted !== today && h.lastCompleted !== yesterday) {
      if (h.streak !== 0) { h.streak = 0; changed = true; }
    }
  });
  if (changed) saveState();
}
// Render UI
function render() {
  el.habitList.innerHTML = '';
  if (state.habits.length === 0) {
    el.empty.style.display = 'block';
    el.summary.textContent = '';
    return;
  } else {
    el.empty.style.display = 'none';
  }
  const doneCount = state.habits.filter(h => h.lastCompleted === localDateStr()).length;
  el.summary.textContent = `${doneCount}/${state.habits.length} done today`;
  state.habits.forEach(h => {
    const div = document.createElement('div');
    div.className = 'habit';
    // progress ring
    const ring = document.createElement('div');
    ring.className = 'ring';
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    const circleBack = document.createElementNS(svgNS, 'circle');
    const circleFront = document.createElementNS(svgNS, 'circle');
    const cx = 32, cy = 32, r = 26;
    circleBack.setAttribute('cx', cx);
    circleBack.setAttribute('cy', cy);
    circleBack.setAttribute('r', r);
    circleBack.setAttribute('stroke', 'rgba(0,0,0,0.06)');
    circleBack.setAttribute('stroke-width', '6');
    circleBack.setAttribute('fill', 'none');
    circleFront.setAttribute('cx', cx);
    circleFront.setAttribute('cy', cy);
    circleFront.setAttribute('r', r);
    circleFront.setAttribute('stroke', h.lastCompleted === localDateStr() ? 'var(--success)' : 'var(--accent)');
    circleFront.setAttribute('stroke-width', '6');
    circleFront.setAttribute('fill', 'none');
    circleFront.setAttribute('stroke-linecap', 'round');
    const circumference = 2 * Math.PI * r;
    circleFront.style.strokeDasharray = circumference;
    const progress = h.lastCompleted === localDateStr() ? 1 : 0;
    circleFront.style.strokeDashoffset = String(circumference * (1 - progress));
    circleFront.style.transition = 'stroke-dashoffset 600ms, stroke 300ms';
    svg.appendChild(circleBack);
    svg.appendChild(circleFront);
    ring.appendChild(svg);
    const center = document.createElement('div');
    center.className = 'center';
    center.innerHTML = `<div style="font-weight:700">${h.streak}</div><div style="font-size:0.7rem;color:var(--muted)">streak</div>`;
    ring.appendChild(center);
    ring.addEventListener('click', () => toggleDone(h.id));
    const body = document.createElement('div');
    body.className = 'habit-body';
    const title = document.createElement('div');
    title.className = 'habit-title';
    title.textContent = h.name;
    const meta = document.createElement('div');
    meta.className = 'meta';
    const last = h.lastCompleted ? `Last: ${h.lastCompleted}` : 'Not done yet';
    meta.innerHTML = `<span>${last}</span><span>•</span><span>Created: ${new Date(h.createdAt).toLocaleDateString()}</span>`;
    body.appendChild(title);
    body.appendChild(meta);
    const actions = document.createElement('div');
    actions.className = 'actions';
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'toggle-done' + (h.lastCompleted === localDateStr() ? ' done' : '');
    toggleBtn.textContent = h.lastCompleted === localDateStr() ? 'Done' : 'Mark';
    toggleBtn.addEventListener('click', () => toggleDone(h.id));
    const delBtn = document.createElement('button');
    delBtn.className = 'small-btn del';
    delBtn.textContent = '🗑';
    delBtn.addEventListener('click', () => {
      if (confirm(`Delete "${h.name}"?`)) deleteHabit(h.id);
    });
    actions.appendChild(toggleBtn);
    actions.appendChild(delBtn);
    div.appendChild(ring);
    div.appendChild(body);
    div.appendChild(actions);
    el.habitList.appendChild(div);
  });
}
// CRUD
function addHabit(name) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const newH = {
    id: uid(),
    name: trimmed,
    streak: 0,
    lastCompleted: null,
    createdAt: Date.now()
  };
  state.habits.unshift(newH);
  saveState();
  render();
}
function deleteHabit(id) {
  state.habits = state.habits.filter(h => h.id !== id);
  saveState();
  render();
}
function toggleDone(id) {
  const h = state.habits.find(x => x.id === id);
  if (!h) return;
  const today = localDateStr();
  const yesterday = dateNDaysAgo(1);
  if (h.lastCompleted === today) {
    h.lastCompleted = null;
    h.streak = Math.max(0, h.streak - 1);
  } else {
    if (h.lastCompleted === yesterday) {
      h.streak += 1;
    } else {
      h.streak = 1;
    }
    h.lastCompleted = today;
  }
  saveState();
  render();
}
// Theme
function applyTheme() {
  document.body.classList.toggle('dark', state.settings.theme === 'dark');
}
el.toggleTheme.addEventListener('click', () => {
  state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
  saveSettings();
  applyTheme();
});
// Notifications
el.notifyRequest.addEventListener('click', async () => {
  if (!('Notification' in window)) {
    alert('Notifications not supported.');
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission === 'granted') {
    new Notification('Micro Habit Tracker', {
      body: 'Notifications enabled (only work while this page is open).'
    });
  }
});
if('Notification' in window && Notification.permission !== 'granted') {
  Notification.requestPermission().then(permission => {
    if(permission === 'granted') {
      console.log('Notification permission granted');
    }
  });
}

// =======================
// 🔔 STREAK WARNING LOGIC
// =======================
function scheduleStreakWarning() {
  if (!('Notification' in window)) return;
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0); // midnight
  // target = one hour before the upcoming midnight
  const oneHourBeforeMidnight = tomorrow.getTime() - 60 * 60 * 1000; // 1 hour before next midnight
  let timeUntilWarning = oneHourBeforeMidnight - now.getTime();
  // If the time window already passed (e.g. it's after the warning time), schedule for the next day
  if (timeUntilWarning <= 0) {
    timeUntilWarning += 24 * 60 * 60 * 1000; // add 24 hours
  }
  // Clear any previous timeout
  if (window.streakWarningTimeout) clearTimeout(window.streakWarningTimeout);
  window.streakWarningTimeout = setTimeout(() => {
    sendStreakWarning();
  }, timeUntilWarning);
  console.log(`⏰ Streak warning scheduled in ${(timeUntilWarning / 1000 / 60).toFixed(1)} minutes`);
}
function sendStreakWarning() {
  // Only proceed if permission is granted
  if (Notification.permission !== 'granted') {
    // Reschedule and exit
    scheduleStreakWarning();
    return;
  }
  // Read habits using the same storage key and compare using localDateStr()
  const habits = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  const today = localDateStr();
  const notDoneToday = habits.filter(habit => habit.lastCompleted !== today);
  if (notDoneToday.length > 0) {
    new Notification('⚠️ Don’t lose your streak!', {
      body: `You have ${notDoneToday.length} habit${notDoneToday.length > 1 ? 's' : ''} left to complete today.`,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png'
    });
  }
  // Reschedule for next day
  scheduleStreakWarning();
}
// Initialization
function init() {
  loadState();
  applyTheme();
  normalizeStreaks();
  render();
  el.addForm.addEventListener('submit', e => {
    e.preventDefault();
    addHabit(el.habitName.value);
    el.habitName.value = '';
  });
}
init();

if('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
    .register('/sw.js')
    .then(reg => 
      console.log('service Worker registered:', reg.scope)
    )
    .catch(err => 
      console.error('Service Worker registration failed', err)
    );
  });
}
scheduleStreakWarning();
})