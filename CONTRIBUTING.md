# Contributing

Thanks for helping! Issues and pull requests are welcome in English, Portuguese or Spanish.

## Wrong or missing interview?

The data lives in the [community sheet](https://docs.google.com/spreadsheets/d/1DuapHXlUsRBN8H7lfdLFzTelJVA0En3HbZ3_W109v04/edit?usp=sharing), not here. Changes there reach the site by themselves.
For a dead link you can't fix in the sheet, add a replacement to `extraLinks.json`: `"Name|Release Date": ["https://..."]`.

## Run it

The site is plain HTML, CSS and JavaScript, with no build step. You need [Node.js](https://nodejs.org) 22 or newer for the tools and tests.

```bash
npm install
npx playwright install chromium webkit   # browsers for the tests, only once
npm start                                # http://localhost:5300
```

## Where things are

| I want to change… | Go to |
|---|---|
| A text or translation | `i18n.js` |
| Colors of an era | `style.css`, `[data-era="..."]` |
| Texture of an era | `eraArt.js` |
| How the sheet is read, era names and order | `data.js` |
| Search, filters, list | `script.js` |
| Offline behavior | `sw.js` |
| Copy of the sheet shown first | `tools/snapshot.mjs` |

### Add a language

1. In `i18n.js`, copy a block of `LOCALES` and translate it
2. In `index.html`, add its `hreflang` line
3. In `tests/e2e/interface.spec.js`, add it to `languages`

Don't translate era names, "Taylor's Version", people, shows or magazines.

### Add an era

1. In `data.js`, add it to `ERAS` (in release order) and its sheet name to `eraCanonical`
2. In `style.css`, add its colors. Text needs a contrast of at least 4.5 (`npm test` checks)
3. Optional: in `eraArt.js`, add its texture to `MOTIFS`

### Add a feature

1. **Open an issue first** (template "Idea"), so nobody builds something that won't be merged. Small fixes can go straight to a pull request
2. **Write down what the person will see**, including the empty, loading and error cases
3. **Write the test** in `tests/e2e/`, from what you wrote down and not from the code. If it can fail, add that to `tests/errors/` too
4. **Build it** in the file from the table above. Texts go to `i18n.js`, in every language
5. **Check** at 320 px, on desktop, in the dark theme and using only the keyboard
6. **Update the README** if people need to know about it

Example, a new filter. All in `script.js`:

| Step | Where |
|---|---|
| Its empty value | `emptyFilters` |
| Keep it in the address | `readUrl` and `writeUrl` |
| Apply it and count its options | `filter` |
| Draw the control | `renderControls`, plus the form in `index.html` |
| The tag that removes it | `renderActiveFilters` |

If it needs another column of the sheet, add the column to `SHEET_COLUMNS` and the field to `toItems`, both in `data.js`. Then raise the number in `CACHE_KEY` (`script.js`), so browsers drop the old format, and run `npm run snapshot`.

## Test

```bash
npm test                              # everything, on Android, iPhone and desktop
npm test -- --project=desktop         # faster, while you work
npm test -- find.spec.js              # one file
npm run test:live                     # against the real sheet
```

Every change in behavior needs a test. When one fails, first find out whether the site or the test is wrong: never adjust a test just to make it pass. See [tests/README.md](tests/README.md).

## Send it

1. Fork and create a branch: `feat/...`, `fix/...` or `docs/...`
2. Commit like the history does: `feat: ...`, `fix: ...`
3. Open a pull request saying what changed and why, with a phone screenshot if it is visual

## Principles

- **Phone first.** Most people come from one. Check 320 px too
- **No dependencies on the page.** Tools and tests may have them, the site doesn't
- **Never a blank page.** Every failure has a message and a way out
- **Few words.** Short labels, in all languages
- **No secrets.** Everything here is public
