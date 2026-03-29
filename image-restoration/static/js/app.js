/**
 * PhotoRestore — Frontend logic
 * Handles: file upload, range-slider labels, step toggling,
 *          manual crop drawing, processing request, progress animation,
 *          result display & download.
 */

// ── State ─────────────────────────────────────────────────────────────────
let currentSession = null;   // { session_id, filename, preview_url }
let resultFilename  = null;

// ── DOM refs ──────────────────────────────────────────────────────────────
const dropZone       = document.getElementById('dropZone');
const fileInput      = document.getElementById('fileInput');
const uploadSection  = document.getElementById('uploadSection');
const controlsSection= document.getElementById('controlsSection');
const originalImg    = document.getElementById('originalImg');
const resultImg      = document.getElementById('resultImg');
const resultPlaceholder = document.getElementById('resultPlaceholder');
const processBtn     = document.getElementById('processBtn');
const downloadBtn    = document.getElementById('downloadBtn');
const resetBtn       = document.getElementById('resetBtn');
const progressBar    = document.getElementById('progressBar');
const progressFill   = document.getElementById('progressFill');
const progressLabel  = document.getElementById('progressLabel');
const errorMsg       = document.getElementById('errorMsg');

// ── Drag & drop ───────────────────────────────────────────────────────────
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', ()  => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});
dropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleFile(fileInput.files[0]); });

// ── Upload ────────────────────────────────────────────────────────────────
async function handleFile(file) {
  if (!file.type.startsWith('image/')) { showError('Veuillez sélectionner un fichier image.'); return; }

  const formData = new FormData();
  formData.append('file', file);

  showProgress('Chargement…', 20);
  hideError();

  try {
    const res  = await fetch('/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur upload');

    currentSession = data;
    resultFilename  = null;

    originalImg.src = data.preview_url;
    originalImg.classList.add('visible');
    resultImg.classList.remove('visible');
    resultPlaceholder.classList.remove('hidden');
    downloadBtn.classList.add('hidden');

    uploadSection.classList.add('hidden');
    controlsSection.classList.remove('hidden');
    hideProgress();
  } catch (err) {
    hideProgress();
    showError(err.message);
  }
}

// ── Range sliders live labels ─────────────────────────────────────────────
const sliders = [
  ['brightness',  'brightnessVal'],
  ['contrast',    'contrastVal'],
  ['saturation',  'saturationVal'],
  ['dustSize',    'dustSizeVal'],
  ['dustSens',    'dustSensVal'],
  ['scratchSens', 'scratchSensVal'],
  ['scratchLen',  'scratchLenVal'],
  ['scratchThick','scratchThickVal'],
  ['borderThresh','borderThreshVal'],
];
sliders.forEach(([id, labelId]) => {
  const el = document.getElementById(id);
  const lbl= document.getElementById(labelId);
  el.addEventListener('input', () => { lbl.textContent = el.value; });
});

// ── Manual crop toggle ────────────────────────────────────────────────────
const manualCropEnabled = document.getElementById('manualCropEnabled');
const cropInputs        = document.getElementById('cropInputs');
manualCropEnabled.addEventListener('change', () => {
  cropInputs.classList.toggle('hidden', !manualCropEnabled.checked);
});

