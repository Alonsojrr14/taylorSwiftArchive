// The error map: one test per thing that can go wrong. Rule: never a blank or endlessly loading page.
import { expect, test } from "../support/test.js"
import { HEADER, ITEMS, ROWS, TOTAL, grid } from "../support/sheet.js"

const RETRY = { name: "Tentar de novo" }
// A published copy that is easy to tell from the sheet
const copy = (n = 80) => ({
  savedAt: Date.parse("2026-12-20T12:00:00Z"),
  items: Array.from({ length: n }, (_, i) => ({ name: `Copy ${i + 1}`, era: "Red", type: "RADIO", interviewer: "", notes: "", released: "Oct 5, 2012", conducted: "Oct 5, 2012", year: "2012", links: ["https://example.com/copy"], archives: [] })),
})

test.describe("the sheet fails, but there is a published copy", () => {
  for (const google of ["down", 429, 500]) {
    test.describe(String(google), () => {
      test.use({ world: { google, snapshot: copy() } })
      test("shows the copy and says how old it is", async ({ site, page }) => {
        await site.open()
        await expect(site.item("Copy 1")).toBeVisible()
        await expect(page.getByText(/Sem acesso à planilha.*20 dez 2026/)).toBeVisible()
      })
    })
  }
})

test.describe("nothing answers", () => {
  for (const google of ["down", 429, 500]) {
    test.describe(String(google), () => {
      test.use({ world: { google } })
      test("shows the error, and trying again works", async ({ site, google: world }) => {
        await site.page.goto("/")
        await expect(site.failure).toContainText("Não deu para carregar")
        await expect(site.failure).toContainText(google === "down" ? "Verifique sua conexão" : "O Google não respondeu")
        await expect(site.page.getByText("Carregando…")).toBeHidden()
        world.google = "ok"
        await site.failure.getByRole("button", RETRY).click()
        await site.expectTotal(TOTAL)
        await expect(site.failure).toBeHidden()
      })
    })
  }
})

test.describe("Google never answers", () => {
  test.use({ world: { google: "hang" } })
  test("gives up and shows the error instead of loading forever", async ({ site }) => {
    test.setTimeout(45_000)
    await site.page.goto("/")
    await expect(site.failure).toBeVisible({ timeout: 30_000 })
  })
})

test.describe("the published copy never answers", () => {
  test.use({ world: { snapshot: "hang" } })
  test("moves on to the sheet", async ({ site }) => {
    await site.page.goto("/")
    await expect(site.items.first()).toBeVisible({ timeout: 20_000 })
  })
})

for (const [what, snapshot] of [["is cut in half", '{"savedAt":1,"items":[{"na'], ["is empty", { savedAt: 1, items: [] }], ["has another shape", { savedAt: 1, items: [{ title: "x" }] }], ["is down", "down"]]) {
  test.describe(`the published copy ${what}`, () => {
    test.use({ world: { snapshot } })
    test("uses the sheet", async ({ site }) => {
      await site.open()
      await site.expectTotal(TOTAL)
    })
  })
}

test.describe("a column was renamed", () => {
  test.use({ world: { cells: grid(ROWS, HEADER.map((name) => (name === "Interviewer" ? "Host" : name))) } })
  test("says the sheet changed", async ({ site }) => {
    await site.page.goto("/")
    await expect(site.failure).toContainText("A planilha mudou de formato ou não é mais pública")
  })
})

test("the sheet became private", async ({ site, google }) => {
  google.privateSheet = true
  await site.page.goto("/")
  await expect(site.failure).toContainText("não é mais pública")
})

test.describe("the sheet was emptied", () => {
  test.use({ world: { cells: grid([]) } })
  test("without a copy, shows the error", async ({ site }) => {
    await site.page.goto("/")
    await expect(site.failure).toContainText("A planilha está vazia")
  })
  test("with a copy, keeps the copy", async ({ site, google, page }) => {
    google.snapshot = copy()
    await site.open()
    await expect(page.getByText(/A planilha parece incompleta/)).toBeVisible()
    await site.expectTotal(80)
  })
})

test.describe("most of the sheet was deleted by mistake", () => {
  test.use({ world: { cells: grid(ROWS.slice(0, 5)), snapshot: copy(80) } })
  test("keeps the copy", async ({ site, page }) => {
    await site.open()
    await expect(page.getByText(/A planilha parece incompleta.*20 dez 2026/)).toBeVisible()
    await site.expectTotal(80)
  })
})

test.describe("the hidden links view changed (it is undocumented)", () => {
  test("everything else still loads", async ({ site, page }) => {
    await page.route(/htmlembed/, (route) => route.fulfill({ status: 404, body: "" }))
    await site.open()
    await site.expectTotal(TOTAL)
  })
})

