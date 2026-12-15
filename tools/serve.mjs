import {createServer} from 'node:http'
import {open} from 'node:fs/promises'
import {pipeline} from 'node:stream/promises'

const game = new URL('../Paris.html', import.meta.url)
const routes = new Set(['/', '/Paris.html', '/Play.html', '/index.html'])

// Only serve the standalone game. Keep project files and references private.
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  if (path === '/favicon.ico') return res.writeHead(204).end()
  if (!routes.has(path)) return res.writeHead(404).end()
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.writeHead(405, {Allow: 'GET, HEAD'}).end()
  }
  let file
  try {
    file = await open(game)
    const {size} = await file.stat()
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': size,
      'Cache-Control': 'no-store'
    })
    if (req.method === 'HEAD') return res.end()
    await pipeline(file.createReadStream({autoClose: false}), res)
  } catch (err) {
    if (!res.headersSent) res.writeHead(503).end('Run npm run city to build Paris.html.')
    else res.destroy()
  } finally {
    await file?.close()
  }
})

server.listen(5173, '127.0.0.1', () => console.log('A Pinch of Paris · http://localhost:5173/'))
