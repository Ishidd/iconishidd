// node packages/build.mjs: writes the packages from lab/ and from the src folders. Never edit what it writes.
// Run `npm run build` before it.
import fs from 'node:fs'
import { DOMParser } from '@xmldom/xmldom'
import { svgPathProperties } from 'svg-path-properties'
import { motions } from '../lab/motions.js'
import { states } from '../lab/states.js'
import { address, catalog } from '../site/catalog.mjs'

const root = new URL('../', import.meta.url)
const read = file => fs.readFileSync(new URL(file, root), 'utf8').replaceAll('\r\n', '\n')
const age = file => fs.statSync(new URL(file, root), { throwIfNoEntry: false })?.mtimeMs ?? 0

// ---- what every package needs

const mp3 = name => `lab/.cache/mp3/${name}.mp3`
const files = catalog.flatMap(({ id, two }) => (two ? [id, `${id}.back`] : [id]))
if (files.some(name => age(mp3(name)) < age('lab/index.html'))) await import('../site/sounds.mjs')

const lab = read('lab/index.html')
const from = lab.indexOf('const DATA = ') + 13
const data = JSON.parse(lab.slice(from, lab.indexOf('</script>', from)))

const round = value => JSON.parse(JSON.stringify(value, (_, inner) => (typeof inner === 'number' ? Math.round(inner * 10000) / 10000 : inner)))
const icons = catalog.map(({ id, name, title, text, two }) => ({
  name,
  title,
  text,
  two,
  file: name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, '-').toLowerCase(),
  // Only the inside of the svg. The packages write the element around it.
  art: Object.fromEntries(['outline', 'solid', 'tonal'].map(style => [style, data[id].art[style].replace(/^<svg[^>]*>|<\/svg>$/g, '')])),
  motions: (two ? states[id] : [motions[id]]).map(make => {
    const { total, step, tracks } = make()
    return round({ total, step, tracks })
  }),
  sounds: (two ? [id, `${id}.back`] : [id]).map(sound => fs.readFileSync(new URL(mp3(sound), root))),
}))
const twice = icons.filter(({ file }, i) => icons.findIndex(other => other.file === file) !== i)
if (twice.length) throw new Error(`Files used twice: ${twice.map(icon => icon.file)}`)
const empty = icons.filter(({ sounds }) => sounds.some(sound => sound.length < 1000))
if (empty.length) throw new Error(`Without sound: ${empty.map(icon => icon.file)}`)

// ---- npm: plain JavaScript, React and Vue

const npm = new URL('packages/npm/', root)
const banner = `/*! iconishidd, ${address} | code MIT | icons CC BY 4.0, based on Solar by 480 Design */\n`
fs.rmSync(new URL('dist', npm), { recursive: true, force: true })
const write = (file, text) => {
  const url = new URL(`dist/${file}`, npm)
  fs.mkdirSync(new URL('.', url), { recursive: true })
  fs.writeFileSync(url, `${banner}${text.trim()}\n`)
}
const js = value => JSON.stringify(value).replace(/"([a-zA-Z_]\w*)":/g, '$1:')
const quote = text => `'${text.replace(/[\\']/g, '\\$&')}'`
const lower = name => `${name[0].toLowerCase()}${name.slice(1)}Icon`
const lines = make => icons.map(make).join('\n')
const about = ({ title, text, two }) => `/** ${title}. ${text}${two ? ' Two states.' : ''} */`

write('player.js', read('lab/player.js'))
write('core.js', read('packages/npm/src/core.js'))
write('dom.js', read('packages/npm/src/dom.js'))
write('react/create.js', read('packages/npm/src/react.js'))
write('vue/create.js', read('packages/npm/src/vue.js'))

for (const icon of icons) {
  const parts = icon.sounds.map((_, back) => `${icon.file}${back ? '-back' : ''}`)
  // Each sound is loaded alone, and only when it is needed.
  parts.forEach((part, i) => write(`sounds/${part}.js`, `export default '${icon.sounds[i].toString('base64')}'`))
  write(`icons/${icon.file}.js`, `export const ${lower(icon.name)} = {
  art: {
${Object.entries(icon.art).map(([style, svg]) => `    ${style}: ${quote(svg)},`).join('\n')}
  },
  motions: ${js(icon.motions)},
  sounds: [${parts.map(part => `() => import('../sounds/${part}.js')`).join(', ')}],
}`)
  write(`react/${icon.file}.js`, `'use client'
import { ${lower(icon.name)} } from '../icons/${icon.file}.js'
import { create } from './create.js'
export const ${icon.name}Icon = /*#__PURE__*/ create('${icon.name}Icon', ${lower(icon.name)})`)
}

write('index.js', `export { icon } from './dom.js'
export { sound } from './core.js'
${lines(({ name, file }) => `export { ${lower(name)} } from './icons/${file}.js'`)}`)
write('react.js', `export { sound } from './core.js'
${lines(({ name, file }) => `export { ${name}Icon } from './react/${file}.js'`)}`)
write('vue.js', `import { create } from './vue/create.js'
${lines(({ name, file }) => `import { ${lower(name)} } from './icons/${file}.js'`)}
export { sound } from './core.js'
${lines(({ name }) => `export const ${name}Icon = /*#__PURE__*/ create('${name}Icon', ${lower(name)})`)}`)

