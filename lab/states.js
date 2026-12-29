import { f, FALL, flash, OUT, pop, puff, settle, wave } from './motions.js'

// Icons with two states. A click goes from the first state to the second and stays there, the next click goes back.
// Each entry is [there, back]. The drawing at rest is the first state, the last frame of `there` is the second one,
// and `back` starts where `there` ended. Both list the same parts.

const still = (total, pose) => [f(0, pose), f(total, pose)]
const nudge = (at, total, key, size) => [f(0), f(at, {}, OUT), f(at + 55, { [key]: size }), f(at + 160, { [key]: -size / 3 }), f(at + 280), f(total)]
// Parts that are gone in one of the states. They change over at once, while something else hides it.
const fade = (from, to, start, end, total) => [f(0, { o: from }), f(start, { o: from }), f(end, { o: to }), f(total, { o: to })]
// The line that crosses something out is drawn from its top left end, and leaves in the same direction.
const strike = (from, to, total) => [f(0, { o: 0, d: 1.05 }, 'step-end'), f(from, { o: 1, d: 1.05 }, FALL), f(to, { o: 1, d: 0 }), f(total, { o: 1, d: 0 })]
const unstrike = (from, to, total) => [f(0, { o: 1, d: 0 }), f(from, { o: 1, d: 0 }, FALL), f(to, { o: 1, d: -1.05 }, 'step-end'), f(to + 5, { o: 0, d: -1.05 }), f(total, { o: 0, d: -1.05 })]
const float = (at, total) => [f(0, { o: 0, s: 0.3 }, 'step-end'), f(at, { o: 1, s: 0.3 }, OUT), f(at + 150, { o: 1, x: 0.6, y: -1 }), f(at + 420, { o: 0, x: 1.2, y: -3, s: 1.15 }), f(total, { o: 0 })]

// Two quick waves, for something that is heard twice.
const call = side => [f(0, { o: 0 }, 'step-end'), ...[260, 430].flatMap(at => [f(at, { o: 1, x: -1.5 * side, s: 0.7 }, OUT), f(at + 90, { o: 1 }), f(at + 165, { o: 0, x: side }, 'step-end')]), f(950, { o: 0 })]

