/**
 * GravX — Backend Server
 * Express + scores.json leaderboard
 * Run: node server.js  →  http://localhost:3000
 */

const express = require('express');
const fs      = require('fs');
const path    = require('path');

const app        = express();
const PORT       = process.env.PORT || 3000;
const SCORES_PATH = path.join(__dirname, 'scores.json');

/* ── Middleware ── */
app.use(express.json());
app.use(express.static(__dirname));   // serves index.html + assets

/* ── Helpers ── */
function readScores() {
  try {
    if (!fs.existsSync(SCORES_PATH)) return [];
    return JSON.parse(fs.readFileSync(SCORES_PATH, 'utf8'));
  } catch (_) {
    return [];
  }
}

function saveScores(arr) {
  fs.writeFileSync(SCORES_PATH, JSON.stringify(arr, null, 2));
}

// Create scores file if missing
if (!fs.existsSync(SCORES_PATH)) {
  saveScores([]);
}

/* ─────────────────────────────────────────
   GET /api/leaderboard
   Returns top-10 scores sorted desc
───────────────────────────────────────── */
app.get('/api/leaderboard', (req, res) => {
  const scores = readScores();
  const top10  = scores
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  res.json(top10);
});

/* ─────────────────────────────────────────
   POST /api/score
   Body: { name: string, score: number }
   Saves entry, returns updated top-10
───────────────────────────────────────── */
app.post('/api/score', (req, res) => {
  const { name, score } = req.body;

  if (!name || typeof score !== 'number' || isNaN(score)) {
    return res.status(400).json({ error: 'Invalid payload. Requires { name: string, score: number }' });
  }

  const entry = {
    name : String(name).replace(/[<>]/g, '').trim().slice(0, 20) || 'Pilot',
    score: Math.max(0, Math.floor(score)),
    date : new Date().toISOString()
  };

  const scores = readScores();
  scores.push(entry);
  saveScores(scores);

  const top10 = scores.sort((a, b) => b.score - a.score).slice(0, 10);
  res.status(201).json({ success: true, entry, leaderboard: top10 });
});

/* ─────────────────────────────────────────
   GET /api/health  (optional ping)
───────────────────────────────────────── */
app.get('/api/health', (_req, res) => {
  const scores = readScores();
  res.json({ status: 'ok', totalScores: scores.length });
});

/* ── Start ── */
app.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════════╗
  ║   🚀  GravX Server is LIVE!        ║
  ║   http://localhost:${PORT}            ║
  ║   Leaderboard: /api/leaderboard    ║
  ╚════════════════════════════════════╝
  `);
});
