// Every spec imports { test, expect } from here.
// - google: the fake outside world. Change its first answers with test.use({ world: { ... } })
// - site: the page object. Any uncaught script error fails the test by itself
import { test as base, expect } from "@playwright/test"
import { mockGoogle } from "./google.js"
import { Site } from "./site.js"

export const test = base.extend({
  world: [{}, { option: true }],
  google: [async ({ page, world }, use) => use(await mockGoogle(page, world)), { auto: true }],
  site: async ({ page }, use) => {
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    await use(new Site(page))
    expect(errors, "uncaught script errors").toEqual([])
  },
})
export { expect }
