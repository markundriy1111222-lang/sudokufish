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
function findSudokuCorners(ctx, w, h) {
  const imgData = ctx.getImageData(0, 0, w, h).data;
  const gray = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = 0.299 * imgData[p] + 0.587 * imgData[p + 1] + 0.114 * imgData[p + 2];
  }

  // Интегральное изображение для локальной бинаризации (защита от теней)
  const integral = new Uint32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    for (let x = 0; x < w; x++) {
      rowSum += gray[y * w + x];
      integral[(y + 1) * (w + 1) + (x + 1)] = integral[y * (w + 1) + (x + 1)] + rowSum;
    }
  }

  const bin = new Uint8Array(w * h);
  const r = Math.max(12, Math.floor(Math.min(w, h) / 28));
  for (let y = 0; y < h; y++) {
    const y1 = Math.max(0, y - r), y2 = Math.min(h - 1, y + r);
    for (let x = 0; x < w; x++) {
      const x1 = Math.max(0, x - r), x2 = Math.min(w - 1, x + r);
      const count = (y2 - y1 + 1) * (x2 - x1 + 1);
      const sum = integral[(y2 + 1) * (w + 1) + (x2 + 1)]
                - integral[y1 * (w + 1) + (x2 + 1)]
                - integral[(y2 + 1) * (w + 1) + x1]
                + integral[y1 * (w + 1) + x1];
      if (gray[y * w + x] < (sum / count) * 0.84) bin[y * w + x] = 1;
    }
  }

  // Поиск самого крупного квадратного контура (сетки 9x9) на всём снимке
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let bestScore = 0;
  let bestCorners = null;
  const cx = w / 2, cy = h / 2;

  for (let i = 0; i < w * h; i++) {
    if (bin[i] === 1 && !visited[i]) {
      let head = 0, tail = 0;
      queue[tail++] = i;
      visited[i] = 1;

      let minX = w, maxX = 0, minY = h, maxY = 0;
      let tl = null, tr = null, br = null, bl = null;
      let minSum = 1e9, maxSum = -1e9, minDiff = 1e9, maxDiff = -1e9;

      while (head < tail) {
        const idx = queue[head++];
        const x = idx % w, y = (idx / w) | 0;

        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;

        const sum = x + y, diff = x - y;
        if (sum < minSum) { minSum = sum; tl = { x, y }; }
        if (sum > maxSum) { maxSum = sum; br = { x, y }; }
        if (diff > maxDiff) { maxDiff = diff; tr = { x, y }; }
        if (diff < minDiff) { minDiff = diff; bl = { x, y }; }

        const nbs = [idx - 1, idx + 1, idx - w, idx + w];
        for (let k = 0; k < 4; k++) {
          const n = nbs[k];
          if (n >= 0 && n < w * h && bin[n] === 1 && !visited[n]) {
            const nx = n % w;
            if (Math.abs(nx - x) <= 1) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
        }
      }

      const bw = maxX - minX, bh = maxY - minY;
      const ratio = bw / (bh || 1);
      if (tail > 400 && bw > Math.min(w, h) * 0.25 && ratio > 0.72 && ratio < 1.38) {
        const bx = (minX + maxX) / 2, by = (minY + maxY) / 2;
        const dist = Math.hypot(bx - cx, by - cy) / Math.hypot(cx, cy);
        const score = (bw * bh) * (1.2 - dist * 0.5);
        if (score > bestScore) {
          bestScore = score;
          bestCorners = [tl, tr, br, bl];
        }
      }
    }
  }

  return bestCorners || [{ x: 0, y: 0 }, { x: w - 1, y: 0 }, { x: w - 1, y: h - 1 }, { x: 0, y: h - 1 }];
}

function warpGrid(srcCanvas, corners, size) {
  const dst = [{ x: 0, y: 0 }, { x: size, y: 0 }, { x: size, y: size }, { x: 0, y: size }];
  const A = [];
  for (let i = 0; i < 4; i++) {
    const x = dst[i].x, y = dst[i].y;
    const u = corners[i].x, v = corners[i].y;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let i = 0; i < 8; i++) {
    let maxR = i;
    for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[maxR][i])) maxR = r;
    [A[i], A[maxR]] = [A[maxR], A[i]];
    for (let r = i + 1; r < 8; r++) {
      const f = A[r][i] / A[i][i];
      for (let c = i; c <= 8; c++) A[r][c] -= f * A[i][c];
    }
  }
  const h = new Array(8);
  for (let i = 7; i >= 0; i--) {
    let s = A[i][8];
    for (let j = i + 1; j < 8; j++) s -= A[i][j] * h[j];
    h[i] = s / A[i][i];
  }

  const sw = srcCanvas.width, sh = srcCanvas.height;
  const srcData = srcCanvas.getContext('2d').getImageData(0, 0, sw, sh).data;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = size; outCanvas.height = size;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(size, size);
  const od = outImg.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const denom = h[6] * x + h[7] * y + 1;
      const sx = Math.round((h[0] * x + h[1] * y + h[2]) / denom);
      const sy = Math.round((h[3] * x + h[4] * y + h[5]) / denom);
      const di = (y * size + x) * 4;
      if (sx >= 0 && sx < sw && sy >= 0 && sy < sh) {
        const si = (sy * sw + sx) * 4;
        od[di] = srcData[si]; od[di + 1] = srcData[si + 1]; od[di + 2] = srcData[si + 2]; od[di + 3] = 255;
      } else {
        od[di] = od[di + 1] = od[di + 2] = od[di + 3] = 255;
      }
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

