import { orientationOf, shapeLabel, frameIdFor, selectionReady, missingOrientations, framesNextHint } from './frames.js';
import { detectPlatform, finishOptions, actionLabel, runShare } from './platform.js';
import { STEPS, createStepper } from './steps.js';
import { openFrameStore } from './frame-store.js';
import { loadFrameImage, hasTransparency, loadPhoto, drawComposite } from './render.js';
import { createBatchState } from './batch.js';
import { MAX_FRAME_BYTES, MAX_PHOTOS, MAX_PHOTO_BYTES, defaultEdit, safeZipName, exampleName } from './output.js';
import { prepareBatch, downloadEach, downloadZip } from './export.js';

const NOT_SAVED = "Frames can't be saved on this device. They'll work until you close this tab.";
const DAY_MS = 86_400_000;
const relativeDays = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

const stepIndicator = document.getElementById('step-indicator');
const inappBanner = document.getElementById('inapp-banner');
const savedFramesList = document.getElementById('saved-frames');
const frameCardTemplate = document.getElementById('frame-card-template');
const useForAll = document.getElementById('use-for-all');
const useForAllRow = document.getElementById('use-for-all-row');
const framesDrop = document.getElementById('frames-drop');
const addFrameButton = document.getElementById('add-frame');
const addFrameTile = document.getElementById('add-frame-tile');
const addFrameItem = addFrameTile.closest('li'); // kept as the grid's last tile on every render
const frameInput = document.getElementById('frame-input');
const framesStatus = document.getElementById('frames-status');
const framesNext = document.getElementById('frames-next');
const framesHint = document.getElementById('frames-hint');
const photosDrop = document.getElementById('photos-drop');
const choosePhotos = document.getElementById('choose-photos');
const photoInput = document.getElementById('photo-input');
const photosStatus = document.getElementById('photos-status');
const photosNext = document.getElementById('photos-next');
const reviewGrid = document.getElementById('review-grid');
const reviewStatus = document.getElementById('review-status');
const photoCardTemplate = document.getElementById('photo-card-template');
const addMore = document.getElementById('add-more');
const addMoreItem = addMore.closest('li'); // kept as the grid's last tile on every render
const prepareBtn = document.getElementById('prepare-btn');
const prepareProgress = document.getElementById('prepare-progress');
const prepareCount = document.getElementById('prepare-count');
const settingsBtn = document.getElementById('settings-btn');
const settingsDialog = document.getElementById('settings-dialog');
const exportQuality = document.getElementById('export-quality');
const qualityValue = document.getElementById('quality-value');
const qualityRow = document.getElementById('quality-row');
const nameExample = document.getElementById('name-example');
const zipNameInput = document.getElementById('zip-name');
const doneTitle = document.getElementById('done-title');
const doneStack = document.getElementById('done-stack');
const doneStatus = document.getElementById('done-status');
const finishPrimary = document.getElementById('finish-primary');
const finishSecondary = document.getElementById('finish-secondary');
const photoEditor = document.getElementById('photo-editor');
const editorCanvas = document.getElementById('editor-canvas');
const editorFileName = document.getElementById('editor-file-name');
const cropZoom = document.getElementById('crop-zoom');
const zoomValue = document.getElementById('zoom-value');
const fitModeButtons = [...document.querySelectorAll('[data-fit-mode]')];

const platform = detectPlatform(navigator);
const batch = createBatchState();

let store = null;
let storeWorks = true; // false once storage is missing or a write fails; frames then live in memory only
let frames = []; // SavedFrame[], newest first
const thumbUrls = new Map(); // frame id -> object URL
const frameImages = new Map(); // frame id -> Promise<ImageBitmap | null>, decoded once for drawing
// Holds both modes' ids so flipping the switch keeps earlier picks.
const selection = { mode: 'all', allId: null, portraitId: null, landscapeId: null };
const photos = []; // PhotoItem[], in the order they were added
let nextPhotoId = 1;
let loadingPhotos = false;
let reviewNote = ''; // skipped-file notes from the last load, shown after the review summary
let preparing = false;
let preparedFiles = []; // encoded File[] from the last Prepare; the only full-size output kept

// ---- Steps ----

let focusOnStep = false; // the first screen keeps the browser's normal load focus

