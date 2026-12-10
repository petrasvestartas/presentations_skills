"""Create a course site from the shared template, or update the shared files of an existing one.

    python scripts/new_course.py TARGET --title "Thermodynamics" --short "ME 210" --org "Dept · University" \
        --chapters "First Law; Second Law; Cycles" --project "Design Project"
    python scripts/new_course.py TARGET --example      # the orbital-mechanics example, complete
    python scripts/new_course.py TARGET --update       # refresh website/ and tools/, leave course/ alone

Only the standard library is used. The result builds at once: every chapter gets a logo, a unit and a
starter lesson to replace.
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
TEMPLATE = SKILL / "template"
EXAMPLE = SKILL / "example" / "orbital-mechanics" / "course"
SKIP = shutil.ignore_patterns("node_modules", "docs", "screenshots", "__pycache__", ".jupyterlite.doit.db*")
SHARED = ["website", "tools"]  # replaced by --update; everything else in the target belongs to the course


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "unit"


def mix(a, b, t):
    """A colour between two hex colours."""
    pa, pb = (tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in (a, b))
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(pa, pb))


def logo(number, colour):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 136 136" width="136" height="136">'
        f'<text x="68" y="92" font-family="Helvetica, Arial, sans-serif" font-size="72" font-weight="700" '
        f'text-anchor="middle" fill="{colour}">{number}</text></svg>\n'
    )


LESSON = """# {title}: first lesson

Replace this text. A lesson is plain markdown; this one shows what the reader supports.

## Equations

Inline maths goes between single dollar signs, $E = mc^{{2}}$, and a displayed equation between double ones:

$$\\int_{{a}}^{{b}} f(x)\\,dx = F(b) - F(a).$$

## Code

Name the language after the opening fence. Long lines scroll inside the block.

```python
def mean(values):
    return sum(values) / len(values)

print(mean([2, 4, 9]))
```

## Tables and pictures

| Quantity | Symbol | Unit |
|----------|--------|------|
| Length   | $l$    | m    |
| Time     | $t$    | s    |

Put pictures beside the lesson and write what they show: `![What the picture shows](images/figure.svg)`.

### Exercise 1

State the question here. A heading that starts with “Exercise” is marked as one.

<details>
<summary>Solution</summary>

Write the solution here, with a blank line above and below. It stays closed until the reader opens it.

