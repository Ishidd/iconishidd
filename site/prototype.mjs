// node site/prototype.mjs: writes the website into site/dist: one page and one file per sound. Needs lab/index.html and the sounds of site/sounds.mjs.
import fs from 'node:fs'
import { address, catalog, donate, published, repo } from './catalog.mjs'

const at = path => new URL(path, import.meta.url)
const read = path => fs.readFileSync(at(path), 'utf8')
const lab = read('../lab/index.html')
const from = lab.indexOf('const DATA = ') + 13
const data = JSON.parse(lab.slice(from, lab.indexOf('</script>', from)))

const solar = new Function(`return ${/const names = (\{[\s\S]*?\n\})/.exec(read('../lab/build.mjs'))[1]}`)()
const icons = catalog.map(icon => {
  const { art } = data[icon.id]
  const words = [icon.title, icon.name, icon.id, icon.kind, icon.text, solar[icon.id] ?? ''].join(' ').toLowerCase()
  return { ...icon, art, words }
})

const module = path => read(path).replace(/^export /gm, '').replace(/^import .*$/gm, '')
// The lab keeps its own scope, because it uses some of the same names as the page.
const inner = ['../lab/player.js', '../lab/motions.js', '../lab/states.js'].map(module).join('\n')
const script = `const { plan, play, hold, motions, states } = (() => {\n${inner}\nreturn { plan, play, hold, motions, states }\n})()\n${module('page.js')}`
const mark = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0d9488"/><circle cx="19.5" cy="8.5" r="3" fill="#fff"/><path d="M16 15.5v9" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>'
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c')
const html = read('page.html')
  .replace('/*FONT*/', () => `data:font/woff2;base64,${fs.readFileSync(at('figtree.woff2')).toString('base64')}`)
  .replaceAll('<!--MARK-->', () => mark)
  .replaceAll('/*ADDRESS*/', () => address)
  .replaceAll('/*REPO*/', () => repo)
  .replace('/*ICON*/', () => `data:image/svg+xml,${encodeURIComponent(mark.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}`)
  .replace('/*DATA*/', () => `const ADDRESS = ${json(address)}\nconst REPO = ${json(repo)}\nconst DONATE = ${json(donate)}\nconst ICONS = ${json(icons)}\nconst PUBLISHED = ${json(published)}`)
  .replace('/*SCRIPT*/', () => script)
// Everything in dist is written by this script, so old sounds go first.
fs.rmSync(at('dist'), { recursive: true, force: true })
fs.mkdirSync(at('dist/sounds'), { recursive: true })
const sounds = catalog.flatMap(({ id, two }) => (two ? [id, `${id}.back`] : [id]))
for (const name of sounds) fs.copyFileSync(at(`../lab/.cache/mp3/${name}.mp3`), at(`dist/sounds/${name}.mp3`))
// The picture for links in chats. site/readme.mjs draws it.
if (fs.existsSync(at('../assets/readme/share.png'))) fs.copyFileSync(at('../assets/readme/share.png'), at('dist/share.png'))
fs.writeFileSync(at('dist/index.html'), html)
console.log(`site/dist/index.html ${(html.length / 1e6).toFixed(1)} MB, ${icons.length} icons, ${sounds.length} sounds`)
