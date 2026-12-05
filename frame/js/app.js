import { orientationOf, shapeLabel, frameIdFor, selectionReady } from './frames.js';
import { detectPlatform } from './platform.js';
import { STEPS, createStepper } from './steps.js';
import { openFrameStore } from './frame-store.js';
import { loadFrameImage, hasTransparency } from './render.js';
import { MAX_FRAME_BYTES } from './output.js';

const NOT_SAVED = "Frames can't be saved on this device. They'll work until you close this tab.";
const DAY_MS = 86_400_000;
const relativeDays = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

const stepIndicator = document.getElementById('step-indicator');
const inappBanner = document.getElementById('inapp-banner');
const savedFramesList = document.getElementById('saved-frames');
const frameCardTemplate = document.getElementById('frame-card-template');
const useForAll = document.getElementById('use-for-all');
const addFrameButton = document.getElementById('add-frame');
const frameInput = document.getElementById('frame-input');
const framesStatus = document.getElementById('frames-status');
const framesNext = document.getElementById('frames-next');

const platform = detectPlatform(navigator);

let store = null;
let storeWorks = true; // false once storage is missing or a write fails; frames then live in memory only
let frames = []; // SavedFrame[], newest first
const thumbUrls = new Map(); // frame id -> object URL
// Holds both modes' ids so flipping the switch keeps earlier picks.
const selection = { mode: 'all', allId: null, portraitId: null, landscapeId: null };

// ---- Steps ----

let focusOnStep = false; // the first screen keeps the browser's normal load focus

function showStep(step) {
    for (const section of document.querySelectorAll('.tool-step')) {
        section.hidden = section.id !== `step-${step}`;
    }
    const index = STEPS.indexOf(step);
    [...stepIndicator.children].forEach((item, i) => {
        item.classList.toggle('is-complete', i < index);
        item.classList.toggle('is-active', i === index);
        if (i === index) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
    });
    if (focusOnStep) {
        window.scrollTo(0, 0);
        document.querySelector(`#step-${step} h2`).focus();
    }
    focusOnStep = true;
}

const stepper = createStepper({ history, target: window, onStep: showStep, onOverlayClose: () => {} });

// ---- Frames step ----

function setFramesStatus(message = '', type = '') {
    framesStatus.textContent = storeWorks ? message : `${message} ${NOT_SAVED}`.trim();
    framesStatus.classList.toggle('is-error', type === 'error');
    framesStatus.classList.toggle('is-warning', type !== 'error' && (type === 'warning' || !storeWorks));
}

function storageFailed() {
    storeWorks = false;
    setFramesStatus();
}

function usedLabel(time) {
    const startOfDay = t => new Date(t).setHours(0, 0, 0, 0);
    return `Used ${relativeDays.format(Math.round((startOfDay(time) - startOfDay(Date.now())) / DAY_MS), 'day')}`;
}

function frameCard(frame) {
    const card = frameCardTemplate.content.firstElementChild.cloneNode(true);
    if (!thumbUrls.has(frame.id)) thumbUrls.set(frame.id, URL.createObjectURL(frame.blob));
    card.dataset.id = frame.id;
    card.querySelector('.frame-thumb').src = thumbUrls.get(frame.id);
    card.querySelector('.frame-name').textContent = frame.name;
    card.querySelector('.frame-meta').textContent = `${shapeLabel(frame.width, frame.height)} · ${usedLabel(frame.lastUsed)}`;
    card.querySelector('.frame-use').textContent = `Use for ${frame.orientation}`;
    card.querySelector('.frame-pick').addEventListener('click', () => pickFrame(frame));
    const deleteButton = card.querySelector('.frame-delete');
    deleteButton.setAttribute('aria-label', `Delete ${frame.name}`);
    deleteButton.addEventListener('click', () => deleteFrame(frame));
    return card;
}

function renderFrames() {
    savedFramesList.replaceChildren(...frames.map(frameCard));
    if (!frames.length) {
        const empty = document.createElement('li');
        empty.className = 'frames-empty';
        empty.textContent = 'No saved frames yet. Add your transparent PNG frame to start.';
        savedFramesList.append(empty);
    }
    updateFrameSelection();
}

function updateFrameSelection() {
    savedFramesList.classList.toggle('is-split', selection.mode === 'split');
    for (const card of savedFramesList.querySelectorAll('.frame-card')) {
        const frame = frames.find(f => f.id === card.dataset.id);
        const selected = frameIdFor(selection, frame.orientation) === frame.id;
        card.classList.toggle('is-selected', selected);
        card.querySelector('.frame-pick').setAttribute('aria-pressed', String(selected));
    }
    framesNext.disabled = !selectionReady(selection);
}

