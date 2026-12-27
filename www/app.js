let grid = Array(81).fill(0);
let given = Array(81).fill(false);
let selected = 0;
let hintCell = -1;
let videoStream = null;

const boardEl = document.getElementById('board');
const numpadEl = document.getElementById('numpad');

function initUI() {
  boardEl.innerHTML = '';
  for (let i = 0; i < 81; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.onclick = () => { selected = i; hintCell = -1; render(); };
    boardEl.appendChild(cell);
  }
  numpadEl.innerHTML = '';
  for (let n = 1; n <= 9; n++) {
    const btn = document.createElement('button');
    btn.className = 'num-btn';
    btn.textContent = n;
    btn.onclick = () => inputNumber(n);
    numpadEl.appendChild(btn);
  }
  render();
}

function inputNumber(n) {
  if (selected < 0) return;
  grid[selected] = (grid[selected] === n) ? 0 : n;
  given[selected] = grid[selected] !== 0;
  hintCell = -1;
  analyzePosition();
  render();
}

function isValid(board, idx, num) {
  const r = Math.floor(idx / 9), c = idx % 9;
  const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
  for (let i = 0; i < 9; i++) {
    if (board[r * 9 + i] === num && (r * 9 + i) !== idx) return false;
    if (board[i * 9 + c] === num && (i * 9 + c) !== idx) return false;
    const bIdx = (br + Math.floor(i / 3)) * 9 + (bc + (i % 3));
    if (board[bIdx] === num && bIdx !== idx) return false;
  }
  return true;
}

function getCandidates(board, idx) {
  if (board[idx] !== 0) return [];
  const cands = [];
  for (let n = 1; n <= 9; n++) {
    if (isValid(board, idx, n)) cands.push(n);
  }
  return cands;
}

function hasConflicts() {
  for (let i = 0; i < 81; i++) {
    if (grid[i] !== 0 && !isValid(grid, i, grid[i])) return true;
  }
  return false;
}

function render() {
  const cells = boardEl.children;
  const sr = Math.floor(selected / 9), sc = selected % 9;
  const sbr = Math.floor(sr / 3), sbc = Math.floor(sc / 3);
  const filledCount = grid.filter(x => x !== 0).length;
  document.getElementById('eval-fill').style.width = `${(filledCount / 81) * 100}%`;

  for (let i = 0; i < 81; i++) {
    const cell = cells[i];
    const r = Math.floor(i / 9), c = i % 9;
    cell.className = 'cell';
    if (r === sr || c === sc || (Math.floor(r / 3) === sbr && Math.floor(c / 3) === sbc)) cell.classList.add('related');
    if (i === selected) cell.classList.add('selected');
    if (i === hintCell) cell.classList.add('hint');
    if (grid[i] !== 0) {
      cell.textContent = grid[i];
      cell.classList.add(given[i] ? 'given' : 'solved');
      if (!isValid(grid, i, grid[i])) cell.classList.add('error');
    } else {
      cell.textContent = '';
    }
  }
}

async function openCamera() {
  const modal = document.getElementById('cam-modal');
  const video = document.getElementById('video');
  modal.style.display = 'flex';
  try {
    videoStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1080 }, height: { ideal: 1080 } }
    });
    video.srcObject = videoStream;
  } catch (err) {
    closeCamera();
    document.getElementById('file-input').click();
  }
}

function closeCamera() {
  document.getElementById('cam-modal').style.display = 'none';
  if (videoStream) {
    videoStream.getTracks().forEach(t => t.stop());
    videoStream = null;
  }
}

function captureAndScan() {
  const video = document.getElementById('video');
  const canvas = document.getElementById('proc-canvas');
  const size = Math.min(video.videoWidth, video.videoHeight);
  const sx = (video.videoWidth - size) / 2;
  const sy = (video.videoHeight - size) / 2;
  canvas.width = 540; canvas.height = 540;
  canvas.getContext('2d').drawImage(video, sx, sy, size, size, 0, 0, 540, 540);
  closeCamera();
  processSudokuImage(canvas);
}