export const states = {
  // Off, on.
  toggleState: [
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.5 }, { t: 230, v: 1 }],
      pan: ['knob', 'x', 0.05],
      tracks: {
        knob: [f(0), f(80, { x: -0.5, sx: 0.88 }, FALL), f(165, { x: 4.4, sx: 1.35, sy: 0.9 }, 'linear'), f(230, { x: 8 }, OUT), f(285, { x: 8.4, sx: 0.86 }), f(390, { x: 7.8, sx: 1.04 }), f(500, { x: 8 }), f(850, { x: 8 })],
        switch: nudge(230, 850, 'x', 1.4),
        fxOn: flash(230, 850, 0.82),
      },
    }),
    () => ({
      total: 800,
      hits: [{ t: 80, v: 0.5 }, { t: 230, v: 1 }],
      pan: ['knob', 'x', 0.05],
      tracks: {
        knob: [f(0, { x: 8 }), f(80, { x: 8.5, sx: 0.88 }, FALL), f(165, { x: 3.6, sx: 1.35, sy: 0.9 }, 'linear'), f(230, {}, OUT), f(285, { x: -0.4, sx: 0.86 }), f(390, { x: 0.2, sx: 1.04 }), f(500), f(800)],
        switch: nudge(230, 800, 'x', -1.4),
        fxOn: still(800, { o: 0 }),
      },
    }),
  ],
  // Locked, open. The shackle turns around its left leg.
  lockState: [
    () => ({
      total: 950,
      hits: [{ t: 80, v: 0.5 }, { t: 190, v: 1 }],
      pan: ['shackle', 'r', 0.01],
      tracks: {
        all: [f(0), f(80, { r: 2.5 }), f(150, { sy: 0.94 }), f(190, { sy: 0.94 }, OUT), f(280, { y: -1.4, sy: 1.02 }), f(390, {}, OUT), f(450, { sy: 0.97 }), f(560), f(950)],
        shackle: [f(0), f(150, { sy: 0.95 }), f(190, { sy: 0.95 }, OUT), f(290, { r: -34 }), f(410, { r: -13 }), f(520, { r: -21 }), f(630, { r: -17 }), f(740, { r: -18 }), f(950, { r: -18 })],
        fxOpen: flash(200, 950, 0.5),
        fxClick: still(950, { o: 0 }),
      },
    }),
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.4 }, { t: 240, v: 1 }],
      pan: ['shackle', 'r', 0.01],
      tracks: {
        all: [f(0), f(240, {}, OUT), f(295, { y: 0.9, sy: 0.96 }), ...settle(295, 880, 'r', [2.6, -1.5, 0.7]), f(900)],
        shackle: [f(0, { r: -18 }), f(130, { r: -30 }, FALL), f(240, {}, OUT), f(290, { sy: 0.94 }), f(390, { sy: 1.02 }), f(500), f(900)],
        fxOpen: still(900, { o: 0 }),
        fxClick: flash(240, 900, 0.8),
      },
    }),
  ],
  // Open, shut.
  eyeState: [
    () => ({
      total: 850,
      hits: [{ t: 70, v: 0.45 }, { t: 200, v: 1 }],
      tracks: {
        eye: [f(0, { o: 1 }), f(80, { o: 1, sy: 1.12 }, FALL), f(200, { o: 1, sy: 0.08 }, 'step-end'), f(205, { o: 0, sy: 0.08 }), f(850, { o: 0, sy: 0.08 })],
        pupil: still(850),
        fxLid: [f(0, { o: 0, sy: 0.2 }, 'step-end'), f(200, { o: 1, sy: 0.2 }, OUT), f(270, { o: 1, y: 0.8, sy: 1.2 }), f(380, { o: 1, y: -0.2, sy: 0.92 }), f(490, { o: 1 }), f(850, { o: 1 })],
      },
    }),
    () => ({
      total: 1000,
      hits: [{ t: 80, v: 0.4 }, { t: 200, v: 1 }],
      pan: ['pupil', 'x', 0.1],
      tracks: {
        eye: [f(0, { o: 0, sy: 0.08 }, 'step-end'), f(200, { o: 1, sy: 0.08 }, OUT), f(290, { o: 1, sy: 1.14 }), f(390, { o: 1, sy: 0.95 }), f(480, { o: 1 }), f(1000, { o: 1 })],
        pupil: [f(0), f(420), f(500, { x: -2.8 }), f(610, { x: -2.8 }), f(700, { x: 2.8 }), f(810, { x: 2.8 }), f(910), f(1000)],
        fxLid: [f(0, { o: 1 }), f(90, { o: 1, y: 0.6, sy: 1.15 }, FALL), f(200, { o: 1, sy: 0.2 }, 'step-end'), f(205, { o: 0, sy: 0.2 }), f(1000, { o: 0, sy: 0.2 })],
      },
    }),
  ],
  // Loud, silent. The speaker swallows its waves.
  volumeState: [
    () => {
      const gulp = at => [f(0, { o: 1 }), f(80, { o: 1, x: 0.9 }, FALL), f(at, { o: 1, x: -4.5, s: 0.35 }, 'step-end'), f(at + 5, { o: 0, x: -4.5, s: 0.35 }), f(900, { o: 0, x: -4.5, s: 0.35 })]
      return {
        total: 900,
        hits: [{ t: 210, v: 1 }, { t: 400, v: 0.6 }, { t: 500, v: 0.7 }],
        tracks: {
          speaker: [f(0), f(90, { sx: 0.95 }), f(150, { s: 0.94 }, OUT), f(230, { s: 1.12 }), f(340, { s: 0.96 }), f(440, { s: 1.01 }), f(560), f(900)],
          near: gulp(150), far: gulp(210),
          fxCross0: strike(320, 400, 900), fxCross1: strike(420, 500, 900),
        },
      }
    },
    () => {
      const out = at => [f(0, { o: 0, x: -4.5, s: 0.35 }, 'step-end'), f(at, { o: 1, x: -4.5, s: 0.35 }, OUT), f(at + 100, { o: 1, x: 1, s: 1.06 }), f(at + 200, { o: 1, x: -0.3 }), f(at + 300, { o: 1 }), f(950, { o: 1 })]
      return {
        total: 950,
        hits: [{ t: 90, v: 0.45 }, { t: 220, v: 0.7 }, { t: 350, v: 1 }],
        tracks: {
          speaker: [f(0), f(160, { s: 0.92 }, OUT), f(220, { s: 1.05 }), f(290, { s: 0.93 }, OUT), f(350, { s: 1.11 }), f(470, { s: 0.98 }), f(600), f(950)],
          near: out(200), far: out(330),
          fxCross0: unstrike(20, 100, 950), fxCross1: unstrike(70, 150, 950),
        },
      }
    },
  ],
  // The button shows what a click does: play, pause.
  playState: [
    () => {
      const bar = at => [f(0), f(at, {}, OUT), f(at + 80, { sy: 0.8 }), f(at + 180, { sy: 1.06 }), f(at + 290), f(850)]
      return {
        total: 850,
        hits: [{ t: 100, v: 1 }, { t: 330, v: 0.6 }],
        tracks: {
          play: [f(0, { o: 1 }), f(100, { o: 1, s: 0.82 }, OUT), f(150, { o: 1, s: 0.92 }, FALL), f(230, { o: 1, sx: 0, sy: 0.92 }, 'step-end'), f(235, { o: 0, sx: 0, sy: 0.92 }), f(850, { o: 0, sx: 0, sy: 0.92 })],
          fxPause: [f(0, { o: 0, sx: 0, sy: 0.92 }, 'step-end'), f(230, { o: 1, sx: 0, sy: 0.92 }, OUT), f(330, { o: 1, sx: 1.1, sy: 1.03 }), f(420, { o: 1, s: 0.98 }), f(500, { o: 1 }), f(850, { o: 1 })],
          bar0: bar(330), bar1: bar(400),
          fxRush: still(850, { o: 0 }),
        },
      }
    },
    () => ({
      total: 850,
      hits: [{ t: 100, v: 0.7 }, { t: 320, v: 1 }],
      pan: ['play', 'x', 0.1],
      tracks: {
        play: [f(0, { o: 0, sx: 0, sy: 0.92 }, 'step-end'), f(230, { o: 1, sx: 0, sy: 0.92 }, OUT), f(320, { o: 1, x: 2.6, sx: 1.08 }), f(440, { o: 1, x: 2 }), f(560, { o: 1, x: -0.6 }), f(660, { o: 1 }), f(850, { o: 1 })],
        fxPause: [f(0, { o: 1 }), f(100, { o: 1, s: 0.84 }, OUT), f(150, { o: 1, s: 0.92 }, FALL), f(230, { o: 1, sx: 0, sy: 0.92 }, 'step-end'), f(235, { o: 0, sx: 0, sy: 0.92 }), f(850, { o: 0, sx: 0, sy: 0.92 })],
        bar0: still(850), bar1: still(850),
        fxRush: [f(0, { o: 0, x: 3, sx: 0.2 }, 'step-end'), f(300, { o: 1, x: 3, sx: 0.2 }, OUT), f(400, { o: 1 }), f(560, { o: 0, x: -1.5, sx: 0.4 }), f(850, { o: 0 })],
      },
    }),
  ],
  // Rings, silent. The line stops the bell in the middle of a swing, and it falls asleep.
  bellState: [
    () => ({
      total: 1050,
      hits: [{ t: 110, v: 0.45 }, { t: 250, v: 1 }],
      pan: ['body', 'r', -0.03],
      tracks: {
        body: [f(0), f(110, { r: -8 }, FALL), f(250, { r: 9 }, OUT), f(330, { r: -3 }), f(420, { r: 1.2 }), f(510), f(1050)],
        clapper: [f(0), f(130, { r: -12 }), f(270, { r: 15 }), f(370, { r: -6 }), f(470, { r: 2 }), f(570), f(1050)],
        fxSlash: strike(140, 250, 1050),
        fxZ0: float(430, 1050), fxZ1: float(580, 1050),
        fxLeft: still(1050, { o: 0 }), fxRight: still(1050, { o: 0 }),
      },
    }),
    () => ({
      total: 1100,
      hits: [{ t: 260, v: 1 }, { t: 400, v: 0.7 }, { t: 550, v: 0.5 }],
      pan: ['body', 'r', -0.03],
      tracks: {
        body: [f(0), f(130, { r: -6 }), ...settle(130, 1110, 'r', [13, -10, 7, -4.5, 2.4, -1]), f(1100)],
        clapper: [f(0), f(150, { r: -10 }), ...settle(150, 1130, 'r', [19, -16, 11, -7, 4, -1.5]), f(1100)],
        fxSlash: unstrike(30, 150, 1100),
        fxZ0: still(1100, { o: 0 }), fxZ1: still(1100, { o: 0 }),
        fxLeft: wave([260, 550], 1100, -1), fxRight: wave([400], 1100, 1),
      },
    }),
  ],
  // On, muted.
  micState: [
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.4 }, { t: 230, v: 1 }],
      tracks: {
        mic: [f(0), f(90, { y: -1.6, sy: 1.04 }, FALL), f(230, { y: 0.4 }, OUT), f(290, { y: 0.9, r: 5, sy: 0.93 }), f(390, { r: -3 }), f(490, { r: 1.2 }), f(590), f(850)],
        fxSlash: strike(110, 230, 850),
        fxLeft: still(850, { o: 0 }), fxRight: still(850, { o: 0 }),
      },
    }),
    () => ({
      total: 950,
      hits: [{ t: 90, v: 0.4 }, { t: 260, v: 1 }, { t: 430, v: 0.6 }],
      tracks: {
        mic: [f(0), f(150, { sy: 0.9 }, OUT), f(260, { y: -2.2, sy: 1.05 }), f(370, { sy: 0.94 }, OUT), f(430, { y: -0.9, sy: 1.03 }), f(540, { sy: 0.98 }), f(650), f(950)],
        fxSlash: unstrike(20, 130, 950),
        fxLeft: call(-1), fxRight: call(1),
      },
    }),
  ],
  // Empty, full.
  heartState: [
    () => ({
      total: 1000,
      hits: [{ t: 170, v: 1 }, { t: 430, v: 0.6 }],
      tracks: {
        heart: [f(0), f(110, { s: 0.84 }, OUT), f(200, { s: 1.16 }), f(330, { s: 0.96 }, OUT), f(430, { s: 1.07 }), f(560, { s: 0.99 }), f(680), f(1000)],
        fade: fade(1, 0, 170, 230, 1000),
        fxFill: [f(0, { o: 0, s: 0 }, 'step-end'), f(110, { o: 1, s: 0 }, OUT), f(260, { o: 1 }), f(1000, { o: 1 })],
        fxHeart0: puff(180, 1000, 1.5, -4), fxHeart1: puff(300, 1000, -1.5, -4),
        fxDrip: still(1000, { o: 0 }),
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 90, v: 0.5 }, { t: 330, v: 1 }],
      tracks: {
        heart: [f(0), f(90, { s: 1.05 }), f(330, { sx: 1.03, sy: 0.93 }, OUT), f(440, { sx: 0.98, sy: 1.03 }), f(560), f(850)],
        fade: fade(0, 1, 150, 220, 850),
        fxFill: [f(0, { o: 1 }), f(90, { o: 1, y: -0.5 }, FALL), f(330, { o: 1, y: 27 }, 'step-end'), f(335, { o: 0, y: 27 }), f(850, { o: 0, y: 27 })],
        fxHeart0: still(850, { o: 0 }), fxHeart1: still(850, { o: 0 }),
        fxDrip: [f(0, { o: 0, s: 0.4 }, 'step-end'), f(300, { o: 1, s: 0.4 }, OUT), f(380, { o: 1 }, FALL), f(520, { o: 1, y: 3.6 }), f(570, { o: 0, y: 4, sx: 1.8, sy: 0.3 }), f(850, { o: 0 })],
      },
    }),
  ],
  // Empty, saved. The color comes down like a blind and is rolled up again.
  bookmarkState: [
    () => ({
      total: 900,
      hits: [{ t: 80, v: 0.4 }, { t: 250, v: 1 }],
      tracks: {
        mark: [f(0), f(90, { y: -1.8, sy: 1.03 }, FALL), f(250, { y: 0.6 }, OUT), f(310, { y: 0.9, sy: 0.93 }), f(410, { sy: 1.04 }), f(520), f(900)],
        fade: fade(1, 0, 200, 270, 900),
        label: fade(1, 0, 195, 220, 900),
        fxFill: [f(0, { o: 0, sy: 0 }, 'step-end'), f(90, { o: 1, sy: 0 }, FALL), f(250, { o: 1 }), f(900, { o: 1 })],
        fxSpark0: pop(270, 520, 900, 25), fxSpark1: pop(350, 580, 900, -25),
      },
    }),
    () => ({
      total: 800,
      hits: [{ t: 80, v: 0.4 }, { t: 280, v: 1 }],
      tracks: {
        mark: [f(0), f(90, { y: 0.8 }, FALL), f(280, { y: -0.4 }, OUT), f(340, { y: -1.2, sy: 1.03 }), f(450, { y: 0.3, sy: 0.98 }), f(560), f(800)],
        fade: fade(0, 1, 130, 190, 800),
        label: fade(0, 1, 250, 280, 800),
        fxFill: [f(0, { o: 1 }), f(90, { o: 1, sy: 1 }, FALL), f(280, { o: 1, sy: 0 }, 'step-end'), f(285, { o: 0, sy: 0 }), f(800, { o: 0, sy: 0 })],
        fxSpark0: still(800, { o: 0 }), fxSpark1: still(800, { o: 0 }),
      },
    }),
  ],
  // Empty, ticked.
  checkState: [
    () => ({
      total: 950,
      hits: [{ t: 90, v: 0.5 }, { t: 220, v: 0.5 }, { t: 390, v: 1 }],
      tracks: {
        box: [f(0), f(90, { s: 0.9 }, OUT), f(180, { s: 1.03 }), f(300, { s: 0.98 }), f(390, { s: 0.97 }, OUT), f(460, { s: 1.07 }), f(570, { s: 0.99 }), f(680), f(950)],
        fade: fade(1, 0, 170, 240, 950),
        fxFill: [f(0, { o: 0, s: 0 }, 'step-end'), f(90, { o: 1, s: 0 }, OUT), f(230, { o: 1 }), f(950, { o: 1 })],
        fxTick: [f(0, { o: 0, d: 1.05 }, 'step-end'), f(220, { o: 1, d: 1.05 }), f(390, { o: 1, d: 0 }), f(950, { o: 1, d: 0 })],
        fxDone: flash(390, 950, 0.8),
        fxCrumb0: still(950, { o: 0 }), fxCrumb1: still(950, { o: 0 }), fxCrumb2: still(950, { o: 0 }),
      },
    }),
    () => {
      const crumb = (at, x) => [f(0, { o: 0, s: 0.4 }, 'step-end'), f(at, { o: 1, s: 0.4 }, OUT), f(at + 70, { o: 1, x: x / 2, y: -1.2 }, FALL), f(at + 230, { o: 1, x, y: 4 }), f(at + 330, { o: 0, x, y: 4, s: 0.5 }), f(850, { o: 0 })]
      return {
        total: 850,
        hits: [{ t: 80, v: 0.6 }, { t: 280, v: 1 }],
        tracks: {
          box: [f(0), f(80, { r: -2.5 }), f(150, { r: 2.5 }), f(220, { r: -1.5, s: 0.98 }), f(280, { s: 0.92 }, OUT), f(370, { s: 1.03 }), f(480), f(850)],
          fade: fade(0, 1, 170, 230, 850),
          fxFill: [f(0, { o: 1 }), f(170, { o: 1 }, FALL), f(280, { o: 1, s: 0 }, 'step-end'), f(285, { o: 0, s: 0 }), f(850, { o: 0, s: 0 })],
          fxTick: unstrike(60, 200, 850),
          fxDone: still(850, { o: 0 }),
          fxCrumb0: crumb(270, -1.4), fxCrumb1: crumb(300, 0.4), fxCrumb2: crumb(280, 1.6),
        },
      }
    },
  ],
  // Day, night. One goes down behind the horizon, the other one comes up.
  themeState: [
    () => ({
      total: 1050,
      hits: [{ t: 90, v: 0.5 }, { t: 290, v: 0.6 }, { t: 480, v: 1 }],
      tracks: {
        sun: [f(0, { o: 1 }), f(90, { o: 1, y: -1.2 }, FALL), f(290, { o: 1, y: 25 }, 'step-end'), f(295, { o: 0, y: 25 }), f(1050, { o: 0, y: 25 })],
        rays: [f(0), f(90, { s: 1.04 }), f(290, { r: 45, s: 0.6 }), f(1050, { r: 45, s: 0.6 })],
        fxMoon: [f(0, { o: 0, y: 25, r: -40 }, 'step-end'), f(245, { o: 1, y: 25, r: -40 }, OUT), f(480, { o: 1, y: -1.4, r: 8 }), f(600, { o: 1, y: 0.4, r: -3 }), f(710, { o: 1 }), f(1050, { o: 1 })],
        fxStar0: pop(480, 800, 1050, 30), fxStar1: pop(590, 860, 1050, -30),
      },
    }),
    () => ({
      total: 1050,
      hits: [{ t: 90, v: 0.5 }, { t: 290, v: 0.6 }, { t: 490, v: 1 }],
      tracks: {
        sun: [f(0, { o: 0, y: 25 }, 'step-end'), f(245, { o: 1, y: 25 }, OUT), f(470, { o: 1, y: -1 }), f(590, { o: 1, y: 0.3 }), f(700, { o: 1 }), f(1050, { o: 1 })],
        rays: [f(0, { r: 45, s: 0.6 }), f(290, { r: -90, s: 0.5 }), f(410, { r: -45, s: 0.55 }, OUT), f(520, { s: 1.12 }), f(630, { s: 0.96 }), f(740), f(1050)],
        fxMoon: [f(0, { o: 1 }), f(90, { o: 1, y: -1.2, r: -6 }, FALL), f(265, { o: 1, y: 25, r: 30 }, 'step-end'), f(270, { o: 0, y: 25, r: -40 }), f(1050, { o: 0, y: 25, r: -40 })],
        fxStar0: still(1050, { o: 0 }), fxStar1: still(1050, { o: 0 }),
      },
    }),
  ],
  // Menu, close. This is the approved menu motion, cut in two.
  menuState: [
    () => {
      const line = way => [f(0), f(110, { r: -5 * way }, FALL), f(240, { r: 45 * way }, OUT), f(300, { r: 52 * way }), f(390, { r: 42 * way }), f(480, { r: 45 * way }), f(800, { r: 45 * way })]
      return {
        total: 800,
        hits: [{ t: 100, v: 0.5 }, { t: 240, v: 1 }],
        tracks: {
          menu: [f(0), f(110, { s: 1.04 }), f(240, { s: 0.96 }, OUT), f(310, { s: 0.92 }), f(420, { s: 1.02 }), f(530), f(800)],
          top: line(1), bottom: line(-1),
          middle: [f(0), f(90, { sx: 1.08 }, FALL), f(210, { sx: 0 }), f(800, { sx: 0 })],
        },
      }
    },
    () => {
      const line = way => [f(0, { r: 45 * way }), f(80, { r: 50 * way }, FALL), f(210, {}, OUT), f(270, { r: -7 * way }), f(360, { r: 3 * way }), f(460), f(800)]
      return {
        total: 800,
        hits: [{ t: 80, v: 0.5 }, { t: 210, v: 1 }],
        tracks: {
          menu: [f(0), f(80, { s: 0.94 }), f(210, {}, OUT), f(280, { s: 1.05 }), f(380, { s: 0.99 }), f(480), f(800)],
          top: line(1), bottom: line(-1),
          middle: [f(0, { sx: 0 }), f(150, { sx: 0 }, OUT), f(260, { sx: 1.14 }), f(360, { sx: 0.96 }), f(460), f(800)],
        },
      }
    },
  ],
  // Empty, favorite. It lights up point by point, and is turned over to get empty.
  starState: [
    () => {
      const at = [90, 170, 250, 330, 430]
      const wedge = t => [f(0, { o: 0, s: 0 }, 'step-end'), f(t, { o: 1, s: 0 }, OUT), f(t + 120, { o: 1 }), f(1000, { o: 1 })]
      return {
        total: 1000,
        hits: at.map((t, i) => ({ t, v: [0.4, 0.45, 0.5, 0.55, 1][i] })),
        tracks: {
          star: [f(0), f(80, { s: 0.92 }), f(330, { s: 0.96, r: -6 }), f(430, { s: 0.96, r: -9 }, OUT), f(520, { s: 1.17, r: 6 }), f(640, { s: 0.97, r: -2 }), f(750, { s: 1.01 }), f(840), f(1000)],
          fade: fade(1, 0, 470, 560, 1000),
          ...Object.fromEntries(at.map((t, i) => [`fxWedge${i}`, wedge(t)])),
        },
      }
    },
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.4 }, { t: 270, v: 1 }],
      tracks: {
        star: [f(0), f(80, { s: 1.07 }, FALL), f(175, { sx: 0.03, sy: 1.07 }, OUT), f(270, { sx: 1.1, sy: 1 }), f(360, { sx: 0.93, y: 0.4 }), f(450, { sx: 1.03 }), f(540), f(850)],
        fade: [f(0, { o: 0 }, 'step-end'), f(175, { o: 1 }), f(850, { o: 1 })],
        ...Object.fromEntries([0, 1, 2, 3, 4].map(i => [`fxWedge${i}`, [f(0, { o: 1 }, 'step-end'), f(175, { o: 0 }), f(850, { o: 0 })]])),
      },
    }),
  ],
  // Empty, liked. The thumb is pressed down like a stamp.
  likeState: [
    () => ({
      total: 900,
      hits: [{ t: 260, v: 1 }],
      tracks: {
        hand: [f(0), f(150, { r: -15, x: 1.7, y: -0.6 }, FALL), f(260, { r: 6, y: 0.8 }, OUT), f(320, { r: 8, y: 1, sy: 0.94 }), f(440, { r: -4 }), f(550, { r: 1.5 }), f(650), f(900)],
        cuff: [f(0), f(150, { r: -8 }, FALL), f(280, { y: 0.8 }, OUT), f(340, { y: 1, sy: 0.95 }), f(460, { r: -1.5 }), f(570), f(900)],
        fade: fade(1, 0, 390, 470, 900),
        fxFill: [f(0, { o: 0, sx: 0 }, 'step-end'), f(230, { o: 1, sx: 0 }, OUT), f(430, { o: 1 }), f(900, { o: 1 })],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.4 }, { t: 230, v: 1 }],
      tracks: {
        hand: [f(0), f(80, { r: 4, y: 0.5 }, FALL), f(230, { r: -13, x: 1.5 }, OUT), f(300, { r: -15, x: 1.7 }), f(420, { r: 4 }), f(530, { r: -1.5 }), f(630), f(850)],
        cuff: [f(0), f(80, { y: 0.4 }), f(250, { r: -8 }, OUT), f(330, { r: -7 }), f(450, { r: 1.5 }), f(560), f(850)],
        fade: fade(0, 1, 80, 160, 850),
        fxFill: [f(0, { o: 1 }), f(80, { o: 1 }, FALL), f(270, { o: 1, sx: 0 }, 'step-end'), f(275, { o: 0, sx: 0 }), f(850, { o: 0, sx: 0 })],
      },
    }),
  ],
  // Copy, copied.
  copyState: [
    () => ({
      total: 900,
      hits: [{ t: 110, v: 0.4 }, { t: 340, v: 1 }],
      tracks: {
        front: [f(0), f(110, { y: -1.4, x: 0.5 }), f(170, { x: -0.3 }), f(270, { x: 0.5, r: 1 }), f(340, { r: 0.5 }, OUT), f(400, { y: 0.5, r: -3, sy: 0.96 }), f(510, { r: 1.2 }), f(610), f(900)],
        back: [f(0), f(110, { x: -0.7 }), f(340, { x: -0.5 }, OUT), f(410, { x: -1.2, r: 2 }), f(520, { r: -0.8 }), f(620), f(900)],
        fxTick: [f(0, { o: 0, d: 1.05 }, 'step-end'), f(150, { o: 1, d: 1.05 }), f(340, { o: 1, d: 0 }), f(900, { o: 1, d: 0 })],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 90, v: 0.4 }, { t: 290, v: 1 }],
      tracks: {
        // The sheet is tipped, and the tick slides off its lower edge.
        front: [f(0), f(90, { y: 0.4 }, OUT), f(190, { r: 11, y: -0.6 }), f(260, { r: 11 }, FALL), f(360, { r: -2, y: 0.3 }, OUT), f(460, { r: 1 }), f(550), f(850)],
        back: [f(0), f(190, { r: -3 }), f(290, { r: -3 }), f(400, { r: 1.5 }), f(510), f(850)],
        fxTick: [f(0, { o: 1, d: 0 }), f(110, { o: 1, d: 0 }, FALL), f(290, { o: 1, d: 0, x: 2.5, y: 14, r: 40 }, 'step-end'), f(295, { o: 0, d: 0 }), f(850, { o: 0, d: 0 })],
      },
    }),
  ],
  // Follow, following. The bars of the plus fold into a tick.
  followState: [
    () => ({
      total: 950,
      hits: [{ t: 100, v: 0.4 }, { t: 290, v: 1 }],
      tracks: {
        badge: [f(0), f(110, { s: 0.82 }), f(230, { s: 0.86 }, FALL), f(290, { s: 1 }, OUT), f(360, { s: 1.22 }), f(470, { s: 0.94 }), f(570, { s: 1.02 }), f(660), f(950)],
        upright: [f(0), f(110, { r: -14 }, FALL), f(290, { x: 0.42, y: 0.06, r: 52 }, OUT), f(380, { x: 0.42, y: 0.06, r: 40 }), f(480, { x: 0.42, y: 0.06, r: 44 }), f(950, { x: 0.42, y: 0.06, r: 44 })],
        across: [f(0), f(110, { r: -14 }, FALL), f(290, { x: -0.92, y: 0.5, r: 58, sx: 0.49, sy: 1 }, OUT), f(380, { x: -0.92, y: 0.5, r: 46, sx: 0.49, sy: 1 }), f(480, { x: -0.92, y: 0.5, r: 50, sx: 0.49, sy: 1 }), f(950, { x: -0.92, y: 0.5, r: 50, sx: 0.49, sy: 1 })],
        person: [f(0), f(290, {}, OUT), f(360, { r: -2, sy: 0.97 }), f(480, { r: 1 }), f(580), f(950)],
        head: [f(0), f(330, {}, OUT), f(420, { y: 1.3, r: 9 }), f(540, { y: -0.4, r: -2 }), f(650), f(950)],
        fxYes: flash(300, 950, 0.88),
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.4 }, { t: 240, v: 1 }],
      tracks: {
        badge: [f(0), f(80, { s: 1.08 }, FALL), f(240, { s: 0.84 }, OUT), f(330, { s: 1.08 }), f(430, { s: 0.98 }), f(520), f(850)],
        upright: [f(0, { x: 0.42, y: 0.06, r: 44 }), f(80, { x: 0.42, y: 0.06, r: 50 }, FALL), f(240, { r: -14 }, OUT), f(330, { r: 7 }), f(430, { r: -2 }), f(520), f(850)],
        across: [f(0, { x: -0.92, y: 0.5, r: 50, sx: 0.49, sy: 1 }), f(80, { x: -0.92, y: 0.5, r: 56, sx: 0.45, sy: 1 }, FALL), f(240, { r: -14 }, OUT), f(330, { r: 7 }), f(430, { r: -2 }), f(520), f(850)],
        person: [f(0), f(240, {}, OUT), f(330, { x: -0.9, r: -3 }), f(450, { r: 1 }), f(550), f(850)],
        head: [f(0), f(260, {}, OUT), f(350, { x: -0.9, r: -8 }), f(470, { r: 2 }), f(580), f(850)],
        fxYes: still(850, { o: 0 }),
      },
    }),
  ],
  // Closed, open. The arms of the outline turn, the filled triangle turns over.
  expandState: [
    () => {
      const arm = side => [f(0), f(90, { r: 9 * side }, FALL), f(220, { r: -81.2 * side }, OUT), f(280, { r: -93 * side }), f(370, { r: -75 * side }), f(460, { r: -84 * side }), f(550, { r: -81.2 * side }), f(850, { r: -81.2 * side })]
      return {
        total: 850,
        hits: [{ t: 80, v: 0.4 }, { t: 220, v: 1 }],
        tracks: {
          left: arm(1), right: arm(-1),
          flap: [f(0), f(90, { sy: 1.12 }, FALL), f(220, { sy: -1 }, OUT), f(280, { sy: -1.28 }), f(370, { sy: -0.86 }), f(460, { sy: -1.07 }), f(550, { sy: -1 }), f(850, { sy: -1 })],
          chevron: [f(0), f(90, { y: 1.4 }, FALL), f(220, { y: -0.8 }, OUT), f(290, { y: -2 }), f(400, { y: 0.8 }), f(500, { y: -0.3 }), f(590), f(850)],
        },
      }
    },
    () => {
      const arm = side => [f(0, { r: -81.2 * side }), f(80, { r: -88 * side }, FALL), f(200, {}, OUT), f(260, { r: 10 * side }), f(350, { r: -6 * side }), f(440, { r: 2 * side }), f(520), f(800)]
      return {
        total: 800,
        hits: [{ t: 80, v: 0.4 }, { t: 200, v: 1 }],
        tracks: {
          left: arm(1), right: arm(-1),
          flap: [f(0, { sy: -1 }), f(80, { sy: -1.1 }, FALL), f(200, {}, OUT), f(260, { sy: 1.2 }), f(350, { sy: 0.92 }), f(440, { sy: 1.03 }), f(520), f(800)],
          chevron: [f(0), f(80, { y: -1.2 }, FALL), f(200, { y: 0.6 }, OUT), f(270, { y: 1.8 }), f(370, { y: -0.6 }), f(460), f(800)],
        },
      }
    },
  ],
  // Window, full screen. The corners turn over like four flaps, two at a time on the way back.
  fullscreenState: [
    () => {
      // Neighbours turn against each other, and get small so that they do not touch.
      const corner = side => [f(0), f(100, { r: -16 * side, s: 0.94 }, FALL), f(200, { r: 75 * side, s: 0.76 }, 'linear'), f(280, { r: 180 * side }, OUT), f(350, { r: 198 * side, s: 0.94 }), f(450, { r: 173 * side }), f(550, { r: 183 * side }), f(640, { r: 180 * side }), f(900, { r: 180 * side })]
      return { total: 900, hits: [{ t: 280, v: 1 }], tracks: { corner0: corner(1), corner1: corner(-1), corner2: corner(-1), corner3: corner(1) } }
    },
    () => {
      const corner = (late, side) => [f(0, { r: 180 * side }), f(70 + late, { r: 192 * side }, FALL), f(200 + late, {}, OUT), f(270 + late, { r: -18 * side, s: 0.94 }), f(370 + late, { r: 7 * side }), f(470 + late, { r: -2 * side }), f(550 + late), f(900)]
      return { total: 900, hits: [{ t: 200, v: 0.7 }, { t: 340, v: 1 }], tracks: { corner0: corner(0, 1), corner1: corner(140, -1), corner2: corner(140, -1), corner3: corner(0, 1) } }
    },
  ],
  // On, off. The line knocks the lens into the body.
  videoState: [
    () => {
      return {
        total: 850,
        hits: [{ t: 90, v: 0.4 }, { t: 240, v: 1 }],
        tracks: {
          camera: [f(0), f(100, { x: -0.6 }, FALL), f(240, {}, OUT), f(300, { x: -1.4, r: -3.5 }), f(410, { r: 1.5 }), f(520), f(850)],
          lens: [f(0), f(110, { sx: 1.12 }, FALL), f(240, { sx: 0.6, sy: 0.94 }, OUT), f(300, { sx: 0.45, sy: 0.9 }), f(410, { sx: 0.88, sy: 0.96 }), f(520, { sx: 0.8, sy: 0.95 }), f(850, { sx: 0.8, sy: 0.95 })],
          fxSlash: strike(110, 240, 850),
        },
      }
    },
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.4 }, { t: 280, v: 1 }],
      tracks: {
        camera: [f(0), f(200, { sx: 0.96, sy: 1.02 }, OUT), f(290, { x: -0.8, sx: 1.03 }), f(410, { r: 1.5 }), f(520), f(900)],
        lens: [f(0, { sx: 0.8, sy: 0.95 }), f(180, { sx: 0.5, sy: 0.9 }, FALL), f(280, {}, OUT), f(340, { sx: 1.35, sy: 1.06 }), f(440, { sx: 0.86 }), f(540, { sx: 1.06 }), f(630), f(900)],
        fxSlash: unstrike(20, 150, 900),
      },
    }),
  ],
  // Loose, pinned. It is pushed along its own needle.
  pinState: [
    () => ({
      total: 900,
      hits: [{ t: 240, v: 1 }],
      tracks: {
        pin: [f(0), f(130, { x: 2.8, y: -2.8, r: 4 }, FALL), f(240, { x: -2.2, y: 2.2 }, OUT), f(300, { x: -2.8, y: 2.8, r: -3 }), f(400, { x: -2, y: 2, r: 2 }), f(500, { x: -2.2, y: 2.2, r: -0.8 }), f(600, { x: -2.2, y: 2.2 }), f(900, { x: -2.2, y: 2.2 })],
        fade: fade(1, 0, 330, 400, 900),
        fxFill: [f(0, { o: 0, s: 0 }, 'step-end'), f(230, { o: 1, s: 0 }, OUT), f(400, { o: 1 }), f(900, { o: 1 })],
        fxPush: flash(240, 900, 0.92),
      },
    }),
    () => ({
      total: 950,
      hits: [{ t: 80, v: 0.35 }, { t: 290, v: 1 }],
      tracks: {
        // It is worked loose, and comes out with a jerk.
        pin: [f(0, { x: -2.2, y: 2.2 }), f(80, { x: -2.2, y: 2.2, r: 5 }), f(160, { x: -2, y: 2, r: -5 }), f(230, { x: -1.8, y: 1.8, r: 3 }, FALL), f(290, { x: 0.5, y: -0.5 }, OUT), f(370, { x: 3, y: -3, r: 7 }), f(500, { x: -0.6, y: 0.6, r: -3 }), f(610, { x: 0.2, y: -0.2, r: 1 }), f(700), f(950)],
        fade: fade(0, 1, 120, 200, 950),
        fxFill: [f(0, { o: 1 }), f(110, { o: 1 }, FALL), f(290, { o: 1, s: 0 }, 'step-end'), f(295, { o: 0, s: 0 }), f(950, { o: 0, s: 0 })],
        fxPush: still(950, { o: 0 }),
      },
    }),
  ],
  // Phone, end call. It turns over and drops onto its rest.
  callState: [
    () => ({
      total: 950,
      hits: [{ t: 80, v: 0.35 }, { t: 290, v: 1 }],
      pan: ['phone', 'x', 0.05],
      tracks: {
        phone: [f(0), f(90, { r: -14, y: -1 }, FALL), f(290, { r: 135, y: 4 }, OUT), f(345, { r: 139, y: 4.6, sy: 0.95 }), f(440, { r: 131, y: 2.6 }, FALL), f(530, { r: 136, y: 4 }, OUT), f(630, { r: 135, y: 3.6 }), f(720, { r: 135, y: 4 }), f(950, { r: 135, y: 4 })],
        fxHung: flash(300, 950, 0.95),
      },
    }),
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.5 }, { t: 300, v: 1 }],
      tracks: {
        phone: [f(0, { r: 135, y: 4 }), f(90, { r: 140, y: 4.6 }, FALL), f(300, { r: -10, y: -1.4 }, OUT), f(370, { r: -17, y: -1.8 }), f(480, { r: 8, y: 0.4 }), f(580, { r: -4 }), f(680), f(900)],
        fxHung: still(900, { o: 0 }),
      },
    }),
  ],
  // Record, recording. The round button is squeezed until it is square.
  recordState: [
    () => ({
      total: 850,
      hits: [{ t: 90, v: 0.4 }, { t: 210, v: 1 }],
      tracks: {
        disc: [f(0, { o: 1 }), f(90, { o: 1, s: 1.06 }, FALL), f(210, { o: 1, s: 0.8 }, 'step-end'), f(215, { o: 0, s: 0.8 }), f(850, { o: 0, s: 0.8 })],
        fxStop: [f(0, { o: 0, s: 0.95 }, 'step-end'), f(210, { o: 1, s: 0.95 }, OUT), f(270, { o: 1, s: 0.76 }), f(370, { o: 1, s: 1.08 }), f(480, { o: 1, s: 0.97 }), f(580, { o: 1 }), f(850, { o: 1 })],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.4 }, { t: 200, v: 1 }],
      tracks: {
        fxStop: [f(0, { o: 1 }), f(80, { o: 1, s: 0.9 }, FALL), f(200, { o: 1, s: 1.12 }, 'step-end'), f(205, { o: 0, s: 1.12 }), f(850, { o: 0, s: 1.12 })],
        disc: [f(0, { o: 0, s: 0.86 }, 'step-end'), f(200, { o: 1, s: 0.86 }, OUT), f(280, { o: 1, s: 1.12 }), f(390, { o: 1, s: 0.96 }), f(490, { o: 1, s: 1.02 }), f(590, { o: 1 }), f(850, { o: 1 })],
      },
    }),
  ],
  // Repeat all, repeat one. The one drops into the loop, and the loop gives way.
  repeatState: [
    () => ({
      total: 950,
      hits: [{ t: 100, v: 0.35 }, { t: 290, v: 1 }],
      tracks: {
        loop: [f(0), f(100, { r: -8 }), f(290, { r: -8 }, OUT), f(350, { sx: 1.08, sy: 0.9 }), f(460, { r: 4, sx: 0.98, sy: 1.04 }), f(570, { r: -2 }), f(670), f(950)],
        first: [f(0), f(290, {}, OUT), f(350, { x: -1 }), f(470, { x: 0.3 }), f(570), f(950)],
        second: [f(0), f(290, {}, OUT), f(350, { x: 1 }), f(470, { x: -0.3 }), f(570), f(950)],
        fxOne: [f(0, { o: 0, y: -12.4, s: 1.3 }, 'step-end'), f(120, { o: 1, y: -12.4, s: 1.3 }, FALL), f(290, { o: 1, y: 0.6, s: 1.1 }, OUT), f(345, { o: 1, y: 1.2, sy: 0.75, sx: 1.2 }), f(440, { o: 1, y: -2.4 }, FALL), f(530, { o: 1 }, OUT), f(590, { o: 1, sy: 0.9 }), f(680, { o: 1 }), f(950, { o: 1 })],
      },
    }),
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.4 }, { t: 220, v: 1 }],
      pan: ['fxOne', 'x', 0.03],
      tracks: {
        // The loop swings around and throws it out.
        loop: [f(0), f(110, { r: 14 }, FALL), f(240, { r: -34 }, OUT), f(330, { r: -44 }), f(480, { r: 8 }), f(590, { r: -3 }), f(690), f(900)],
        first: still(900), second: still(900),
        fxOne: [f(0, { o: 1 }), f(110, { o: 1, x: -0.8, r: 10 }), f(200, { o: 1, x: -0.8, r: 10 }, OUT), f(300, { o: 1, x: 11.4, y: -11.4, r: 40 }), f(370, { o: 0, x: 12.4, y: -12.4, r: 60, s: 0.7 }), f(900, { o: 0 })],
      },
    }),
  ],
  // Share the screen, stop sharing. The arrow leaves the screen, and what stays is the cross that ends it.
  screenState: [
    () => ({
      total: 900,
      hits: [{ t: 170, v: 1 }, { t: 400, v: 0.6 }],
      tracks: {
        screen: [f(0), f(120, { sy: 0.96 }), f(170, { sy: 0.96 }, OUT), f(250, { y: 1.2, sy: 0.97 }), f(360, { y: -0.4 }), f(470), f(900)],
        arrow: [f(0, { o: 1 }), f(130, { o: 1, y: 2.2, sy: 0.85 }, FALL), f(230, { o: 1, y: -9.6, sy: 1.1 }, 'linear'), f(290, { o: 0, y: -10.6, sy: 1.1, s: 0.8 }), f(900, { o: 0, y: -10.6, sy: 1.1, s: 0.8 })],
        fxCross: [f(0, { o: 0, s: 0.2, r: -90 }, 'step-end'), f(330, { o: 1, s: 0.2, r: -90 }, OUT), f(420, { o: 1, s: 1.25, r: 8 }), f(520, { o: 1, s: 0.94, r: -3 }), f(620, { o: 1 }), f(900, { o: 1 })],
      },
    }),
    () => ({
      total: 900,
      hits: [{ t: 80, v: 0.35 }, { t: 310, v: 1 }],
      tracks: {
        screen: [f(0), f(310, {}, OUT), f(370, { y: 1, sy: 0.95 }), f(480, { y: -0.4, sy: 1.02 }), f(590), f(900)],
        fxCross: [f(0, { o: 1 }), f(80, { o: 1, s: 1.15 }, FALL), f(190, { o: 1, s: 0.1, r: 90 }, 'step-end'), f(195, { o: 0, s: 0.1, r: 90 }), f(900, { o: 0, s: 0.1, r: 90 })],
        arrow: [f(0, { o: 0, y: -10.6, sy: 1.1, s: 0.8 }), f(110, { o: 0, y: -10.6, sy: 1.1, s: 0.8 }), f(170, { o: 1, y: -10, sy: 1.1 }, FALL), f(310, { o: 1, y: 1.4 }, OUT), f(365, { o: 1, y: 2.4, sy: 0.82 }), f(470, { o: 1, y: -1 }), f(580, { o: 1, y: 0.3 }), f(670, { o: 1 }), f(900, { o: 1 })],
      },
    }),
  ],
  // Subtitles on, off. The line knocks the words out of place, and then they are typed again.
  subtitleState: [
    () => {
      const knocked = (at, side) => [f(0, { o: 1 }), f(at, { o: 1 }, OUT), f(at + 60, { o: 1, x: 0.8 * side, y: 1.4 }), f(at + 170, { o: 1, x: -0.3 * side, y: -0.6 }), f(at + 270, { o: 1 }), f(900, { o: 1 })]
      return {
        total: 900,
        hits: [{ t: 90, v: 0.4 }, { t: 250, v: 1 }],
        tracks: {
          box: [f(0), f(250, {}, OUT), f(310, { x: 0.8, y: 0.8, r: 1.6 }), f(420, { r: -0.8 }), f(530), f(900)],
          ...Object.fromEntries([190, 205, 225, 215, 240, 255].map((at, i) => [`word${i}`, knocked(at, i % 3 < 2 ? -1 : 1)])),
          fxSlash: strike(100, 250, 900),
        },
      }
    },
    () => {
      const typed = (at, long) => [f(0, { o: 1 }, 'step-end'), f(60, { o: 0, sx: 0.2 }, 'step-end'), f(at, { o: 1, sx: 0.2 }, 'linear'), f(at + long, { o: 1 }), f(1000, { o: 1 })]
      return {
        total: 1000,
        hits: [{ t: 180, v: 0.6 }, { t: 280, v: 0.6 }, { t: 380, v: 0.7 }, { t: 560, v: 1 }],
        tracks: {
          box: [f(0), f(180, {}, OUT), f(220, { y: 0.4 }), f(270), f(560, {}, OUT), f(610, { y: 0.9, sy: 0.97 }), f(710, { y: -0.3 }), f(800), f(1000)],
          word0: typed(180, 40), word1: typed(240, 70), word2: typed(320, 100), word3: typed(420, 80), word4: typed(500, 50), word5: typed(550, 50),
          fxSlash: unstrike(10, 130, 1000),
        },
      }
    },
  ],
  // Picture in picture. The window comes out of the frame and is shot into its corner, and an arrow shows the way back.
  pipState: [
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.35 }, { t: 320, v: 1 }],
      pan: ['window', 'x', 0.04],
      tracks: {
        window: [f(0), f(170, { x: -4.4, y: -4.2, s: 1.12 }), f(210, { x: -4.6, y: -4.4, s: 1.12 }, FALL), f(320, {}, OUT), f(370, { x: 0.8, y: 0.8, s: 0.92 }), f(480, { x: -0.3, y: -0.3, s: 1.02 }), f(580), f(900)],
        frame: [f(0), f(320, {}, OUT), f(380, { x: 0.7, y: 0.7, r: 1 }), f(490, { x: -0.2, r: -0.5 }), f(590), f(900)],
        fxWhole: [f(0, { o: 0 }, 'step-end'), f(50, { o: 1 }, 'step-end'), f(316, { o: 0 }), f(900, { o: 0 })],
        fxBack: [f(0, { o: 0, s: 0.2, x: 3, y: 3 }, 'step-end'), f(325, { o: 1, s: 0.2, x: 3, y: 3 }, OUT), f(440, { o: 1, s: 1.15, x: -0.8, y: -0.8 }), f(550, { o: 1, s: 0.96 }), f(650, { o: 1 }), f(900, { o: 1 })],
      },
    }),
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.4 }, { t: 240, v: 1 }],
      pan: ['window', 'x', 0.04],
      tracks: {
        // The window swallows the arrow.
        window: [f(0), f(90, { x: 0.5, y: 0.5, s: 0.94 }, FALL), f(240, { x: -5.2, y: -5, s: 1.16 }, OUT), f(300, { x: -5.6, y: -5.4, s: 1.2 }), f(440, { x: 0.4, y: 0.4, s: 0.98 }), f(540, { x: -0.2, y: -0.2 }), f(640), f(900)],
        frame: [f(0), f(240, {}, OUT), f(300, { x: -0.7, y: -0.7, r: -1 }), f(420, { x: 0.2, r: 0.5 }), f(530), f(900)],
        fxWhole: [f(0, { o: 0 }, 'step-end'), f(110, { o: 1 }, 'step-end'), f(400, { o: 0 }), f(900, { o: 0 })],
        fxBack: [f(0, { o: 1 }), f(90, { o: 1, x: -0.6, y: -0.6 }, FALL), f(205, { o: 1, x: 0.8, y: 0.8, s: 0.35 }, 'step-end'), f(210, { o: 0, s: 0.2 }), f(900, { o: 0, s: 0.2 })],
      },
    }),
  ],
  // Hand, raised hand. It ducks below a desk and shoots up.
  handState: [
    () => ({
      total: 1000,
      hits: [{ t: 130, v: 0.35 }, { t: 340, v: 1 }],
      tracks: {
        hand: [f(0), f(200, { y: 19.6 }), f(240, { y: 19.6 }, FALL), f(340, { y: -1 }, OUT), f(410, { y: -2.6, sy: 1.05 }), f(520, { y: 0.4, r: 7 }), f(640, { r: -5 }), f(750, { r: 2 }), f(840), f(1000)],
        fxCut: [f(0, { o: 0, y: 4 }), f(60, { o: 1, y: 4 }), f(130, { o: 1 }), f(1000, { o: 1 })],
        fxDesk: [f(0, { o: 0, sx: 0.3, y: 4 }), f(60, { o: 1, sx: 0.6, y: 4 }), f(130, { o: 1, sx: 1.04 }), f(340, { o: 1 }, OUT), f(400, { o: 1, y: 0.8 }), f(500, { o: 1, y: -0.2 }), f(600, { o: 1 }), f(1000, { o: 1 })],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 90, v: 0.4 }, { t: 260, v: 1 }],
      tracks: {
        // The desk drops away, and the hand comes to rest.
        hand: [f(0), f(90, { y: -1.2 }, FALL), f(260, { y: 1.5 }, OUT), f(330, { y: 1 }), f(470, { y: -0.6 }), f(570, { y: 0.2 }), f(660), f(850)],
        fxCut: [f(0, { o: 1 }), f(260, { o: 1 }, FALL), f(400, { o: 1, y: 11 }, 'step-end'), f(405, { o: 0, y: 11 }), f(850, { o: 0, y: 11 })],
        fxDesk: [f(0, { o: 1 }), f(260, { o: 1 }, FALL), f(340, { o: 1, y: 6 }), f(400, { o: 0, y: 7, sx: 0.5 }), f(850, { o: 0 })],
      },
    }),
  ],
  // Wi-Fi on, off. The line presses the waves together, and later they fan out one by one.
  wifiState: [
    () => {
      // The way back hides the arcs, so the way there has to show them again.
      const pressed = (small, late) => [f(0, { o: 1 }), f(110, { o: 1 }), f(240, { o: 1, s: small }, OUT), f(290 + late, { o: 1, s: small * 0.92 }), f(420 + late, { o: 1, s: 1.06 }), f(530 + late, { o: 1, s: 0.98 }), f(630 + late, { o: 1 }), f(900, { o: 1 })]
      return {
        total: 900,
        hits: [{ t: 90, v: 0.4 }, { t: 240, v: 1 }],
        tracks: { dot: nudge(240, 900, 'y', 1), arc1: pressed(0.7, 0), arc2: pressed(0.55, 25), arc3: pressed(0.48, 50), fxSlash: strike(100, 240, 900) },
      }
    },
    () => {
      const fan = (at, from) => [f(0, { o: 1 }), f(60, { o: 1 }, FALL), f(150, { o: 1, s: from }, 'step-end'), f(155, { o: 0, s: from }, 'step-end'), f(at, { o: 1, s: from }, OUT), f(at + 100, { o: 1, s: 1.1 }), f(at + 200, { o: 1, s: 0.97 }), f(at + 290, { o: 1 }), f(1000, { o: 1 })]
      return {
        total: 1000,
        hits: [{ t: 220, v: 0.6 }, { t: 340, v: 0.75 }, { t: 460, v: 1 }],
        tracks: { dot: [f(0), f(160, { s: 1.5 }), f(220, { s: 0.8 }), f(320, { s: 1.15 }), f(440), f(1000)], arc1: fan(220, 0.3), arc2: fan(340, 0.5), arc3: fan(460, 0.65), fxSlash: unstrike(10, 130, 1000) },
      }
    },
  ],
  // Bluetooth, connected. Two dots dock, one on each side.
  bluetoothState: [
    () => {
      const dock = side => [f(0, { o: 0, x: 3 * side }, 'step-end'), f(60, { o: 1, x: 3 * side, s: 0.6 }), f(150, { o: 1, x: 3.4 * side }, FALL), f(270, { o: 1, x: -0.8 * side }, OUT), f(330, { o: 1, x: -1.2 * side, sx: 0.75, sy: 1.15 }), f(440, { o: 1, x: 0.5 * side }), f(550, { o: 1 }), f(900, { o: 1 })]
      return {
        total: 900,
        hits: [{ t: 270, v: 1 }],
        tracks: { sign: [f(0), f(150, { s: 0.94 }), f(270, { s: 0.96 }, OUT), f(330, { sx: 0.82, sy: 1.06 }), f(440, { sx: 1.07, sy: 0.98 }), f(550, { sx: 0.98 }), f(640), f(900)], fxDot0: dock(-1), fxDot1: dock(1) },
      }
    },
    () => {
      const leave = side => [f(0, { o: 1 }), f(100, { o: 1, x: -0.9 * side }), f(190, { o: 1, x: -0.9 * side }, OUT), f(290, { o: 1, x: 3.2 * side, sx: 1.25, sy: 0.85 }), f(390, { o: 0, x: 4.6 * side, s: 0.4 }), f(850, { o: 0 })]
      return {
        total: 850,
        hits: [{ t: 90, v: 0.35 }, { t: 190, v: 1 }],
        tracks: { sign: [f(0), f(100, { sx: 0.86, sy: 1.03 }), f(190, { sx: 0.86, sy: 1.03 }, OUT), f(270, { sx: 1.16, sy: 0.97 }), f(380, { sx: 0.95 }), f(490, { sx: 1.02 }), f(590), f(850)], fxDot0: leave(-1), fxDot1: leave(1) },
      }
    },
  ],
  // Battery low, charging. The bolt strikes into the battery.
  chargeState: [
    () => ({
      total: 900,
      hits: [{ t: 250, v: 1 }],
      tracks: {
        fxBolt: [f(0, { o: 0, x: 8.5, y: -10, s: 1.1 }, 'step-end'), f(70, { o: 1, x: 8.5, y: -10, s: 1.1 }, FALL), f(250, { o: 1, x: -0.6, y: 0.6, s: 1.1 }, OUT), f(305, { o: 1, x: -1.2, y: 1.2, s: 0.9 }), f(410, { o: 1, x: 0.5, y: -0.5, s: 1.08 }), f(520, { o: 1, x: -0.2, y: 0.2, s: 0.97 }), f(620, { o: 1 }), f(900, { o: 1 })],
        battery: [f(0), f(250, {}, OUT), f(310, { x: -0.9, y: 0.6, r: -2.5 }), f(420, { x: 0.4, y: -0.3, r: 1.2 }), f(530), f(900)],
        bar: [f(0), f(250, {}, OUT), f(320, { x: -0.9 }), f(430, { x: 0.3 }), f(530), f(900)],
        fxFull: flash(270, 900, 0.82),
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.4 }, { t: 220, v: 1 }],
      tracks: {
        fxBolt: [f(0, { o: 1 }), f(80, { o: 1, y: -1.8, r: -8 }, FALL), f(290, { o: 1, y: 11, r: 20 }, 'linear'), f(340, { o: 0, y: 12.4, r: 26, s: 0.7 }), f(850, { o: 0 })],
        battery: [f(0), f(220, {}, OUT), f(290, { y: -1, sy: 1.03 }), f(400, { y: 0.4, sy: 0.98 }), f(500), f(850)],
        bar: [f(0), f(220, {}, OUT), f(300, { sy: 0.7 }), f(420, { sy: 1.08 }), f(530), f(850)],
        fxFull: still(850, { o: 0 }),
      },
    }),
  ],
  // Lamp off, on. The cord is pulled, and the light falls out.
  lampState: [
    () => ({
      total: 900,
      hits: [{ t: 180, v: 1 }, { t: 330, v: 0.45 }],
      tracks: {
        cord: [f(0), f(180, { y: 0.6, sy: 1.7 }, 'step-end'), f(200, { y: 0.6, sy: 1.7 }, OUT), f(280, { sy: 0.7 }), f(370, { sy: 1.2 }), f(460), f(900)],
        shade: [f(0), f(180, { r: 3 }, OUT), f(260, { r: -4 }), f(370, { r: 2 }), f(470, { r: -1 }), f(560), f(900)],
        lamp: [f(0), f(180, { r: 1.5 }, OUT), f(280, { r: -1.5 }), f(390, { r: 0.6 }), f(490), f(900)],
        fxLight: [f(0, { o: 0, sy: 0.4 }, 'step-end'), f(190, { o: 1, sy: 0.4 }, OUT), f(270, { o: 1, sy: 1.06, sx: 1.04 }), f(380, { o: 1, sy: 0.92 }), f(480, { o: 1 }), f(900, { o: 1 })],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 170, v: 1 }, { t: 300, v: 0.4 }],
      tracks: {
        cord: [f(0), f(170, { y: 0.6, sy: 1.7 }, 'step-end'), f(190, { y: 0.6, sy: 1.7 }, OUT), f(270, { sy: 0.7 }), f(360, { sy: 1.2 }), f(450), f(850)],
        // The shade nods over the light that it takes back.
        shade: [f(0), f(170, { r: 2 }, OUT), f(250, { y: 0.9, sy: 0.96 }), f(360, { y: -0.4, sy: 1.02 }), f(460), f(850)],
        lamp: [f(0), f(170, { r: 1.5 }, OUT), f(270, { r: -1 }), f(380, { r: 0.4 }), f(470), f(850)],
        fxLight: [f(0, { o: 1 }), f(100, { o: 1, sx: 1.03 }), f(170, { o: 1, sx: 1.03 }, FALL), f(260, { o: 1, sy: 0.15, sx: 0.8 }, 'step-end'), f(265, { o: 0, sy: 0.15 }), f(850, { o: 0, sy: 0.15 })],
      },
    }),
  ],
  // Off, on. The line is pushed into the ring, and the ring closes behind it.
  powerState: [
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.35 }, { t: 230, v: 1 }],
      tracks: {
        all: nudge(230, 900, 'y', 1.2),
        stick: [f(0), f(90, { y: -1.4 }, FALL), f(230, { y: 8 }, OUT), f(285, { y: 9.2, sy: 0.85 }), f(390, { y: 7.5, sy: 1.04 }), f(490, { y: 8.2 }), f(580, { y: 8 }), f(900, { y: 8 })],
        ring: [f(0), f(230, {}, OUT), f(300, { s: 1.06 }), f(420, { s: 0.98 }), f(530), f(900)],
        fxClose: [f(0, { o: 0, d: 1.02 }, 'step-end'), f(200, { o: 1, d: 1.02 }), f(300, { o: 1, d: 0 }), f(900, { o: 1, d: 0 })],
        fxOn: flash(280, 900, 0.88),
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.4 }, { t: 210, v: 1 }],
      tracks: {
        all: nudge(210, 850, 'y', -1),
        stick: [f(0, { y: 8 }), f(80, { y: 9.2, sy: 0.88 }, FALL), f(210, { y: -0.6 }, OUT), f(280, { y: -2.4, sy: 1.1 }), f(390, { y: 0.7 }), f(490, { y: -0.2 }), f(580), f(850)],
        ring: [f(0), f(130), f(210, { s: 1.04 }, OUT), f(300, { s: 0.97 }), f(410, { s: 1.01 }), f(510), f(850)],
        fxClose: [f(0, { o: 1, d: 0 }), f(70, { o: 1, d: 0 }), f(150, { o: 1, d: 1.02 }, 'step-end'), f(155, { o: 0, d: 1.02 }), f(850, { o: 0, d: 1.02 })],
        fxOn: still(850, { o: 0 }),
      },
    }),
  ],
  // Glasses, incognito. The hat drops onto them.
  incognitoState: [
    () => ({
      total: 950,
      hits: [{ t: 270, v: 1 }, { t: 470, v: 0.4 }],
      tracks: {
        fxHat: [f(0, { o: 0, y: -6.4, r: -12, s: 0.7 }), f(70, { o: 1, y: -6.6, r: -12, s: 0.9 }, FALL), f(270, { o: 1, y: 0.8 }, OUT), f(325, { o: 1, y: 1.4, sy: 0.88 }), f(410, { o: 1, y: -1.6, r: 4 }, FALL), f(480, { o: 1 }, OUT), f(560, { o: 1, r: -1.5 }), f(650, { o: 1 }), f(950, { o: 1 })],
        glasses: [f(0), f(270, {}, OUT), f(330, { y: 1.2, sy: 0.95 }), f(440, { y: -0.4 }), f(550), f(950)],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.35 }, { t: 220, v: 1 }],
      pan: ['fxHat', 'x', 0.02],
      tracks: {
        // The glasses hop and tip it off.
        fxHat: [f(0, { o: 1 }), f(100, { o: 1, y: 0.7 }), f(190, { o: 1, y: 0.4 }, OUT), f(310, { o: 1, x: 4, y: -5.6, r: 30 }), f(400, { o: 0, x: 7, y: -5, r: 55, s: 0.7 }), f(850, { o: 0 })],
        glasses: [f(0), f(100, { y: 0.9, sy: 0.95 }), f(150, { y: 0.9, sy: 0.95 }, OUT), f(250, { y: -2.2 }), f(370, { y: 0.6, sy: 0.97 }), f(480, { y: -0.2 }), f(570), f(850)],
      },
    }),
  ],
  // Folder, open folder. Its front falls towards us.
  folderState: [
    () => ({
      total: 850,
      hits: [{ t: 120, v: 0.4 }, { t: 290, v: 1 }],
      tracks: {
        shut: [f(0, { o: 1 }), f(120, { o: 1, sy: 1.04, sx: 0.98 }, 'step-end'), f(120.5, { o: 0 }), f(850, { o: 0 })],
        fxBack: [f(0, { o: 0 }, 'step-end'), f(120, { o: 1, sy: 1.04, sx: 1.08 }), f(290, { o: 1 }, OUT), f(360, { o: 1, y: 0.6, sy: 0.96 }), f(470, { o: 1, y: -0.3, sy: 1.02 }), f(570, { o: 1 }), f(850, { o: 1 })],
        fxFront: [f(0, { o: 0, sy: 1.2, sx: 1.08 }, 'step-end'), f(120, { o: 1, sy: 1.2, sx: 1.08 }, FALL), f(290, { o: 1, sy: 0.92, sx: 1.04 }, OUT), f(350, { o: 1, sy: 0.84, sx: 1.06 }), f(460, { o: 1, sy: 1.05, sx: 0.99 }), f(570, { o: 1, sy: 0.98 }), f(660, { o: 1 }), f(850, { o: 1 })],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.3 }, { t: 220, v: 1 }],
      tracks: {
        fxFront: [f(0, { o: 1 }), f(80, { o: 1, sy: 0.9, sx: 1.04 }, FALL), f(220, { o: 1, sy: 1.2, sx: 1.08 }, 'step-end'), f(225, { o: 0, sy: 1.2, sx: 1.08 }), f(850, { o: 0, sy: 1.2, sx: 1.08 })],
        fxBack: [f(0, { o: 1 }), f(80, { o: 1 }), f(220, { o: 1, sx: 1.08 }, 'step-end'), f(225, { o: 0 }), f(850, { o: 0 })],
        shut: [f(0, { o: 0 }, 'step-end'), f(220, { o: 1 }, OUT), f(280, { o: 1, sx: 0.92, sy: 1.04 }), f(390, { o: 1, sx: 1.03, sy: 0.98 }), f(490, { o: 1, sx: 0.99 }), f(580, { o: 1 }), f(850, { o: 1 })],
      },
    }),
  ],
  // Unread, read. The flap goes up, and the sheet looks out.
  mailState: [
    () => ({
      total: 950,
      hits: [{ t: 140, v: 0.45 }, { t: 340, v: 1 }],
      tracks: {
        shut: [f(0, { o: 1 }), f(170, { o: 1, sy: 0.97, sx: 0.97 }, 'step-end'), f(170.5, { o: 0 }), f(950, { o: 0 })],
        flap: [f(0), f(70, { sy: 1.15 }, FALL), f(170, { sy: 0.1 }), f(950, { sy: 0.1 })],
        fxOpen: [f(0, { o: 0 }, 'step-end'), f(170, { o: 1, sy: 0.92, sx: 1.04 }, OUT), f(260, { o: 1, sy: 1.02 }), f(340, { o: 1 }, OUT), f(400, { o: 1, y: 0.7 }), f(500, { o: 1 }), f(950, { o: 1 })],
        fxSheet: [f(0, { o: 0, y: 6 }, 'step-end'), f(170, { o: 1, y: 6 }, FALL), f(340, { o: 1, y: -0.6 }, OUT), f(400, { o: 1, y: -1.6 }), f(520, { o: 1, y: 0.8 }), f(630, { o: 1, y: -0.2 }), f(720, { o: 1 }), f(950, { o: 1 })],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 90, v: 0.4 }, { t: 260, v: 1 }],
      tracks: {
        fxSheet: [f(0, { o: 1 }), f(80, { o: 1, y: -1 }, FALL), f(200, { o: 1, y: 7.5 }, 'step-end'), f(205, { o: 0, y: 7.5 }), f(850, { o: 0, y: 7.5 })],
        fxOpen: [f(0, { o: 1 }), f(200, { o: 1, sy: 0.96, sx: 1.04 }, 'step-end'), f(205, { o: 0 }), f(850, { o: 0 })],
        shut: [f(0, { o: 0 }, 'step-end'), f(200, { o: 1, sx: 0.96 }, FALL), f(260, { o: 1 }, OUT), f(320, { o: 1, y: 0.8, sy: 0.93 }), f(430, { o: 1, y: -0.4, sy: 1.02 }), f(530, { o: 1 }), f(850, { o: 1 })],
        flap: [f(0, { sy: 0.1 }), f(200, { sy: 0.1 }, FALL), f(270, { sy: 1.15 }, OUT), f(370, { sy: 0.92 }), f(470, { sy: 1.03 }), f(560), f(850)],
      },
    }),
  ],
  // Cart, added. A box drops in and stays.
  cartState: [
    () => ({
      total: 950,
      hits: [{ t: 270, v: 1 }, { t: 500, v: 0.4 }],
      pan: ['cart', 'x', 0.05],
      tracks: {
        fxBox: [f(0, { o: 0, y: -4, r: -8, s: 0.6 }), f(80, { o: 1, y: -4.2, r: -8 }, FALL), f(270, { o: 1, y: 1, r: 3 }, OUT), f(325, { o: 1, y: 2 }), f(420, { o: 1, y: -1.6, r: -3 }, FALL), f(500, { o: 1 }, OUT), f(570, { o: 1, y: 0.4 }), f(660, { o: 1 }), f(950, { o: 1 })],
        body: [f(0), f(270, {}, OUT), f(330, { y: 0.9, r: 2.4 }), f(440, { y: -0.4, r: -1.2 }), f(550), f(950)],
        cart: [f(0), f(280, {}, OUT), f(420, { x: 1.3 }), f(560, { x: -0.4 }), f(680), f(950)],
        wheel0: [f(0), f(270, {}, OUT), f(330, { sy: 0.85 }), f(440), f(950)],
        wheel1: [f(0), f(270, {}, OUT), f(330, { sy: 0.85 }), f(440), f(950)],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 90, v: 0.4 }, { t: 210, v: 1 }],
      pan: ['cart', 'x', 0.05],
      tracks: {
        fxBox: [f(0, { o: 1 }), f(110, { o: 1, y: 1.2 }), f(170, { o: 1, y: 1 }, OUT), f(280, { o: 1, x: -1.2, y: -3.6, r: -12 }), f(370, { o: 0, x: -2.4, y: -3.8, r: -24, s: 0.6 }), f(850, { o: 0 })],
        body: [f(0), f(110, { y: 0.9, sy: 0.96 }), f(170, { y: 0.9, sy: 0.96 }, OUT), f(250, { y: -1.2, r: -3 }), f(370, { y: 0.4, r: 1.5 }), f(480), f(850)],
        cart: [f(0), f(180, {}, OUT), f(300, { x: 1.2 }), f(430, { x: -0.4 }), f(540), f(850)],
        wheel0: still(850), wheel1: still(850),
      },
    }),
  ],
  // Flag, flagged. It is taken down and hoisted in full color.
  flagState: [
    () => ({
      total: 1000,
      hits: [{ t: 150, v: 0.4 }, { t: 370, v: 1 }],
      tracks: {
        cloth: [f(0), f(60, { y: -0.6 }, FALL), f(170, { y: 8, sy: 0.85, k: 6 }, OUT), f(215, { y: 8.4, sy: 0.8, k: 0 }, FALL), f(370, { y: -0.4, k: 10 }, OUT), f(440, { y: -0.9, k: -9, sy: 1.04 }), f(560, { y: 0.2, k: 6 }), f(680, { k: -3 }), f(790), f(1000)],
        pole: [f(0), f(370, {}, OUT), f(440, { r: -2.5 }), f(560, { r: 1.5 }), f(680, { r: -0.6 }), f(780), f(1000)],
        fxFill: [f(0, { o: 0, sx: 0 }, 'step-end'), f(175, { o: 1, sx: 0 }, 'linear'), f(270, { o: 1 }), f(1000, { o: 1 })],
        fade: fade(1, 0, 270, 310, 1000),
      },
    }),
    () => ({
      total: 900,
      hits: [{ t: 80, v: 0.35 }, { t: 240, v: 1 }],
      tracks: {
        cloth: [f(0), f(80, { y: -0.8, k: -4 }, FALL), f(240, { y: 8, sy: 0.8, k: 5 }, OUT), f(290, { y: 8.4, sy: 0.78 }), f(460, { y: -0.4, k: 4 }), f(570, { k: -3 }), f(670), f(900)],
        pole: [f(0), f(240, {}, OUT), f(300, { r: 1.5 }), f(410, { r: -0.8 }), f(510), f(900)],
        fxFill: [f(0, { o: 1 }), f(130, { o: 1 }, 'linear'), f(260, { o: 1, sx: 0 }, 'step-end'), f(265, { o: 0, sx: 0 }), f(900, { o: 0, sx: 0 })],
        fade: fade(0, 1, 80, 130, 900),
      },
    }),
  ],
  // List, grid. The lines grow to full length and break into tiles.
  gridState: [
    () => {
      const tile = (x, y, late) => [f(0, { o: 0, x, y, sx: 0.95, sy: 0.14 }, 'step-end'), f(230, { o: 1, x, y, sx: 0.95, sy: 0.14 }, OUT), f(320 + late, { o: 1, sx: 0.95, sy: 1.14 }), f(430 + late, { o: 1, sx: 1.04, sy: 0.94 }), f(530 + late, { o: 1 }), f(900, { o: 1 })]
      const row = (wide, y) => [f(0, { o: 1 }), f(90, { o: 1, sx: 0.94 }, FALL), f(230, { o: 1, sx: wide, y }, 'step-end'), f(235, { o: 0, sx: wide, y }), f(900, { o: 0, sx: wide, y })]
      return {
        total: 900,
        hits: [{ t: 90, v: 0.35 }, { t: 240, v: 1 }],
        tracks: { row0: row(1, 0), row1: row(1.45, 5), row2: row(3.1, 0), fxTile0: tile(0.6, 0.5, 0), fxTile1: tile(-0.6, 0.5, 30), fxTile2: tile(0.6, -0.5, 15), fxTile3: tile(-0.6, -0.5, 45) },
      }
    },
    () => {
      const tile = (x, y) => [f(0, { o: 1 }), f(80, { o: 1, sy: 1.08 }, FALL), f(210, { o: 1, x, y, sx: 0.95, sy: 0.14 }, 'step-end'), f(215, { o: 0, x, y, sx: 0.95, sy: 0.14 }), f(900, { o: 0, x, y, sx: 0.95, sy: 0.14 })]
      const row = (wide, y, late) => [f(0, { o: 0, sx: wide, y }, 'step-end'), f(210 + late, { o: 1, sx: wide, y }), f(230 + late, { o: 1, sx: wide * 0.97, y }), f(350 + late, { o: 1, sx: 0.88 }), f(450 + late, { o: 1, sx: 1.05 }), f(550 + late, { o: 1 }), f(900, { o: 1 })]
      return {
        total: 900,
        hits: [{ t: 80, v: 0.35 }, { t: 220, v: 1 }],
        tracks: { row0: row(1, 0, 0), row1: row(1.15, 2.5, 50), row2: row(2, 0, 20), fxTile0: tile(0.6, 0.5), fxTile1: tile(-0.6, 0.5), fxTile2: tile(0.6, -0.5), fxTile3: tile(-0.6, -0.5) },
      }
    },
  ],
  // Sorted up, sorted down. The long line and the short one trade places, and the arrow turns over.
  sortState: [
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.4 }, { t: 280, v: 1 }],
      tracks: {
        row0: [f(0), f(90, { y: -0.8 }, FALL), f(185, { x: -1.6, y: 3.4 }, 'linear'), f(280, { y: 8 }, OUT), f(340, { y: 9 }), f(450, { y: 7.6 }), f(550, { y: 8 }), f(900, { y: 8 })],
        row1: [f(0), f(185, {}, OUT), f(330, { y: -2.4 }), f(440, { y: -1.8 }), f(540, { y: -2 }), f(900, { y: -2 })],
        row2: [f(0), f(90, { y: 0.8 }, FALL), f(185, { x: 1.4, y: -5.6 }, 'linear'), f(280, { y: -12 }, OUT), f(340, { y: -13 }), f(450, { y: -11.6 }), f(550, { y: -12 }), f(900, { y: -12 })],
        arrow: [f(0), f(90, { sy: 1.06 }, FALL), f(185, { sy: 0.45 }, 'step-end'), f(186, { sy: -0.45 }, OUT), f(280, { sy: -1 }), f(340, { y: 0.9, sy: -1.08 }), f(450, { sy: -0.96 }), f(550, { sy: -1 }), f(900, { sy: -1 })],
      },
    }),
    () => ({
      total: 900,
      hits: [{ t: 80, v: 0.4 }, { t: 270, v: 1 }],
      tracks: {
        row0: [f(0, { y: 8 }), f(80, { y: 8.8 }, FALL), f(175, { x: -1.6, y: 4.4 }, 'linear'), f(270, {}, OUT), f(330, { y: -1 }), f(440, { y: 0.4 }), f(540), f(900)],
        row1: [f(0, { y: -2 }), f(175, { y: -2 }, OUT), f(320, { y: 0.4 }), f(430, { y: -0.2 }), f(530), f(900)],
        row2: [f(0, { y: -12 }), f(80, { y: -12.8 }, FALL), f(175, { x: 1.4, y: -6.6 }, 'linear'), f(270, {}, OUT), f(330, { y: 1 }), f(440, { y: -0.4 }), f(540), f(900)],
        arrow: [f(0, { sy: -1 }), f(80, { sy: -1.06 }, FALL), f(175, { sy: -0.45 }, 'step-end'), f(176, { sy: 0.45 }, OUT), f(270), f(330, { y: -0.9, sy: 1.08 }), f(440, { sy: 0.96 }), f(540), f(900)],
      },
    }),
  ],
  // Linked, unlinked. The chain is torn apart and hooks together again.
  linkState: [
    () => {
      const half = side => [f(0), f(110, { x: 0.9 * side, y: -0.9 * side, r: 3 }), f(210, { x: 1.2 * side, y: -1.2 * side, r: -3 }, FALL), f(260, { x: 1.4 * side, y: -1.4 * side }, OUT), f(340, { x: 2.2 * side, y: -2.2 * side, r: 12, s: 0.86 }), f(460, { x: 0.9 * side, y: -0.9 * side, r: 5, s: 0.87 }), f(570, { x: 1.3 * side, y: -1.3 * side, r: 8, s: 0.87 }), f(900, { x: 1.3 * side, y: -1.3 * side, r: 8, s: 0.87 })]
      return {
        total: 900,
        hits: [{ t: 100, v: 0.4 }, { t: 260, v: 1 }],
        tracks: { upper: half(1), lower: half(-1), fxGap: [f(0, { o: 0, s: 0.6 }, 'step-end'), f(265, { o: 1, s: 0.6 }, OUT), f(350, { o: 1, s: 1.12 }), f(460, { o: 1, s: 0.97 }), f(560, { o: 1 }), f(900, { o: 1 })] },
      }
    },
    () => {
      const half = side => [f(0, { x: 1.3 * side, y: -1.3 * side, r: 8, s: 0.87 }), f(90, { x: 1.9 * side, y: -1.9 * side, r: 10, s: 0.87 }, FALL), f(230, { x: -0.5 * side, y: 0.5 * side }, OUT), f(290, { x: -0.9 * side, y: 0.9 * side }), f(400, { x: 0.6 * side, y: -0.6 * side }), f(510, { x: -0.2 * side, y: 0.2 * side }), f(600), f(850)]
      return {
        total: 850,
        hits: [{ t: 80, v: 0.3 }, { t: 230, v: 1 }],
        tracks: { upper: half(1), lower: half(-1), fxGap: [f(0, { o: 1 }), f(90, { o: 1, s: 1.05 }, FALL), f(210, { o: 0, s: 0.5 }), f(850, { o: 0, s: 0.5 })] },
      }
    },
  ],
  // Chat, unread. A dot pops up at the bubble, and later it is poked away.
  unreadState: [
    () => ({
      total: 850,
      hits: [{ t: 200, v: 1 }],
      tracks: {
        bubble: [f(0), f(110, { r: 3, s: 0.97 }), f(200, { r: 3, s: 0.97 }, OUT), f(280, { r: -5, s: 1.02 }), f(390, { r: 2.5 }), f(490, { r: -1 }), f(580), f(850)],
        fxDot: [f(0, { o: 0, s: 0 }, 'step-end'), f(170, { o: 1, s: 0 }, OUT), f(260, { o: 1, s: 1.4 }), f(360, { o: 1, s: 0.86 }), f(460, { o: 1, s: 1.06 }), f(550, { o: 1 }), f(850, { o: 1 })],
      },
    }),
    () => ({
      total: 800,
      hits: [{ t: 90, v: 0.35 }, { t: 210, v: 1 }],
      tracks: {
        bubble: [f(0), f(110, { x: -0.5, y: 0.6, r: -2 }), f(210, { x: -0.5, y: 0.6, r: -2 }, OUT), f(290, { x: 0.4, y: -0.6, r: 3 }), f(400, { r: -1.5 }), f(500), f(800)],
        fxDot: [f(0, { o: 1 }), f(110, { o: 1, x: -0.7, y: 0.7, s: 0.7 }), f(160, { o: 1, x: -0.7, y: 0.7, s: 0.7 }, OUT), f(215, { o: 1, s: 1.3 }, FALL), f(275, { o: 1, s: 0 }, 'step-end'), f(280, { o: 0, s: 0 }), f(800, { o: 0, s: 0 })],
      },
    }),
  ],
  // Add, close. The plus rolls on until it is a cross.
  addState: [
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.35 }, { t: 280, v: 1 }],
      pan: ['disc', 'x', 0.05],
      tracks: {
        sign: [f(0), f(90, { r: -18 }, FALL), f(280, { r: 135, s: 1.12 }, OUT), f(350, { r: 152, s: 1.2 }), f(470, { r: 128, s: 1.08 }), f(570, { r: 138, s: 1.12 }), f(660, { r: 135, s: 1.12 }), f(900, { r: 135, s: 1.12 })],
        disc: [f(0), f(90, { x: -1 }, FALL), f(280, { x: 1.4 }, OUT), f(350, { x: 1.9, sx: 0.96 }), f(470, { x: -0.6 }), f(580, { x: 0.2 }), f(680), f(900)],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.35 }, { t: 250, v: 1 }],
      pan: ['disc', 'x', 0.05],
      tracks: {
        sign: [f(0, { r: 135, s: 1.12 }), f(80, { r: 148, s: 1.12 }, FALL), f(250, {}, OUT), f(320, { r: -15, s: 0.94 }), f(430, { r: 6 }), f(530, { r: -2 }), f(620), f(850)],
        disc: [f(0), f(80, { x: 1 }, FALL), f(250, { x: -1.4 }, OUT), f(320, { x: -1.9, sx: 0.96 }), f(430, { x: 0.6 }), f(530, { x: -0.2 }), f(620), f(850)],
      },
    }),
  ],
  // Search, clear. The handle jumps into the lens and is the first line of a cross.
  clearState: [
    () => ({
      total: 900,
      hits: [{ t: 90, v: 0.35 }, { t: 260, v: 1 }],
      tracks: {
        handle: [f(0, { o: 1 }), f(90, { o: 1, x: 1.2, y: 1.2 }, FALL), f(260, { o: 1, x: -8.6, y: -8.6, s: 1.45 }, 'step-end'), f(260.5, { o: 0, x: -8.6, y: -8.6, s: 1.45 }), f(900, { o: 0, x: -8.6, y: -8.6, s: 1.45 })],
        fxHandle: [f(0, { o: 0 }, 'step-end'), f(90, { o: 1, x: 1.2, y: 1.2 }, FALL), f(260, { o: 1, x: -8.6, y: -8.6, s: 1.45 }, 'step-end'), f(260.5, { o: 0, x: -8.6, y: -8.6, s: 1.45 }), f(900, { o: 0, x: -8.6, y: -8.6, s: 1.45 })],
        fxBar0: [f(0, { o: 0 }, 'step-end'), f(260, { o: 1 }, OUT), f(320, { o: 1, x: -0.8, y: -0.8, s: 1.1 }), f(430, { o: 1, x: 0.3, y: 0.3 }), f(530, { o: 1 }), f(900, { o: 1 })],
        glass: [f(0), f(260, {}, OUT), f(320, { x: -0.9, y: -0.9, s: 1.03 }), f(430, { x: 0.3, y: 0.3 }), f(540), f(900)],
        fxBar1: [f(0, { o: 0, s: 0, r: -90 }, 'step-end'), f(260, { o: 1, s: 0.3, r: -90 }, OUT), f(370, { o: 1, s: 1.15, r: 10 }), f(480, { o: 1, r: -4 }), f(580, { o: 1 }), f(900, { o: 1 })],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.35 }, { t: 230, v: 1 }],
      tracks: {
        fxBar0: [f(0, { o: 1 }), f(90, { o: 1, x: -1, y: -1 }, 'step-end'), f(90.5, { o: 0 }), f(850, { o: 0 })],
        fxBar1: [f(0, { o: 1 }), f(80, { o: 1, s: 1.08 }, FALL), f(170, { o: 1, s: 0.2, r: -90 }, 'step-end'), f(175, { o: 0, s: 0.2, r: -90 }), f(850, { o: 0, s: 0.2, r: -90 })],
        handle: [f(0, { o: 0, x: -8.6, y: -8.6, s: 1.45 }, 'step-end'), f(90, { o: 1, x: -9.6, y: -9.6, s: 1.45 }, FALL), f(230, { o: 1, x: 0.6, y: 0.6 }, OUT), f(300, { o: 1, x: 1.6, y: 1.6 }), f(410, { o: 1, x: -0.4, y: -0.4 }), f(510, { o: 1 }), f(850, { o: 1 })],
        fxHandle: [f(0, { o: 0, x: -8.6, y: -8.6, s: 1.45 }, 'step-end'), f(90, { o: 1, x: -9.6, y: -9.6, s: 1.45 }, FALL), f(230, { o: 1, x: 0.6, y: 0.6 }, 'step-end'), f(230.5, { o: 0 }), f(850, { o: 0 })],
        glass: [f(0), f(230, {}, OUT), f(300, { x: 0.9, y: 0.9, r: 3 }), f(410, { x: -0.3, y: -0.3 }), f(520), f(850)],
      },
    }),
  ],
  // Sidebar open, closed. The panel is pushed in until only its edge is left.
  sidebarState: [
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.35 }, { t: 250, v: 1 }],
      pan: ['panel', 'x', 0.05],
      tracks: {
        panel: [f(0), f(80, { x: -0.9 }, FALL), f(250, { x: 4 }, OUT), f(310, { x: 4.6 }), f(420, { x: 3.6 }), f(520, { x: 4 }), f(850, { x: 4 })],
        code: [f(0), f(130), f(330, { x: 2.2 }), f(440, { x: 1.5 }), f(540, { x: 1.8 }), f(850, { x: 1.8 })],
        page: [f(0), f(250, {}, OUT), f(310, { x: 1.2, r: 0.8 }), f(420, { x: -0.4 }), f(520), f(850)],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 80, v: 0.35 }, { t: 250, v: 1 }],
      pan: ['panel', 'x', 0.05],
      tracks: {
        // It slides out and pushes the text aside.
        panel: [f(0, { x: 4 }), f(80, { x: 4.6 }, FALL), f(250, {}, OUT), f(310, { x: -0.9 }), f(420, { x: 0.4 }), f(520), f(850)],
        code: [f(0, { x: 1.8 }), f(200, { x: 1.8 }, OUT), f(310, { x: -1 }), f(430, { x: 0.3 }), f(530), f(850)],
        page: [f(0), f(250, {}, OUT), f(310, { x: -1.2, r: -0.8 }), f(420, { x: 0.4 }), f(520), f(850)],
      },
    }),
  ],
  // Plain sidebar, closed. The panel shrinks to a handle at the edge and is pulled out by it.
  panelState: [
    () => ({
      total: 850,
      hits: [{ t: 200, v: 1 }, { t: 360, v: 0.4 }],
      pan: ['panel', 'x', 0.05],
      tracks: {
        panel: [f(0), f(70, { x: -0.8 }, FALL), f(200, { x: 4.4, sy: 0.6 }, OUT), f(270, { x: 3, sy: 0.28 }), f(360, { x: 4.1, sy: 0.46 }), f(460, { x: 3.8, sy: 0.38 }), f(560, { x: 4, sy: 0.4 }), f(850, { x: 4, sy: 0.4 })],
        page: [f(0), f(200, {}, OUT), f(265, { x: 1.2, sx: 0.98 }), f(370, { x: -0.5 }), f(480, { x: 0.2 }), f(570), f(850)],
      },
    }),
    () => ({
      total: 850,
      hits: [{ t: 90, v: 0.45 }, { t: 270, v: 1 }],
      pan: ['panel', 'x', 0.05],
      tracks: {
        panel: [f(0, { x: 4, sy: 0.4 }), f(90, { x: 4.6, sy: 0.34 }, FALL), f(200, { x: 0.8, sy: 0.55 }), f(270, { x: -0.6, sy: 1 }, OUT), f(330, { x: -1.3 }), f(440, { x: 0.5 }), f(540, { x: -0.2 }), f(630), f(850)],
        page: [f(0), f(90, { x: 0.4 }), f(270, {}, OUT), f(330, { x: -0.9, sy: 1.02 }), f(440, { x: 0.3, sy: 0.99 }), f(540), f(850)],
      },
    }),
  ],
}
