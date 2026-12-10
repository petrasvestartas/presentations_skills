# Lessons, exercises and notebooks

## The catalogue: course/lessons/LESSONS.md

The order of this file is the order of the course. Units appear from top to bottom, lessons within a
unit likewise; Previous and Next in the reader follow it across units.

```markdown
## `two-body/` — The Two-Body Problem
  - `01-gravity-and-energy.md` **Gravity and energy** The equation of motion and the vis-viva equation.
  - `02-kepler-laws.md` **Kepler’s laws** The orbit equation and the period.
```

- A unit line is `## `, the folder name with a trailing slash in backticks, a space, an em dash `—`, a
  space and the title. The folder name may hold letters, digits, `-` and `_`.
- A lesson line is two spaces, `- `, the file name in backticks, the title in `**bold**`, then a
  one-line summary. Search looks at titles and summaries.
- Other lines are ignored, so the file may carry notes.
- A chapter shows a unit's lessons when its `unit` in `data.js` is the unit's folder name. A unit without
  a chapter still appears on the lessons page.

To reorder lessons, move lines. To add one, add the file and a line. `tools/check_course.mjs` reports
listed files that are missing and files that are not listed.

## A lesson

Plain GitHub-flavoured markdown, starting with one `# Title`.

| Need | Write |
|------|-------|
| Inline maths | `$v = \sqrt{\mu / r}$` |
| Displayed equation | `$$ … $$` on its own lines, or a ` ```math ` fence |
| Code | A fenced block with the language after the fence: ` ```python `. The name is shown above the block |
| Picture | `![What it shows](images/figure.svg)`, a path relative to the lesson |
| Link to another lesson | `[text](02-next.md)` or `[text](../other-unit/01-file.md)`: opened in the reader |
| Table | A markdown table; wide ones scroll inside their own box |
| Note | A `>` blockquote |

Maths is typeset by KaTeX; a dollar sign inside a code fence is left alone. Lessons are sanitised:
scripts and inline event handlers are removed.

### Exercises

A heading that begins with “Exercise”, “Problem” or “Task” is marked as an exercise. Put hints and
solutions in `<details>`, with a blank line after `<summary>` and before `</details>` so the markdown
inside is rendered:

```markdown
### Exercise 1: geostationary radius

Find the radius of an orbit with a period of one sidereal day.

<details>
<summary>Solution</summary>

$$a = \left(\mu\left(\frac{T}{2\pi}\right)^{2}\right)^{1/3} = 42\,164 \text{ km}$$

</details>
```

What students hand in is listed per chapter in the `exercises` or `submission` card of `data.js`.

## Notebooks (optional)

Notebooks run in the visitor's browser with JupyterLite and Pyodide; nothing is installed and nothing is
sent to a server.

1. Put `.ipynb` files in `course/notebooks/`.
2. List them in `data.js`: `notebooks: [{ id: 'vis-viva', file: '01-vis-viva.ipynb', title: '…', summary: '…', minutes: 30 }]`.
3. Set `features: { notebooks: true }`.
4. Copy `jupyter/` from the example course into `course/` (`jupyter-lite.json` and `requirements.txt`)
   and change `appName`, `settingsStorageName` and `contentsStorageName` to names of your course.
5. `python -m pip install -r course/jupyter/requirements.txt`, then build as usual.

Link a notebook from a chapter card with `notebooks: ['vis-viva']`. Packages that Pyodide ships (NumPy,
Matplotlib, SciPy, pandas, SymPy) load on first import; pure-Python wheels install with `%pip install`.
A visitor's edits are kept in that browser under `contentsStorageName`: raise its number when you change
a starter notebook, or returning students keep their old copy. The first visit downloads the Python runtime, so it takes longer than later ones.
`python tools/build_site.py --skip-notebooks` builds the rest of the site quickly while you work on text.
