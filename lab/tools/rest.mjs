// node lab/tools/rest.mjs umbrella pill   (after npm run build)
// Compares icons at rest with the original Solar drawing. A few pixels at edges are fine.
import fs from 'node:fs'
import { open } from '../checks/browser.mjs'

const solar = JSON.parse(fs.readFileSync('node_modules/@iconify-json/solar/icons.json')).icons
const names = Function(`return ${fs.readFileSync('lab/build.mjs', 'utf8').match(/const names = (\{[\s\S]*?\n\})/)[1]}`)()
const { page, close } = await open()
for (const [style, solarStyle] of [['outline', 'linear'], ['solid', 'bold'], ['tonal', 'bold-duotone']]) {
  await page.click(`[value=${style}]`)
  const want = Object.fromEntries(process.argv.slice(2).map(id => [id, solar[`${names[id] ?? id}-${solarStyle}`]?.body]))
  const out = await page.evaluate(async ({ want, style }) => {
    const rows = []
    for (const [id, body] of Object.entries(want)) {
      if (!body) { rows.push(`${id}: no original`); continue }
      const art = style === 'outline' ? `<g transform="matrix(.925 0 0 .925 .9 .9)">${body.replaceAll('stroke-width="1.5"', 'stroke-width="1.6216"')}</g>` : body
      const theirs = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${art}</svg>`, 'image/svg+xml').documentElement
      const n = lab.other(await lab.look(lab.button(id).querySelector('svg')), await lab.look(document.importNode(theirs, true)))
      if (n > 5) rows.push(`${id}: ${n} px`)
    }
    return rows
  }, { want, style })
  console.log(style, out.join(', ') || 'all the same')
}
await close()