function showStep(step) {
    if (preparing) {
        if (step !== 'review') history.forward(); // Back is ignored until the batch is ready
        setStatus(reviewStatus, 'Preparing… please wait');
        return;
    }
    // Forward or a reload can land on a step whose inputs are gone; replace that entry with the right step.
    // Done never shows files older than the current photos and settings.
    if (step === 'done' && (!preparedFiles.length || batch.isStale())) {
        stepper.start('review');
        return;
    }
    if ((step === 'photos' || step === 'review') && !selectionReady(selection)) {
        stepper.start('frames');
        return;
    }
    if (step === 'review' && !photos.length) {
        stepper.start('photos');
        return;
    }
    if (step === 'photos') updatePhotosNext();
    if (step === 'review') renderReview();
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

// Every close except Back goes through here. It pops the overlay entry right away, not from the
// async close event, so a quick reopen can't be closed by a late history.back().
function closeDialog(dialog) {
    if (!dialog.open) return;
    dialog.close();
    stepper.closeOverlay();
}

// Back while a dialog is open: the stepper has already popped the entry, so just close without applying.
function closeDialogs() {
    for (const dialog of [photoEditor, settingsDialog]) {
        if (dialog.open) dialog.close();
    }
}

const stepper = createStepper({ history, target: window, onStep: showStep, onOverlayClose: closeDialogs });

// Files dropped on an area go through the same path as its file picker.
function dropZone(element, onFiles) {
    element.addEventListener('dragover', event => {
        event.preventDefault();
        element.classList.add('dragover');
    });
    element.addEventListener('dragleave', () => element.classList.remove('dragover'));
    element.addEventListener('drop', event => {
        event.preventDefault();
        element.classList.remove('dragover');
        const files = [...event.dataTransfer.files];
        if (files.length) onFiles(files);
    });
}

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
    card.querySelector('.frame-use').textContent = `For ${frame.orientation} photos`;
    card.querySelector('.frame-pick').addEventListener('click', () => pickFrame(frame));
    const deleteButton = card.querySelector('.frame-delete');
    deleteButton.setAttribute('aria-label', `Delete ${frame.name}`);
    deleteButton.addEventListener('click', () => deleteFrame(frame));
    return card;
}

// No frames: the big add area. With frames: the grid, then the switch, which means nothing before.
function renderFrames() {
    savedFramesList.replaceChildren(...frames.map(frameCard), addFrameItem);
    framesDrop.hidden = frames.length > 0;
    savedFramesList.hidden = !frames.length;
    useForAllRow.hidden = !frames.length;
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
    framesHint.textContent = framesNextHint(frames.length, selection);
    batch.markChanged(); // a frame change can change every photo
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
    if (!confirm(`Delete ${frame.name} from this device?`)) return;
    const index = frames.indexOf(frame);
    frames.splice(index, 1);
    URL.revokeObjectURL(thumbUrls.get(frame.id));
    thumbUrls.delete(frame.id);
    frameImages.get(frame.id)?.then(image => image?.close());
    frameImages.delete(frame.id);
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

let addingFrames = false;

// Both ways to add a frame are off while frames load or are checked, so a second tap can't start a second check.
function setAddingFrames(on) {
    addingFrames = on;
    addFrameButton.disabled = on;
    addFrameTile.disabled = on;
}

async function addFrames(files) {
    if (addingFrames) return; // a drop during a check; the buttons are already off
    const pngs = files.filter(isPng);
    if (!pngs.length) {
        setFramesStatus('Please choose a transparent PNG frame.', 'error');
        return;
    }
    setAddingFrames(true);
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

    setAddingFrames(false);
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
    setAddingFrames(true);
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
    setAddingFrames(false);
    renderFrames();
    setFramesStatus();
}

function initFramesStep() {
    useForAll.addEventListener('change', () => setUseForAll(useForAll.checked));
    addFrameButton.addEventListener('click', () => frameInput.click());
    addFrameTile.addEventListener('click', () => frameInput.click());
    dropZone(framesDrop, addFrames);
    frameInput.addEventListener('change', () => {
        const files = [...frameInput.files];
        frameInput.value = '';
        if (files.length) addFrames(files);
    });
    framesNext.addEventListener('click', goToPhotos);
    loadSavedFrames();
}

// ---- Photos step ----

const PREVIEW_WIDTH = 360;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const isSupportedPhoto = file =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);

function setStatus(element, message, type = '') {
    element.textContent = message;
    element.classList.toggle('is-error', type === 'error');
    element.classList.toggle('is-warning', type === 'warning');
}

function updatePhotosNext() {
    photosNext.hidden = !photos.length;
    photosNext.textContent = `Next: review ${plural(photos.length, 'photo')}`;
}

