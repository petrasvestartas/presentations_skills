# Course site

A static teaching site: one course page (hero, contents, course map, timeline, a section per chapter with
cards and presentations) and one lessons page (markdown lessons with equations, code and exercises, and
optionally notebooks that run in the browser).

## Where things are

| Folder | What | Who edits it |
|--------|------|--------------|
| `course/` | Everything specific to this course: `data.js`, `theme.css`, `lessons/`, `logos/`, `images/`, `presentations/`, `notebooks/` | You |
| `website/` | The shared pages, components and styles (Vite + Vue 3) | Nobody, per course. Update it from the teaching-site skill |
| `tools/` | Build, check and preview scripts | Nobody, per course |
| `docs/` | The generated site. Ignored by Git, rebuilt on every build | Never |

## Commands

```bash
npm ci --prefix website                 # once: install the build tools (Node 20.19+ or 22.12+)
node tools/check_course.mjs             # check course/ without building
npm run dev --prefix website            # live preview at http://localhost:5173, reloads as you edit
python tools/build_site.py              # check, then build the site into docs/
python -m http.server 8000 --directory docs   # look at the built site at http://localhost:8000
node tools/preview_check.mjs            # headless Chrome at 1440 and 390 px wide: checks + screenshots/
```

Courses that turn on `features.notebooks` also need JupyterLite for the build:

```bash
python -m pip install -r course/jupyter/requirements.txt
```

## Changing the course

- **Course name, facts, chapters and their order, cards, links, grading, labels, optional sections:** `course/data.js`.
- **Lesson order:** `course/lessons/LESSONS.md`. A unit is a folder, a lesson is a markdown file in it.
- **Colours and fonts:** `course/theme.css` for the site's tokens; each chapter's `color` in `data.js`.
- **Password:** `python tools/gate_hash.py "password"`, then `gate: { hash: '…' }` in `data.js`. It keeps casual
  visitors out and nothing more: every file of a static site is public to anyone who knows its address.

## Publishing

Push to `main`. `.github/workflows/pages.yml` builds `docs/` and publishes it with GitHub Pages
(repository settings → Pages → Source: GitHub Actions). The site uses relative addresses only, so it
works under any path and on any static host.