write('core.d.ts', read('packages/npm/src/core.d.ts'))
write('index.d.ts', `${read('packages/npm/src/dom.d.ts')}\n${lines(icon => `${about(icon)}\nexport const ${lower(icon.name)}: IconData`)}`)
write('react.d.ts', `${read('packages/npm/src/react.d.ts')}\n${lines(icon => `${about(icon)}\nexport const ${icon.name}Icon: ${icon.two ? 'ToggleIcon' : 'Icon'}`)}`)
write('vue.d.ts', `${read('packages/npm/src/vue.d.ts')}\n${lines(icon => `${about(icon)}\nexport const ${icon.name}Icon: ${icon.two ? 'ToggleIcon' : 'Icon'}`)}`)

// ---- React Native

// Parse once here. Native only needs the elements, their props and the tracks they follow.
function drawing(svg, tracks) {
  const root = new DOMParser().parseFromString(`<svg>${svg}</svg>`, 'image/svg+xml').documentElement
  const defs = []
  function element(node, inheritedDash, inMask) {
    const tag = node.tagName
    const props = {}
    const part = node.getAttribute('data-part')
    const moving = tracks[part]
    const dash = moving?.[0].d !== undefined ? part : inheritedDash
    const result = { tag, props }
    for (const { name, value } of node.attributes) {
      if (['data-part', 'style', 'pathLength'].includes(name)) continue
      props[name.replace(/-(\w)/g, (_, letter) => letter.toUpperCase())] = value
    }
    if (moving) {
      result.part = part
      result.origin = node.getAttribute('style')?.match(/-?[\d.]+(?=px)/g)?.map(Number) ?? [0, 0]
    }
    // A dash can be inherited from a group. Its units depend on the individual path.
    if (dash && node.hasAttribute('pathLength')) {
      const length = tag === 'circle' ? 2 * Math.PI * props.r : new svgPathProperties(props.d).getTotalLength()
      result.dash = dash
      result.unit = round(length / Number(node.getAttribute('pathLength')))
      props.strokeDasharray = [result.unit, result.unit * 2]
    }
    if (node.children.length) result.children = Array.from(node.children, child => element(child, dash, inMask || tag === 'mask')).filter(Boolean)
    // Android composites a shape's fill and stroke separately. Fade their combined image.
    if (props.opacity && props.fill && props.stroke === props.fill) {
      const opacity = props.opacity
      delete props.opacity
      return { tag: 'g', props: { opacity }, children: [result] }
    }
    // react-native-svg MaskView.saveDefinition() does not recurse into nested masks or clips.
    if (inMask && (tag === 'clipPath' || tag === 'mask')) {
      defs.push(result)
      return null
    }
    return result
  }
  const body = Array.from(root.children, child => element(child, undefined, false)).filter(Boolean)
  return [...defs, ...body]
}

function nativeMotions(motions) {
  return JSON.stringify(motions, (key, value) => {
    if (key !== 'e' || value === 'linear' || value === 'step-end') return value
    if (!value.startsWith('cubic-bezier(')) throw new Error(`Unknown easing: ${value}`)
    return value.slice(13, -1).split(',').map(Number)
  })
}

for (const file of ['native.js', 'native.d.ts', 'motion.js', 'audio.js']) write(`native/${file}`, read(`packages/npm/src/${file}`))
for (const icon of icons) {
  const art = Object.fromEntries(Object.entries(icon.art).map(([style, svg]) => [style, drawing(svg, icon.motions[0].tracks)]))
  const sounds = icon.sounds.map((bytes, index) => {
    const file = `native/sounds/${icon.file}${index ? '-back' : ''}.mp3`
    const url = new URL(`dist/${file}`, npm)
    fs.mkdirSync(new URL('.', url), { recursive: true })
    fs.writeFileSync(url, bytes)
    return `() => require('./sounds/${file.split('/').at(-1)}')`
  })
  write(`native/${icon.file}.js`, `import { create } from './native.js'
export const ${icon.name}Icon = create('${icon.name}Icon', {
  art: ${js(art)},
  motions: ${nativeMotions(icon.motions)},
  sounds: [${sounds.join(', ')}],
})`)
  write(`native/${icon.file}.d.ts`, `import type { Icon, ToggleIcon } from './native.js'
${about(icon)}
export const ${icon.name}Icon: ${icon.two ? 'ToggleIcon' : 'Icon'}`)
}

for (const file of ['LICENSE', 'LICENSE-ICONS']) fs.writeFileSync(new URL(file, npm), read(file))
// The font belongs to the website and is not in the package.
fs.writeFileSync(new URL('LICENSE-THIRD-PARTY', npm), read('LICENSE-THIRD-PARTY').split(/\n-{20,}\n/).filter(part => !part.includes('Figtree')).join(`\n${'-'.repeat(70)}\n`))

console.log(`${icons.length} icons and ${icons.flatMap(icon => icon.sounds).length} sounds in packages/npm`)