function setLoading(on) {
    loadingPhotos = on;
    choosePhotos.disabled = on;
    addMore.disabled = on;
    if (on) prepareBtn.disabled = true; // updateReviewStatus re-enables it
}

const photoQueue = []; // supported files waiting to load; a drop during a load joins the running one
let loadNotes = []; // skipped-file notes for the running load, shown when it ends

async function addPhotos(files) {
    for (const file of files) {
        if (isSupportedPhoto(file)) photoQueue.push(file);
        else loadNotes.push(`${file.name} was skipped because it is not a JPG, PNG or WebP photo.`);
    }
    if (loadingPhotos) return; // the running load picks up the new files
    const status = stepper.current() === 'review' ? reviewStatus : photosStatus;

    setLoading(true);
    let added = 0;
    let started = 0;
    let overLimit = 0;
    while (photoQueue.length) {
        const file = photoQueue.shift();
        if (photos.length >= MAX_PHOTOS) {
            overLimit += 1;
            continue;
        }
        started += 1;
        const remaining = Math.min(photoQueue.length, MAX_PHOTOS - photos.length - 1);
        setStatus(status, `Loading ${started} of ${started + remaining}…`);
        if (file.size > MAX_PHOTO_BYTES) {
            loadNotes.push(`${file.name} was skipped because it is larger than 50 MB.`);
            continue;
        }
        try {
            const loaded = await loadPhoto(file); // keeps only a preview-size bitmap
            photos.push({ id: nextPhotoId++, file, ...loaded, edit: defaultEdit(), selected: false });
            added += 1;
        } catch {
            loadNotes.push(`${file.name} could not be loaded.`);
        }
    }
    if (overLimit) loadNotes.push(`${plural(overLimit, 'photo')} not added because the limit is ${MAX_PHOTOS}.`);
    setLoading(false);
    setStatus(status, '');
    if (added) batch.markChanged();
    reviewNote = loadNotes.join(' ');
    loadNotes = [];

    if (!photos.length) setStatus(photosStatus, reviewNote || 'No photos were added.', 'error');
    else if (stepper.current() === 'photos') stepper.go('review');
    else if (stepper.current() === 'review') renderReview();
}

function initPhotosStep() {
    choosePhotos.addEventListener('click', () => photoInput.click());
    addMore.addEventListener('click', () => photoInput.click());
    photoInput.addEventListener('change', () => {
        const files = [...photoInput.files];
        photoInput.value = '';
        if (files.length) addPhotos(files);
    });
    dropZone(photosDrop, addPhotos);
    photosNext.addEventListener('click', () => stepper.go('review'));
    // go, not history.back(): after "Frame more photos" the entry before Photos is Done
    document.getElementById('photos-back').addEventListener('click', () => stepper.go('frames'));
}

// ---- Review step ----

let shownFrameImages = {}; // orientation -> decoded frame drawn on the review grid and in the editor

const selectedFrame = orientation => frames.find(f => f.id === frameIdFor(selection, orientation)) ?? null;

function frameImage(frame) {
    if (!frame) return Promise.resolve(null);
    if (!frameImages.has(frame.id)) {
        // A frame that no longer decodes is drawn without its overlay rather than breaking the grid.
        frameImages.set(frame.id, loadFrameImage(frame.blob).then(({ image }) => image, () => null));
    }
    return frameImages.get(frame.id);
}

// Draws at the frame's shape (or the photo's, when it has no frame) within maxWidth × maxHeight.
function drawPhoto(canvas, photo, edit, maxWidth, maxHeight) {
    const frame = selectedFrame(photo.orientation);
    const ratio = frame ? frame.width / frame.height : photo.width / photo.height;
    const width = Math.min(maxWidth, maxHeight * ratio);
    drawComposite(canvas, width, width / ratio,
        { image: photo.preview, width: photo.preview.width, height: photo.preview.height },
        edit, frame && shownFrameImages[photo.orientation]);
}

