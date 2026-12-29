import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "../support/test.js"

const languages = {
  "pt-BR": { search: "Buscar no arquivo", date: "19 abr 2002", type: "Notícias" },
  "en-US": { search: "Search the archive", date: "Apr 19, 2002", type: "News" },
  "es-MX": { search: "Buscar en el archivo", date: "19 abr 2002", type: "Noticias" },
}
for (const [locale, text] of Object.entries(languages)) {
  test.describe(`device in ${locale}`, () => {
    test.use({ locale })
    test("follows the device language", async ({ site, page }) => {
      await site.open()
      await expect(site.search).toHaveAccessibleName(text.search)
      await expect(site.item("Reading Eagle")).toContainText(text.date)
      await expect(site.item("Reading Eagle")).toContainText(text.type)
      expect((await page.locator("html").getAttribute("lang")).slice(0, 2)).toBe(locale.slice(0, 2))
    })
  })
}

test.describe("device in another language", () => {
  test.use({ locale: "fr-FR" })
  test("falls back to English", async ({ site }) => {
    await site.open()
    await expect(site.search).toHaveAccessibleName("Search the archive")
  })
})

test("a chosen language is remembered and keeps the filters", async ({ site, page }) => {
  await site.open("/?era=red&lang=pt")
  await page.getByRole("button", { name: /^Idioma/ }).click()
  await page.getByRole("option", { name: "English" }).click()
  await expect(site.search).toHaveAccessibleName("Search the archive")
  await expect(site.title).toHaveText("Red")
  await page.reload()
  await expect(site.search).toHaveAccessibleName("Search the archive")
})

test("era and show names are protected from automatic translation", async ({ site }) => {
  await site.open("/?era=red")
  for (const name of [site.title, site.era("Red"), site.items.first().getByRole("heading")]) expect(await name.evaluate((el) => el.translate)).toBe(false)
})

test("theme follows the device, can be changed and is remembered", async ({ site, page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await site.open()
  const light = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)
  expect(await light()).toBe("dark")
  await page.getByRole("button", { name: "Mudar tema" }).click()
  await expect.poll(light).toBe("light")
  await page.reload()
  expect(await light()).toBe("light")
})

test("lists work with the keyboard, and Esc closes one thing at a time", async ({ site, page, isMobile }) => {
  await site.open()
  if (isMobile) await page.getByRole("button", { name: /^Filtros/ }).click()
  const year = page.getByRole("button", { name: /^Ano/ })
  await year.focus()
  await page.keyboard.press("ArrowDown")
  await expect(page.getByRole("listbox", { name: "Ano" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("listbox", { name: "Ano" })).toBeHidden()
  await expect(year).toBeFocused()
  if (isMobile) {
    await expect(site.sheet).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(site.sheet).toBeHidden()
  }
})

test("no native select anywhere", async ({ site, page }) => {
  await site.open()
  await expect(page.locator("select")).toHaveCount(0)
})

for (const width of [320, 390, 768, 1024, 1920]) {
  test(`nothing overflows at ${width}px`, async ({ site, page }) => {
    await page.setViewportSize({ width, height: 800 })
    await site.open()
    await site.showAll()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}

for (const colorScheme of ["light", "dark"]) {
  test(`accessibility (axe), ${colorScheme}`, async ({ site, page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" })
    for (const path of ["/", "/?era=red", "/?q=qqqqqqqq"]) {
      await page.goto(path)
      await expect(site.items.first().or(site.nothing)).toBeVisible()
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target).join(" | ").slice(0, 300)}`)).toEqual([])
    }
  })
}

test("accessibility (axe), filters open", async ({ site, page, isMobile }) => {
  test.skip(!isMobile, "the sheet only exists on phones")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await site.open()
  await page.getByRole("button", { name: /^Filtros/ }).click()
  await page.getByRole("button", { name: /^Entrevistador/ }).click()
  const { violations } = await new AxeBuilder({ page }).include("dialog").analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([])
})

test("every file the page mentions exists", async ({ page, request }) => {
  await page.goto("/")
  const own = (url) => new URL(url, page.url()).pathname.replace("/taylorSwiftArchive/", "/")
  const files = await page.locator("link[href]:not([rel=alternate]), script[src], meta[property='og:image']").evaluateAll((all) => all.map((el) => el.getAttribute("href") || el.getAttribute("src") || el.content))
  const manifest = await (await request.get("/assets/icons/site.webmanifest")).json()
  for (const file of [...files.map(own), ...manifest.icons.map((i) => `/assets/icons/${i.src}`)]) expect((await request.get(file)).status(), file).toBe(200)
})
