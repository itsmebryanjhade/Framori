import { renderOutput } from './render.js';
import { outputName, extensionFor } from './output.js';

const ZIP_MISSING = 'The ZIP library did not load. Check your connection and refresh the page.';

// Renders one photo at a time and keeps only the encoded files, so phones never hold a batch of full decodes.
export async function prepareBatch(items, frameFor, settings, onProgress) {
    const files = [];
    const failures = [];
    const usedNames = new Set();
    const extension = extensionFor(settings.format);
    for (const [index, item] of items.entries()) {
        try {
            const blob = await renderOutput(item, await frameFor(item), settings);
            const name = outputName(item.file.name, index, settings.naming, usedNames, extension);
            files.push(new File([blob], name, { type: blob.type }));
        } catch {
            failures.push(item.file.name);
        }
        onProgress(index + 1, items.length);
    }
    return { files, failures };
}

function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadEach(files, delayMs = 350) {
    for (const [index, file] of files.entries()) {
        if (index) await new Promise(resolve => setTimeout(resolve, delayMs));
        saveBlob(file, file.name);
    }
}

export async function downloadZip(files, zipName) {
    if (typeof JSZip !== 'function') throw new Error(ZIP_MISSING);
    const zip = new JSZip();
    for (const file of files) zip.file(file.name, file);
    saveBlob(await zip.generateAsync({ type: 'blob' }), zipName);
}