function photoCard(photo) {
    const card = photoCardTemplate.content.firstElementChild.cloneNode(true);
    const name = photo.file.name;
    const hasFrame = Boolean(frameIdFor(selection, photo.orientation));
    const canvas = card.querySelector('canvas');
    canvas.setAttribute('aria-label', `Preview of ${name}`);
    drawPhoto(canvas, photo, photo.edit, PREVIEW_WIDTH, Infinity);
    card.classList.toggle('is-missing-template', !hasFrame);
    const warning = card.querySelector('.preview-warning');
    warning.hidden = hasFrame;
    warning.textContent = `Needs a ${photo.orientation} frame`;
    const badge = card.querySelector('.orientation-badge');
    badge.textContent = photo.orientation === 'portrait' ? 'Portrait' : 'Landscape';
    badge.hidden = selection.mode !== 'split'; // the shape only matters when the two shapes use different frames
    const nameLabel = card.querySelector('.photo-card-name');
    nameLabel.textContent = name;
    nameLabel.title = name;
    const editButton = card.querySelector('.photo-edit');
    editButton.setAttribute('aria-label', `Edit ${name}`);
    editButton.disabled = !hasFrame;
    const open = () => {
        if (hasFrame) openEditor(photo, canvas);
    };
    editButton.addEventListener('click', open);
    canvas.addEventListener('click', open);
    const removeButton = card.querySelector('.photo-remove');
    removeButton.setAttribute('aria-label', `Remove ${name}`);
    removeButton.addEventListener('click', () => removePhoto(photo, card));
    return card;
}

async function renderReview() {
    const [portrait, landscape] = await Promise.all(['portrait', 'landscape'].map(o => frameImage(selectedFrame(o))));
    shownFrameImages = { portrait, landscape };
    reviewGrid.replaceChildren(...photos.map(photoCard), addMoreItem);
    updateReviewStatus();
}

function updateReviewStatus() {
    const missing = missingOrientations(selection, new Set(photos.map(photo => photo.orientation)));
    const blocked = photos.filter(photo => missing.includes(photo.orientation)).length;
    const needed = missing.join(' and ');
    let summary = `${plural(photos.length, 'photo')} ready.`;
    if (!photos.length) summary = 'No photos yet. Add some to continue.';
    else if (blocked) summary = `${plural(blocked, 'photo')} ${blocked === 1 ? 'needs' : 'need'} a ${needed} frame.`;

    reviewStatus.replaceChildren(reviewNote ? `${summary} ${reviewNote}` : summary);
    if (blocked) {
        const link = document.createElement('button');
        link.type = 'button';
        link.className = 'link-button';
        link.textContent = `Add a ${needed} frame`;
        link.addEventListener('click', () => stepper.go('frames'));
        reviewStatus.append(' ', link);
    }
    reviewStatus.classList.remove('is-error');
    reviewStatus.classList.toggle('is-warning', Boolean(blocked || reviewNote));

    prepareBtn.disabled = loadingPhotos || !photos.length || blocked > 0;
    prepareBtn.textContent = `Prepare ${plural(photos.length, 'photo')}`;
    prepareCount.textContent = plural(photos.length, 'photo');
}

function removePhoto(photo, card) {
    photos.splice(photos.indexOf(photo), 1);
    photo.preview.close();
    batch.markChanged();
    const next = card.nextElementSibling ?? card.previousElementSibling;
    card.remove();
    reviewNote = '';
    updateReviewStatus();
    (next?.querySelector('.photo-remove') ?? addMore).focus();
}

// ---- Prepare and finish ----

async function frameFor(item) {
    const frame = selectedFrame(item.orientation);
    const image = await frameImage(frame);
    if (!image) throw new Error('The frame could not be decoded.'); // never save a photo without its frame
    return { image, width: frame.width, height: frame.height };
}

function setPreparing(on) {
    preparing = on;
    prepareBtn.disabled = on;
    prepareProgress.value = 0; // the line stays in the bar, empty at rest
    for (const element of [reviewGrid, addMore, settingsBtn]) element.inert = on;
}

async function prepare() {
    if (preparing) return;
    const token = batch.beginPrepare();
    preparedFiles = []; // let the old files go before rendering new ones
    setPreparing(true);
    setStatus(reviewStatus, 'Preparing… please wait');
    const { files, failures } = await prepareBatch([...photos], frameFor, readSettings(), (done, total) => {
        prepareProgress.value = done / total;
        prepareCount.textContent = `Preparing ${done} of ${total}…`;
    });
    setPreparing(false);
    prepareCount.textContent = plural(photos.length, 'photo');
    const failNote = failures.length ? `${failures.length} couldn't be framed: ${failures.join(', ')}.` : '';
    if (!files.length) {
        setStatus(reviewStatus, failNote, 'error');
        return;
    }
    preparedFiles = files;
    showDoneStack();
    batch.markPrepared(token);
    doneTitle.textContent = `${plural(files.length, 'photo')} ready`;
    setStatus(doneStatus, failNote, failures.length ? 'warning' : '');
    const { primary, secondary } = finishOptions({
        os: platform.os,
        canShareFiles: Boolean(navigator.canShare?.({ files: [files[0]] })),
    });
    for (const [button, action] of [[finishPrimary, primary], [finishSecondary, secondary]]) {
        button.dataset.action = action;
        button.textContent = actionLabel(action, files.length, platform.os);
    }
    stepper.go('done');
}

