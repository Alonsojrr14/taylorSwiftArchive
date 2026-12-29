// Static server for the tests, serving the repository root like GitHub Pages does
import { createServer } from "node:http"
import { readFile } from "node:fs"
import { extname, join, normalize } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../..", import.meta.url))
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".ico": "image/x-icon" }

createServer((request, response) => {
  // Imitates a connection that never answers, for one test at a time: cookie "hang=all" or "hang=files" (all but the page)
  const hang = request.headers.cookie?.match(/hang=(\w+)/)?.[1]
  if (hang === "all" || (hang === "files" && /\.\w+$/.test(request.url))) return
  const path = decodeURIComponent(new URL(request.url, "http://x").pathname).replace(/^\/taylorSwiftArchive(?=\/)/, "") // same address as on GitHub Pages
  const file = join(root, normalize(path.endsWith("/") ? `${path}index.html` : path))
  readFile(file, (error, data) => {
    response.writeHead(error ? 404 : 200, { "content-type": types[extname(file)] || "application/octet-stream" })
    response.end(error ? "" : data)
  })
}).listen(5300, "localhost", 511)
