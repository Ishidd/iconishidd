import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { cache, run } from './prepare.mjs'

const folder = path.join(cache, 'one')
fs.mkdirSync(folder, { recursive: true })
const out = '../../../lab/.cache/native/one'
run(`node node_modules/expo/bin/cli export:embed --platform android --entry-file one.js --dev false --max-workers 2 --bundle-output ${out}/app.bundle --sourcemap-output ${out}/app.map --assets-dest ${out}/assets`, { stdio: 'inherit' })
const map = JSON.parse(fs.readFileSync(path.join(folder, 'app.map')))
const sources = map.sources ?? map.sections.flatMap(section => section.map.sources)
const modules = sources.map(file => file.replaceAll('\\', '/')).filter(file => file.includes('iconishidd/dist/')).map(file => path.basename(file)).sort()
assert.deepEqual(modules.filter(file => file.endsWith('.js')), ['audio.js', 'bell.js', 'motion.js', 'native.js'])
const assets = path.join(folder, 'assets')
const mp3 = fs.readdirSync(assets, { recursive: true }).filter(file => file.endsWith('.mp3'))
assert.equal(mp3.length, 1)
assert.deepEqual(fs.readFileSync(path.join(assets, mp3[0])), fs.readFileSync('node_modules/iconishidd/dist/native/sounds/bell.mp3'))
console.log(`One Bell, ${fs.statSync(path.join(folder, 'app.bundle')).size} bytes of Android JS including dependencies, one ${fs.statSync(path.join(assets, mp3[0])).size} byte MP3`)
