import { readFileSync, writeFileSync, existsSync, cpSync, mkdtempSync, mkdirSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { strict as assert } from 'node:assert';

const source = fileURLToPath(new URL('./pages/', import.meta.url));
const pages = ['portfolio', 'dang-right-studio'];
const studioLink = '<a class="tlink" href="/dang-right-studio/">Dang Right Studio</a>';
const playLink = '<a class="tlink" href="https://dang-right-studio.balmybun136.chatgpt.site/" target="_blank" rel="noopener" aria-label="Play games at Dang Right Studio">Play the games ↗</a>';
const links = '<div id="md-project-links" style="display:flex;gap:.65rem 1.65rem;flex-wrap:wrap;align-items:center;margin:0 0 2rem">'
  + '<a class="tlink" href="/portfolio/">Game PM Portfolio</a>'
  + studioLink + playLink + '</div>';

function addLinks(html) {
  if (html.includes('id="md-project-links"')) {
    for (const page of pages) assert(html.includes('href="/' + page + '/"'), 'Check existing links');
    if (html.includes(playLink)) return html;
    assert(html.includes(studioLink), 'Check the studio link before updating it');
    return html.replace(studioLink, studioLink + playLink);
  }
  const heading = /<h2\b[^>]*>\s*Selected projects\s*<\/h2>\s*<p\b[^>]*>[^<]*<\/p>(?=\s*<div\s+class=["']projects["'])/gi;
  const matches = html.match(heading);
  assert.equal(matches?.length, 1, 'Expected the current mdang.it Selected projects section');
  return html.replace(heading, m => m + '\n    ' + links);
}

function build(input) {
  const root = resolve(input);
  const raw = readFileSync(join(root, 'index.html'), 'utf8');
  assert(!/chrome-extension:|<!-- saved from url=/.test(raw), 'Use original website files, not a browser save');
  assert(existsSync(join(root, 'assets/Minh-Dang-Resume.pdf')), 'Missing résumé');
  const home = addLinks(raw);
  for (const page of pages) {
    const dest = join(root, page, 'index.html');
    const fresh = readFileSync(join(source, page, 'index.html'), 'utf8');
    if (existsSync(dest)) assert.equal(readFileSync(dest, 'utf8'),fresh,'Page already exists: ' + page);
    assert(!existsSync(join(root, page + '.html')), 'Conflicting URL: ' + page);
  }
  const staging = mkdtempSync(join(tmpdir(), 'mdang-release-'));
  const rel = relative(root, staging);
  assert(isAbsolute(rel) || rel.startsWith('..'), 'Output must be outside the input');
  const out = join(staging, 'site');
  cpSync(root, out, {recursive:true, filter: p => !relative(root,p).split(/[\\/]/).some(x => x.startsWith('.') && x !== '.well-known')});
  writeFileSync(join(out,'index.html'),home);
  for (const page of pages) {
    mkdirSync(join(out,page),{recursive:true});
    cpSync(join(source,page,'index.html'),join(out,page,'index.html'));
  }
  return out;
}
if (!process.argv[2]) throw new Error('Usage: node build.mjs PATH_TO_ORIGINAL_PUBLIC_DIRECTORY');
console.log(build(process.argv[2]));
