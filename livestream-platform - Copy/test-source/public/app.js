// Realistic Cricket Match Simulation Engine for Multi-Match Support

const urlParams = new URLSearchParams(window.location.search);
const currentMatchId = urlParams.get('matchId') || 'match-cricket-2026-001';

const INITIAL_STATE = {
  runs: 154,
  wickets: 3,
  completedOvers: 16,
  ballsInOver: 4,
  autoPlay: false,
  matchStatus: 'LIVE - 1st Innings'
};

let runs = INITIAL_STATE.runs;
let wickets = INITIAL_STATE.wickets;
let completedOvers = INITIAL_STATE.completedOvers;
let ballsInOver = INITIAL_STATE.ballsInOver;
let autoPlay = INITIAL_STATE.autoPlay;
let timerSeconds = 3;
let isInningsComplete = false;

const commentaryPool = [
  'Single worked away neatly into the deep on the on-side.',
  'Crisp drive through extra cover, good running for a couple.',
  'Beaten outside off! Sharp deviation off the pitch.',
  'FOUR! Smashed down the ground past mid-off with supreme timing!',
  'SIX! Picked up effortlessly over deep backward square leg!',
  'WICKET! Edged and taken cleanly by the wicketkeeper!',
  'Dot ball, solid defensive push back down the pitch.',
  'Quick single taken, sharp communication between the wickets.'
];

function calculateOversString() {
  return `${completedOvers}.${ballsInOver}`;
}

function calculateRunRate() {
  const totalBalls = completedOvers * 6 + ballsInOver;
  if (totalBalls === 0) return '0.00';
  const rr = (runs / totalBalls) * 6;
  return rr.toFixed(2);
}

function updateDOM() {
  const runsEl = document.getElementById('score-runs');
  const wicketsEl = document.getElementById('score-wickets');
  const oversEl = document.getElementById('score-overs');
  const rrEl = document.getElementById('run-rate');
  const projEl = document.getElementById('projected-score');
  const statusEl = document.getElementById('match-status');

  if (runsEl) runsEl.innerText = String(runs);
  if (wicketsEl) wicketsEl.innerText = String(wickets);
  if (oversEl) oversEl.innerText = calculateOversString();
  const rr = calculateRunRate();
  if (rrEl) rrEl.innerText = rr;
  if (projEl) {
    const projected = Math.round(parseFloat(rr) * 20);
    projEl.innerText = String(projected);
  }

  if (statusEl) {
    if (isInningsComplete) {
      statusEl.innerText = 'INNINGS BREAK (20.0 Overs Complete)';
      statusEl.className = 'status-badge break';
    } else {
      statusEl.innerText = 'LIVE - 1st Innings';
      statusEl.className = 'status-badge live';
    }
  }

  // Sync update back to test server
  const commEl = document.getElementById('recent-ball-commentary');
  fetch('/api/feed/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      matchId: currentMatchId,
      runs,
      wickets,
      overs: calculateOversString(),
      runRate: parseFloat(rr),
      recentBall: commEl ? commEl.innerText : ''
    })
  }).catch(() => {});
}

function advanceBall(addedRuns, isWicket = false, commentary = null) {
  if (isInningsComplete) {
    alert('20.0 overs completed for 1st Innings! Click "Reset Match" to start another innings.');
    return;
  }

  runs += addedRuns;
  if (isWicket) {
    wickets += 1;
  }

  ballsInOver += 1;
  if (ballsInOver >= 6) {
    ballsInOver = 0;
    completedOvers += 1;
  }

  if (completedOvers >= 20) {
    completedOvers = 20;
    ballsInOver = 0;
    isInningsComplete = true;
    autoPlay = false;
    const toggle = document.getElementById('auto-play-toggle');
    if (toggle) toggle.checked = false;
  }

  let text = commentary;
  if (!text) {
    if (isWicket) {
      text = 'WICKET! Caught at mid-on! Big breakthrough for the bowling side.';
    } else if (addedRuns === 4) {
      text = 'FOUR! Smashed fiercely through the covers to the boundary ropes!';
    } else if (addedRuns === 6) {
      text = 'SIX! High, handsome and deep into the stands!';
    } else if (addedRuns === 0) {
      text = 'Dot ball, solid defensive block back to the bowler.';
    } else {
      text = commentaryPool[Math.floor(Math.random() * commentaryPool.length)];
    }
  }

  const commentaryEl = document.getElementById('recent-ball-commentary');
  if (commentaryEl) {
    commentaryEl.innerText = text;
  }

  updateDOM();
}

