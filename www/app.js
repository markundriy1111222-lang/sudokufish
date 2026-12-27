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
