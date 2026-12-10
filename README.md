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

## Try the example

```bash
python teaching-site/scripts/new_course.py ../orbital-site --example
cd ../orbital-site
npm ci --prefix website
python -m pip install -r course/jupyter/requirements.txt   # the example uses notebooks
python tools/build_site.py
python -m http.server 8000 --directory docs                # open http://localhost:8000
```
