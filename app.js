/* ═══════════════════════════════════════════════════════════════
   Personal Productivity Dashboard — app.js
   Features: Greeting/DateTime · Pomodoro Timer · To-Do · Quick Links
   Challenges: Dark Mode · Custom Name · Custom Pomodoro Duration
═══════════════════════════════════════════════════════════════ */

'use strict';

// ── STORAGE HELPERS ──────────────────────────────────────────────
const store = {
  get: (key, fallback = null) => {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set: (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota exceeded */ }
  },
};

// ── STORAGE KEYS ─────────────────────────────────────────────────
const KEYS = {
  THEME:    'pd_theme',
  NAME:     'pd_name',
  DURATION: 'pd_timer_duration',
  TODOS:    'pd_todos',
  LINKS:    'pd_links',
};

// ══════════════════════════════════════════════════════════════════
// 1.  GREETING & DATE / TIME
// ══════════════════════════════════════════════════════════════════
const greetingEl = document.getElementById('greeting');
const datetimeEl = document.getElementById('datetime');

function getGreeting(name, hour) {
  let base;
  if (hour >= 5 && hour < 12)       base = 'Good morning';
  else if (hour >= 12 && hour < 17) base = 'Good afternoon';
  else if (hour >= 17 && hour < 21) base = 'Good evening';
  else                               base = 'Good night';
  return name ? `${base}, ${name}!` : `${base}!`;
}

