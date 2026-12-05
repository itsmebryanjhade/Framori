import { readFile, readdir, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = new URL('../', import.meta.url);
const frameModules = ['output', 'frames', 'platform', 'steps', 'batch', 'render', 'frame-store', 'export', 'app']
    .map(name => `frame/js/${name}.js`);
const requiredFiles = [
    'index.html',
    'style.css',
    'frame/index.html',
    'frame/frame.css',
    ...frameModules,
    'assets/favicon.svg',
    'site.webmanifest',
    'vercel.json',
    'README.md',
    'PRIVACY.md',
    'LICENSE',
];

const failures = [];

for (const file of requiredFiles) {
    try {
        await access(new URL(file, projectRoot));
    } catch {
        failures.push(`Missing required file: ${file}`);
    }
}

// Missing files are reported above, so read them as empty here.
const read = file => readFile(new URL(file, projectRoot), 'utf8').catch(() => '');

const html = await read('index.html');
const css = await read('style.css');
const frameHtml = await read('frame/index.html');
const frameCss = await read('frame/frame.css');
const frameScriptFiles = (await readdir(new URL('frame/js/', projectRoot)).catch(() => []))
    .filter(name => name.endsWith('.js'))
    .map(name => `frame/js/${name}`);
const frameJavascript = (await Promise.all(frameScriptFiles.map(read))).join('\n');
const combined = [html, css, frameHtml, frameCss, frameJavascript].join('\n');

for (const legacyName of ['FrameBatch', 'framebatch', 'FRAMEBATCH', 'HD Layout', 'LucasAnd', 'layout-generator']) {
    if (combined.includes(legacyName)) failures.push(`Legacy brand reference remains: ${legacyName}`);
}

for (const requiredText of ['Framori', 'BRYAN JHADE EBUAN', 'assets/favicon.svg', 'site.webmanifest']) {
    if (!html.includes(requiredText)) failures.push(`Required page content is missing: ${requiredText}`);
}

for (const requiredText of ['noindex', 'type="module"']) {
    if (!frameHtml.includes(requiredText)) failures.push(`frame/index.html is missing: ${requiredText}`);
}

for (const forbidden of ['script.js', 'jszip']) {
    if (html.toLowerCase().includes(forbidden)) failures.push(`landing page references ${forbidden}`);
}
if (!html.includes('href="frame/"')) failures.push('landing page does not link to frame/');

function checkIds(page, pageHtml, pageJavascript) {
    const ids = [...pageHtml.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
    const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
    if (duplicateIds.length) failures.push(`${page}: duplicate HTML IDs: ${duplicateIds.join(', ')}`);

    const referencedIds = [...pageJavascript.matchAll(/getElementById\(["']([^"']+)["']\)/g)].map(match => match[1]);
    const missingIds = [...new Set(referencedIds.filter(id => !ids.includes(id)))];
    if (missingIds.length) failures.push(`${page}: JavaScript references missing HTML IDs: ${missingIds.join(', ')}`);
    return ids.length;
}

const idCount = checkIds('index.html', html, '') + checkIds('frame/index.html', frameHtml, frameJavascript);

for (const [file, source] of [['style.css', css], ['frame/frame.css', frameCss]]) {
    const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, '');
    const openingBraces = (withoutComments.match(/\{/g) || []).length;
    const closingBraces = (withoutComments.match(/\}/g) || []).length;
    if (openingBraces !== closingBraces) failures.push(`${file}: CSS braces are unbalanced: ${openingBraces} opening, ${closingBraces} closing`);
}

for (const file of frameScriptFiles) {
    const syntaxCheck = spawnSync(process.execPath, ['--check', fileURLToPath(new URL(file, projectRoot))], { encoding: 'utf8' });
    if (syntaxCheck.status !== 0) failures.push(`JavaScript syntax check failed for ${file}:\n${syntaxCheck.stderr.trim()}`);
}

if (failures.length) {
    console.error(`Framori verification failed:\n- ${failures.join('\n- ')}`);
    process.exit(1);
}

console.log(`Framori verification passed: ${idCount} unique HTML IDs on 2 pages, ${requiredFiles.length} required files and ${frameScriptFiles.length} scripts checked.`);
