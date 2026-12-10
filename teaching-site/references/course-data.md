# course/data.js

One file sets `window.COURSE`. The shared pages read nothing else about the course except
`theme.css` and the lesson files. Everything is optional unless marked **required**.
`website/src/courseData.js` holds the defaults; `tools/check_course.mjs` checks the rules below.

## Course

| Key | Meaning |
|-----|---------|
| `title` **required** | Course title: hero, browser tab, menu |
| `org` **required** | Line above the title and in the footer |
| `short` | Course code or short name, first line of the hero title (`'AE 240'`) |
| `description` | Meta description for search engines and link previews |
| `lang` | Language code of the page, default `'en'` |
| `hero` | Picture behind the title, a path inside `course/`. Without it the hero is plain `--ink` |
| `favicon` | Icon file inside `course/`. Default: the first letter of `short` on the first chapter colour |
| `facts` | `[{ value: '6', unit: 'credits' }]`, shown under the title |
| `parts` | Words under every chapter title (`['Lessons', 'Examples', 'Exercises']`); a chapter may set its own |
| `ramp` | `['#from', '#to']`: colours for chapters that set none, spread evenly |
| `about` | `{ title, note, link: { label, url }, rows: [['Aim', '…'], …] }`: a facts table before the contents |
| `timeline` | `{ blocks: 8, weeksPerBlock: 2, note }`: how many blocks the timeline has and how long one is |
| `links` | `{ 'Name': 'https://…' }`: that name becomes a link wherever it appears in a card line |
| `grading` | `[{ ch: 1, weight: '10 %', what: '…' }]`, shown in the project chapter (the one with `steps`) |
| `notebooks` | `[{ id, file, title, summary, minutes }]`; files are in `course/notebooks/` |
| `gate` | `{ hash, hint }`: optional password page; `hash` from `python tools/gate_hash.py "password"` |
| `footer` | `{ note, links: [{ label, url }] }` |
| `iconSizes` | `{ 'file.svg': [width, height] }` in px of a 1920 × 1080 slide, to keep logos in drawn proportion |

## Optional sections: `features`

```js
features: { map: true, timeline: true, lessons: true, notebooks: false, snap: true }
```

| Feature | Off means |
|---------|-----------|
| `map` | No course map section |
| `timeline` | No timeline section |
| `lessons` | No lessons links; `lessons/` is not needed |
| `notebooks` | No notebooks tab; JupyterLite is not built |
| `snap` | The course page scrolls freely instead of settling on one section per screen |

## Words: `labels`

Defaults, each replaceable: `chapter: 'Chapter'`, `chapterShort: 'Ch'`, `study: 'Study case'`,
`studyNote: 'no credits'`, `credits: 'ECTS'`, `credit: ''` (singular, used for 1), `hours: 'h'`,
`contents`, `map`, `timeline`, `lessons`, `notebooks`, `teaching`, `project`, `projectNote`,
`week: 'Week'`, `weeks: 'Weeks'`, `grading`, `back: 'Course'`, `search`,
`cards: { lessons, contents, resources, exercises, submission }`.
Set them all to translate the site; also set `lang`.

## Chapters

`chapters` is a list, and its order is the order of the site. Numbers are given automatically.

| Key | Meaning |
|-----|---------|
| `title` **required** | Full title |
| `short` | Shorter name for the menu, map and timeline |
| `color` | Six-digit hex. White text is set on it and it is used as text on white, so the check asks 3:1 contrast and warns below 4.5:1 |
| `logo` | File in `course/logos/`, drawn in the chapter's circle. Without it the number is shown |
| `credits`, `hours` | Shown as “1 ECTS · 30 h”. `meta: 'text'` replaces the computed line |
| `weeks` | `'Weeks 3–4'`: the first number places the chapter on the timeline |
| `unit` | Id of a unit in `lessons/LESSONS.md`: adds a Lessons card listing its lessons in order |
| `study: true` | A case study: no number, listed after the chapters in the menu, not on the timeline |
| `focus` | `[{ logo or logos: [], label, sub: ['line', 'line'] }]`: two to five pictures with captions |
| `steps` | `[{ logo, label, sub, weeks }]`: marks the project chapter; steps are placed on the timeline by `weeks` |
| `contents`, `resources`, `exercises`, `submission` | Cards, see below. Leave one out to drop it |

### Cards

```js
contents: {
  lead: 'One sentence.',
  items: ['A line of text', 'A line naming JPL Horizons becomes a link if links has that name'],
  links: [{ label: 'Syllabus (PDF)', url: 'files/syllabus.pdf' }],
  notebooks: ['vis-viva'],                 // ids from the notebooks list
  presentation: { label: 'Presentation', slides: [ … ] },
  presentations: [{ label: 'Second deck', slides: [ … ] }],
}
```

### Slides

A slide carries exactly one of these keys, plus **`alt`** (required: what a screen reader says) and an
optional `key`.

| Key | Shape | Shows |
|-----|-------|-------|
| `src` | `'presentations/x/slide-1.png'` | One exported picture, full screen |
| `step` | `{ title, image, imagePortrait, video, link: { label, url } }` | A picture or looping video under a one-line title |
| `gallery` | `{ title, credit, rows: [2, 3], phoneRows, items: [{ image, caption, width, height }] }` | Several pictures in justified rows; `width` and `height` in pixels are required |
| `caseStudy` | `{ title, image, imageAlt, credit, points: [], numbered, code, codeTitle, codeUrl }` | A picture with its credit beside points or code |
| `references` | `{ title, groups: [{ title, items: [{ title, source, url }] }] }` | Grouped links |

Paths are relative to `course/`. A deck opens full screen; the arrow keys, Home and End move through it
and Escape closes it.

## course/theme.css

Loaded after the shared styles. Override only what differs:

```css
:root {
  --ink: #12263a;    /* text, hero background, menu button */
  --muted: #5d6b79;
  --rule: #d5dde3;
  --wash: #eef3f6;   /* every second chapter, code blocks */
  --pink: #b8500f;   /* accent: focus rings, current tab */
  --deck: #0b6e8f;   /* text colour inside presentations */
  --kicker: #7fd3ea; /* organisation line on the hero */
  --veil: 0.35;      /* darkness of the veil over the hero picture, 0 to 1 */
  --sans: "Inter", Helvetica, Arial, sans-serif;
}
.lib { --link: #0b6e8f; }   /* link colour in lessons */
```

For another font, add `@import url(…)` at the top of `theme.css` and set `--sans`. The pages load
Open Sans from Google Fonts by default.
