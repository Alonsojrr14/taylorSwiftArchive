import { expect, test } from "../support/test.js"
import { HEADER, ITEMS, LONG_NOTE, ROWS, TOTAL, grid } from "../support/sheet.js"

const links = (item) => item.getByRole("link").evaluateAll((all) => all.map((a) => a.href))

test("shows every item of the sheet, once", async ({ site }) => {
  await site.open()
  await site.expectTotal(TOTAL)
  await site.showAll()
  const expected = ITEMS.map((r) => r.Name || (r.Link ? "billboard.com" : "Sem título"))
  expect((await site.names()).sort()).toEqual(expected.sort())
})

test("ignores year separators and era milestones", async ({ site, page }) => {
  await site.open()
  await site.showAll()
  await expect(page.getByText("START OF THE RED ERA")).toHaveCount(0)
})

test("eras come in release order, with Taylor's Versions where they came out", async ({ site }) => {
  await site.open()
  expect(await site.eras.getByRole("button").allTextContents()).toEqual(
    ["Todas", "Pre-Debut", "Debut", "Red", "1989", "Red TV", "Midnights", "Speak Now TV", "Sem era"])
})

test("a forgotten era is taken from the neighbours only when they agree", async ({ site }) => {
  await site.open("/?era=red&q=forgotten")
  await expect(site.item("Forgotten Era")).toBeVisible()
  await site.open()
  await site.era("Sem era").click()
  await expect(site.item("Undecided Era")).toBeVisible()
  await site.expectTotal(1)
})

test("era typos such as 1990 ERA go to 1989", async ({ site }) => {
  await site.open("/?era=1989&q=typo")
  await expect(site.item("Autofill Typo")).toBeVisible()
})

test("an item shows its type, interviewer, source, dates and summary", async ({ site }) => {
  await site.open()
  const item = site.item("Reading Eagle")
  for (const text of ["Notícias", "com Jeremy Carroll", "Tumblr", "19 abr 2002", "5 abr 2002", "About the 76ers Game"]) await expect(item).toContainText(text)
})

test("partial dates stay as written and empty marks are hidden", async ({ site }) => {
  await site.open()
  const item = site.item("Wood & Steel")
  await expect(item).toContainText("Spring 2005")
  await expect(item).toContainText("Sem link")
  await expect(item).not.toContainText("com /")
  await expect(item).toContainText('Said "hello", then left')
})

test("links: several in a cell, hidden behind text, archived and rescued by hand", async ({ site }) => {
  await site.open("/?era=debut")
  expect(await links(site.item("Two Parts"))).toEqual(expect.arrayContaining(["https://example.com/p1", "https://example.com/p2"]))
  expect(await links(site.item("Hidden Parts"))).toEqual(expect.arrayContaining(["https://example.com/h1", "https://example.com/h2"]))
  expect(await links(site.item("Archived One"))).toEqual(["https://example.com/original", "https://web.archive.org/web/archived-one"])
  expect(await links(site.item("Rescued Link"))).toEqual(["https://example.com/rescued"])
})

test("sources open in a new tab without access to the site", async ({ site }) => {
  await site.open()
  const link = site.item("Reading Eagle").getByRole("link")
  await expect(link).toHaveAttribute("target", "_blank")
  await expect(link).toHaveAttribute("rel", /noopener/)
})

test("a type the site doesn't know keeps its name", async ({ site }) => {
  await site.open("/?era=debut")
  await expect(site.item("New Type Show")).toContainText("PODCAST")
})

test("code typed in the sheet is shown as text and never runs", async ({ site, page }) => {
  await site.open("/?era=1989")
  await expect(site.item("<img src=x onerror=window.hacked=1>")).toBeVisible()
  await expect(site.item("<img src=x onerror=window.hacked=1>").getByRole("link")).toHaveCount(0)
  expect(await page.evaluate(() => window.hacked)).toBeUndefined()
})

test("a broken address doesn't take the good ones down", async ({ site }) => {
  await site.open("/?era=1989&q=broken")
  expect(await links(site.item("Broken Address"))).toEqual(["https://example.com/fine"])
})

test("long summaries open and close", async ({ site }) => {
  await site.open("/?era=1989")
  const item = site.item("Rolling Stone")
  await item.getByRole("button", { name: "Ler tudo" }).click()
  await expect(item.getByText(LONG_NOTE)).toBeVisible()
  await item.getByRole("button", { name: "Ler menos" }).click()
  await expect(item.getByRole("button", { name: "Ler tudo" })).toBeVisible()
})

test("videos get a thumbnail, removed videos fall back to the icon", async ({ site }) => {
  await site.open("/?era=midnights")
  await expect(site.item("TIFF").locator("img")).toHaveCount(1)
  await site.open("/?era=red-tv")
  await expect(site.item("Seth Meyers").locator("img")).toHaveCount(0)
})

test.describe("the sheet can be rearranged", () => {
  const moved = [...HEADER].reverse()
  test.use({ world: { cells: [["note"], ["another note"], ...grid(ROWS, ["Private", ...moved]).slice(1)] } })
  test("columns and rows moved", async ({ site }) => {
    await site.open()
    await site.expectTotal(TOTAL)
    await expect(site.item("Reading Eagle")).toContainText("com Jeremy Carroll")
  })
})
