# Contribute to iconishidd

There are two ways: ask for an icon, or build one.

## Ask for an icon

1. Look at the open requests. If your icon is there, vote for it with a thumbs up on the first comment.
2. If not, open a new request with the form "Ask for an icon". One icon per request.

Icons with many votes come first.

## Build an icon

You send the drawing and the motion.
We add the sound, because the recordings are not part of this repository.

Before you start, open a request or answer one, so that nobody builds the same icon twice.
Say in one sentence what happens, for example: "The anchor drops, the rope goes tight, and it swings to rest."

### What an icon needs

- One event, not a chain. The object does its real job once.
- At least two parts that move on their own.
- 800 to 1,200 ms in total, with the first touch within 400 ms.
- It starts and ends in the drawing at rest.
- No part goes more than 5 units outside the frame of 24 units.
- It works in outline, solid and tonal.
- The drawing comes from [Solar](https://github.com/480-Design/Solar-Icon-Set), so that all icons look like one family.

More about motions is in [docs/motion-patterns.md](docs/motion-patterns.md).

### Set up

You need Node 22 or newer, and Chrome for the pictures and checks.

```sh
npm ci
npm run build
```

Then open `lab/index.html`.
Without our recordings the build is silent. That is fine, everything else works.

### Steps

The example is `anchor`. Use the name of your icon instead.

1. Look at the drawing: `node lab/tools/shapes.mjs anchor`.
2. `lab/build.mjs`: add the drawing to `parts`, cut into parts that can move. If the name in Solar is different, add it to `names`.
3. `lab/motions.js`: add the motion. `hits` holds the moments when something touches, and how hard. Copy the icon that is closest to yours and change it.
4. `lab/page.js`: add the title and one sentence to `about`.
5. `site/catalog.mjs`: add the name to one group.
6. `lab/recipes.js` and `lab/clips.json`: copy the entry of any icon under the name of yours. We replace both when we add the sound.
7. Build, then look at it in all three styles:

```sh
npm run build
npm run film -- outline anchor
npm run film -- solid anchor
npm run film -- tonal anchor
```

The pictures are in `lab/.cache/`.

8. Run the checks:

```sh
npm test
node lab/tools/rest.mjs anchor
npm run check -- anchor
```

9. Open a pull request with the three pictures.

### Licenses

- With a pull request you agree that your code is under MIT and your icon is under CC BY 4.0, like the rest.
- Only send drawings that you made yourself or that come from Solar.
- Please do not send recordings.
