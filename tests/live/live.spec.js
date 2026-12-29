// Against the real sheet. Reads it with its own parser, so a mistake in the site's reading shows up here.
import { readFileSync } from "node:fs"
import { expect, test } from "@playwright/test"
import { Site } from "../support/site.js"

const SHEET = "https://docs.google.com/spreadsheets/d/1DuapHXlUsRBN8H7lfdLFzTelJVA0En3HbZ3_W109v04/export?format=csv&gid=646756454"

function parse(csv) {
  const rows = [[""]]
  let quoted = false
  for (const [part] of csv.matchAll(/""|"|,|\r?\n|[^",\r\n]+|\r/g)) {
    const line = rows.at(-1)
    if (part === '"') quoted = !quoted
    else if (part === '""') { if (quoted) line[line.length - 1] += '"' }
    else if (!quoted && part === ",") line.push("")
    else if (!quoted && /^\r?\n$/.test(part)) rows.push([""])
    else line[line.length - 1] += part
  }
  return rows
}

async function realRows() {
  const rows = parse(await (await fetch(SHEET)).text())
  const at = rows.findIndex((r) => r.map((c) => c.trim()).includes("Release Date"))
  const header = rows[at].map((c) => c.trim())
  return rows.slice(at + 1).map((r) => Object.fromEntries(header.map((name, i) => [name, (r[i] ?? "").trim()]))).filter((r) => r.Name || r.Type)
}

test("@live every row of the sheet reaches the screen", async ({ page }) => {
  test.setTimeout(150_000)
  const rows = await realRows()
  const site = new Site(page)
  await page.route("**/snapshot.json", (route) => route.fulfill({ status: 404, body: "" })) // forces the sheet
  await page.route("https://i.ytimg.com/**", (route) => route.abort())
  await page.goto("/")
  await expect(site.items.first()).toBeVisible({ timeout: 60_000 })
  await site.expectTotal(rows.length)
  // Clicks inside the page: 70 round trips would be slow
  await page.evaluate(async () => { const more = document.getElementById("loadMore"); while (more.offsetParent) { more.click(); await new Promise(requestAnimationFrame) } })
  const shown = await site.items.evaluateAll((all) => all.map((el) => ({ name: el.querySelector("h4").textContent.trim(), links: [...el.querySelectorAll("a")].map((a) => a.getAttribute("href")) })))
  expect(shown.length).toBe(rows.length)
  const squash = (s) => s.replace(/\s+/g, " ")
  expect(shown.map((i) => squash(i.name)).filter((n) => rows.some((r) => squash(r.Name) === n)).length).toBeGreaterThan(rows.length * .98)
  const onScreen = new Set(shown.flatMap((i) => i.links))
  const missing = rows.flatMap((r) => r.Link.match(/https?:\/\/[^\s;]+/g) ?? []).filter((url) => !onScreen.has(url))
  expect(missing).toEqual([])
})

test("@live the published copy matches the sheet", async () => {
  const rows = await realRows()
  const { items } = JSON.parse(readFileSync(new URL("../../snapshot.json", import.meta.url)))
  expect(Math.abs(items.length - rows.length)).toBeLessThanOrEqual(rows.length * .02)
})
