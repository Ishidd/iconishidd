import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { PNG } from 'pngjs'
import { WebSocketServer } from 'ws'

process.chdir(import.meta.dirname)
export const cache = path.resolve('../../../lab/.cache/native')
const serial = process.env.ANDROID_SERIAL ?? 'emulator-5586'
const adb = (...args) => execFileSync('adb', ['-s', serial, ...args], { timeout: 45000, maxBuffer: 16000000 })
const shell = (...args) => adb('shell', ...args).toString().trim()
const screen = () => PNG.sync.read(adb('exec-out', 'screencap', '-p'))
const save = (name, png) => fs.writeFileSync(path.join(cache, name + '.png'), PNG.sync.write(png))
const scale = () => shell('settings', 'get', 'global', 'transition_animation_scale')
const reduce = value => shell('settings', value === 'null' ? 'delete' : 'put', 'global', 'transition_animation_scale', ...(value === 'null' ? [] : [value]))

export async function device(silent, check) {
  assert.equal(adb('emu', 'avd', 'name').toString().split('\n')[0].trim(), 'iconishidd', 'Use a dedicated AVD named iconishidd')
  const original = scale()
  // Use a fresh URL so that Expo Go cannot open a previous test bundle from disk.
  const port = 10000 + process.pid % 30000
  const server = new WebSocketServer({ port: 8293, host: '127.0.0.1' })
  const log = fs.openSync(path.join(cache, 'metro.log'), 'w')
  const metro = spawn(process.execPath, ['node_modules/expo/bin/cli', 'start', '--go', '--localhost', '--max-workers', '2', '--port', String(port)], {
    env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_OFFLINE: '1', CI: '1', CHECK_DEVICE: silent ? 'silent' : 'full' },
    stdio: ['ignore', log, log], windowsHide: true,
  })
  let socket
  try {
    for (const p of [port, 8293]) adb('reverse', 'tcp:' + p, 'tcp:' + p)
    reduce('1')
    const url = 'http://127.0.0.1:' + port
    for (let i = 0; i < 60; i++) {
      if (metro.exitCode !== null) throw Error('Metro failed. See metro.log')
      if (await fetch(url + '/status').then(r => r.ok, () => false)) break
      await wait(500)
    }
    const connected = once(server, 'connection', { signal: AbortSignal.timeout(120000) })
    shell('am', 'force-stop', 'host.exp.exponent')
    shell('am', 'start', '-a', 'android.intent.action.VIEW', '-d', 'exp://127.0.0.1:' + port, 'host.exp.exponent')
    console.log('Opening Expo Go', silent ? 'without expo-audio' : '')
    const [client] = await connected
    socket = client
    const receive = async () => JSON.parse((await once(socket, 'message', { signal: AbortSignal.timeout(25000) }))[0])
    assert.equal(await receive(), 'connected')
    const ask = message => {
      const reply = receive()
      socket.send(JSON.stringify(message))
      return reply
    }
    let top
    const shot = () => {
      const png = screen()
      for (let y = 0; y < png.height; y++) {
        const i = (y * png.width + 2) * 4
        if (png.data[i] === 255 && !png.data[i + 1] && png.data[i + 2] === 255) {
          top = y + 4
          return png
        }
      }
      throw Error('The pink origin was not visible')
    }
    const tap = (x, row) => shell('input', 'tap', String(x), String(top + row * 96 + 48))
    await wait(800)
    // Expo Go shows its developer menu on first launch.
    const start = screen()
    if (start.data[(start.width * 1000 + 10) * 4] < 180) {
      if (start.data[(start.width * 2220 + 540) * 4] < 60) {
        shell('input', 'tap', '540', '2220')
        await wait(1000)
      }
      shell('input', 'tap', '540', '400')
      await wait(1200)
    }
    await check({ ask, tap, shot, save, reduce, get top() { return top } })
  } catch (error) {
    save('failure', screen())
    throw error
  } finally {
    socket?.terminate()
    server.close()
    metro.kill()
    fs.closeSync(log)
    shell('am', 'force-stop', 'host.exp.exponent')
    reduce(original)
    for (const p of [port, 8293]) adb('reverse', '--remove', 'tcp:' + p)
  }
}

export async function cold(app) {
  await app.ask({ id: 'press' })
  await wait(500)
  app.shot()
  await app.ask('on')
  const y = String(app.top + 48)
  shell('input', 'swipe', '48', y, '48', y, '100')
  // The player can outlive the motion. Wait for disposal independently of playback time.
  const deadline = Date.now() + 4000
  let result
  do {
    await wait(100)
    result = await app.ask('counts')
  } while (!result.removed && Date.now() < deadline)
  console.log('Cold Bell, seek ms', Math.round(result.offsets[0] * 1000), 'playing ms', result.playMs[0])
  assert.equal(result.playing, 1)
  assert.equal(result.removed, 1)
  assert(result.playMs[0] >= 0 && result.playMs[0] < result.durations[0])
}

