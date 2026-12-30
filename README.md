<div align="center">

<a href="https://iconishidd.vercel.app"><img src="assets/icon.svg" width="72" height="72" alt=""></a>

# iconishidd

**264 free icons that move and make a sound.**<br>
Press the bell. It rings.

[**Open the website**](https://iconishidd.vercel.app) &nbsp;·&nbsp; [All icons](https://iconishidd.vercel.app/#icons) &nbsp;·&nbsp; [Ask for an icon](https://iconishidd.vercel.app/#contribute) &nbsp;·&nbsp; [Sponsor](https://github.com/sponsors/Ishidd)

<p>
<a href="https://iconishidd.vercel.app">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/beat-dark.svg">
  <img src="assets/readme/beat-light.svg" width="100%" alt="A board of icons. A needle runs over it, and each icon moves at the moment when the needle reaches it.">
</picture>
</a>
</p>

<sub>Every icon touches something at a known moment, so the icons can keep a beat. On the website you can build your own and hear it.</sub>

</div>

## What it is

Most animated icons wiggle. These do their job, once:
the camera pushes out a photo, the gift opens, the hammer hits a nail.

- **One press, one small event.** It takes about a second and ends where it began.
- **The sound belongs to the touch.** It is mixed from real recordings and lands at the moment when something hits.
- **No two sound the same.** Each icon has a rhythm of its own.
- **Quiet in your app.** No sound until you turn it on, nothing on hover, and only a short fade for people who prefer less motion.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/press-dark.png">
  <img src="assets/readme/press-light.png" width="100%" alt="Nine moments of a hammer that hits a nail, above the wave of its sound. The loudest point of the wave is at the touch.">
</picture>

## One drawing, three styles

All three share one motion and one sound.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/styles-dark.svg">
  <img src="assets/readme/styles-light.svg" width="100%" alt="Camera, gift, rocket and umbrella in outline, solid and tonal.">
</picture>

## 45 icons remember

One press there, the next press back. Each way has its own motion and its own sound.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/states-dark.svg">
  <img src="assets/readme/states-light.svg" width="100%" alt="Lamp, lock, Wi-Fi, play, heart, bell, theme and volume change between two states.">
</picture>

## The website

**Look around.** All 264 icons lie around you as one soft surface.
Drag to turn, point at an icon to see it move, press it to hear it.

<p>
<a href="https://iconishidd.vercel.app/#world">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/around-dark.png">
  <img src="assets/readme/around-light.png" width="100%" alt="Icons in soft cells of many colors fill the picture edge to edge. In the middle is a round shape with the words Look around and a dot for each group.">
</picture>
</a>
</p>

**Or search.** The library has 11 groups.
Press an icon, drag through its motion, and take the drawing as an SVG.

<p>
<a href="https://iconishidd.vercel.app/#icons">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/icons-dark.png">
  <img src="assets/readme/icons-light.png" width="100%" alt="The icons page of the website: groups of icons in different colors, and a large camera with its sound wave.">
</picture>
</a>
</p>

## Use it

```sh
npm install iconishidd
```

```jsx
import { BellIcon, sound } from 'iconishidd/react'

sound.on() // sound is off until you turn it on

<button><BellIcon variant="solid" size={24} /> Notifications</button>
```

The [readme of the package](packages/npm/README.md) shows React Native, Vue, plain JavaScript and icons with two states.

| | Today | Planned |
|---|---|---|
| Motion and sound | [React, React Native, Vue, plain JavaScript](https://www.npmjs.com/package/iconishidd) | Flutter, Jetpack Compose |
| Drawings as SVG, three styles | [on the website](https://iconishidd.vercel.app/#icons) | |

There is no package for the planned ones yet. If you find one named iconishidd, it is not ours.

## Take part

- **Ask.** [Type the name of an icon](https://iconishidd.vercel.app/#contribute). If it is missing, open a request, and others vote for it.
- **Build.** You send the drawing and its motion, we add the sound. The [guide](CONTRIBUTING.md) shows how.
- **Sponsor.** The icons stay free. A [donation](https://github.com/sponsors/Ishidd) helps to make more of them.

<details>
<summary>Run it on your computer</summary>

<br>

You need Node 22 or newer.

```sh
npm ci
npm run build
```

Then open `lab/index.html`.
This build is silent, because the recordings are not part of this repository.

</details>

## Credit and licenses

If you use the icons, show this line once, for example on your about page:

> Icons by [iconishidd](https://iconishidd.vercel.app), based on [Solar](https://github.com/480-Design/Solar-Icon-Set) by 480 Design, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The code is [MIT](LICENSE). The icons are [CC BY 4.0](LICENSE-ICONS), also for products that you sell.
The sounds are mixed from CC0 recordings. Notices of others are in [LICENSE-THIRD-PARTY](LICENSE-THIRD-PARTY).

Made by [Ishidd](https://github.com/Ishidd), who approved every motion and every sound, with [Claude](https://claude.com/claude-code) by Anthropic, who built the motions, the sound mix and the website.