function formatDate(now) {
  return now.toLocaleDateString(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

function formatTime(now) {
  return now.toLocaleTimeString(undefined, {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

function updateClock() {
  const now  = new Date();
  const hour = now.getHours();
  const name = store.get(KEYS.NAME, '');
  greetingEl.textContent = getGreeting(name, hour);
  datetimeEl.textContent = `${formatDate(now)}  ·  ${formatTime(now)}`;
}

updateClock();
setInterval(updateClock, 1000);

// ══════════════════════════════════════════════════════════════════
// 2.  DARK / LIGHT MODE
// ══════════════════════════════════════════════════════════════════
const htmlEl    = document.documentElement;
const btnTheme  = document.getElementById('btn-theme');

function applyTheme(theme) {
  htmlEl.setAttribute('data-theme', theme);
  btnTheme.textContent = theme === 'dark' ? '☀️' : '🌙';
  btnTheme.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
}

// Init from storage, fallback to OS preference
const savedTheme = store.get(KEYS.THEME) ||
  (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
applyTheme(savedTheme);

btnTheme.addEventListener('click', () => {
  const next = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  store.set(KEYS.THEME, next);
  applyTheme(next);
});

// ══════════════════════════════════════════════════════════════════
// 3.  CUSTOM NAME
// ══════════════════════════════════════════════════════════════════
const btnName       = document.getElementById('btn-name');
const modalName     = document.getElementById('modal-name');
const modalNameInput  = document.getElementById('modal-name-input');
const modalNameSave   = document.getElementById('modal-name-save');
const modalNameCancel = document.getElementById('modal-name-cancel');
const backdrop      = document.getElementById('modal-backdrop');

function openModal(modal) {
  modal.hidden = false;
  backdrop.hidden = false;
  // Focus first input inside modal
  const input = modal.querySelector('input');
  if (input) { input.focus(); input.select(); }
}

function closeModal(modal) {
  modal.hidden = true;
  backdrop.hidden = true;
}

btnName.addEventListener('click', () => {
  modalNameInput.value = store.get(KEYS.NAME, '');
  openModal(modalName);
});

modalNameSave.addEventListener('click', () => {
  const name = modalNameInput.value.trim();
  store.set(KEYS.NAME, name);
  updateClock();            // refresh greeting immediately
  closeModal(modalName);
});

modalNameCancel.addEventListener('click', () => closeModal(modalName));

// Close modals on backdrop click
backdrop.addEventListener('click', () => {
  document.querySelectorAll('.modal:not([hidden])').forEach(m => closeModal(m));
});

// Close modals on Escape
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal:not([hidden])').forEach(m => closeModal(m));
  }
});

// ══════════════════════════════════════════════════════════════════
// 4.  FOCUS TIMER (POMODORO)
// ══════════════════════════════════════════════════════════════════
const timerDisplay  = document.getElementById('timer-display');
const btnStart      = document.getElementById('btn-start');
const btnStop       = document.getElementById('btn-stop');
const btnReset      = document.getElementById('btn-reset');
const timerDuration = document.getElementById('timer-duration');
const btnSetTimer   = document.getElementById('btn-set-timer');

let timerInterval   = null;
let timerSeconds    = 0;

function getStoredDuration() {
  return store.get(KEYS.DURATION, 25);
}

function formatTimer(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  const mins  = getStoredDuration();
  timerSeconds = mins * 60;
  timerDisplay.textContent = formatTimer(timerSeconds);
  btnStart.disabled = false;
  btnStop.disabled  = true;
}

function startTimer() {
  if (timerInterval) return;
  btnStart.disabled = true;
  btnStop.disabled  = false;
  timerInterval = setInterval(() => {
    timerSeconds--;
    timerDisplay.textContent = formatTimer(timerSeconds);
    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerDisplay.textContent = '00:00';
      btnStart.disabled = false;
      btnStop.disabled  = true;
      // Notify user
      if (Notification.permission === 'granted') {
        new Notification('⏰ Focus session complete!', {
          body: 'Time for a break.',
          icon: 'https://fav.farm/⏰',
        });
      } else {
        alert('⏰ Focus session complete! Time for a break.');
      }
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  btnStart.disabled = false;
  btnStop.disabled  = true;
}

// Init
timerDuration.value = getStoredDuration();
resetTimer();

btnStart.addEventListener('click', startTimer);
btnStop.addEventListener('click', stopTimer);
btnReset.addEventListener('click', resetTimer);

btnSetTimer.addEventListener('click', () => {
  const val = parseInt(timerDuration.value, 10);
  if (isNaN(val) || val < 1 || val > 120) {
    timerDuration.setCustomValidity('Please enter 1–120 minutes.');
    timerDuration.reportValidity();
    return;
  }
  timerDuration.setCustomValidity('');
  store.set(KEYS.DURATION, val);
  resetTimer();
});

// Request notification permission proactively (only once)
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

// ══════════════════════════════════════════════════════════════════
// 5.  TO-DO LIST
// ══════════════════════════════════════════════════════════════════
const todoForm   = document.getElementById('todo-form');
const todoInput  = document.getElementById('todo-input');
const todoList   = document.getElementById('todo-list');
const todoEmpty  = document.getElementById('todo-empty');

// Edit modal
const modalEdit       = document.getElementById('modal-edit');
const modalEditInput  = document.getElementById('modal-edit-input');
const modalEditSave   = document.getElementById('modal-edit-save');
const modalEditCancel = document.getElementById('modal-edit-cancel');

let editingId = null;   // id of task being edited

/** @returns {Array<{id:string, text:string, done:boolean}>} */
function loadTodos() {
  return store.get(KEYS.TODOS, []);
}

function saveTodos(todos) {
  store.set(KEYS.TODOS, todos);
}

function renderTodos() {
  const todos = loadTodos();
  todoList.innerHTML = '';
  todoEmpty.hidden = todos.length > 0;

  todos.forEach(todo => {
    const li = document.createElement('li');
    li.className = `todo__item${todo.done ? ' done' : ''}`;
    li.dataset.id = todo.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo__check';
    checkbox.checked = todo.done;
    checkbox.setAttribute('aria-label', `Mark "${todo.text}" as ${todo.done ? 'incomplete' : 'complete'}`);
    checkbox.addEventListener('change', () => toggleTodo(todo.id));

    const text = document.createElement('span');
    text.className = 'todo__text';
    text.textContent = todo.text;

    const actions = document.createElement('div');
    actions.className = 'todo__actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'todo__btn';
    editBtn.textContent = '✏️';
    editBtn.title = 'Edit task';
    editBtn.setAttribute('aria-label', `Edit task: ${todo.text}`);
    editBtn.addEventListener('click', () => openEditModal(todo.id, todo.text));

    const delBtn = document.createElement('button');
    delBtn.className = 'todo__btn';
    delBtn.textContent = '🗑️';
    delBtn.title = 'Delete task';
    delBtn.setAttribute('aria-label', `Delete task: ${todo.text}`);
    delBtn.addEventListener('click', () => deleteTodo(todo.id));

    actions.append(editBtn, delBtn);
    li.append(checkbox, text, actions);
    todoList.appendChild(li);
  });
}

function addTodo(text) {
  const todos = loadTodos();
  todos.push({ id: crypto.randomUUID(), text, done: false });
  saveTodos(todos);
  renderTodos();
}

function toggleTodo(id) {
  const todos = loadTodos().map(t =>
    t.id === id ? { ...t, done: !t.done } : t
  );
  saveTodos(todos);
  renderTodos();
}

function deleteTodo(id) {
  saveTodos(loadTodos().filter(t => t.id !== id));
  renderTodos();
}

function openEditModal(id, currentText) {
  editingId = id;
  modalEditInput.value = currentText;
  openModal(modalEdit);
}

modalEditSave.addEventListener('click', () => {
  const newText = modalEditInput.value.trim();
  if (!newText) return;
  const todos = loadTodos().map(t =>
    t.id === editingId ? { ...t, text: newText } : t
  );
  saveTodos(todos);
  renderTodos();
  closeModal(modalEdit);
  editingId = null;
});

modalEditCancel.addEventListener('click', () => {
  closeModal(modalEdit);
  editingId = null;
});

todoForm.addEventListener('submit', e => {
  e.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;
  addTodo(text);
  todoInput.value = '';
  todoInput.focus();
});

renderTodos();

// ══════════════════════════════════════════════════════════════════
// 6.  QUICK LINKS
// ══════════════════════════════════════════════════════════════════
const linksGrid  = document.getElementById('links-grid');
const linksForm  = document.getElementById('links-form');
const linkLabel  = document.getElementById('link-label');
const linkUrl    = document.getElementById('link-url');

/** @returns {Array<{id:string, label:string, url:string}>} */
function loadLinks() {
  return store.get(KEYS.LINKS, []);
}

function saveLinks(links) {
  store.set(KEYS.LINKS, links);
}

function faviconUrl(url) {
  try {
    const origin = new URL(url).origin;
    return `https://www.google.com/s2/favicons?domain=${origin}&sz=16`;
  } catch { return null; }
}

function renderLinks() {
  const links = loadLinks();
  linksGrid.innerHTML = '';

  if (links.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = 'No links yet. Add one below!';
    empty.style.cssText = 'color:var(--text-muted);font-size:0.875rem;';
    linksGrid.appendChild(empty);
    return;
  }

  links.forEach(link => {
    const chip = document.createElement('a');
    chip.className = 'link__chip';
    chip.href = link.url;
    chip.target = '_blank';
    chip.rel = 'noopener noreferrer';
    chip.title = link.url;

    const favicon = faviconUrl(link.url);
    if (favicon) {
      const img = document.createElement('img');
      img.src = favicon;
      img.width = 14;
      img.height = 14;
      img.alt = '';
      img.style.borderRadius = '2px';
      chip.appendChild(img);
    }

    const labelSpan = document.createElement('span');
    labelSpan.className = 'link__label';
    labelSpan.textContent = link.label;
    chip.appendChild(labelSpan);

    const removeBtn = document.createElement('button');
    removeBtn.className = 'link__remove';
    removeBtn.textContent = '✕';
    removeBtn.title = `Remove ${link.label}`;
    removeBtn.setAttribute('aria-label', `Remove link: ${link.label}`);
    removeBtn.addEventListener('click', e => {
      e.preventDefault();   // don't navigate
      e.stopPropagation();
      deleteLink(link.id);
    });
    chip.appendChild(removeBtn);

    linksGrid.appendChild(chip);
  });
}

function addLink(label, url) {
  // Prepend https:// if no protocol given
  let fullUrl = url.trim();
  if (!/^https?:\/\//i.test(fullUrl)) fullUrl = 'https://' + fullUrl;
  const links = loadLinks();
  links.push({ id: crypto.randomUUID(), label: label.trim(), url: fullUrl });
  saveLinks(links);
  renderLinks();
}

function deleteLink(id) {
  saveLinks(loadLinks().filter(l => l.id !== id));
  renderLinks();
}

linksForm.addEventListener('submit', e => {
  e.preventDefault();
  const label = linkLabel.value.trim();
  const url   = linkUrl.value.trim();
  if (!label || !url) return;
  addLink(label, url);
  linkLabel.value = '';
  linkUrl.value   = '';
  linkLabel.focus();
});

renderLinks();