// Without the ZIP library every photo is still saved, one file each.
async function saveZip(files) {
    try {
        await downloadZip(files, safeZipName(zipNameInput.value));
    } catch (error) {
        setStatus(doneStatus, `${error.message} The photos were downloaded one by one instead.`, 'warning');
        await downloadEach(files);
    }
}

let finishing = false; // a second tap while the share sheet is open would fail and trigger downloads

async function finish(action) {
    if (finishing) return;
    finishing = true;
    const files = preparedFiles;
    try {
        const share = action === 'save-photos' || action === 'send';
        const result = share ? await runShare(navigator, files, 'Framori photos') : null;
        if (result === 'cancelled') return;
        setStatus(doneStatus, '');
        if (result === 'failed') {
            setStatus(doneStatus, "Sharing didn't work here, so the photos were downloaded instead.", 'warning');
            await (platform.os === 'ios' ? saveZip(files) : downloadEach(files));
        } else if (action === 'zip') {
            await saveZip(files);
        } else if (!share) {
            await downloadEach(files);
        }
        batch.markSaved();
        if (!doneStatus.textContent) setStatus(doneStatus, 'Done.');
    } finally {
        finishing = false;
    }
}

// The Done screen's stack: the first three framed photos, offset like the logo's photo and frame.
// Copies of the first review previews: decoding full-size outputs here could run a phone out of memory.
function showDoneStack() {
    doneStack.replaceChildren(...[...reviewGrid.querySelectorAll('canvas')].slice(0, 3).map(preview => {
        const copy = document.createElement('canvas');
        copy.width = preview.width;
        copy.height = preview.height;
        copy.getContext('2d').drawImage(preview, 0, 0);
        return copy;
    }));
}

function clearPhotos() {
    for (const photo of photos) photo.preview.close();
    photos.length = 0;
    preparedFiles = [];
    reviewNote = '';
    setStatus(photosStatus, '');
    batch.markChanged();
}

function initFinish() {
    prepareBtn.addEventListener('click', prepare);
    for (const button of [finishPrimary, finishSecondary]) {
        button.addEventListener('click', () => finish(button.dataset.action));
    }
    document.getElementById('frame-more').addEventListener('click', () => {
        clearPhotos();
        batch.markSaved();
        stepper.go('photos');
    });
    document.getElementById('start-over').addEventListener('click', () => {
        clearPhotos();
        stepper.go('frames');
    });
}

// ---- Crop editor ----

let editorPhoto = null;
let editorCard = null; // the grid canvas to redraw on apply
let editorDraft = null;
let dragState = null;

function renderEditor() {
    drawPhoto(editorCanvas, editorPhoto, editorDraft, 720, 520);
    cropZoom.value = String(editorDraft.zoom);
    zoomValue.textContent = `${Math.round(editorDraft.zoom * 100)}%`;
    for (const button of fitModeButtons) {
        button.classList.toggle('is-selected', button.dataset.fitMode === editorDraft.fitMode);
    }
}

function openEditor(photo, canvas) {
    editorPhoto = photo;
    editorCard = canvas;
    editorDraft = { ...photo.edit };
    editorFileName.textContent = `${photo.file.name} · ${photo.width.toLocaleString()} × ${photo.height.toLocaleString()} px`;
    renderEditor();
    photoEditor.showModal();
    stepper.openOverlay();
}

function editDraft(change) {
    if (!photoEditor.open) return;
    change(editorDraft);
    renderEditor();
}

function rotateDraft(degrees) {
    editDraft(draft => {
        draft.rotation = (draft.rotation + degrees + 360) % 360;
        draft.offsetX = 0;
        draft.offsetY = 0;
    });
}

