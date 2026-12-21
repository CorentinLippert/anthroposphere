# Anthroposphere: first fire

A browser prototype of Anthroposphere. You guide a band of prehistoric hunter-gatherers in a living valley where water, carbon and nitrogen are conserved.

Play: open `index.html` in a browser. No build step and no dependencies are needed.

Source is in `src/`. After editing, run `python3 src/build.py` to rebuild `index.html`.

The tech catalogue lives in `data/techs.json`: every technology of prehistory, the needs that make people wonder toward it, and the pillar it builds. `build.py` bundles it into `index.html`; the Godot version is meant to read the same file.

## Languages

The game runs in English, French and Dutch. The language follows the browser, and a picker sits on the title screen and in the top bar (the choice is kept in localStorage `anthro.lang`).
`src/i18n.js` translates the text the game writes into the page and onto canvases, using the dictionaries in `data/i18n/fr.json` and `data/i18n/nl.json` (keyed by the English text, `{}` marks a number or name that is filled in). Game code stays in English. New text shows in English until it is added to the dictionaries; to list what is missing:

    npm i --no-save acorn acorn-walk && node tools/i18n/extract.js . fr

## Methods in a file

On the bench, one button saves methods to a `.json` file and another brings them into a different game (`src/techfile.js`). A file holds only the drawing of each method. In the new game nobody knows it: the band gathers the materials, someone does it for real, and the council decides as usual. Everything read from a file is checked field by field.