function resetMatch() {
  runs = INITIAL_STATE.runs;
  wickets = INITIAL_STATE.wickets;
  completedOvers = INITIAL_STATE.completedOvers;
  ballsInOver = INITIAL_STATE.ballsInOver;
  isInningsComplete = false;
  autoPlay = false;

  const toggle = document.getElementById('auto-play-toggle');
  if (toggle) toggle.checked = false;

  const timerDisplay = document.getElementById('timer-display');
  if (timerDisplay) timerDisplay.innerText = 'Auto-Sim: Paused (Manual Mode)';

  const commentaryEl = document.getElementById('recent-ball-commentary');
  if (commentaryEl) commentaryEl.innerText = 'Match in progress. Bowler running in to deliver next ball.';

  updateDOM();
}

// Attach Button Click Handlers
const btnDot = document.getElementById('btn-dot');
const btnSingle = document.getElementById('btn-single');
const btnTwo = document.getElementById('btn-two');
const btnFour = document.getElementById('btn-four');
const btnSix = document.getElementById('btn-six');
const btnWicket = document.getElementById('btn-wicket');
const btnReset = document.getElementById('btn-reset');
const autoToggle = document.getElementById('auto-play-toggle');

if (btnDot) btnDot.addEventListener('click', () => advanceBall(0));
if (btnSingle) btnSingle.addEventListener('click', () => advanceBall(1));
if (btnTwo) btnTwo.addEventListener('click', () => advanceBall(2));
if (btnFour) btnFour.addEventListener('click', () => advanceBall(4));
if (btnSix) btnSix.addEventListener('click', () => advanceBall(6));
if (btnWicket) btnWicket.addEventListener('click', () => advanceBall(0, true));
if (btnReset) btnReset.addEventListener('click', resetMatch);

if (autoToggle) {
  autoToggle.addEventListener('change', (e) => {
    autoPlay = e.target.checked;
    const timerDisplay = document.getElementById('timer-display');
    if (timerDisplay) {
      timerDisplay.innerText = autoPlay ? `Next ball in: ${timerSeconds}s` : 'Auto-Sim: Paused';
    }
  });
}

// Auto-simulation interval
setInterval(() => {
  if (!autoPlay || isInningsComplete) return;

  timerSeconds -= 1;
  const timerDisplay = document.getElementById('timer-display');
  if (timerDisplay) {
    timerDisplay.innerText = `Next ball in: ${timerSeconds}s`;
  }

  if (timerSeconds <= 0) {
    timerSeconds = 3;
    const rand = Math.random();
    if (rand < 0.30) {
      advanceBall(0);
    } else if (rand < 0.65) {
      advanceBall(1);
    } else if (rand < 0.78) {
      advanceBall(2);
    } else if (rand < 0.90) {
      advanceBall(4);
    } else if (rand < 0.96) {
      advanceBall(6);
    } else {
      advanceBall(0, true);
    }
  }
}, 1000);

// Initialize match data from server
async function initMatchData() {
  try {
    const res = await fetch(`/api/feed/score?matchId=${currentMatchId}`);
    const json = await res.json();
    if (json.data) {
      const d = json.data;
      const titleEl = document.getElementById('match-title');
      const battingEl = document.getElementById('batting-team');
      const bowlingEl = document.getElementById('bowling-team');
      const pageTitle = document.getElementById('page-title');
      const metaId = document.getElementById('meta-match-id');
      const commEl = document.getElementById('recent-ball-commentary');

      if (metaId) metaId.content = currentMatchId;
      if (titleEl) titleEl.innerText = d.matchTitle;
      if (battingEl) battingEl.innerText = d.battingTeam;
      if (bowlingEl) bowlingEl.innerText = d.bowlingTeam;
      if (commEl && d.recentBall) commEl.innerText = d.recentBall;
      if (pageTitle) pageTitle.innerText = `${d.matchTitle} - Live Score`;

      runs = d.runs || 154;
      wickets = d.wickets || 3;
      const parts = String(d.overs || '16.4').split('.');
      completedOvers = parseInt(parts[0] || '16', 10);
      ballsInOver = parseInt(parts[1] || '4', 10);
    }
  } catch (err) {
    console.warn('Could not initialize match data from server:', err);
  } finally {
    updateDOM();
  }
}

initMatchData();
