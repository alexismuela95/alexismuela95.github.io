"""Prepare the images of the home page and the places of its 26,500 points.

  python scripts/update.py <folder of the repositories> <folder of the photos> <PDF of the article>
"""
import base64
import json
import sys
from pathlib import Path

import fitz
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
REPOS, PHOTOS, ARTICLE = (Path(a).resolve() for a in sys.argv[1:4])
TOTAL = 26500
BACKGROUND = (27, 27, 27)


def place(scene):
    """A scene in progress keeps its files in drafts/, which is not public."""
    return ROOT if (ROOT / "scenes" / f"{scene}.html").exists() else ROOT / "drafts"


def save(image, name, width, folder=ROOT / "images"):
    image = image.convert("RGB")
    image.resize((width, round(image.height * width / image.width)), Image.LANCZOS).save(folder / f"{name}.webp", quality=86, method=6)


def sample(image, power, rng):
    """Points of an image: more of them where it differs more from the background."""
    small = image.convert("RGB")
    small.thumbnail((900, 900), Image.LANCZOS)
    pixels = np.asarray(small).astype(float)
    weight = np.abs(pixels - BACKGROUND).max(2)
    weight = np.where(weight < 9, 0, weight) ** power
    chosen = rng.choice(weight.size, TOTAL, replace=False, p=(weight / weight.sum()).ravel())
    row, column = np.divmod(chosen, small.width)
    table = small.quantize(64)
    colours = np.array(table.getpalette()[:192]).reshape(-1, 3)
    place = np.column_stack([(column + rng.random(TOTAL)) / small.width, (row + rng.random(TOTAL)) / small.height])
    data = (place * 65535).astype("<u2").tobytes() + np.asarray(table)[row, column].astype("u1").tobytes()
    return {"palette": colours.tolist(), "data": base64.b64encode(data).decode()}


def months():
    """Figure 4 of the article: tests of each month, by level of the dam. The bars are vectors, so their height gives the number."""
    bars = {}
    for drawing in fitz.open(ARTICLE)[5].get_drawings():
        for item in drawing["items"]:
            if drawing.get("fill") and item[0] == "re" and 2 < item[1].width < 8 and item[1].y0 > 440 and item[1].x0 > 180:
                bars.setdefault(round(item[1].x0), []).append((-item[1].y1, item[1].height, tuple(round(v * 255) for v in drawing["fill"])))
    columns = [sorted(bars[x]) for x in sorted(bars)]
    scale = 1503 / max(sum(b[1] for b in column) for column in columns)  # the label of March 2024
    levels = sorted({b[2] for column in columns for b in column}, reverse=True)
    counts = [[[round(b[1] * scale), levels.index(b[2])] for b in column] for column in columns]
    print("months", len(counts), "levels", len(levels), "tests", sum(b[0] for c in counts for b in c), "(the article: 44, 7 and 26,568)")
    return counts


def letters():
    rows = np.genfromtxt(REPOS / "letters-in-the-air" / "data" / "recordings.csv", delimiter=",", skip_header=1)[:, 1:]
    found = []
    for n, movement in enumerate(rows):
        path = np.cumsum(np.vstack([np.zeros(6), movement.reshape(20, 6)])[:, [5, 4]], axis=0)
        path = (path - (path.max(0) + path.min(0)) / 2) / np.ptp(path, axis=0).max() * 38
        found.append((path * [1, -1] + [25 + n % 20 * 50, 30 + n // 20 * 80]).round(1).tolist())
    return found


def main():
    rng = np.random.default_rng(TOTAL)
    quito = Image.open(REPOS / "quito-metro-map" / "images" / "quito-metro-map.png")
    interlagos = Image.open(REPOS / "interlagos-dashboard" / "images" / "interlagos-dashboard.png")
    save(quito, "quito", 2000)
    save(interlagos, "interlagos", 2600)
    page = Image.open(PHOTOS / "articulo_aci_4049_pagina1.png").convert("RGB")
    ImageDraw.Draw(page).rectangle((215, 397, 800, 417), fill="white")  # contact line
    save(page, "article", 760)
    day = Image.open(PHOTOS / "tableau_quito_subway_viz_of_the_day.png").convert("RGB")
    save(day.crop((0, 90, 591, 700)), "viz-of-the-day", 591)
    (ROOT / "drafts" / "images").mkdir(parents=True, exist_ok=True)
    cover = fitz.open(REPOS / "engineering-stories-with-data" / "engineering-stories-with-data.pdf")[0].get_pixmap(dpi=130)
    save(Image.frombytes("RGB", (cover.width, cover.height), cover.samples), "book", 800, place("book") / "images")
    data = {"months": months(), "quito": sample(quito, 1.15, rng), "interlagos": sample(interlagos, .9, rng)}
    (ROOT / "drawings.js").write_text("const DRAWINGS = " + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
    if place("next") == ROOT:
        with (ROOT / "drawings.js").open("a", encoding="utf-8", newline="\n") as file:
            file.write("DRAWINGS.letters = " + json.dumps(letters(), separators=(",", ":")) + ";\n")
    else:
        (ROOT / "drafts" / "drawings.js").write_text("DRAWINGS.letters = " + json.dumps(letters(), separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
