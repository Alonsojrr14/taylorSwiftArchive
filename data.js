// Reads the community sheet and turns it into items. No page code here: tools/snapshot.mjs also runs this file.

const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/1DuapHXlUsRBN8H7lfdLFzTelJVA0En3HbZ3_W109v04/export?format=csv&gid=646756454"

// The CSV export drops links hidden behind text ("Part 1; Part 2", or "X" in the Archive column).
// This HTML view keeps them, but it is undocumented, so the page must work without it.
const SHEET_HTML_URL =
  "https://docs.google.com/spreadsheets/d/1DuapHXlUsRBN8H7lfdLFzTelJVA0En3HbZ3_W109v04/htmlembed/sheet?gid=646756454"

// Columns are located by name, so rows and columns can be inserted or moved anywhere in the sheet.
// "Transcript/Content" is left out: the page doesn't show it and it is ~95% of the sheet.
const SHEET_COLUMNS = [
  "Era", "Type", "Name", "Conduct Date", "Release Date", "Link", "Notes/Content", "Interviewer",
]
const ARCHIVE_COLUMN = "Archive" // optional
const HEADER_SEARCH_RANGE = "A1:AZ10"

// Handles quoted fields containing commas, line breaks and escaped quotes ("")
function parseCsv(text) {
  const rows = []
  let row = []
  let field = ""
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch !== '"') field += ch
      else if (text[i + 1] === '"') { field += '"'; i++ }
      else quoted = false
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ",") {
      row.push(field)
      field = ""
    } else if (ch === "\n") {
      row.push(field)
      rows.push(row)
      row = []
      field = ""
    } else if (ch !== "\r") {
      field += ch
    }
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