</details>
"""


def starter_course(course, args):
    titles = [t.strip() for t in args.chapters.split(";") if t.strip()]
    if not titles:
        sys.exit("--chapters needs at least one title, separated by semicolons.")
    ramp = [args.color_from, args.color_to]
    count = len(titles) + (1 if args.project else 0)
    colours = [mix(ramp[0], ramp[1], i / max(1, count - 1)) for i in range(count)]
    (course / "logos").mkdir(parents=True)
    (course / "images").mkdir()
    chapters, catalogue = [], ["# Lessons", "", "The order of this file is the order of the course.", ""]
    for i, title in enumerate(titles):
        unit, first = slug(title), i * args.weeks + 1
        weeks = f"Week {first}" if args.weeks == 1 else f"Weeks {first}–{first + args.weeks - 1}"
        (course / "logos" / f"chapter-{i + 1}.svg").write_text(logo(i + 1, colours[i]), encoding="utf-8")
        (course / "lessons" / unit).mkdir(parents=True)
        (course / "lessons" / unit / "01-introduction.md").write_text(LESSON.format(title=title), encoding="utf-8")
        catalogue += [f"## `{unit}/` — {title}", f"  - `01-introduction.md` **{title}: first lesson** Replace this one-line summary.", ""]
        chapters.append({
            "color": colours[i], "weeks": weeks, "title": title, "logo": f"chapter-{i + 1}.svg", "unit": unit,
            "contents": {"lead": "One sentence on what this chapter is for.", "items": ["First topic", "Second topic"]},
            "resources": {"lead": "What to read and use.", "items": ["A textbook chapter", "A tool or a data set"]},
            "exercises": {"lead": "What students hand in.", "items": ["First problem", "Second problem"]},
        })
    if args.project:
        n = len(titles) + 1
        (course / "logos" / f"chapter-{n}.svg").write_text(logo(n, colours[-1]), encoding="utf-8")
        total = len(titles) * args.weeks
        last = f"Week {total}" if args.weeks == 1 else f"Weeks {total - args.weeks + 1}–{total}"
        first = "Week 1" if args.weeks == 1 else f"Weeks 1–{args.weeks}"
        chapters.append({
            "color": colours[-1], "weeks": "Runs across the full course", "title": args.project, "logo": f"chapter-{n}.svg",
            "steps": [{"label": "Proposal", "sub": "One page", "weeks": first}, {"label": "Final review", "sub": "Presentation", "weeks": last}],
            "contents": {"lead": "What students make, and how it is reviewed.", "items": ["Deliverable one", "Deliverable two"]},
        })
    (course / "lessons" / "LESSONS.md").write_text("\n".join(catalogue), encoding="utf-8")
    data = {
        "short": args.short, "title": args.title, "org": args.org, "description": f"{args.title}: course site.", "lang": args.lang,
        "facts": [{"value": str(len(titles) * args.weeks), "unit": "weeks"}, {"value": str(len(titles)), "unit": "chapters"}],
        "features": {"map": True, "timeline": True, "lessons": True, "notebooks": False},
        "parts": ["Lessons", "Examples", "Exercises"],
        "timeline": {"blocks": len(titles), "weeksPerBlock": args.weeks},
        "chapters": chapters,
        "links": {},
        "grading": [{"ch": i + 1, "weight": "—", "what": "Replace with what this chapter submits"} for i in range(len(chapters))] if args.project else [],
        "footer": {"note": "Working draft"},
    }
    body = json.dumps(data, indent=2, ensure_ascii=False)
    (course / "data.js").write_text(
        "// Content of the course site. The page layout is shared and lives in website/.\n"
        "// Every key is described in the teaching-site skill: references/course-data.md\n"
        f"window.COURSE = {body};\n", encoding="utf-8")
    (course / "theme.css").write_text(
        "/* This course's look. Uncomment a token to override the default in website/public/style.css.\n"
        "   Chapter colours are set per chapter in data.js. */\n"
        ":root {\n"
        "  /* --ink: #141b3d;     text, hero background */\n"
        "  /* --pink: #dc4b8d;    accent: focus rings, current tab */\n"
        f"  --deck: {ramp[0]};   /* text colour inside presentations */\n"
        "  /* --wash: #f2f1f5;    every second chapter, code blocks */\n"
        "  /* --sans: \"Open Sans\", Helvetica, Arial, sans-serif; */\n"
        "}\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("target", type=Path, help="Folder of the course site (a new repository)")
    parser.add_argument("--title", help="Course title, e.g. 'Thermodynamics'")
    parser.add_argument("--short", default="", help="Course code or short name shown above the title, e.g. 'ME 210'")
    parser.add_argument("--org", default="Department · University", help="Line above the title and in the footer")
    parser.add_argument("--chapters", default="First Chapter; Second Chapter; Third Chapter", help="Chapter titles in order, separated by semicolons")
    parser.add_argument("--project", default="", help="Title of a project chapter that runs across the course (optional)")
    parser.add_argument("--weeks", type=int, default=2, help="Weeks per chapter (default 2)")
    parser.add_argument("--lang", default="en", help="Language code of the site (default en)")
    parser.add_argument("--color-from", default="#3057b1", help="Colour of the first chapter (six-digit hex)")
    parser.add_argument("--color-to", default="#c2367d", help="Colour of the last chapter (six-digit hex)")
    parser.add_argument("--example", action="store_true", help="Copy the complete orbital-mechanics example as the course")
    parser.add_argument("--update", action="store_true", help="Replace website/ and tools/ in an existing site; course/ is not touched")
    parser.add_argument("--force", action="store_true", help="Write into a folder that is not empty")
    args = parser.parse_args()
    target = args.target.resolve()

    if args.update:
        if not (target / "course" / "data.js").exists():
            sys.exit(f"{target} is not a course site (no course/data.js).")
        for name in SHARED:
            if (target / name).exists():
                keep = target / name / "node_modules"
                parked = target / f".{name}-node_modules"
                if keep.exists():
                    keep.rename(parked)
                shutil.rmtree(target / name)
                shutil.copytree(TEMPLATE / name, target / name, ignore=SKIP)
                if parked.exists():
                    parked.rename(keep)
            else:
                shutil.copytree(TEMPLATE / name, target / name, ignore=SKIP)
        print(f"updated {', '.join(SHARED)} in {target}; course/ was not touched. Run: npm ci --prefix website && python tools/build_site.py")
        return

    if target.exists() and any(target.iterdir()) and not args.force:
        sys.exit(f"{target} is not empty. Pass --force to write into it, or --update to refresh the shared files.")
    if not args.example and not args.title:
        sys.exit("--title is required (or pass --example).")
    for pattern in (args.color_from, args.color_to):
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", pattern):
            sys.exit(f"{pattern} is not a six-digit hex colour.")
    shutil.copytree(TEMPLATE, target, ignore=SKIP, dirs_exist_ok=True)
    course = target / "course"
    if course.exists():
        sys.exit(f"{course} already exists; nothing was overwritten there.")
    if args.example:
        shutil.copytree(EXAMPLE, course)
    else:
        starter_course(course, args)
    print(f"created {target}\nnext:\n  cd {target}\n  npm ci --prefix website\n  python tools/build_site.py\n  node tools/preview_check.mjs")


if __name__ == "__main__":
    main()
