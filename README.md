# presentations_skills

Claude skills for teaching and presentation material.

| Skill | What it does |
|-------|--------------|
| [`teaching-site`](teaching-site/SKILL.md) | Builds a static teaching website for a course: course page, lessons with equations, code and exercises, slide decks, optional browser notebooks. Made reusable from the BRG CAS Computational Form-finding site |

## Install

Copy or link a skill folder into a place Claude reads skills from:

```bash
git clone https://github.com/petrasvestartas/presentations_skills
ln -s "$PWD/presentations_skills/teaching-site" ~/.claude/skills/teaching-site     # every project
# or, for one project:  cp -r presentations_skills/teaching-site .claude/skills/
```

Then ask Claude for a course site, or run the scripts yourself: see
[`teaching-site/SKILL.md`](teaching-site/SKILL.md).

## How to use

### With Claude

After installing the skill, ask in plain words. Claude reads `SKILL.md`, asks for what is missing and runs
the scripts:

- "Make a teaching site for my course Structural Dynamics, 6 chapters, 12 weeks, with a project."
- "Turn these lecture notes into lessons for chapter 2."
- "Change the colours to our department's blue and green and add a hero picture."
- "Move the Eigenvalues chapter before Matrices and check the site on a phone."

### By hand

1. **Create the site** (a new folder, which becomes the course repository):

   ```bash
   python teaching-site/scripts/new_course.py ../my-course --title "Structural Dynamics" --short "CE 310" \
     --org "Civil Engineering · My University" \
     --chapters "Single Degree of Freedom; Damping; Modal Analysis" --project "Design Project" --weeks 2
   cd ../my-course
   npm ci --prefix website
   ```

2. **Write the course.** Only the `course/` folder is yours to edit:

   | File | What you put there |
   |------|--------------------|
   | `course/data.js` | Course name, facts, chapters in order, cards, links, grading, which sections to show |
   | `course/lessons/LESSONS.md` | The order of units and lessons |
   | `course/lessons/<unit>/*.md` | Lessons in markdown: `$maths$`, fenced code, exercises with solutions |
   | `course/theme.css` | Colours and font |
   | `course/logos/`, `images/`, `presentations/` | Pictures and slides |

3. **Preview while editing**: `npm run dev --prefix website`, then open `http://localhost:5173`.

4. **Check, build, test**:

   ```bash
   node tools/check_course.mjs      # missing files, broken links, unclosed equations, poor contrast
   python tools/build_site.py       # builds the site into docs/
   node tools/preview_check.mjs     # headless Chrome at desktop and phone widths, writes screenshots/
   ```

5. **Publish**: push the folder to GitHub and set Pages → Source to GitHub Actions. The included
   workflow builds and deploys on every push to `main`.

To take a newer version of the shared pages later without touching your content:
`python teaching-site/scripts/new_course.py ../my-course --update`.

Needs Node 20.19+ (or 22.12+) and Python 3.9+; Chrome for the preview check. Details:
[`SKILL.md`](teaching-site/SKILL.md), [`course-data.md`](teaching-site/references/course-data.md),
[`lessons.md`](teaching-site/references/lessons.md).

### What it is built with

The pages are a [Vue 3](https://vuejs.org/) app built with [Vite](https://vite.dev/), the same as the
original BRG site. You do not need to know Vue to make a course: the components are shared and read
everything from `course/data.js` and the markdown lessons. The built site is plain static files.

## Try the example

```bash
python teaching-site/scripts/new_course.py ../orbital-site --example
cd ../orbital-site
npm ci --prefix website
python -m pip install -r course/jupyter/requirements.txt   # the example uses notebooks
python tools/build_site.py
python -m http.server 8000 --directory docs                # open http://localhost:8000
```
