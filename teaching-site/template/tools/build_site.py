"""Assemble the deployment in docs/: check the course, build the pages, copy the course files, build notebooks.

    python tools/build_site.py [--course course] [--out docs] [--skip-notebooks]

Needs Node (npm ci --prefix website once). Needs JupyterLite only when the course turns notebooks on.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description="Assemble the static site.")
    parser.add_argument("--course", type=Path, default=ROOT / "course", help="Folder with data.js, theme.css, lessons/, logos/")
    parser.add_argument("--out", type=Path, default=ROOT / "docs", help="Deployment folder; it is deleted and rebuilt")
    parser.add_argument("--skip-notebooks", action="store_true", help="Do not build JupyterLite even if the course uses notebooks")
    args = parser.parse_args()
    course, out, website = args.course.resolve(), args.out.resolve(), ROOT / "website"

    node, npm = shutil.which("node"), shutil.which("npm")
    if node is None or npm is None:
        sys.exit("Node and npm are required to build the site.")
    if not (website / "node_modules").exists():
        sys.exit("Install the website dependencies first: npm ci --prefix website")
    if out == course or course.is_relative_to(out) or out == ROOT:
        sys.exit(f"Refusing to delete {out}: it holds the sources.")

    check = [node, str(ROOT / "tools/check_course.mjs"), "--course", str(course)]
    if subprocess.run(check).returncode:
        sys.exit("The course has errors; nothing was built.")
    summary = json.loads(subprocess.check_output(check + ["--json"], text=True))

    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    try:
        version = subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, text=True, stderr=subprocess.DEVNULL).strip()
    except (subprocess.CalledProcessError, FileNotFoundError):
        version = format(int(time.time()), "x")
    env = {**os.environ, "COURSE_DIR": str(course), "SITE_OUT": str(out), "VITE_BUILD_VERSION": version}
    subprocess.run([npm, "run", "build"], cwd=website, check=True, env=env)
    (out / ".nojekyll").touch()  # GitHub Pages: serve the files as they are

    if summary["features"]["notebooks"] and not args.skip_notebooks:
        jupyter = shutil.which("jupyter")
        if jupyter is None:
            sys.exit("This course uses notebooks: python -m pip install -r course/jupyter/requirements.txt  (or pass --skip-notebooks)")
        (ROOT / ".jupyterlite.doit.db").unlink(missing_ok=True)
        subprocess.run(
            [jupyter, "lite", "build", "--lite-dir", str(course / "jupyter"), "--contents", str(course / "notebooks"),
             "--output-dir", str(out / "jupyter"), "--apps", "lab"],
            cwd=ROOT, check=True,
        )

    site_check = check + ["--site", str(out)]
    if summary["features"]["notebooks"] and args.skip_notebooks:
        print("notebooks skipped: the Notebooks links will not work in this build")
    elif subprocess.run(site_check, stdout=subprocess.DEVNULL).returncode:
        subprocess.run(site_check)
        sys.exit("The built site is incomplete.")
    files = sum(1 for path in out.rglob("*") if path.is_file())
    print(f"{out.name}: assembled {files} deployment files for “{summary['title']}”")


if __name__ == "__main__":
    main()
