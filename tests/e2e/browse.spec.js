import { expect, test } from "../support/test.js"
import { TOTAL } from "../support/sheet.js"

test("choosing an era shows only it, and choosing again goes back", async ({ site, page }) => {
  await site.open()
  await site.era("1989").click()
  await expect(site.title).toHaveText("1989")
  await expect(page).toHaveURL(/era=1989/)
  await expect(page).toHaveTitle(/1989/)
  await site.expectTotal(7)
  await site.era("1989").click()
  await site.expectTotal(TOTAL)
})

test("the back button returns to the previous era", async ({ site, page }) => {
  await site.open()
  await site.era("Red").click()
  await expect(site.title).toHaveText("Red")
  await site.era("Debut").click()
  await expect(site.title).toHaveText("Debut")
  await page.goBack()
  await expect(site.title).toHaveText("Red")
  await page.goBack()
  await expect(site.title).toHaveText("Taylor Swift Archive")
})

test("the site name goes back to the start", async ({ site, page }) => {
  await site.open("/?era=red&q=show")
  await page.getByRole("link", { name: "Taylor Swift Archive" }).click()
  await site.expectTotal(TOTAL)
  await expect(site.search).toHaveValue("")
})

test("load more goes to the last item without repeating any", async ({ site, page }) => {
  await site.open("/?era=red")
  await expect(site.items).toHaveCount(24)
  await expect(page.getByText("24 de 61")).toBeVisible()
  await site.showAll()
  await expect(site.items).toHaveCount(61)
  expect(new Set(await site.names()).size).toBe(61)
  await expect(site.more).toBeHidden()
})

test("keyboard continues from the first new item after load more", async ({ site }) => {
  await site.open("/?era=red")
  await site.more.click()
  await expect(site.items.nth(24)).toBeFocused()
})

test("reload and back keep the place in the list", async ({ site, page }) => {
  await site.open("/?era=red")
  await site.more.click()
  await expect(site.items).toHaveCount(48)
  await page.evaluate(() => scrollTo(0, 1500))
  await page.waitForTimeout(500) // the place is saved when scrolling stops
  await page.reload()
  await expect(site.items).toHaveCount(48)
  // Less than one item of tolerance: text may wrap differently until the fonts arrive
  await expect.poll(() => page.evaluate(() => Math.abs(scrollY - 1500))).toBeLessThan(60)
})

test("reloading right after load more keeps the items", async ({ site, page }) => {
  await site.open("/?era=red")
  await site.more.click()
  await page.reload()
  await expect(site.items).toHaveCount(48)
})

test("years inside an era", async ({ site, page }) => {
  await site.open("/?era=red")
  await expect(site.year("2012")).toContainText("41")
  await site.year("2013").click()
  await site.expectTotal(20)
  await expect(page).toHaveURL(/year=2013/)
  await site.year("Todos").click()
  await site.expectTotal(61)
})

test("changing era drops a year it doesn't have", async ({ site }) => {
  await site.open("/?era=red&year=2013")
  await site.era("Debut").click()
  await expect(site.title).toHaveText("Debut")
  await expect(site.items).toHaveCount(5)
})

test("an era with a single year has no row of years", async ({ site }) => {
  await site.open("/?era=midnights")
  await expect(site.years).toBeHidden()
})

test("random opens a source from the current results", async ({ site, page, context }) => {
  await context.route("https://people.com/**", (route) => route.fulfill({ body: "source" }))
  await site.open("/?era=speak-now-tv")
  const tab = context.waitForEvent("page")
  await page.getByRole("button", { name: "Aleatório" }).click()
  await expect(await tab).toHaveURL("https://people.com/x")
})

test("random is hidden when nothing has a link", async ({ site, page }) => {
  await site.open("/?q=wood")
  await expect(page.getByRole("button", { name: "Aleatório" })).toBeHidden()
})