async function fetchSheetRange(range) {
  const response = await fetch(`${SHEET_CSV_URL}&range=${range}`, { signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error("sheetBusy") // 429 when many people open the sheet, 5xx when Google is down
  return parseCsv(await response.text())
}

// 0 -> "A", 25 -> "Z", 26 -> "AA"
function columnLetter(index) {
  const last = String.fromCharCode(65 + (index % 26))
  return index < 26 ? last : columnLetter(Math.floor(index / 26) - 1) + last
}

// Finds the header row and the position of each column
async function fetchLayout() {
  const rows = await fetchSheetRange(HEADER_SEARCH_RANGE)
  for (const [i, row] of rows.entries()) {
    const names = row.map((name) => name.trim())
    if (SHEET_COLUMNS.every((name) => names.includes(name))) {
      const wanted = [...SHEET_COLUMNS, ARCHIVE_COLUMN].filter((name) => names.includes(name))
      return { headerRow: i + 1, columns: wanted.map((name) => ({ name, index: names.indexOf(name) })) }
    }
  }
  // Columns were renamed or removed, or Google returned a login page
  throw new Error("sheetFormat") // error names are translated in i18n.js
}

// Downloads each run of neighbouring columns at once. Returns one object per row; index 0 is the header row.
async function fetchRows({ headerRow, columns }) {
  const runs = []
  for (const column of [...columns].sort((a, b) => a.index - b.index)) {
    const run = runs.at(-1)
    if (run?.at(-1).index === column.index - 1) run.push(column)
    else runs.push([column])
  }

  const rows = []
  await Promise.all(runs.map(async (run) => {
    const [first, last] = [run[0], run.at(-1)].map((column) => columnLetter(column.index))
    const cells = await fetchSheetRange(`${first}${headerRow}:${last}`)
    cells.forEach((row, i) => {
      rows[i] ??= {}
      run.forEach(({ name }, col) => { rows[i][name] = row[col]?.trim() || null })
    })
  }))

  // The sheet may have been edited after the layout was read
  if (columns.some(({ name }) => rows[0]?.[name] !== name)) throw new Error("sheetChanged")
  return rows
}

// Returns the hidden links of one column, as a Map of row index (0 = header row) to { text, urls }
async function fetchHiddenLinks({ headerRow, columns }, name) {
  const linksByRow = new Map()
  const column = columns.find((c) => c.name === name)
  if (!column) return linksByRow
  try {
    const letter = columnLetter(column.index)
    const response = await fetch(`${SHEET_HTML_URL}&range=${letter}${headerRow}:${letter}`, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) return linksByRow
    const doc = new DOMParser().parseFromString(await response.text(), "text/html")

    doc.querySelectorAll("tbody tr").forEach((tr) => {
      // Row header ids look like "646756454R1", counting sheet rows from 0
      const sheetRow = Number(tr.querySelector("th[id]")?.id.match(/R(\d+)$/)?.[1]) + 1
      const urls = [...tr.querySelectorAll("a[href]")]
        // Visible URLs already come from the CSV
        .filter((a) => !a.textContent.includes("://"))
        .map((a) => unwrapGoogleRedirect(a.getAttribute("href")))
        .filter((url) => /^https?:\/\//.test(url))
      if (urls.length) linksByRow.set(sheetRow - headerRow, { text: tr.querySelector("td").textContent, urls })
    })
  } catch (error) {
    console.warn(`Hidden links of column ${name} unavailable:`, error)
  }
  return linksByRow
}

// URL.canParse is missing in iOS 16
function isUrl(text) {
  try { return Boolean(new URL(text)) } catch { return false }
}

function unwrapGoogleRedirect(href) {
  if (!isUrl(href)) return ""
  const url = new URL(href)
  return url.hostname === "www.google.com" && url.pathname === "/url" ? url.searchParams.get("q") || "" : href
}

async function fetchInterviews(retry = true) {
  const layout = await fetchLayout()
  let rows, hiddenLinks, archiveLinks
  try {
    [rows, hiddenLinks, archiveLinks] = await Promise.all([
      fetchRows(layout),
      fetchHiddenLinks(layout, "Link"),
      fetchHiddenLinks(layout, ARCHIVE_COLUMN),
    ])
  } catch (error) {
    if (retry && error.name !== "TimeoutError") return fetchInterviews(false)
    throw error
  }

  // The cell text must match, so a row inserted mid-load can't give an item someone else's links
  const squash = (text) => (text || "").replace(/\s+/g, "")
  const linksFor = (links, i, text) => {
    const found = links.get(i)
    return found && squash(found.text) === squash(text) ? found.urls : []
  }

  return rows
    .map((row, i) => ({
      ...row,
      hiddenLinks: linksFor(hiddenLinks, i, row.Link),
      archiveLinks: linksFor(archiveLinks, i, row[ARCHIVE_COLUMN]),
    }))
    .slice(1)
    // Year separators and "START OF THE ... ERA" milestones have neither name nor type
    .filter((item) => item.Name || item.Type)
}

// Manual links by "Name|Release Date", for items whose Link cell yields no URL
async function fetchExtraLinks() {
  try {
    const response = await fetch("extraLinks.json")
    return response.ok ? await response.json() : {}
  } catch { return {} }
}

const NO_ERA = "No Era"

// In display order (by release date, so each Taylor's Version sits where it came out): name, CSS key (data-era in style.css), short label for the beads
const ERAS = [
  ["Pre-Debut", "pre-debut"],
  ["Debut", "debut"],
  ["Fearless", "fearless"],
  ["Speak Now", "speak-now"],
  ["Red", "red"],
  ["1989", "1989"],
  ["Reputation", "reputation"],
  ["Lover", "lover"],
  ["Folklore", "folklore"],
  ["Evermore", "evermore"],
  ["Fearless (Taylor's Version)", "fearless-tv", "Fearless TV"],
  ["Red (Taylor's Version)", "red-tv", "Red TV"],
  ["Midnights", "midnights"],
  ["Speak Now (Taylor's Version)", "speak-now-tv", "Speak Now TV"],
  ["1989 (Taylor's Version)", "1989-tv", "1989 TV"],
  ["The Tortured Poets Department", "ttpd", "TTPD"],
  ["The Life of a Showgirl", "tloas", "Showgirl"],
  [NO_ERA, "default"],
].map(([name, key, short = name]) => ({ name, key, short }))

const eraInfo = (name) => ERAS.find((era) => era.name === name) || { name, key: "default", short: name }
const eraRank = (name) => {
  const i = ERAS.findIndex((era) => era.name === name)
  return i < 0 ? ERAS.length : i
}

const eraCanonical = {
  "PRE-DEBUT ERA": "Pre-Debut",
  "DEBUT ERA": "Debut",
  "FEARLESS ERA": "Fearless",
  "FEARLESS TV ERA": "Fearless (Taylor's Version)",
  "SPEAK NOW ERA": "Speak Now",
  "SPEAK NOW TV ERA": "Speak Now (Taylor's Version)",
  "SN TV ERA": "Speak Now (Taylor's Version)",
  "RED ERA": "Red",
  "RED TV ERA": "Red (Taylor's Version)",
  "1989 ERA": "1989",
  "1989 TV ERA": "1989 (Taylor's Version)",
  "REP ERA": "Reputation",
  "LOVER ERA": "Lover",
  "FOLKLORE ERA": "Folklore",
  "EVERMORE ERA": "Evermore",
  "MIDNIGHTS ERA": "Midnights",
  "TTPD ERA": "The Tortured Poets Department",
  "TTPD": "The Tortured Poets Department",
  "TLOAS ERA": "The Life of a Showgirl",
  "TLOAS": "The Life of a Showgirl",
}

function normalizeEraName(raw) {
  if (!raw) return NO_ERA
  const key = String(raw).normalize("NFKC").replace(/\s+/g, " ").trim().toUpperCase()
    // Autofill typos in the sheet: "1988 ERA", "1990 TV ERA", "1991 ERA"...
    .replace(/^(1988|199\d)(?= (TV )?ERA$)/, "1989")
  return eraCanonical[key] || ERAS.find((era) => era.name.toUpperCase() === key)?.name || String(raw).trim()
}

const fold = (text) => String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘]/g, "'").toLowerCase()
// The sheet uses "/", "-", "?" and "N/A" for "nothing here"
const known = (text) => (text && !/^([\/\-–—?\s]*|n\/a|unknown)$/i.test(text) ? text : "")

// A cell may hold several links ("Part 1: https://... Part 2: https://...") or plain text
function extractLinks(text) {
  return (text?.match(/https?:\/\/[^\s;]+/g) || []).filter(isUrl)
}

const yearOf = (text) => text?.match(/\b(?:19|20)\d{2}\b/)?.[0]

function sourceName(url) {
  const host = new URL(url).hostname.replace(/^(www|m|open)\./, "")
  return { "youtube.com": "YouTube", "youtu.be": "YouTube", "soundcloud.com": "SoundCloud", "spotify.com": "Spotify",
    "tumblr.com": "Tumblr", "web.archive.org": "Wayback Machine" }[host] || host
}

function youtubeId(url) {
  const { hostname, pathname, searchParams } = new URL(url)
  let id
  if (hostname === "youtu.be") id = pathname.slice(1)
  else if (/(^|\.)youtube\.com$/.test(hostname)) id = searchParams.get("v") || pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
  return /^[\w-]{11}$/.test(id || "") ? id : null
}

// Everything the page needs, straight from the sheet
async function fetchLiveItems() {
  const [rows, extraLinks] = await Promise.all([fetchInterviews(), fetchExtraLinks()])
  return toItems(rows, extraLinks)
}

// A blank Era cell takes the era of the closest filled rows, but only if the ones before and after agree
function eraOf(rows, i) {
  if (rows[i].Era) return normalizeEraName(rows[i].Era)
  const before = normalizeEraName(rows.slice(0, i).findLast((row) => row.Era)?.Era)
  const after = normalizeEraName(rows.slice(i + 1).find((row) => row.Era)?.Era)
  return before === after ? before : NO_ERA
}

// Turns sheet rows into what the page shows
function toItems(rows, extraLinks) {
  let lastYear = ""
  return rows.map((row, i) => {
    let links = [...new Set([...extractLinks(row.Link), ...row.hiddenLinks])]
    // Links from the sheet always win
    if (!links.length) links = extraLinks[`${row.Name}|${row["Release Date"]}`] || []

    // Dates like "July" have no year; the sheet is chronological, so use the previous row's
    const year = yearOf(row["Conduct Date"]) || yearOf(row["Release Date"]) || lastYear
    lastYear = year

    return {
      name: known(row.Name) || (links[0] ? sourceName(links[0]) : ""),
      era: eraOf(rows, i),
      type: row.Type || "?",
      interviewer: known(row.Interviewer),
      notes: known(row["Notes/Content"]),
      released: known(row["Release Date"]),
      conducted: known(row["Conduct Date"]),
      year,
      links,
      archives: row.archiveLinks,
    }
  })
}
