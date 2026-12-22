"""Join the scenes of the home page.

  python scripts/build.py            the public pages: index.html (Spanish) and en/index.html
  python scripts/build.py --drafts   also the scenes in progress: preview.html (not in Git)

To publish a scene in progress: move its file from drafts/ to scenes/, its image from drafts/images/
to images/, and run this program and update.py.

The texts are written in English in the scenes. Their Spanish version is in scenes/es.json, and the
program stops if a text has no translation.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ORDER = ["start", "article", "bridge", "quito", "interlagos", "next", "book", "path"]


def spanish(page):
    words, missing = json.loads((ROOT / "scenes" / "es.json").read_text(encoding="utf-8")), []

    def change(match):
        text = match[2].strip()
        if not text or re.fullmatch(r"\d{4}|Alexis Muela|alexis|muela|EN|ES|#1B1B1B|https://\S+", text):
            return match[0]
        if text not in words:
            missing.append(text)
        return match[1] + match[2].replace(text, words.get(text, text)) + match[3]

    head = page.index("<title>")
    body = re.sub(r"(>)([^<>]+)(<)", change, page[head:])
    body = re.sub(r'((?:alt|aria-label|name="description" content|property="og:description" content)=")([^"]+)(")', change, body.replace('aria-label="Ver en español"', "LANGUAGE"))
    if missing:
        sys.exit("Without translation:\n" + "\n".join(missing))
    page = page[:head].replace('lang="en"', 'lang="es"') + body
    page = page.replace('href="../" lang="es" hreflang="es" LANGUAGE><b>EN</b><span>ES</span>', 'href="en/" lang="en" hreflang="en" aria-label="View in English"><span>EN</span><b>ES</b>')
    return page.replace('<link rel="canonical" href="https://alexismuela.com/en/">', '<link rel="canonical" href="https://alexismuela.com/">')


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
    target.write_text(spanish(page), encoding="utf-8", newline="\n")
    (ROOT / "en").mkdir(exist_ok=True)
    page = re.sub(r'(src|href)="(images/|drafts/|fonts/|style|points|drawings)', r'\1="../\2', page)
    (ROOT / "en" / target.name).write_text(page, encoding="utf-8", newline="\n")
    print(target.name, len(scenes), "scenes, in Spanish and English")


if __name__ == "__main__":
    main()
