// ===========================
//   TT SCORE TRACKER — APP.JS
// ===========================

// ---------- State ----------
let state = {
  scores: [0, 0],
  setsWon: [0, 0],
  setHistory: [],
  serving: 0,
  firstServeBase: 0,
  history: [],
  bestOf: 3,
  matchOver: false
};

let settings = {
  bestOf: 3,
  firstServe: 0
};

// ---------- Setup pill pickers ----------
document.querySelectorAll('#bestof-group .pill').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#bestof-group .pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    settings.bestOf = parseInt(btn.dataset.val);
  });
});

document.querySelectorAll('#serve-group .pill').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#serve-group .pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    settings.firstServe = parseInt(btn.dataset.val);
  });
});

// ---------- Start match ----------
document.getElementById('start-btn').addEventListener('click', () => {
  state = {
    scores: [0, 0],
    setsWon: [0, 0],
    setHistory: [],
    serving: settings.firstServe,
    firstServeBase: settings.firstServe,
    history: [],
    bestOf: settings.bestOf,
    matchOver: false
  };

  document.getElementById('setup-card').classList.add('hidden');
  document.getElementById('scoreboard').classList.remove('hidden');

  updateNames();
  updateServeDisplay();
  buildSetDots();
  render();
});

// ---------- Update player names ----------
function updateNames() {
  const p1 = document.getElementById('p1name').value || 'Player 1';
  const p2 = document.getElementById('p2name').value || 'Player 2';
  document.getElementById('label-p1').textContent = p1;
  document.getElementById('label-p2').textContent = p2;
  document.getElementById('avatar-p1').textContent = p1.slice(0,2).toUpperCase();
  document.getElementById('avatar-p2').textContent = p2.slice(0,2).toUpperCase();
}

function getName(i) {
  const id = i === 0 ? 'p1name' : 'p2name';
  return document.getElementById(id).value || (i === 0 ? 'Player 1' : 'Player 2');
}

// ---------- Serve logic ----------
function calcServing() {
  const total = state.scores[0] + state.scores[1];
  // After 20-20 switch every point, else every 2 points
  const interval = (state.scores[0] >= 10 && state.scores[1] >= 10) ? 1 : 2;
  const switches = Math.floor(total / interval);
  return (state.firstServeBase + switches) % 2;
}

function updateServeDisplay() {
  const s = state.serving;
  document.getElementById('serve-p1').classList.toggle('visible', s === 0);
  document.getElementById('serve-p2').classList.toggle('visible', s === 1);
  document.getElementById('panel-p1').classList.toggle('active-server', s === 0);
  document.getElementById('panel-p2').classList.toggle('active-server', s === 1);
}

// ---------- Set dots ----------
function buildSetDots() {
  const max = Math.ceil(state.bestOf / 2);
  ['p1','p2'].forEach((p, i) => {
    const el = document.getElementById('set-dots-' + p);
    el.innerHTML = '';
    for (let d = 0; d < max; d++) {
      const dot = document.createElement('div');
      dot.className = 'set-dot' + (d < state.setsWon[i] ? ' won' : '');
      el.appendChild(dot);
    }
  });
}

// ---------- Add point ----------
function addPoint(player) {
  if (state.matchOver) return;

  // Save snapshot for undo
  state.history.push(JSON.parse(JSON.stringify(state)));

  state.scores[player]++;
  state.serving = calcServing();
  updateServeDisplay();

  // Animate score
  const scoreEl = document.getElementById('score-p' + (player + 1));
  scoreEl.classList.remove('pop');
  void scoreEl.offsetWidth; // reflow to restart animation
  scoreEl.classList.add('pop');

  checkSetWin();
  render();
}

// ---------- Check set win ----------
function checkSetWin() {
  const [a, b] = state.scores;
  const isSetOver = (a >= 11 || b >= 11) && Math.abs(a - b) >= 2;
  if (!isSetOver) return;

  const winner = a > b ? 0 : 1;
  state.setHistory.push({ winner, score: [a, b] });
  state.setsWon[winner]++;

  const setsNeeded = Math.ceil(state.bestOf / 2);
  if (state.setsWon[winner] >= setsNeeded) {
    state.matchOver = true;
    setTimeout(() => showWinner(winner), 600);
  } else {
    // Next set
    state.scores = [0, 0];
    state.firstServeBase = (state.firstServeBase + 1) % 2;
    state.serving = state.firstServeBase;
    updateServeDisplay();
  }
}

// ---------- Render ----------
function render() {
  document.getElementById('score-p1').textContent = state.scores[0];
  document.getElementById('score-p2').textContent = state.scores[1];

  // Set label
  const setNum = state.setsWon[0] + state.setsWon[1] + 1;
  document.getElementById('set-label').textContent = 'Set ' + setNum;

  // Match info
  const deuce = state.scores[0] >= 10 && state.scores[1] >= 10;
  document.getElementById('match-info').textContent = deuce ? 'Win by 2!' : 'First to 11';

  buildSetDots();
  renderHistory();
}

// ---------- History ----------
function renderHistory() {
  const el = document.getElementById('history-sets');
  if (state.setHistory.length === 0) {
    el.innerHTML = '<span style="font-size:12px;color:var(--text-muted)">No sets yet</span>';
    return;
  }
  el.innerHTML = state.setHistory.map((h, i) => {
    const cls = 'win' + h.winner;
    return `<span class="set-badge ${cls}">S${i+1}: ${h.score[0]}-${h.score[1]}</span>`;
  }).join('');
}

// ---------- Undo ----------
function undoPoint() {
  if (state.history.length === 0) return;
  state = state.history.pop();
  updateServeDisplay();
  buildSetDots();
  render();
}

// ---------- New set ----------
function newSet() {
  if (state.matchOver) return;
  state.history.push(JSON.parse(JSON.stringify(state)));
  state.scores = [0, 0];
  state.firstServeBase = (state.firstServeBase + 1) % 2;
  state.serving = state.firstServeBase;
  updateServeDisplay();
  render();
}

// ---------- Reset ----------
function resetAll() {
  document.getElementById('winner-overlay').classList.add('hidden');
  document.getElementById('scoreboard').classList.add('hidden');
  document.getElementById('setup-card').classList.remove('hidden');
  state.matchOver = false;
}

// ---------- Show winner ----------
function showWinner(player) {
  document.getElementById('winner-name').textContent = getName(player);
  document.getElementById('winner-score').textContent =
    state.setsWon[0] + ' — ' + state.setsWon[1];
  document.getElementById('winner-overlay').classList.remove('hidden');
}