async function processSudokuImage(sourceCanvas) {
  const out = document.getElementById('engine-output');
  document.getElementById('stat-status').textContent = 'Ищу сетку...';
  out.textContent = '⏳ Ищу судоку на фото и выпрямляю сетку...';

  try {
    const sCtx = sourceCanvas.getContext('2d');
    const corners = findSudokuCorners(sCtx, sourceCanvas.width, sourceCanvas.height);
    const alignedCanvas = warpGrid(sourceCanvas, corners, 630);

    const worker = await Tesseract.createWorker('eng');
    await worker.setParameters({ tessedit_char_whitelist: '123456789', tessedit_pageseg_mode: '10' });

    const cellSize = 70, pad = 11;
    const rawW = cellSize - pad * 2;
    const cellCanvas = document.createElement('canvas');
    cellCanvas.width = rawW; cellCanvas.height = rawW;
    const cCtx = cellCanvas.getContext('2d');

    const ocrCanvas = document.createElement('canvas');
    ocrCanvas.width = 92; ocrCanvas.height = 92;
    const oCtx = ocrCanvas.getContext('2d');

    const newGrid = Array(81).fill(0);
    let recognizedCount = 0;

    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9), c = i % 9;
      cCtx.drawImage(alignedCanvas, c * cellSize + pad, r * cellSize + pad, rawW, rawW, 0, 0, rawW, rawW);

      const imgData = cCtx.getImageData(0, 0, rawW, rawW);
      const d = imgData.data;
      let minLum = 255, maxLum = 0;
      for (let p = 0; p < d.length; p += 4) {
        const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
        if (lum < minLum) minLum = lum;
        if (lum > maxLum) maxLum = lum;
      }

      if (maxLum - minLum > 45) {
        const threshold = minLum + (maxLum - minLum) * 0.48;
        let darkPixels = 0;
        for (let y = 0; y < rawW; y++) {
          for (let x = 0; x < rawW; x++) {
            const p = (y * rawW + x) * 4;
            const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
            const isBorder = x < 2 || y < 2 || x >= rawW - 2 || y >= rawW - 2;
            const bin = (!isBorder && lum < threshold) ? 0 : 255;
            if (bin === 0) darkPixels++;
            d[p] = d[p + 1] = d[p + 2] = bin;
          }
        }
        cCtx.putImageData(imgData, 0, 0);

        const ratio = darkPixels / (rawW * rawW);
        if (ratio > 0.035 && ratio < 0.42) {
          oCtx.fillStyle = '#ffffff';
          oCtx.fillRect(0, 0, 92, 92);
          oCtx.drawImage(cellCanvas, 8, 8, 76, 76);

          const { data: { text, confidence } } = await worker.recognize(ocrCanvas);
          const num = parseInt(text.trim(), 10);
          if (num >= 1 && num <= 9 && confidence > 45) {
            newGrid[i] = num;
            recognizedCount++;
          }
        }
      }
      out.textContent = `⏳ Распознавание: ${Math.round(((i + 1) / 81) * 100)}%`;
    }

    await worker.terminate();
    grid = newGrid;
    given = grid.map(x => x !== 0);
    hintCell = -1;
    analyzePosition();
    render();
    out.textContent = `✅ Считано цифр: ${recognizedCount}. Проверь ошибки и жми «Решить»!`;
  } catch (err) {
    document.getElementById('stat-status').textContent = 'Ошибка OCR';
    out.textContent = '❌ Проверь интернет для загрузки нейросети';
  }
}
function findHiddenSingle(board) {
  const units = [];
  for (let r = 0; r < 9; r++) {
    const row = [], col = [];
    for (let c = 0; c < 9; c++) {
      row.push(r * 9 + c);
      col.push(c * 9 + r);
    }
    units.push(row, col);
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const box = [];
      for (let i = 0; i < 9; i++) {
        box.push((br * 3 + Math.floor(i / 3)) * 9 + (bc * 3 + (i % 3)));
      }
      units.push(box);
    }
  }

  for (const unit of units) {
    for (let num = 1; num <= 9; num++) {
      if (unit.some(idx => board[idx] === num)) continue;
      let targetIdx = -1, count = 0;
      for (const idx of unit) {
        if (board[idx] === 0 && isValid(board, idx, num)) {
          targetIdx = idx;
          count++;
          if (count > 1) break;
        }
      }
      if (count === 1) return { idx: targetIdx, num };
    }
  }
  return null;
}

