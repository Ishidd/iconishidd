// node site/sounds.mjs: takes the sounds out of lab/index.html and writes them as MP3 to lab/.cache/mp3. Needs ffmpeg.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

// A build without the recordings is silent and must never reach the website or the packages.
if (!fs.existsSync(new URL('../lab/sources.json', import.meta.url))) throw new Error('lab/sources.json is missing, so the sounds are empty')
const out = new URL('../lab/.cache/mp3/', import.meta.url)
const lab = fs.readFileSync(new URL('../lab/index.html', import.meta.url), 'utf8')
const from = lab.indexOf('const DATA = ') + 13
const data = JSON.parse(lab.slice(from, lab.indexOf('</script>', from)))
fs.mkdirSync(out, { recursive: true })

const jobs = Object.entries(data).flatMap(([id, { clips: [clip] }]) => [[id, clip.wav], ...(clip.back ? [[`${id}.back`, clip.back.wav]] : [])])
const count = jobs.length
async function work() {
  for (let job; (job = jobs.pop()); ) {
    const [name, wav] = job
    await new Promise((done, fail) => {
      const run = spawn('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-b:a', '96k', fileURLToPath(new URL(`${name}.mp3`, out))])
      run.on('error', fail)
      run.on('close', code => (code ? fail(new Error(`ffmpeg failed for ${name}`)) : done()))
      run.stdin.end(Buffer.from(wav, 'base64'))
    })
  }
}
await Promise.all(Array.from({ length: 8 }, work))
console.log(`${count} sounds`)
