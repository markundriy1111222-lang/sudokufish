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
    if (r === sr || c === sc || (Math.floor(r / 3) === sbr && Math.floor(c / 3) === sbc)) {
      cell.classList.add('related');
    }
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
      video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 1280 } }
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
  canvas.width = 720; canvas.height = 720;
  canvas.getContext('2d').drawImage(video, sx, sy, size, size, 0, 0, 720, 720);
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
    canvas.width = 720; canvas.height = 720;
    canvas.getContext('2d').drawImage(img, sx, sy, size, size, 0, 0, 720, 720);
    e.target.value = '';
    processSudokuImage(canvas);
  };
  img.src = URL.createObjectURL(file);
}
function detectGridBounds(ctx, w, h) {
  const data = ctx.getImageData(0, 0, w, h).data;
  const rowDark = new Array(h).fill(0);
  const colDark = new Array(w).fill(0);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < 110) {
        rowDark[y]++;
        colDark[x]++;
      }
    }
  }

  let top = 0, bottom = h - 1, left = 0, right = w - 1;
  const minLineW = w * 0.45, minLineH = h * 0.45;

  for (let y = 10; y < h * 0.35; y++) {
    if (rowDark[y] > minLineW) { top = y; break; }
  }
  for (let y = h - 10; y > h * 0.65; y--) {
    if (rowDark[y] > minLineW) { bottom = y; break; }
  }
  for (let x = 10; x < w * 0.35; x++) {
    if (colDark[x] > minLineH) { left = x; break; }
  }
  for (let x = w - 10; x > w * 0.65; x--) {
    if (colDark[x] > minLineH) { right = x; break; }
  }

  const gw = right - left, gh = bottom - top;
  if (gw > w * 0.5 && gh > h * 0.5 && Math.abs(gw - gh) < w * 0.15) {
    return { x: left, y: top, w: gw, h: gh };
  }
  return { x: 0, y: 0, w, h };
}

async function processSudokuImage(sourceCanvas) {
  const out = document.getElementById('engine-output');
  document.getElementById('stat-status').textContent = 'Сканирую...';
  out.textContent = '⏳ Выравниваю сетку и читаю цифры...';

  try {
    const sCtx = sourceCanvas.getContext('2d');
    const bounds = detectGridBounds(sCtx, sourceCanvas.width, sourceCanvas.height);

    const alignedCanvas = document.createElement('canvas');
    alignedCanvas.width = 630;
    alignedCanvas.height = 630;
    alignedCanvas.getContext('2d').drawImage(
      sourceCanvas,
      bounds.x, bounds.y, bounds.w, bounds.h,
      0, 0, 630, 630
    );

    const worker = await Tesseract.createWorker('eng');
    await worker.setParameters({
      tessedit_char_whitelist: '123456789',
      tessedit_pageseg_mode: '10'
    });

    const cellSize = 70, pad = 12;
    const rawW = cellSize - pad * 2;
    const cellCanvas = document.createElement('canvas');
    cellCanvas.width = rawW;
    cellCanvas.height = rawW;
    const cCtx = cellCanvas.getContext('2d');

    const ocrCanvas = document.createElement('canvas');
    ocrCanvas.width = 92;
    ocrCanvas.height = 92;
    const oCtx = ocrCanvas.getContext('2d');

    const newGrid = Array(81).fill(0);
    let recognizedCount = 0;

    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9), c = i % 9;
      cCtx.drawImage(
        alignedCanvas,
        c * cellSize + pad, r * cellSize + pad, rawW, rawW,
        0, 0, rawW, rawW
      );

      const imgData = cCtx.getImageData(0, 0, rawW, rawW);
      const d = imgData.data;
      const totalPx = rawW * rawW;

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

        const ratio = darkPixels / totalPx;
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
