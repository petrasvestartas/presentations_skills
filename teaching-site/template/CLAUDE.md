# Claude instructions

- Course content lives in `course/` only: `data.js` (course name, chapters in order, cards, labels, optional features), `theme.css` (colour and font tokens), `lessons/LESSONS.md` (lesson order) with one folder per unit, `logos/`, `images/`, `presentations/`, `notebooks/`.
- `website/` and `tools/` are shared with other courses. Do not put course names, text or colours there. A change to them is a change to the template: make it in the teaching-site skill and copy it back with `new_course.py --update`.
- Never edit `docs/`; it is generated and ignored by Git. Build with `python tools/build_site.py` after `npm ci --prefix website`.
- Check before building: `node tools/check_course.mjs`. Errors stop the build; read the warnings too.
- Verify changes with `node tools/preview_check.mjs` (headless Chrome at desktop and mobile widths) and look at the screenshots it writes: the script cannot judge whether a layout looks right.
- Keep what makes the site usable: every picture and slide has alt text; chapter colours pass the contrast check; navigation works from the keyboard (menu, cards, presentation arrows and Escape, lesson list); wide equations, tables and code scroll inside their own box, never the page.
- Lessons are markdown with `$…$` and `$$…$$` maths (KaTeX), fenced code with a language name, and exercises as a heading that starts with “Exercise” followed by `<details><summary>Solution</summary>` with a blank line before the markdown inside.
- When a starter notebook changes, raise the number in `contentsStorageName` in `course/jupyter/jupyter-lite.json`, or returning visitors keep their old copy.
