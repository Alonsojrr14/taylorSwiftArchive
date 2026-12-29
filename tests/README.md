# Tests

[Playwright](https://playwright.dev) opens the real page in Chromium (Android and desktop sizes) and WebKit (iPhone).

| Folder | What goes there |
|---|---|
| `e2e/` | What people do, one file per area: `data`, `browse`, `find`, `interface` |
| `errors/` | What can go wrong, one test per failure |
| `live/` | The real sheet. Needs internet, so it only runs with `npm run test:live` |
| `support/` | `test.js` (fixtures), `site.js` (page object), `google.js` (fake Google), `sheet.js` (fake data) |

## Rules

- **Test what people see.** Find things by role and visible text, not by CSS class. If the way to find something changes, only `site.js` changes
- **Import `test` from `support/test.js`.** It fakes Google and YouTube, and fails on any uncaught script error
- **Each test stands alone.** No order, no shared state
- **Wait for a result, not for time.** `await expect(...)` retries by itself
- **New strange data in the sheet?** Add a row to `sheet.js`
- **A test failed?** Find out first whether the site or the test is wrong

## Error map

| What goes wrong | What the person sees |
|---|---|
| Sheet out of reach, copy available | The copy, with its date |
| No connection and no copy | "Check your connection" and a retry button |
| Google refuses or is down (429, 5xx) | "Google didn't respond", retry |
| Google never answers | The error above, after 20 s |
| Columns renamed, or sheet made private | "The spreadsheet changed format or is no longer public" |
| Sheet emptied, or over 10% of it gone | The copy and a warning; without a copy, an error if empty |
| Copy or browser cache damaged | Ignored, next source is used |
| Storage blocked or full | Works, without remembering |
| Hidden links view gone | Everything else works |
| Thumbnail, texture or font missing | Icon, flat color or system font |
| A script doesn't load, or a very old browser | Error and retry |
| JavaScript off | Explanation and link to the sheet |
| Unknown era in the address | Everything |
| Filters with no results | Suggestion, all eras or clear |
| Page that doesn't exist | `404.html`, with a way back |
| Offline after a visit | Works |
| Very slow connection after a visit | The saved copy, after 3 s |
