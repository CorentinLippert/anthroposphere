# Anthroposphere: first fire

A browser prototype of Anthroposphere. You guide a band of prehistoric hunter-gatherers in a living valley where water, carbon and nitrogen are conserved.

Play: open `index.html` in a browser. No build step and no dependencies are needed.

Source is in `src/`. After editing, run `python3 src/build.py` to rebuild `index.html`.

The tech catalogue lives in `data/techs.json`: every technology of prehistory, the needs that make people wonder toward it, and the pillar it builds. `build.py` bundles it into `index.html`; the Godot version is meant to read the same file.
