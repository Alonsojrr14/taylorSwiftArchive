# Taylor Swift Archive

An interactive and responsive archive of **Taylor Swift interviews**.  

👉 **[Live demo here](https://alonsojrr14.github.io/taylorSwiftArchive/)**  

Browse and filter by **era**, **type of content**, or **interviewer**. Each era has its own **color palette**, and each entry displays a **link** and **summary**. Optimized for both **desktop and mobile**.

---

## ✨ Features

- **Text search** with typo suggestions, over name, interviewer, summary, type, era and year
- Filter by **era**, **type**, **year**, **interviewer** and "has a link", with a count per option
- Inside an era, a row of years to jump around; reloading or going back keeps your place in the list
- Sort by oldest or newest first
- **Shareable URLs**: era, search and filters are kept in the address (e.g. `?era=red&q=vogue`)
- **Mobile-first**: filters open in a bottom sheet on phones and tablets, and in a sidebar on desktop
- The whole page takes the colors and the texture of the selected era
- **Portuguese, English and Spanish**: follows the device language, with a manual switch (or `?lang=en`)
- Light and dark mode (follows the system, with a manual toggle)
- Video thumbnails, direct links and short summaries
- Opens instantly on return visits, and works offline
- Simple, static setup (HTML/CSS/JS only)

---

## 🗂 Project structure

```
taylorSwiftArchive/
├─ assets/
│  ├─ fonts/             # Sofia Sans (OFL), self-hosted
│  ├─ share.jpg          # Preview image for WhatsApp, X, etc.
│  └─ icons/             # Favicons and PWA icons
│     ├─ android-chrome-192x192.png
│     ├─ android-chrome-512x512.png
│     ├─ apple-touch-icon.png
│     ├─ favicon-16x16.png
│     ├─ favicon-32x32.png
│     ├─ favicon.ico
│     └─ site.webmanifest
├─ extraLinks.json       # Manual links for items without one in the sheet
├─ index.html            # Main page
├─ 404.html              # Page for wrong addresses
├─ style.css             # Styles and era color palettes
├─ i18n.js               # Interface texts (pt, en, es) and language detection
├─ data.js               # Reads the sheet and turns it into items
├─ eraArt.js             # Decorative texture of each era (canvas)
├─ script.js             # Filtering and rendering (UI)
├─ snapshot.json         # Copy of the sheet for a fast first visit (generated)
├─ sw.js                 # Offline support
├─ tests/                # Automated tests and the map of errors
├─ tools/snapshot.mjs    # Generates snapshot.json (runs daily on GitHub Actions)
└─ README.md             # Project documentation

```

---

## 🚀 Running locally

This is a **static app** — no build step, no dependencies on the page. Any static server works; the one below needs [Node.js](https://nodejs.org).

1. Clone the repository:
   ```bash
   git clone https://github.com/Alonsojrr14/taylorSwiftArchive.git
   cd taylorSwiftArchive
   ```
2. Serve it locally:
   ```bash
   npm start
   # then go to http://localhost:5300
   ```

---

## 🧾 Data format

The page reads the **Index** tab of the [community Google Sheet](https://docs.google.com/spreadsheets/d/1DuapHXlUsRBN8H7lfdLFzTelJVA0En3HbZ3_W109v04/edit?usp=sharing) so edits to the sheet show up without a deploy.

1. New visitors first see `snapshot.json`, a daily copy of the sheet. It loads fast and keeps the site up if Google is slow or limits access
2. A few seconds later the page reads the sheet itself and updates if something changed. Each device does this at most once an hour
3. The result is kept in `localStorage` for the next visit

`snapshot.json` is updated by `.github/workflows/snapshot.yml`. To update it by hand: `npm install && npm run snapshot`. It refuses to overwrite a good copy if more than 10% of the items or links disappear.

Columns used: `Era`, `Type`, `Name`, `Conduct Date`, `Release Date`, `Link`, `Notes/Content`, `Interviewer`.

- The sheet must stay **public** (anyone with the link can view)
- Rows and columns can be **inserted or moved** anywhere: columns are found by name (the header must stay within the first 10 rows). If one is **renamed**, update `SHEET_COLUMNS` in `data.js`
- New era names must be added to `eraCanonical` in `data.js`. A brand new era also needs an entry in `ERAS` in `data.js` (order, color key, short label) and its colors in `style.css` (`[data-era="..."]`)
- A blank `Era` is filled in when the rows before and after it share the same era; otherwise the item goes to "Sem Era"
- Type names are translated in `i18n.js` (`types`) and get their icon from `TYPE_ICONS` in `script.js`; a type missing there shows up with its original name
- Links hidden behind text (e.g. "Part 1; Part 2") and the `Archive` column are read live from the sheet's HTML view, which Google does not document. If it stops working, the page still loads with the CSV links
- `extraLinks.json` holds manual links by `"Name|Release Date"` (replacements for dead videos, plus a backup of the hidden links). It is only used when the sheet gives no link
- Rows with neither `Name` nor `Type` (year separators, era milestones) are ignored

---

## 🌍 Languages

All interface texts live in `i18n.js`. To add a language, copy one of the blocks in `LOCALES`, translate it and add its `hreflang` line to `index.html`. The switch in the header picks it up by itself. Titles, summaries and partial dates ("Spring 2005") come from the sheet and are shown as written.

---

## 🔎 How it works

- `data.js` loads the Google Sheet as CSV
- `script.js` renders the list 24 items at a time, and applies filters in memory  
- `style.css` defines era-based colors and responsive rules  
- `index.html` provides structure and UI elements for filtering  

---

## 🧰 Roadmap (ideas)

- [ ] Favorites / "already watched" list

---

## 🤝 Contributing

Contributions are welcome!  

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to run, change and test the site, and [tests/README.md](tests/README.md) for the tests.  

---

## 📄 License

Add a license of your choice (e.g., [MIT](https://choosealicense.com/licenses/mit/)).  
If using MIT, create a `LICENSE` file at the root.

---

## ⚠️ Disclaimer

This project is a **fan-made archive** of Taylor Swift interviews, not affiliated with or endorsed by Taylor Swift or her team.  
Respect copyright and original sources.

---

## 🙌 Credits

Created by [@Alonsojrr14](https://github.com/Alonsojrr14).  
Thanks to the original sources of interviews and content referenced.
---

## 📚 Data Source

The interview archive is based on the community-maintained spreadsheet:  
[Original Google Sheet](https://docs.google.com/spreadsheets/d/1DuapHXlUsRBN8H7lfdLFzTelJVA0En3HbZ3_W109v04/edit?usp=sharing)

Special thanks to the contributors who compiled and organized this information.
