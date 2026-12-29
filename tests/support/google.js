// Stands in for Google, YouTube and the published snapshot, so tests are fast and never depend on them
import { EXTRA, HIDDEN, grid } from "./sheet.js"

const LOGIN = "<!doctype html><title>Google Sheets: Sign-in</title><form>Sign in, please</form>"
const letters = (s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1
function slice(cells, range) {
  const [, c1, r1, c2, r2] = range.match(/^([A-Z]+)(\d+):([A-Z]+)(\d*)$/)
  return cells.slice(r1 - 1, r2 || undefined).map((r) => Array.from({ length: letters(c2) - letters(c1) + 1 }, (_, i) => r[letters(c1) + i] ?? ""))
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")

// google and snapshot can also be "down" (no connection), "hang" (never answers) or an HTTP status.
// The returned object can be changed during a test, e.g. google.google = "down".
function fail(route, mode) {
  if (mode === "down") return route.abort(), true
  if (mode === "hang") return true
  if (typeof mode === "number") return route.fulfill({ status: mode, body: "" }), true
  return false
}

export async function mockGoogle(page, { google = "ok", snapshot = null, cells = grid() } = {}) {
  const state = { google, snapshot, cells, requests: 0 }
  await page.route(/^https:\/\/(docs|doc-)[^/]*google/, (route) => {
    state.requests++
    if (fail(route, state.google)) return
    const url = new URL(route.request().url())
    const headers = { "access-control-allow-origin": "*" }
    const range = url.searchParams.get("range")
    const part = slice(state.cells, range)
    if (url.pathname.includes("htmlembed")) {
      if (state.privateSheet) return route.fulfill({ headers, contentType: "text/html", body: LOGIN })
      const first = Number(range.match(/\d+/)[0])
      const body = part.map((r, i) => {
        const cell = r.map((text) => {
          const links = HIDDEN[text]
          return `<td>${links ? text.split("; ").map((label, n) => `<a href="https://www.google.com/url?q=${encodeURIComponent(links[n])}&amp;sa=D">${label}</a>`).join("; ") : esc(text)}</td>`
        }).join("")
        return `<tr><th id="646756454R${first - 1 + i}"><div>${first + i}</div></th>${cell}</tr>`
      }).join("")
      return route.fulfill({ headers, contentType: "text/html", body: `<table><tbody>${body}</tbody></table>` })
    }
    if (state.privateSheet) return route.fulfill({ headers, contentType: "text/html", body: LOGIN })
    return route.fulfill({ headers, contentType: "text/csv", body: part.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",")).join("\r\n") })
  })
  await page.route("**/snapshot.json", (route) => {
    if (fail(route, state.snapshot ?? 404)) return
    return typeof state.snapshot === "string" ? route.fulfill({ body: state.snapshot }) : route.fulfill({ json: state.snapshot })
  })
  await page.route("**/extraLinks.json", (route) => route.fulfill({ json: EXTRA }))
  // "removed" videos get the small grey image YouTube answers with
  await page.route("https://i.ytimg.com/**", (route) => {
    const small = route.request().url().includes("sethmeyers1")
    route.fulfill({ contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="${small ? 120 : 320}" height="${small ? 90 : 180}"><rect width="100%" height="100%" fill="gray"/></svg>` })
  })
  return state
}
