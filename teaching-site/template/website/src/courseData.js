// The course, as course/data.js defines it (window.COURSE), with defaults filled in.
// Every label a visitor reads and every optional section is decided here, so the components stay shared.
const raw = window.COURSE || window.CAS;
if (!raw) throw new Error('course/data.js must set window.COURSE.');

const LABELS = {
  chapter: 'Chapter', chapterShort: 'Ch', study: 'Study case', studyNote: 'no credits', credits: 'ECTS', credit: '', hours: 'h',
  contents: 'Contents', map: 'Course map', timeline: 'Course timeline', lessons: 'Lessons', notebooks: 'Notebooks',
  teaching: 'Teaching', project: 'Personal work', projectNote: 'runs across the full course', week: 'Week', weeks: 'Weeks',
  grading: 'What each chapter submits', back: 'Course', search: 'Search lesson titles and summaries', presentation: 'Presentation',
  cards: { lessons: 'Lessons', contents: 'Contents', resources: 'Resources', exercises: 'Exercises', submission: 'Submission' },
};

// Chapter colours default to an even ramp between two brand colours.
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const ramp = raw.ramp || ['#3057b1', '#dc4b8d'];

export const course = {
  lang: 'en', facts: [], links: {}, grading: [], notebooks: [], iconSizes: {}, ...raw,
  labels: { ...LABELS, ...(raw.labels || {}), cards: { ...LABELS.cards, ...((raw.labels || {}).cards || {}) } },
  features: { map: true, timeline: true, lessons: true, notebooks: false, snap: true, ...(raw.features || {}) },
  timeline: { blocks: 8, weeksPerBlock: 2, ...(raw.timeline || {}) },
  lessons: { path: 'lessons', catalogue: 'LESSONS.md', ...(raw.lessons || {}) },
};
const teachingCount = Math.max(1, raw.chapters.filter((c) => !c.study).length - 1);
let teachingIndex = 0;
export const chapters = raw.chapters.map((c, i) => {
  const t = c.study ? 1 : Math.min(1, teachingIndex++ / teachingCount);
  // `ects` is the name the first course used; `credits` is the general one.
  return { n: i + 1, ...c, color: c.color || mix(ramp[0], ramp[1], t), credits: c.credits ?? c.ects };
});
course.chapters = chapters;
export const labels = course.labels;
export const features = course.features;

// Lesson catalogue: the format of the first course's LIBRARY.md.
//   ## `unit-id/` — Unit title
//     - `01-lesson.md` **Lesson title** one-line summary
export const safePath = (p) => !!p && !p.startsWith('/') && !p.split('/').some((s) => s === '' || s === '.' || s === '..') && !/[\\%?#:]/.test(p);
export function parseCatalogue(text) {
  const units = [];
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/^## `([a-zA-Z0-9_-]+)\/` — (.+)$/);
    if (h) { cur = { id: h[1], title: h[2].trim(), sections: [] }; units.push(cur); continue; }
    const e = line.match(/^\s+- `([^`]+\.md)` \*\*(.*?)\*\*(.*)$/);
    if (cur && e && safePath(e[1])) cur.sections.push({ unit: cur.id, section: e[1], title: e[2], summary: e[3].replace(/^\s*[—-]\s*/, '').trim() });
  }
  return units.filter((u) => u.sections.length);
}
export const lessonsBase = course.lessons.path.replace(/\/$/, '');
export const lessonUrl = (path) => lessonsBase + '/' + path.split('/').map(encodeURIComponent).join('/');
let catalogue;
export function loadCatalogue() {
  catalogue ||= fetch(lessonUrl(course.lessons.catalogue), { cache: 'no-cache' }).then((res) => {
    if (!res.ok) throw new Error(`The lesson catalogue returned HTTP ${res.status}.`);
    return res.text();
  }).then((text) => {
    const units = parseCatalogue(text);
    if (!units.length) throw new Error(`${course.lessons.catalogue} has no units in the expected format.`);
    return units;
  });
  return catalogue;
}
export const readerHref = (unit, section) => `#/b/${unit}${section ? '/' + encodeURIComponent(section) : ''}`;
export const chapterOfUnit = (id) => chapters.find((c) => c.unit === id);