export async function presses(app, silent = false) {
  const { ask, tap, shot, reduce } = app
  await ask({ id: 'press' })
  await wait(500)
  function pose(row) {
    const png = shot()
    const icon = new PNG({ width: 96, height: 96 })
    PNG.bitblt(png, icon, 0, app.top + row * 96, 96, 96, 0, 0)
    return icon.data
  }
  assert.deepEqual(await ask('interrupt'), [2, 200, 0.4, 0.7, -81, -42, 18])
  const closed = pose(1)
  const press = async (x, row) => {
    tap(x, row)
    await wait(1350)
    const result = await ask('counts')
    const off = result.offsets.at(-1)
    console.log('tap', x, row, 'loads', result.loads, 'starts', result.starts, 'playing', result.playing, 'offsetMs', off === undefined ? '-' : Math.round(off * 1000), 'playMs', result.playMs.at(-1) ?? '-', 'duration', result.durations.at(-1))
    return result
  }
  tap(120, 0)
  await wait(400)
  const outside = await ask('counts')
  assert.equal(outside.presses, 1)
  assert.equal(outside.durations.length, 0)
  const quiet = await press(48, 0)
  assert.equal(quiet.audio, !silent)
  assert(!quiet.enabled && !quiet.loads && !quiet.starts && quiet.presses === 2 && quiet.durations.length === 1)
  assert.equal(await ask('on'), true)
  const first = await press(48, 0)
  assert.equal(first.presses, 3)
  if (silent) {
    assert.equal(first.loads, 0)
    assert.equal(first.durations.length, 2)
    console.log('Without expo-audio the icon still moves on press')
    return
  }
  let n = 0
  function check(counts) {
    n++
    assert.equal(counts.starts, n)
    assert.equal(counts.playing, n)
    assert.equal(counts.loads, n)
    assert(counts.offsets.at(-1) >= 0)
    assert.equal(counts.playMs.length, n)
    assert(counts.playMs.at(-1) >= 0 && counts.playMs.at(-1) < counts.durations.at(-1))
  }
  check(first)
  check(await press(230, 1))
  const open = pose(1)
  assert(!closed.equals(open))
  check(await press(48, 1))
  assert(closed.equals(pose(1)))
  check(await press(48, 2))
  assert(open.equals(pose(2)))
  check(await press(48, 2))
  assert(closed.equals(pose(2)))
  assert.equal((await press(48, 3)).starts, n)
  assert(open.equals(pose(1)))
  check(await press(48, 4))
  assert.equal((await press(48, 6)).starts, n)
  reduce('0')
  await wait(500)
  const calm = await press(48, 1)
  check(calm)
  assert(calm.reduced && calm.durations.at(-1) === 300)
  assert(closed.equals(pose(1)))
  assert.equal(await ask('off'), false)
  // Reanimated reads the setting once, when the app starts. Icons that appear later have to know it too.
  const fades = async () => {
    const before = (await ask('counts')).durations.length
    const { durations } = await press(48, 0)
    assert.equal(durations.length, before + 1)
    assert.equal(durations.at(-1), 300)
  }
  await ask({ id: 'again' })
  await wait(500)
  await fades()
  reduce('1')
  await wait(500)
  // The setting changes while an icon still waits for the answer. The old answer must not win.
  await ask({ id: 'late', late: true })
  reduce('0')
  await wait(2500)
  await fades()
  reduce('1')
  await wait(500)
  const off = await press(48, 0)
  assert.equal(off.loads, n)
  assert.equal(off.starts, n)
  await ask('on')
  const y = String(app.top + 48)
  shell('input', 'swipe', '48', y, '48', String(app.top + 480), '250')
  await wait(500)
  const scroll = await ask('counts')
  assert.equal(scroll.loads, n + 1)
  assert.equal(scroll.starts, n)
  assert.equal(scroll.removed, scroll.loads)
  tap(48, 0)
  for (let i = 0; i < 30 && (await ask('counts')).loads === scroll.loads; i++) await wait(50)
  await ask('off')
  await wait(500)
  const stopped = await ask('counts')
  assert.equal(stopped.loads, n + 2)
  assert.equal(stopped.removed, stopped.loads)
  await ask('on')
  tap(48, 0)
  for (let i = 0; i < 40 && (await ask('counts')).playing === stopped.playing; i++) await wait(50)
  const live = await ask('counts')
  assert.equal(live.playing, stopped.playing + 1)
  assert.equal(live.removed, live.loads - 1)
  await ask('remove')
  const gone = await ask('counts')
  assert.equal(gone.removed, gone.loads)
  // What JavaScript says is not enough. Android has to let go of the players as well.
  await wait(500)
  const log = shell('logcat', '-d', '--pid=' + shell('pidof', 'host.exp.exponent'), '-s', 'ExoPlayerImpl')
  const [made, released] = ['Init', 'Release'].map(word => log.split(`: ${word} `).length - 1)
  console.log('Android players made', made, 'released', released)
  assert.equal(made, gone.loads)
  assert.equal(released, made)
  console.log('Interrupted rotation, blend, step, outside tap and unmount during playback')
  console.log('Cancelled swipe stayed silent and sound.off released all players')
  console.log('Pressable, IconPressable, controlled and free toggles, ref, disabled, reduced motion, sound on and off')
}
