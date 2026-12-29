// Page object: how a person finds things on the site (roles and visible text, never CSS classes)
import { expect } from "@playwright/test"

export class Site {
  constructor(page) {
    this.page = page
    this.title = page.getByRole("heading", { level: 1 })
    this.items = page.getByRole("article")
    this.eras = page.getByRole("navigation", { name: "Eras" })
    this.search = page.getByRole("searchbox")
    this.more = page.getByRole("button", { name: "Carregar mais" })
    this.years = page.getByRole("group", { name: "Ano", exact: true })
    this.sheet = page.getByRole("dialog")
    this.nothing = page.getByRole("heading", { name: "Nada encontrado" })
    this.failure = page.getByRole("alert")
  }

  async open(path = "/") {
    await this.page.goto(path)
    await expect(this.items.first()).toBeVisible()
  }

  item(name) { return this.items.filter({ has: this.page.getByRole("heading", { name, exact: true }) }) }
  era(name) { return this.eras.getByRole("button", { name, exact: true }) }
  year(name) { return this.years.getByRole("button", { name: new RegExp(`^${name}`) }) }
  removeTag(name) { return this.page.getByRole("button", { name: `Remover ${name}` }) }

  async expectTotal(n) {
    await expect(this.page.getByRole("status").filter({ hasText: new RegExp(`^${n.toLocaleString("pt-BR")} registros?$`) })).toBeVisible()
  }

  async showAll() {
    while (await this.more.isVisible()) await this.more.click()
  }

  names() { return this.items.getByRole("heading").allTextContents() }

  // The filters live in a sheet on phones and are always visible on desktop
  async filter(use) {
    const button = this.page.getByRole("button", { name: /^Filtros/ })
    const inSheet = await button.isVisible()
    if (inSheet) await button.click()
    await use(this.page)
    if (inSheet) await this.sheet.getByRole("button", { name: /^(Ver |Nenhum resultado)/ }).click()
  }

  async pick(list, option) {
    await this.page.getByRole("button", { name: new RegExp(`^${list}`) }).click()
    await this.page.getByRole("option", { name: option }).click()
  }
}
