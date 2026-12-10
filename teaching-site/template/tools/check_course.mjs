#!/usr/bin/env node
// Validate a course folder before building, and optionally a built site after.
//   node tools/check_course.mjs [--course course] [--site docs] [--json]
// Exits 1 when there is an error. Warnings do not fail the build. No dependencies.
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { resolve, join, dirname, relative } from 'node:path';
import vm from 'node:vm';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : fallback; };
const root = resolve(import.meta.dirname, '..');
const courseDir = resolve(opt('course', join(root, 'course')));
const siteDir = args.includes('--site') ? resolve(opt('site', join(root, 'docs'))) : null;
const errors = [], warnings = [];
const err = (m) => errors.push(m), warn = (m) => warnings.push(m);
const isFile = (p) => existsSync(p) && statSync(p).isFile();
const local = (url) => typeof url === 'string' && !/^(https?:|mailto:|#|data:)/.test(url);
const clean = (url) => decodeURIComponent(url.split(/[?#]/)[0]);
const need = (rel, what) => { if (local(rel) && !isFile(join(courseDir, clean(rel)))) err(`${what}: file not found: ${clean(rel)}`); };

// ---- data.js
let course = null;
const dataFile = join(courseDir, 'data.js');
if (!isFile(dataFile)) err(`No ${relative(process.cwd(), dataFile) || dataFile}.`);
else {
  try { const window = {}; vm.runInNewContext(readFileSync(dataFile, 'utf8'), { window }); course = window.COURSE || window.CAS; }
  catch (e) { err(`data.js does not run: ${e.message}`); }
  if (!course && !errors.length) err('data.js must set window.COURSE.');
}

// WCAG contrast of a colour against white: chapter colours carry white text (card headers) and colour text on white.
const luminance = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (hex) => 1.05 / (luminance(hex) + 0.05);

function parseCatalogue(text) {
  const units = []; let cur = null;
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/^## `([a-zA-Z0-9_-]+)\/` — (.+)$/);
    if (h) { cur = { id: h[1], title: h[2].trim(), sections: [] }; units.push(cur); continue; }
    if (/^## /.test(line)) warn(`LESSONS.md: this unit heading is not in the form  ## \`unit-id/\` — Title  and is ignored: ${line}`);
    const e = line.match(/^\s+- `([^`]+\.md)` \*\*(.*?)\*\*(.*)$/);
    if (cur && e) cur.sections.push({ section: e[1], title: e[2] });
    else if (cur && /^\s*- /.test(line)) warn(`LESSONS.md: this lesson line is not in the form  "  - \`file.md\` **Title** summary"  and is ignored: ${line.trim()}`);
  }
  return units;
}

let units = [];
const summary = {};
if (course) {
  const features = { map: true, timeline: true, lessons: true, notebooks: false, snap: true, ...(course.features || {}) };
  for (const key of ['title', 'org']) if (!course[key] || typeof course[key] !== 'string') err(`data.js: "${key}" is required.`);
  if (!Array.isArray(course.chapters) || !course.chapters.length) err('data.js: "chapters" must be a list with at least one chapter.');
  if (!isFile(join(courseDir, 'theme.css'))) err('theme.css is missing (it may be empty, but the pages link to it).');
  if (course.hero) need(course.hero, 'hero');
  if (course.gate && course.gate.hash && !/^[0-9a-f]{64}$/.test(course.gate.hash)) err('gate.hash must be a SHA-256 hash (64 hex characters): python tools/gate_hash.py "password"');
  for (const [name, url] of Object.entries(course.links || {})) need(url, `links["${name}"]`);

  // ---- lessons
  const lessons = { path: 'lessons', catalogue: 'LESSONS.md', ...(course.lessons || {}) };
  const lessonsDir = join(courseDir, lessons.path);
  if (features.lessons) {
    const catalogue = join(lessonsDir, lessons.catalogue);
    if (!isFile(catalogue)) err(`features.lessons is on but ${lessons.path}/${lessons.catalogue} is missing. Set features: { lessons: false } for a course without lessons.`);
    else {
      units = parseCatalogue(readFileSync(catalogue, 'utf8'));
      if (!units.length) err(`${lessons.catalogue} lists no units.`);
      const seen = new Set();
      for (const unit of units) {
        if (seen.has(unit.id)) err(`${lessons.catalogue}: unit "${unit.id}" is listed twice.`);
        seen.add(unit.id);
        if (!unit.sections.length) warn(`${lessons.catalogue}: unit "${unit.id}" has no lessons and is hidden.`);
        const listed = new Set(unit.sections.map((s) => s.section));
        for (const s of unit.sections) {
          const file = join(lessonsDir, unit.id, s.section);
          if (!isFile(file)) { err(`lesson not found: ${lessons.path}/${unit.id}/${s.section}`); continue; }
          const text = readFileSync(file, 'utf8');
          const prose = text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?\n\1[ \t]*$/gm, '').replace(/`[^`\n]*`/g, '');
          if ((prose.match(/\$\$/g) || []).length % 2) err(`${unit.id}/${s.section}: an opening $$ has no closing $$.`);
          if ((text.match(/^(```|~~~)/gm) || []).length % 2) err(`${unit.id}/${s.section}: a code fence is not closed.`);
          if (!/^#\s+\S/m.test(prose)) warn(`${unit.id}/${s.section}: no "# Title" heading.`);
          for (const m of prose.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
            if (!local(m[1])) continue;
            const target = resolve(dirname(file), clean(m[1]));
            if (!isFile(target)) err(`${unit.id}/${s.section}: link or picture not found: ${m[1]}`);
            else if (m[0][0] === '!' && !/!\[[^\]]+\]/.test(m[0])) warn(`${unit.id}/${s.section}: picture ${m[1]} has no alt text.`);
          }
        }
        const dir = join(lessonsDir, unit.id);
        if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.endsWith('.md') && !listed.has(f)) warn(`${lessons.path}/${unit.id}/${f} is not listed in ${lessons.catalogue}, so no page links to it.`);
      }
    }
  }

  // ---- chapters
  const numbers = new Set();
  const slideKinds = ['src', 'step', 'gallery', 'references', 'caseStudy'];
  (course.chapters || []).forEach((c, i) => {
    const n = c.n ?? i + 1, at = `chapter ${n}`;
    if (numbers.has(n)) err(`${at}: the number ${n} is used twice.`);
    numbers.add(n);
    if (!c.title) err(`${at}: "title" is required.`);
    if (c.color && !/^#[0-9a-f]{6}$/i.test(c.color)) err(`${at}: color must be a six-digit hex colour such as #3057b1 (card tints are made by adding an alpha value to it).`);
    else if (c.color && contrast(c.color) < 3) err(`${at}: colour ${c.color} has contrast ${contrast(c.color).toFixed(1)}:1 on white; white card titles on it cannot be read. Use a darker colour (3:1 at least, 4.5:1 is better).`);
    else if (c.color && contrast(c.color) < 4.5) warn(`${at}: colour ${c.color} has contrast ${contrast(c.color).toFixed(1)}:1 on white, below the 4.5:1 asked of normal-size text.`);
    if (c.logo) need('logos/' + c.logo, `${at} logo`); else if (features.map) warn(`${at}: no logo, so its circle on the course map is empty.`);
    for (const item of [...(c.focus || []), ...(c.steps || [])]) for (const l of item.logos || (item.logo ? [item.logo] : [])) need('logos/' + l, `${at} "${item.label}"`);
    if (c.unit && features.lessons && !units.some((u) => u.id === c.unit)) err(`${at}: unit "${c.unit}" is not in the lesson catalogue.`);
    for (const key of ['contents', 'resources', 'exercises', 'submission']) {
      const card = c[key];
      if (!card) continue;
      if (card.items && !card.items.every((t) => typeof t === 'string')) err(`${at} ${key}: items must be plain text lines.`);
      for (const link of card.links || []) need(link.url, `${at} ${key} link "${link.label}"`);
      for (const id of card.notebooks || []) if (!(course.notebooks || []).some((nb) => nb.id === id)) err(`${at} ${key}: notebook "${id}" is not in the notebooks list.`);
      for (const deck of [card.presentation, ...(card.presentations || [])].filter(Boolean)) {
        if (!Array.isArray(deck.slides) || !deck.slides.length) { err(`${at} ${key}: presentation "${deck.label || ''}" has no slides.`); continue; }
        deck.slides.forEach((s, k) => {
          const where = `${at} "${deck.label || 'Presentation'}" slide ${k + 1}`;
          const kind = slideKinds.filter((x) => s[x]);
          if (kind.length !== 1) err(`${where}: needs exactly one of ${slideKinds.join(', ')}.`);
          if (!s.alt) err(`${where}: "alt" is required; it is what a screen reader says for the slide.`);
          if (s.src) need(s.src, where);
          if (s.step) { if (!s.step.title || !s.step.image) err(`${where}: a step needs "title" and "image".`); need(s.step.image || '', where); if (s.step.video) need(s.step.video, where); if (s.step.imagePortrait) need(s.step.imagePortrait, where); }
          if (s.caseStudy) { need(s.caseStudy.image || '', where); if (!s.caseStudy.imageAlt) warn(`${where}: caseStudy.imageAlt is empty.`); }
          if (s.gallery) for (const item of s.gallery.items || []) { need(item.image || '', where); if (!item.width || !item.height) err(`${where}: gallery picture ${item.image} needs "width" and "height" in pixels.`); }
        });
      }
    }
  });
  for (const g of course.grading || []) if (!numbers.has(g.ch)) err(`grading: chapter ${g.ch} does not exist.`);
  if (features.timeline) {
    const t = { blocks: 8, weeksPerBlock: 2, ...(course.timeline || {}) };
    for (const c of course.chapters || []) { const m = String(c.weeks || '').match(/\d+/); if (m && +m[0] > t.blocks * t.weeksPerBlock) warn(`"${c.title}" starts in week ${m[0]}, after the ${t.blocks * t.weeksPerBlock} weeks of the timeline, and is not drawn on it.`); }
  }

  // ---- notebooks
  const ids = new Set();
  for (const nb of course.notebooks || []) {
    if (ids.has(nb.id)) err(`notebooks: id "${nb.id}" is used twice.`);
    ids.add(nb.id);
    if (!nb.title || !nb.file) err(`notebooks: "${nb.id}" needs "title" and "file".`);
    else need('notebooks/' + nb.file, `notebook "${nb.id}"`);
  }
  if (features.notebooks && !(course.notebooks || []).length) err('features.notebooks is on but the notebooks list is empty.');
  Object.assign(summary, { title: course.title, chapters: (course.chapters || []).length, units: units.length, lessons: units.reduce((n, u) => n + u.sections.length, 0), notebooks: (course.notebooks || []).length, features });
}

// ---- built site
if (siteDir) {
  for (const page of ['index.html', 'lessons.html', 'data.js', 'theme.css', 'style.css']) if (!isFile(join(siteDir, page))) err(`built site: ${page} is missing from ${siteDir}`);
  for (const page of ['index.html', 'lessons.html']) {
    const file = join(siteDir, page);
    if (!isFile(file)) continue;
    for (const m of readFileSync(file, 'utf8').matchAll(/(?:src|href)="([^"]+)"/g)) if (local(m[1]) && !isFile(join(siteDir, clean(m[1])))) err(`built site: ${page} refers to ${m[1]}, which is not there.`);
  }
  if (summary.features && summary.features.notebooks && !isFile(join(siteDir, 'jupyter/lab/index.html'))) err('built site: features.notebooks is on but jupyter/lab/index.html was not built (run the build without --skip-notebooks).');
}

if (args.includes('--json')) console.log(JSON.stringify({ ok: !errors.length, errors, warnings, ...summary }));
else {
  for (const w of warnings) console.log('warning  ' + w);
  for (const e of errors) console.log('error    ' + e);
  console.log(errors.length ? `\n${errors.length} error(s), ${warnings.length} warning(s).` : `course ok: ${summary.chapters} chapters, ${summary.units} units, ${summary.lessons} lessons, ${summary.notebooks} notebooks, ${warnings.length} warning(s).`);
}
process.exit(errors.length ? 1 : 0);
