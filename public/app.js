import { formatTime, remainingTime } from './clock.js';

const key = 'cue-sheet:v1';
const get = id => document.getElementById(id);
const form = get('segment-form');
const sample = [
  { title: 'Welcome', seconds: 120 },
  { title: 'Main session', seconds: 480 },
  { title: 'Questions', seconds: 180 }
];
let state = { segments: sample, session: null };
let editing = null;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (stored && Array.isArray(stored.segments)) state = stored;
} catch {
  get('status').textContent = 'Saved rundown could not be loaded.';
}

function persist(message) {
  get('status').textContent = message;
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    get('status').textContent = `${message} Browser storage is unavailable.`.trim();
  }
  render();
}

function button(label, title, action, disabled = false) {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = label;
  control.setAttribute('aria-label', title);
  control.disabled = disabled;
  control.addEventListener('click', action);
  return control;
}

function renderRundown() {
  const locked = state.session !== null;
  get('total').textContent = `${formatTime(state.segments.reduce((sum, cue) => sum + cue.seconds * 1000, 0))} total`;
  get('empty').hidden = state.segments.length > 0;
  form.hidden = locked;
  get('locked').hidden = !locked;
  get('segments').replaceChildren(...state.segments.map((cue, index) => {
    const row = document.createElement('li');
    const name = document.createElement('strong');
    const duration = document.createElement('time');
    const actions = document.createElement('div');
    name.textContent = cue.title;
    duration.textContent = formatTime(cue.seconds * 1000);
    duration.dateTime = `PT${cue.seconds}S`;
    if (state.session?.index === index) row.setAttribute('aria-current', 'step');
    if (!locked) {
      actions.className = 'cue-actions';
      actions.append(
        button('↑', `Move ${cue.title} up`, () => move(index, -1), index === 0),
        button('↓', `Move ${cue.title} down`, () => move(index, 1), index === state.segments.length - 1),
        button('Edit', `Edit ${cue.title}`, () => edit(index)),
        button('×', `Remove ${cue.title}`, () => {
          state.segments.splice(index, 1);
          resetForm();
          persist('Cue removed.');
        })
      );
    }
    row.append(name, duration, actions);
    return row;
  }));
}

function tick() {
  const session = state.session;
  const cue = state.segments[session?.index ?? 0];
  const duration = (cue?.seconds ?? 0) * 1000;
  const remaining = session ? remainingTime(session) : duration;
  get('clock').textContent = formatTime(remaining);
  get('clock').classList.toggle('overtime', remaining < 0);
  get('progress').value = duration ? Math.max(0, Math.min(100, 100 * (1 - remaining / duration))) : 0;
  get('clock-state').textContent = !session ? 'Ready'
    : !cue ? 'Complete'
      : session.endsAt === null ? 'Paused'
        : remaining <= 0 ? 'Over time' : 'On air';
}

function render() {
  const session = state.session;
  const index = session?.index ?? 0;
  const cue = state.segments[index];
  const upcoming = state.segments[index + 1];
  get('current').textContent = cue?.title ?? (session ? 'Show complete' : 'No cues yet');
  get('position').textContent = cue ? `Cue ${index + 1} of ${state.segments.length}` : '';
  get('up-next').textContent = upcoming ? `Up next · ${upcoming.title}` : '';
  get('toggle').disabled = !cue;
  get('toggle').textContent = !session ? 'Start show' : session.endsAt === null ? 'Resume' : 'Pause';
  get('next').disabled = !session || !cue;
  get('next').textContent = cue && !upcoming && session ? 'Finish show' : 'Next cue';
  get('reset').disabled = !session;
  renderRundown();
  tick();
}

function begin(index, running = true) {
  const remaining = (state.segments[index]?.seconds ?? 0) * 1000;
  state.session = { index, remaining, endsAt: running && remaining > 0 ? Date.now() + remaining : null };
}

function move(index, offset) {
  const destination = index + offset;
  [state.segments[index], state.segments[destination]] = [state.segments[destination], state.segments[index]];
  resetForm();
  persist('Cue moved.');
}

function edit(index) {
  editing = index;
  get('title').value = state.segments[index].title;
  get('minutes').value = state.segments[index].seconds / 60;
  get('add').textContent = 'Save cue';
  get('cancel').hidden = false;
  get('title').focus();
}

function resetForm() {
  editing = null;
  form.reset();
  get('add').textContent = 'Add cue';
  get('cancel').hidden = true;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const title = get('title').value.trim();
  if (!title) {
    get('status').textContent = 'Enter a name for the cue.';
    return;
  }
  const cue = { title, seconds: Math.round(Number(get('minutes').value) * 60) };
  if (editing === null) state.segments.push(cue);
  else state.segments[editing] = cue;
  resetForm();
  persist('Rundown saved.');
});
get('cancel').addEventListener('click', resetForm);
get('toggle').addEventListener('click', () => {
  const session = state.session;
  if (!session) {
    resetForm();
    begin(0);
  } else if (session.endsAt === null) {
    session.endsAt = Date.now() + session.remaining;
  } else {
    session.remaining = remainingTime(session);
    session.endsAt = null;
  }
  persist(session?.endsAt === null ? 'Timer paused.' : 'Timer running.');
});
get('next').addEventListener('click', () => {
  begin(state.session.index + 1, state.session.endsAt !== null);
  persist(state.session.index < state.segments.length ? 'Advanced to next cue.' : 'Show complete.');
});
get('reset').addEventListener('click', () => {
  state.session = null;
  persist('Timer reset.');
});

render();
setInterval(tick, 150);
