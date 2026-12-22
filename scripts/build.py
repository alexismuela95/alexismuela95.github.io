"""Join the scenes of the home page.

  python scripts/build.py            the public page: index.html
  python scripts/build.py --drafts   also the scenes in progress: preview.html (not in Git)

To publish a scene in progress: move its file from drafts/ to scenes/, its image from drafts/images/
to images/, and run this program and update.py.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ORDER = ["start", "article", "bridge", "quito", "interlagos", "next", "book", "path"]


def main():
    drafts = "--drafts" in sys.argv
    scenes = []
    for name in ORDER:
        public, draft = ROOT / "scenes" / f"{name}.html", ROOT / "drafts" / f"{name}.html"
        if public.exists():
            scenes.append(public.read_text(encoding="utf-8"))
        elif drafts and draft.exists():
            scenes.append(draft.read_text(encoding="utf-8").replace('src="images/', 'src="drafts/images/'))
    page = (ROOT / "scenes" / "layout.html").read_text(encoding="utf-8").replace("<!-- scenes -->", "\n".join(scenes))
    if drafts:
        page = page.replace('<script src="points.js">', '<script src="drafts/drawings.js"></script>\n<script src="points.js">')
    target = ROOT / ("preview.html" if drafts else "index.html")
    target.write_text(page, encoding="utf-8", newline="\n")
    print(target.name, len(scenes), "scenes")


if __name__ == "__main__":
    main()
