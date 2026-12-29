// Writes snapshot.json, the copy of the sheet that new visitors see first.
// Usage: npm install && npm run snapshot
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import vm from "node:vm"
import { DOMParser } from "linkedom"

const root = new URL("../", import.meta.url)
const read = (name) => readFileSync(new URL(name, root), "utf8")

// data.js is a browser script: give it the few browser features it uses
const context = vm.createContext({
  URL, AbortSignal, DOMParser, console,
  fetch: (url) => (url === "extraLinks.json" ? new Response(read(url)) : fetch(url)),
})
const items = JSON.parse(await vm.runInContext(`${read("data.js")}\n;fetchLiveItems().then(JSON.stringify)`, context))

// Never replace a good copy with a broken one
const old = existsSync(new URL("snapshot.json", root)) ? JSON.parse(read("snapshot.json")).items : []
const links = (list) => list.reduce((sum, item) => sum + item.links.length + item.archives.length, 0)
if (!items.length || items.length < old.length * .9 || links(items) < links(old) * .9) {
  throw new Error(`Suspicious data, snapshot kept: ${items.length} items and ${links(items)} links (before: ${old.length} and ${links(old)})`)
}

if (JSON.stringify(items) === JSON.stringify(old)) console.log("No changes")
else {
  writeFileSync(new URL("snapshot.json", root), JSON.stringify({ savedAt: Date.now(), items }))
  console.log(`snapshot.json: ${items.length} items, ${links(items)} links`)
}