function solveEngine(board) {
  let nodes = 0;

  function propagate(b) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < 81; i++) {
        if (b[i] === 0) {
          const cands = getCandidates(b, i);
          if (cands.length === 0) return false;
          if (cands.length === 1) {
            b[i] = cands[0];
            changed = true;
          }
        }
      }
      if (!changed) {
        const hs = findHiddenSingle(b);
        if (hs) {
          b[hs.idx] = hs.num;
          changed = true;
        }
      }
    }
    return true;
  }

  function search(currentBoard) {
    nodes++;
    const b = [...currentBoard];
    if (!propagate(b)) return null;

    let minCands = null, bestIdx = -1;
    for (let i = 0; i < 81; i++) {
      if (b[i] === 0) {
        const cands = getCandidates(b, i);
        if (cands.length === 0) return null;
        if (!minCands || cands.length < minCands.length) {
          minCands = cands;
          bestIdx = i;
          if (cands.length === 2) break;
        }
      }
    }

    if (bestIdx === -1) return b;

    for (const num of minCands) {
      b[bestIdx] = num;
      const result = search(b);
      if (result) return result;
    }
    return null;
  }

  const solution = search(board);
  return { solved: !!solution, board: solution, nodes };
}

function analyzePosition() {
  if (hasConflicts()) {
    document.getElementById('stat-status').textContent = 'Ошибка!';
    document.getElementById('engine-output').textContent = '⚠️ Конфликт цифр (поправь красные клетки)';
    return;
  }
  const empty = grid.filter(x => x === 0).length;
  document.getElementById('elo-badge').textContent = `ELO: ~${Math.min(3200, 800 + empty * 32)}`;
  document.getElementById('stat-status').textContent = 'Валидно';
}

function solveFull() {
  if (hasConflicts()) return analyzePosition();
  const t0 = performance.now();
  const res = solveEngine(grid);
  const t1 = performance.now();

  document.getElementById('stat-time').textContent = `Время: ${(t1 - t0).toFixed(2)} мс`;
  document.getElementById('stat-nodes').textContent = `Узлы: ${res.nodes}`;

  if (res.solved) {
    grid = res.board;
    document.getElementById('stat-status').textContent = 'Мат (Решено)';
    document.getElementById('engine-output').textContent = `✅ Лучшая линия найдена за ${res.nodes} узлов`;
    render();
  } else {
    document.getElementById('stat-status').textContent = 'Нет решения';
    document.getElementById('engine-output').textContent = '❌ Позиция не имеет решения';
  }
}

function stepHint() {
  if (hasConflicts()) return analyzePosition();

  for (let i = 0; i < 81; i++) {
    if (grid[i] === 0) {
      const cands = getCandidates(grid, i);
      if (cands.length === 1) {
        grid[i] = cands[0]; hintCell = i; selected = i;
        const r = Math.floor(i / 9) + 1, c = (i % 9) + 1;
        document.getElementById('engine-output').textContent = `💡 Лучший ход: R${r}C${c} = ${cands[0]} (Единственный кандидат)`;
        render(); return;
      }
    }
  }

  const hs = findHiddenSingle(grid);
  if (hs) {
    grid[hs.idx] = hs.num; hintCell = hs.idx; selected = hs.idx;
    const r = Math.floor(hs.idx / 9) + 1, c = (hs.idx % 9) + 1;
    document.getElementById('engine-output').textContent = `🎯 Логический ход: R${r}C${c} = ${hs.num} (Скрытый одиночка)`;
    render(); return;
  }

  const t0 = performance.now();
  const res = solveEngine(grid);
  const t1 = performance.now();
  if (res.solved) {
    for (let i = 0; i < 81; i++) {
      if (grid[i] === 0) {
        grid[i] = res.board[i]; hintCell = i; selected = i;
        const r = Math.floor(i / 9) + 1, c = (i % 9) + 1;
        document.getElementById('stat-time').textContent = `Время: ${(t1 - t0).toFixed(2)} мс`;
        document.getElementById('stat-nodes').textContent = `Узлы: ${res.nodes}`;
        document.getElementById('engine-output').textContent = `🔥 Форсированный ход: R${r}C${c} = ${res.board[i]}`;
        render(); return;
      }
    }
  }
}

function loadSample() {
  const sample = "100007090030020008009600500005300900010080002600004000300000010040000007007000300";
  grid = sample.split('').map(Number);
  given = grid.map(x => x !== 0);
  hintCell = -1;
  analyzePosition();
  document.getElementById('engine-output').textContent = 'Загружен этюд «AI Escargot» (Сложность: Гроссмейстер)';
  render();
}

function clearBoard() {
  grid.fill(0); given.fill(false); hintCell = -1;
  document.getElementById('stat-time').textContent = 'Время: 0.0 мс';
  document.getElementById('stat-nodes').textContent = 'Узлы: 0';
  document.getElementById('stat-status').textContent = 'Очищено';
  document.getElementById('elo-badge').textContent = 'ELO: —';
  document.getElementById('engine-output').textContent = 'Поле очищено. Сфоткай или введи задачу.';
  render();
}

initUI();
