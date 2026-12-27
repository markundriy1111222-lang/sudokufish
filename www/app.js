<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <meta name="theme-color" content="#0f172a">
  <title>Sudokufish 3.0 AutoVision</title>
  <style>
    :root {
      --bg: #0f172a;
      --surface: #1e293b;
      --border: #334155;
      --border-thick: #94a3b8;
      --text: #f8fafc;
      --muted: #94a3b8;
      --accent: #10b981;
      --accent-dim: rgba(16, 185, 129, 0.2);
      --selected: #2563eb;
      --related: #1e293b;
      --error: #ef4444;
      --solved-text: #38bdf8;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; }
    body {
      margin: 0; padding: 12px;
      background: var(--bg); color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex; flex-direction: column; align-items: center;
      min-height: 100dvh; justify-content: space-between;
    }
    header {
      width: 100%; max-width: 420px;
      display: flex; justify-content: space-between; align-items: center;
      padding: 4px 0 8px;
    }
    .title { font-weight: 800; font-size: 1.15rem; display: flex; align-items: center; gap: 6px; }
    .badge { background: var(--accent-dim); color: var(--accent); font-size: 0.72rem; padding: 2px 7px; border-radius: 6px; font-weight: 700; }
    .engine-panel {
      width: 100%; max-width: 420px; background: var(--surface);
      border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; margin-bottom: 10px;
    }
    .engine-stats { display: flex; justify-content: space-between; color: var(--muted); font-family: monospace; font-size: 0.78rem; margin-bottom: 6px; }
    .eval-bar { height: 6px; background: #334155; border-radius: 3px; overflow: hidden; margin-bottom: 8px; }
    .eval-fill { height: 100%; width: 0%; background: var(--accent); transition: width 0.3s ease; }
    .best-move { color: var(--text); font-weight: 600; min-height: 1.2em; font-size: 0.85rem; }
    .board {
      display: grid; grid-template-columns: repeat(9, 1fr);
      width: 100%; max-width: 420px; aspect-ratio: 1;
      border: 2px solid var(--border-thick); border-radius: 8px; overflow: hidden; background: #0b1120;
    }
    .cell {
      border: 1px solid var(--border); display: flex; align-items: center; justify-content: center;
      font-size: clamp(1.2rem, 5vw, 1.6rem); font-weight: 700; cursor: pointer;
    }
    .cell:nth-child(3n) { border-right: 2px solid var(--border-thick); }
    .cell:nth-child(9n) { border-right: none; }
    .cell:nth-child(n+19):nth-child(-n+27),
    .cell:nth-child(n+46):nth-child(-n+54) { border-bottom: 2px solid var(--border-thick); }
    .cell.related { background: var(--related); }
    .cell.selected { background: var(--selected) !important; color: #fff !important; }
    .cell.given { color: var(--text); }
    .cell.solved { color: var(--solved-text); }
    .cell.hint { background: var(--accent-dim); color: var(--accent); }
    .cell.error { background: rgba(239, 68, 68, 0.25); color: var(--error); }
    .controls { width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
    .actions { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; }
    .numpad { display: grid; grid-template-columns: repeat(9, 1fr); gap: 4px; }
    button {
      background: var(--surface); color: var(--text); border: 1px solid var(--border);
      border-radius: 10px; padding: 11px 4px; font-weight: 700; font-size: 0.78rem; cursor: pointer;
    }
    button:active { transform: scale(0.96); }
    button.primary { background: var(--accent); color: #052e16; border: none; }
    button.hint-btn { background: #0284c7; color: #fff; border: none; }
    button.cam-btn { background: #8b5cf6; color: #fff; border: none; }
    .num-btn { padding: 13px 0; font-size: 1.15rem; }
  </style>
</head>
<body>

<header>
  <div class="title">♟️ SUDOKUFISH <span class="badge">AUTO-VISION</span></div>
  <div id="elo-badge" class="badge">ELO: —</div>
</header>

<div class="engine-panel">
  <div class="engine-stats">
    <span id="stat-time">Время: 0.0 мс</span>
    <span id="stat-nodes">Узлы: 0</span>
    <span id="stat-status">Готов</span>
  </div>
  <div class="eval-bar"><div class="eval-fill" id="eval-fill"></div></div>
  <div class="best-move" id="engine-output">Нажми 📷 Скан, сфоткай страницу целиком или выбери из галереи</div>
</div>

<div class="board" id="board"></div>

<div class="controls">
  <div class="numpad" id="numpad"></div>
  <div class="actions">
    <button class="cam-btn" onclick="openScanner()">📷 Скан</button>
    <button class="primary" onclick="solveFull()">⚡ Решить</button>
    <button class="hint-btn" onclick="stepHint()">🔍 Ход</button>
    <button onclick="loadSample()">🎲 Этюд</button>
    <button onclick="clearBoard()">🗑 Сброс</button>
  </div>
</div>

<input type="file" id="file-input" accept="image/*" style="display:none" onchange="handleFileUpload(event)">
<canvas id="proc-canvas" style="display:none"></canvas>

<script src="app.js"></script>
<script>
  const s = document.createElement('script');
  s.src = 'https://cdn.' + 'jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  document.body.appendChild(s);
</script>
</body>
</html>
