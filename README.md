# alexismuela.com

Personal site of [Alexis Muela](https://alexismuela.com): selected work.

The home page draws 26,500 points with WebGL, one for each test of a dam. `points.js` gives them a place in each scene, and the scroll moves them. When they arrive, the original image appears in the same place. Without WebGL, the page shows the text and the images.

Each scene is a file in `scenes/`. `python scripts/build.py` joins them in `en/index.html` and, with the Spanish texts of `scenes/es.json`, in `index.html`.

The site is static. The file `drawings.js` and the images are generated from the repositories of the projects, with:

```bash
python scripts/update.py <repositories> <photos> <article.pdf>
```

Font: [Outfit](https://github.com/google/fonts/tree/main/ofl/outfit), under the [SIL Open Font License](fonts/OFL.txt). Monthly tests: figure 4 of the [article](https://doi.org/10.18272/aci.4049), CC BY-NC 4.0. Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