function initEditor() {
    document.getElementById('apply-edit').addEventListener('click', () => {
        if (!photoEditor.open) return;
        editorPhoto.edit = { ...editorDraft };
        batch.markChanged();
        drawPhoto(editorCard, editorPhoto, editorPhoto.edit, PREVIEW_WIDTH, Infinity);
        closeDialog(photoEditor);
    });
    document.getElementById('close-editor').addEventListener('click', () => closeDialog(photoEditor));

    cropZoom.addEventListener('input', () => editDraft(draft => {
        draft.zoom = Number(cropZoom.value);
    }));
    for (const button of fitModeButtons) {
        button.addEventListener('click', () => editDraft(draft => {
            draft.fitMode = button.dataset.fitMode;
            draft.offsetX = 0;
            draft.offsetY = 0;
        }));
    }
    document.getElementById('rotate-left').addEventListener('click', () => rotateDraft(-90));
    document.getElementById('rotate-right').addEventListener('click', () => rotateDraft(90));
    document.getElementById('reset-edit').addEventListener('click', () => editDraft(draft => Object.assign(draft, defaultEdit())));

    editorCanvas.addEventListener('pointerdown', event => {
        if (!photoEditor.open) return;
        editorCanvas.setPointerCapture(event.pointerId);
        dragState = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
        editorCanvas.classList.add('is-dragging');
    });
    editorCanvas.addEventListener('pointermove', event => {
        if (dragState?.pointerId !== event.pointerId) return;
        const bounds = editorCanvas.getBoundingClientRect();
        const { x, y } = dragState;
        editDraft(draft => {
            draft.offsetX += (event.clientX - x) / bounds.width;
            draft.offsetY += (event.clientY - y) / bounds.height;
        });
        dragState.x = event.clientX;
        dragState.y = event.clientY;
    });
    const endDrag = event => {
        if (dragState?.pointerId !== event.pointerId) return;
        dragState = null;
        editorCanvas.classList.remove('is-dragging');
    };
    editorCanvas.addEventListener('pointerup', endDrag);
    editorCanvas.addEventListener('pointercancel', endDrag);
    editorCanvas.addEventListener('wheel', event => {
        if (!photoEditor.open) return;
        event.preventDefault();
        editDraft(draft => {
            draft.zoom = Math.max(1, Math.min(3, draft.zoom + (event.deltaY < 0 ? 0.08 : -0.08)));
        });
    }, { passive: false });
    editorCanvas.addEventListener('keydown', event => {
        const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (!photoEditor.open || !moves[event.key]) return;
        event.preventDefault();
        const amount = event.shiftKey ? 0.05 : 0.01;
        editDraft(draft => {
            draft.offsetX += moves[event.key][0] * amount;
            draft.offsetY += moves[event.key][1] * amount;
        });
    });
}

// ---- Settings and dialogs ----

const checkedValue = name => settingsDialog.querySelector(`input[name="${name}"]:checked`).value;

function readSettings() {
    return {
        resolution: checkedValue('resolution'),
        format: checkedValue('format'),
        quality: Number(exportQuality.value) / 100,
        naming: checkedValue('naming'),
    };
}

function updateSettingsView() {
    const { format, naming } = readSettings();
    qualityRow.hidden = format === 'png';
    nameExample.textContent = photos.length ? exampleName(photos[0].file.name, naming, format) : '';
}

function initSettings() {
    settingsBtn.addEventListener('click', () => {
        updateSettingsView();
        settingsDialog.showModal();
        stepper.openOverlay();
    });
    settingsDialog.addEventListener('change', () => {
        batch.markChanged();
        updateSettingsView();
    });
    exportQuality.addEventListener('input', () => {
        qualityValue.textContent = `${exportQuality.value}%`;
    });

    // ✕ and Done just close it; the fields apply as they change.
    for (const id of ['settings-close', 'settings-done']) {
        document.getElementById(id).addEventListener('click', () => closeDialog(settingsDialog));
    }

    for (const dialog of [photoEditor, settingsDialog]) {
        dialog.addEventListener('click', event => {
            if (event.target === dialog) closeDialog(dialog); // backdrop
        });
        dialog.addEventListener('cancel', event => { // Esc, or Android Back via the close watcher
            event.preventDefault();
            closeDialog(dialog);
        });
    }
}

// ---- Leaving the page ----

window.addEventListener('beforeunload', event => {
    if (!photos.length || !batch.hasUnsaved()) return;
    event.preventDefault();
    event.returnValue = ''; // older Chrome and Safari only ask when this is set
});

// ---- In-app browser banner ----

function initInappBanner() {
    if (platform.inApp) inappBanner.hidden = false;
    document.getElementById('inapp-dismiss').addEventListener('click', () => {
        inappBanner.hidden = true;
    });
}

initInappBanner();
initFramesStep();
initPhotosStep();
initEditor();
initSettings();
initFinish();
stepper.start('frames');