// ── Process ───────────────────────────────────────────────────────────────
processBtn.addEventListener('click', async () => {
  if (!currentSession) return;
  hideError();
  processBtn.disabled = true;
  downloadBtn.classList.add('hidden');

  // Animate fake progress (real processing is synchronous server-side)
  const steps = ['Analyse…', 'Suppression poussière…', 'Suppression rayures…', 'Restauration couleurs…', 'Recadrage…'];
  let pct = 5;
  let stepIdx = 0;
  showProgress(steps[0], pct);
  const timer = setInterval(() => {
    pct = Math.min(pct + 15, 85);
    stepIdx = Math.min(stepIdx + 1, steps.length - 1);
    updateProgress(steps[stepIdx], pct);
  }, 600);

  const payload = buildPayload();

  try {
    const res  = await fetch('/process', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    });
    const data = await res.json();
    clearInterval(timer);
    if (!res.ok) throw new Error(data.error || 'Erreur traitement');

    updateProgress('Terminé !', 100);
    setTimeout(hideProgress, 800);

    resultFilename = data.result_filename;
    resultImg.src  = data.result_url + '?t=' + Date.now();
    resultImg.onload = () => {
      resultImg.classList.add('visible');
      resultPlaceholder.classList.add('hidden');
    };
    downloadBtn.classList.remove('hidden');
  } catch (err) {
    clearInterval(timer);
    hideProgress();
    showError(err.message);
  } finally {
    processBtn.disabled = false;
  }
});

// ── Build payload from UI ─────────────────────────────────────────────────
function buildPayload() {
  const manualCrop = manualCropEnabled.checked ? {
    x:      parseInt(document.getElementById('cropX').value,  10),
    y:      parseInt(document.getElementById('cropY').value,  10),
    width:  parseInt(document.getElementById('cropW').value,  10),
    height: parseInt(document.getElementById('cropH').value,  10),
  } : null;

  return {
    session_id: currentSession.session_id,
    filename:   currentSession.filename,
    steps: {
      color: {
        enabled:           document.getElementById('colorEnabled').checked,
        brightness:        parseFloat(document.getElementById('brightness').value),
        contrast:          parseFloat(document.getElementById('contrast').value),
        saturation:        parseFloat(document.getElementById('saturation').value),
        auto_white_balance:document.getElementById('autoWhiteBalance').checked,
        clahe:             document.getElementById('clahe').checked,
      },
      dust: {
        enabled:    document.getElementById('dustEnabled').checked,
        dust_size:  parseInt(document.getElementById('dustSize').value,  10),
        sensitivity:parseInt(document.getElementById('dustSens').value,  10),
      },
      scratch: {
        enabled:    document.getElementById('scratchEnabled').checked,
        sensitivity:parseInt(document.getElementById('scratchSens').value, 10),
        min_length: parseInt(document.getElementById('scratchLen').value,  10),
        thickness:  parseInt(document.getElementById('scratchThick').value, 10),
      },
      recrop: {
        enabled:       document.getElementById('recropEnabled').checked,
        auto_deskew:   document.getElementById('autoDeskew').checked,
        remove_border: document.getElementById('removeBorder').checked,
        border_threshold: parseInt(document.getElementById('borderThresh').value, 10),
        manual_crop:   manualCrop,
      },
    },
  };
}

// ── Download ──────────────────────────────────────────────────────────────
downloadBtn.addEventListener('click', () => {
  if (!resultFilename) return;
  const link = document.createElement('a');
  link.href  = `/download/${resultFilename}`;
  link.download = resultFilename;
  link.click();
});

// ── Reset ─────────────────────────────────────────────────────────────────
resetBtn.addEventListener('click', () => {
  currentSession = null;
  resultFilename  = null;
  originalImg.classList.remove('visible');
  resultImg.classList.remove('visible');
  resultPlaceholder.classList.remove('hidden');
  downloadBtn.classList.add('hidden');
  controlsSection.classList.add('hidden');
  uploadSection.classList.remove('hidden');
  fileInput.value = '';
  hideError();
  hideProgress();
});

// ── Helpers ───────────────────────────────────────────────────────────────
function showProgress(label, pct) {
  progressBar.classList.remove('hidden');
  progressFill.style.width = pct + '%';
  progressLabel.textContent = label;
}
function updateProgress(label, pct) {
  progressFill.style.width = pct + '%';
  progressLabel.textContent = label;
}
function hideProgress() { progressBar.classList.add('hidden'); }
function showError(msg) { errorMsg.textContent = msg; errorMsg.classList.remove('hidden'); }
function hideError()    { errorMsg.classList.add('hidden'); }