for (const [what, value] of [["is not JSON", "{oops"], ["has another shape", '{"savedAt":9999999999999,"items":[{"title":"x"}]}'], ["is a list", "[1,2]"]]) {
  test(`what the browser had saved ${what}`, async ({ site, page }) => {
    await site.open()
    await page.evaluate((v) => Object.keys(localStorage).forEach((key) => localStorage.setItem(key, v)), value)
    await page.reload()
    await expect(site.items.first()).toBeVisible()
    await expect(site.item("Reading Eagle")).toBeVisible()
  })
}

test("the browser blocks storage", async ({ site, page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("denied", "SecurityError") } }))
  await site.open()
  await site.expectTotal(TOTAL)
  await page.getByRole("button", { name: "Mudar tema" }).click()
})

test("storage is full", async ({ site, page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError") } })
  await site.open()
  await site.expectTotal(TOTAL)
})

test("an unknown era in the address opens everything", async ({ site }) => {
  await site.open("/?era=does-not-exist")
  await site.expectTotal(TOTAL)
})

test("impossible filters in the address have a way out", async ({ site, page }) => {
  await page.goto("/?year=1800&type=NOPE&interviewer=Nobody")
  await expect(site.nothing).toBeVisible()
  await page.getByRole("button", { name: "Limpar tudo" }).last().click()
  await site.expectTotal(TOTAL)
})

test("thumbnails don't load", async ({ site, page }) => {
  await page.route("https://i.ytimg.com/**", (route) => route.abort())
  await site.open("/?era=midnights")
  await expect(site.item("TIFF").locator("img")).toHaveCount(0)
})

test("decoration and fonts don't load", async ({ site, page }) => {
  await page.route(/eraArt\.js|\.woff2/, (route) => route.abort())
  await site.open()
  await site.expectTotal(ITEMS.length)
})

for (const file of ["data.js", "script.js", "i18n.js"]) {
  test(`${file} doesn't load: says so instead of loading forever`, async ({ page }) => {
    await page.route(`**/${file}`, (route) => route.abort())
    await page.goto("/")
    await expect(page.getByRole("alert")).toBeVisible()
    await expect(page.getByRole("alert").getByRole("button")).toBeVisible()
  })
}

test.describe("JavaScript is off", () => {
  test.use({ javaScriptEnabled: false })
  test("explains it and links to the sheet", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByText(/Ative o JavaScript/)).toBeVisible()
    await expect(page.getByRole("link", { name: "abra a planilha" })).toHaveAttribute("href", /docs\.google\.com/)
    await expect(page.getByText("Carregando…").first()).toBeHidden()
  })
})

test("a wrong address has its own page with a way back", async ({ page, request }) => {
  expect((await request.get("/404.html")).status()).toBe(200) // GitHub Pages serves this file
  await page.goto("/404.html")
  await page.getByRole("link", { name: "Taylor Swift Archive" }).click()
  await expect(page.getByRole("article").first()).toBeVisible()
})

test.describe("offline after a first visit", () => {
  test.use({ serviceWorkers: "allow" })
  test("opens any era", async ({ page, context, browserName }) => {
    test.skip(browserName === "webkit", "Playwright can't take WebKit offline with a service worker")
    await page.goto("/")
    await page.evaluate(() => navigator.serviceWorker.ready)
    await expect(page.getByRole("article").first()).toBeVisible()
    await page.reload() // now controlled by the worker
    await expect(page.getByRole("article").first()).toBeVisible()
    await context.setOffline(true)
    await page.goto("/?era=red")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Red")
    await expect(page.getByRole("article").first()).toBeVisible()
  })
})

test("an error follows a language change", async ({ site, page, google }) => {
  google.google = "down"
  await page.goto("/")
  await expect(site.failure).toContainText("Verifique sua conexão")
  await page.getByRole("button", { name: /^Idioma/ }).click()
  await page.getByRole("option", { name: "English" }).click()
  await expect(site.failure).toContainText("Check your connection")
})

test("older browsers (iOS 16) work, filters in the address included", async ({ site, page }) => {
  await page.addInitScript(() => { delete URL.canParse; delete URLSearchParams.prototype.size })
  await site.open()
  await site.expectTotal(TOTAL)
  await site.era("Red").click()
  await expect(page).toHaveURL(/era=red/)
})

test.describe("very slow connection after a first visit", () => {
  test.use({ serviceWorkers: "allow" })
  for (const hang of ["all", "files"]) {
    test(`opens the saved copy when ${hang === "all" ? "nothing answers" : "only the page answers"}`, async ({ page, context }) => {
      await page.goto("/")
      await page.evaluate(() => navigator.serviceWorker.ready)
      await page.reload() // now controlled by the worker
      await expect(page.getByRole("article").first()).toBeVisible()
      await context.addCookies([{ name: "hang", value: hang, url: "http://localhost:5300" }])
      await page.goto("/?era=red", { waitUntil: "commit" })
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Red", { timeout: 15_000 })
      await expect(page.getByRole("article").first()).toBeVisible()
    })
  }
})