function selectFrame(frame) {
    if (selection.mode === 'all') selection.allId = frame.id;
    else selection[`${frame.orientation}Id`] = frame.id;
}

function pickFrame(frame) {
    selectFrame(frame);
    updateFrameSelection();
}

function setUseForAll(on) {
    if (on) {
        selection.mode = 'all';
        selection.allId ??= selection.landscapeId ?? selection.portraitId;
    } else {
        selection.mode = 'split';
        const current = frames.find(f => f.id === selection.allId);
        if (current) selection[`${current.orientation}Id`] ??= current.id;
    }
    updateFrameSelection();
}

function deleteFrame(frame) {
    const index = frames.indexOf(frame);
    frames.splice(index, 1);
    URL.revokeObjectURL(thumbUrls.get(frame.id));
    thumbUrls.delete(frame.id);
    for (const key of ['allId', 'portraitId', 'landscapeId']) {
        if (selection[key] === frame.id) selection[key] = null;
    }
    renderFrames();
    setFramesStatus(`${frame.name} deleted.`);
    store?.remove(frame.id).catch(storageFailed);
    const next = savedFramesList.children[Math.min(index, frames.length - 1)];
    (frames.length ? next.querySelector('.frame-pick') : addFrameButton).focus();
}

const isPng = file => file.type === 'image/png' || /\.png$/i.test(file.name);

// Resolves the frame's size, or null when it has no transparent area.
async function checkFrame(file) {
    const { image, width, height } = await loadFrameImage(file);
    try {
        return hasTransparency(image) ? { width, height } : null;
    } finally {
        image.close();
    }
}

async function saveFrame(file, size) {
    if (store) {
        try {
            return await store.add(file, size);
        } catch {
            storeWorks = false;
        }
    }
    return {
        id: crypto.randomUUID(),
        name: file.name,
        blob: file,
        width: size.width,
        height: size.height,
        orientation: orientationOf(size.width, size.height),
        lastUsed: Date.now(),
    };
}

async function addFrames(files) {
    const pngs = files.filter(isPng);
    if (!pngs.length) {
        setFramesStatus('Please choose a transparent PNG frame.', 'error');
        return;
    }
    addFrameButton.disabled = true;
    setFramesStatus('Checking frame files...');
    const notes = files.filter(file => !isPng(file)).map(file => `${file.name} was skipped because it is not a PNG.`);
    let skipped = notes.length;

    for (const file of pngs) {
        let size;
        if (file.size > MAX_FRAME_BYTES) {
            notes.push(`${file.name} was skipped because it is larger than 25 MB.`);
        } else {
            try {
                size = await checkFrame(file);
                if (!size) notes.push(`${file.name} was skipped because no transparent area was detected.`);
            } catch {
                notes.push(`${file.name} could not be loaded.`);
            }
        }
        if (!size) {
            skipped += 1;
            continue;
        }
        const frame = await saveFrame(file, size);
        frames.unshift(frame);
        selectFrame(frame);
        notes.push(`${frame.orientation === 'portrait' ? 'Portrait' : 'Landscape'} frame added: ${file.name}.`);
    }

    addFrameButton.disabled = false;
    renderFrames();
    setFramesStatus(notes.join(' '), skipped ? 'warning' : '');
}

function goToPhotos() {
    const ids = new Set(selection.mode === 'all' ? [selection.allId] : [selection.portraitId, selection.landscapeId]);
    for (const frame of frames) {
        if (!ids.has(frame.id)) continue;
        frame.lastUsed = Date.now();
        store?.touch(frame.id).catch(storageFailed);
    }
    stepper.go('photos');
}

async function loadSavedFrames() {
    addFrameButton.disabled = true;
    store = await openFrameStore();
    if (store) {
        try {
            frames = await store.list();
        } catch {
            storeWorks = false;
        }
    } else {
        storeWorks = false;
    }
    selection.allId ??= frames[0]?.id ?? null;
    addFrameButton.disabled = false;
    renderFrames();
    setFramesStatus();
}

function initFramesStep() {
    useForAll.addEventListener('change', () => setUseForAll(useForAll.checked));
    addFrameButton.addEventListener('click', () => frameInput.click());
    frameInput.addEventListener('change', () => {
        const files = [...frameInput.files];
        frameInput.value = '';
        if (files.length) addFrames(files);
    });
    framesNext.addEventListener('click', goToPhotos);
    loadSavedFrames();
}

// ---- In-app browser banner ----

function initInappBanner() {
    if (platform.inApp) inappBanner.hidden = false;
    document.getElementById('inapp-dismiss').addEventListener('click', () => {
        inappBanner.hidden = true;
    });
}

initInappBanner();
initFramesStep();
stepper.start('frames');
