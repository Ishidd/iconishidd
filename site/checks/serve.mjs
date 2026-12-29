// Serves site/dist, because sounds cannot be loaded from a file. SITE=https://... checks a website that is online.
import fs from 'node:fs'
import http from 'node:http'
const types = { html: 'text/html', mp3: 'audio/mpeg', png: 'image/png' }
export async function serve() {
  if (process.env.SITE) return { url: process.env.SITE, close() {} }
  const server = http.createServer((ask, answer) => {
    const path = new URL(ask.url, 'http://x').pathname
    const file = new URL('../dist' + (path === '/' ? '/index.html' : path), import.meta.url)
    if (!fs.existsSync(file)) return answer.writeHead(404).end()
    answer.writeHead(200, { 'content-type': types[file.pathname.split('.').pop()] ?? 'application/octet-stream' }).end(fs.readFileSync(file))
  }).listen(0, '127.0.0.1')
  await new Promise(ready => server.once('listening', ready))
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() }
}
