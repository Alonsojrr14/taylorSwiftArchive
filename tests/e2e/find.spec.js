import { expect, test } from "../support/test.js"
import { TOTAL } from "../support/sheet.js"

for (const [what, text, name] of [
  ["name", "rolling stone", "Rolling Stone"], ["interviewer", "fallon", "Beyoncé Report"], ["summary", "76ers", "Reading Eagle"],
  ["no accents", "beyonce", "Beyoncé Report"], ["capitals", "READING", "Reading Eagle"], ["words out of order", "stone rolling", "Rolling Stone"],
  ["year", "2022", "TIFF"], ["translated type", "evento", "TIFF"], ["original type", "podcast", "New Type Show"],
]) {
  test(`search by ${what}`, async ({ site }) => {
    await site.open()
    await site.search.fill(text)
    await site.expectTotal(1)
    await expect(site.item(name)).toBeVisible()
  })
}

test("clearing the search brings everything back", async ({ site, page }) => {
  await site.open("/?q=fallon")
  await page.getByRole("button", { name: "Limpar busca" }).click()
  await site.expectTotal(TOTAL)
  await expect(site.search).toBeFocused()
})

test("a filter tapped right after typing keeps the text", async ({ site, page }) => {
  await site.open()
  // In one go, faster than the pause that waits for the typing to end
  await page.evaluate(() => {
    const search = document.querySelector("input[type=search]")
    search.value = "show"
    search.dispatchEvent(new Event("input", { bubbles: true }))
    document.querySelector("input[value='TV SHOW']").click()
  })
  await expect(page).toHaveURL(/q=show&type=TV/)
  await expect(site.search).toHaveValue("show")
})

test("a typo gets a suggestion that works", async ({ site, page }) => {
  await site.open()
  await site.search.fill("jimy falon")
  await page.getByRole("button", { name: "Buscar “jimmy fallon”" }).click()
  await expect(site.item("Beyoncé Report")).toBeVisible()
})

test("nothing in this era offers all eras", async ({ site, page }) => {
  await site.open("/?era=red")
  await site.search.fill("fallon")
  await expect(site.nothing).toBeVisible()
  await page.getByRole("button", { name: "Ver 1 em todas as eras" }).click()
  await expect(site.item("Beyoncé Report")).toBeVisible()
})

test("nothing at all offers to clear", async ({ site, page }) => {
  await site.open()
  await site.search.fill("qqqqqqqqqq")
  await expect(site.nothing).toBeVisible()
  await page.getByRole("button", { name: "Limpar tudo" }).click()
  await site.expectTotal(TOTAL)
})

test("types add up, and each shows how many it has", async ({ site }) => {
  await site.open("/?era=debut")
  await site.filter(async (page) => {
    await expect(page.getByRole("checkbox", { name: /Vídeo/ })).toHaveAccessibleName(/2/)
    await page.getByRole("checkbox", { name: /Vídeo/ }).check()
    await page.getByRole("checkbox", { name: /Notícias/ }).check()
  })
  await site.expectTotal(4)
  await site.removeTag("Vídeo").click()
  await site.expectTotal(2)
})

test("types with no results can't be chosen", async ({ site }) => {
  await site.open("/?era=midnights")
  await site.filter(async (page) => {
    await expect(page.getByRole("checkbox", { name: /Revista/ })).toBeDisabled()
    await expect(page.getByRole("checkbox", { name: /Evento/ })).toBeEnabled()
  })
})

test("year and interviewer lists", async ({ site }) => {
  await site.open()
  await site.filter(() => site.pick("Ano", /2012/))
  await site.expectTotal(41)
  await site.filter(async (page) => {
    await page.getByRole("button", { name: /^Entrevistador/ }).click()
    await page.getByRole("combobox").fill("seac")
    await page.getByRole("option", { name: /Ryan Seacrest/ }).click()
  })
  await expect(site.item("Red Show 06")).toBeVisible()
  await site.expectTotal(1)
})

test("newest first turns eras and items around, keeping no era last", async ({ site }) => {
  await site.open()
  await site.filter((page) => page.getByRole("radio", { name: "Mais recentes" }).check())
  await expect(site.items.first()).toContainText("People")
  await site.showAll()
  expect((await site.names()).at(-1)).toBe("Undecided Era")
})

test("only with a link", async ({ site }) => {
  await site.open("/?era=pre-debut")
  await site.filter((page) => page.getByText("Só com link").first().click())
  await expect(site.items).toHaveCount(1)
})

test("a shared address opens the same results", async ({ site, page, context }) => {
  await site.open("/?era=red")
  await site.search.fill("show")
  await site.filter((p) => p.getByRole("checkbox", { name: /Programa de TV/ }).check())
  await site.expectTotal(20)
  const address = page.url()
  await page.goto("about:blank")
  await site.open(address)
  await site.expectTotal(20)
  await expect(site.search).toHaveValue("show")
})