function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  closeCamera();
  const img = new Image();
  img.onload = () => {
    const canvas = document.getElementById('proc-canvas');
    const size = Math.min(img.width, img.height);
    const sx = (img.width - size) / 2;
    const sy = (img.height - size) / 2;
    canvas.width = 540; canvas.height = 540;
    canvas.getContext('2d').drawImage(img, sx, sy, size, size, 0, 0, 540, 540);
    e.target.value = '';
    processSudokuImage(canvas);
  };
  img.src = URL.createObjectURL(file);
}

async function processSudokuImage(sourceCanvas) {
  const out = document.getElementById('engine-output');
  document.getElementById('stat-status').textContent = 'Сканирую...';
  out.textContent = '⏳ Нейросеть читает сетку (3–5 сек)...';

  try {
    const worker = await Tesseract.createWorker('eng');
    await worker.setParameters({ tessedit_char_whitelist: '123456789', tessedit_pageseg_mode: '10' });

    const cellSize = 60, pad = 9;
    const cellCanvas = document.createElement('canvas');
    cellCanvas.width = cellSize - pad * 2;
    cellCanvas.height = cellSize - pad * 2;
    const cCtx = cellCanvas.getContext('2d');

    const newGrid = Array(81).fill(0);
    let recognizedCount = 0;

    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9), c = i % 9;
      cCtx.drawImage(sourceCanvas, c * cellSize + pad, r * cellSize + pad, cellCanvas.width, cellCanvas.height, 0, 0, cellCanvas.width, cellCanvas.height);

      const imgData = cCtx.getImageData(0, 0, cellCanvas.width, cellCanvas.height);
      const d = imgData.data;
      let darkPixels = 0;
      for (let p = 0; p < d.length; p += 4) {
        const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
        const bin = lum < 135 ? 0 : 255;
        if (bin === 0) darkPixels++;
        d[p] = d[p + 1] = d[p + 2] = bin;
      }
      cCtx.putImageData(imgData, 0, 0);

      const ratio = darkPixels / (cellCanvas.width * cellCanvas.height);
      if (ratio > 0.03 && ratio < 0.65) {
        const { data: { text } } = await worker.recognize(cellCanvas);
        const num = parseInt(text.trim(), 10);
        if (num >= 1 && num <= 9) {
          newGrid[i] = num;
          recognizedCount++;
        }
      }
      out.textContent = `⏳ Анализ клеток: ${Math.round(((i + 1) / 81) * 100)}%`;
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

function solveMRV(board) {
  let nodes = 0;
  function backtrack() {
    nodes++;
    let minCands = null, bestIdx = -1;
    for (let i = 0; i < 81; i++) {
      if (board[i] === 0) {
        const cands = getCandidates(board, i);
        if (cands.length === 0) return false;
        if (!minCands || cands.length < minCands.length) {
          minCands = cands; bestIdx = i;
          if (cands.length === 1) break;
        }
      }
    }
    if (bestIdx === -1) return true;
    for (let num of minCands) {
      board[bestIdx] = num;
      if (backtrack()) return true;
      board[bestIdx] = 0;
    }
    return false;
  }
  const solved = backtrack();
  return { solved, nodes };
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
  const copy = [...grid];
  const t0 = performance.now();
  const res = solveMRV(copy);
  const t1 = performance.now();

  document.getElementById('stat-time').textContent = `Время: ${(t1 - t0).toFixed(2)} мс`;
  document.getElementById('stat-nodes').textContent = `Узлы: ${res.nodes}`;

  if (res.solved) {
    grid = copy;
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
  const copy = [...grid];
  const t0 = performance.now();
  const res = solveMRV(copy);
  const t1 = performance.now();
  if (res.solved) {
    for (let i = 0; i < 81; i++) {
      if (grid[i] === 0) {
        grid[i] = copy[i]; hintCell = i; selected = i;
        const r = Math.floor(i / 9) + 1, c = (i % 9) + 1;
        document.getElementById('stat-time').textContent = `Время: ${(t1 - t0).toFixed(2)} мс`;
        document.getElementById('stat-nodes').textContent = `Узлы: ${res.nodes}`;
        document.getElementById('engine-output').textContent = `🔥 Форсированный ход: R${r}C${c} = ${copy[i]}`;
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
