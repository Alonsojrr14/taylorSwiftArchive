// User interface. The data comes from data.js and the era textures from eraArt.js.

const PAGE_SIZE = 24 // small batches keep slow phones responsive
const CACHE_KEY = "archive-v3"
const REFRESH_EVERY = 60 * 60 * 1000 // each device asks Google for news at most once an hour
const $ = (id) => document.getElementById(id)
const number = (n) => n.toLocaleString(LOCALES[lang].locale)
const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`

const TYPE_ICONS = {
  "MAGAZINE": "magazine", "BOOK": "magazine", "ABOUT TAYLOR": "person", "RADIO": "radio", "SPEECHES": "radio",
  "NEWS": "news", "PR/PUFF PIECE": "news", "TV SHOW": "tv", "BTS": "video", "VIDEO": "video", "DOCUMENTARY": "video",
  "AWARDS SHOW": "award", "EVENT": "event",
}

// Guards against a damaged or outdated copy
const usable = (copy) => (Array.isArray(copy?.items) && copy.items.length && copy.items.every((item) =>
  [item?.name, item?.era, item?.type].every((text) => typeof text === "string") && Array.isArray(item.links) && Array.isArray(item.archives)) ? copy : null)

// Errors with their own explanation in i18n.js; any other is treated as a connection problem
const EXPLAINED_ERRORS = ["sheetFormat", "sheetChanged", "sheetEmpty", "sheetPartial", "sheetBusy"]

const eraLabel = (era) => (era === NO_ERA ? t("noEra") : era)

function formatDate(text) {
  // Keep partial dates ("Spring 2005", "Aug 2009", "Oct 1, 2006?") exactly as written
  if (!/^[A-Za-z]+ \d{1,2}, \d{4}$/.test(text)) return text
  const date = new Date(text)
  return isNaN(date) ? text : dateLabel(date)
}

// Dropdown used instead of the native <select>. The panel opens in the flow of the form,
// so neither the sidebar nor the bottom sheet can cut it off.
class Select {
  constructor(id, onChange) {
    this.root = $(id)
    this.button = $(`${id}-button`)
    this.label = $(`${id}-value`)
    this.panel = $(`${id}-panel`)
    this.list = $(`${id}-list`)
    this.search = this.panel.querySelector("input")
    this.onChange = onChange
    this.options = []
    this.value = ""
    this.active = 0

    this.button.addEventListener("click", () => (this.panel.hidden ? this.open() : this.close()))
    this.button.addEventListener("keydown", (e) => {
      if (this.panel.hidden && ["ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); this.open() }
    })
    this.root.addEventListener("keydown", (e) => { if (!this.panel.hidden) this.onKey(e) })
    this.list.addEventListener("click", (e) => {
      const option = e.target.closest("[role=option]")
      if (option) this.choose(option.dataset.value)
    })
    this.search?.addEventListener("input", () => { this.active = 0; this.render() })
    this.search?.addEventListener("change", (e) => e.stopPropagation()) // not a filter by itself
    document.addEventListener("pointerdown", (e) => { if (!this.root.contains(e.target)) this.close(false) })
    this.root.addEventListener("focusout", (e) => { if (e.relatedTarget && !this.root.contains(e.relatedTarget)) this.close(false) })
  }

  // getOptions returns [value, label, count] rows; it only runs when the list opens
  update(getOptions, value, label = value || t("all")) {
    this.getOptions = getOptions
    this.value = value
    this.label.textContent = label
    this.button.classList.toggle("has-value", Boolean(value))
    if (!this.panel.hidden) { this.options = getOptions(); this.render() }
  }

  open() {
    if (!this.getOptions) return // still loading
    this.options = this.getOptions()
    if (this.search) this.search.value = ""
    this.active = Math.max(0, this.options.findIndex((option) => option[0] === this.value))
    this.panel.hidden = false
    this.button.setAttribute("aria-expanded", true)
    this.render()
    // On touch screens, focusing the search would pop the keyboard over the list
    const target = this.search && matchMedia("(pointer: fine)").matches ? this.search : this.list
    target.focus({ preventScroll: true })
    this.panel.scrollIntoView({ block: "nearest" })
  }

  close(refocus = true) {
    if (this.panel.hidden) return
    this.panel.hidden = true
    this.button.setAttribute("aria-expanded", false)
    if (refocus) this.button.focus({ preventScroll: true })
  }

  choose(value) {
    this.close()
    if (value !== this.value) this.onChange(value)
  }

  onKey(e) {
    const last = this.visible.length - 1
    const moves = { ArrowDown: this.active + 1, ArrowUp: this.active - 1, PageDown: this.active + 8, PageUp: this.active - 8, Home: 0, End: last }
    if (e.key === "Escape") {
      e.preventDefault() // closes the list, not the sheet around it
      this.close()
    } else if (e.target === this.button) {
      return
    } else if (e.key === "Enter" || (e.key === " " && e.target !== this.search)) {
      e.preventDefault()
      if (this.visible[this.active]) this.choose(this.visible[this.active][0])
    } else if (e.key in moves && !(e.target === this.search && ["Home", "End"].includes(e.key))) {
      e.preventDefault()
      this.active = Math.max(0, Math.min(last, moves[e.key]))
      this.render()
    }
  }

  render() {
    const words = fold(this.search?.value || "").split(/\s+/).filter(Boolean)
    this.visible = this.options.filter((option) => words.every((word) => fold(option[1]).includes(word)))
    const id = (i) => `${this.list.id}-${i}`
    this.list.innerHTML = this.visible.map(([value, label, count], i) =>
      `<li role="option" id="${id(i)}" data-value="${escapeHtml(value)}" aria-selected="${value === this.value}"${i === this.active ? ' class="is-active"' : ""}><span>${escapeHtml(label)}</span>${count == null ? "" : `<small>${number(count)}</small>`}${icon("check")}</li>`).join("") ||
      '<li class="select__none">' + escapeHtml(t("noName")) + "</li>"
    for (const el of [this.list, this.search]) {
      if (this.visible.length) el?.setAttribute("aria-activedescendant", id(this.active))
      else el?.removeAttribute("aria-activedescendant")
    }
    // Scrolls only the list; scrollIntoView would also move the page
    const row = this.list.children[this.active]
    if (row.offsetTop < this.list.scrollTop) this.list.scrollTop = row.offsetTop
    else if (row.offsetTop + row.offsetHeight > this.list.scrollTop + this.list.clientHeight) this.list.scrollTop = row.offsetTop + row.offsetHeight - this.list.clientHeight
  }
}

const emptyFilters = () => ({ q: "", era: "", types: [], year: "", interviewer: "", linked: false, sort: "" })

// Letters to add, remove, change or swap to turn one word into the other
function editDistance(a, b) {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)]
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i]
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] !== b[j - 1]))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
    }
  }
  return rows[a.length][b.length]
}

// Runs a visual change as a circle opening from an element, where the browser supports it
function reveal(origin, change) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change()
  const box = origin.getBoundingClientRect()
  const [x, y] = [box.left + box.width / 2, box.top + box.height / 2]
  const root = document.documentElement.style
  root.setProperty("--reveal-x", `${x}px`)
  root.setProperty("--reveal-y", `${y}px`)
  root.setProperty("--reveal-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`)
  document.startViewTransition(change)
}

class TaylorArchive {
  constructor() {
    this.items = []
    this.results = []
    this.shown = 0
    this.filters = this.readUrl()

    this.setupEvents()
    this.placeFilters()
    // Drawn before the data arrives, so nothing jumps when it does
    this.buildBeads()
    this.renderHero()
    this.drawArt([this.filters.era])
    this.load()
  }

  // eraArt.js is optional decoration
  drawArt(eras) {
    if (typeof drawAllArt === "function") drawAllArt(eras.map((era) => (era ? eraInfo(era).key : "all"))).catch(console.warn)
  }

  // ---------- Data ----------

  // Shows the fastest copy first (this device, then snapshot.json) and checks the sheet in the background
  async load() {
    $("error").hidden = true
    $("notice").hidden = true
    this.failed = false
    let shown = this.readCache()
    if (shown) {
      this.setItems(shown.items)
      if (Date.now() - shown.savedAt < REFRESH_EVERY) return
    } else {
      this.showSkeleton()
      shown = await this.fetchSnapshot()
      if (shown) this.setItems(shown.items)
    }

    try {
      if (shown) await new Promise((resolve) => setTimeout(resolve, 2500)) // leaves the first seconds to the reader
      const items = await fetchLiveItems()
      if (!items.length) throw new Error("sheetEmpty")
      // Probably an accident in the sheet; tools/snapshot.mjs has the same limit
      if (shown && items.length < shown.items.length * .9) throw new Error("sheetPartial")
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), items })) } catch {} // full or blocked: just no cache
      if (JSON.stringify(items) !== JSON.stringify(shown?.items)) this.setItems(items)
    } catch (error) {
      console.error(error)
      if (shown) return this.showOfflineNotice(shown, error.message)
      this.failed = true
      this.heroOf = null
      this.renderHero() // no longer "loading"
      $("list").innerHTML = ""
      $("status").hidden = true
      const key = EXPLAINED_ERRORS.includes(error.message) ? error.message : "errorHelp"
      $("errorMessage").dataset.t = key // follows a language change
      $("errorMessage").textContent = t(key)
      $("error").hidden = false
    }
  }

  async showOfflineNotice(shown, reason) {
    const snapshot = await this.fetchSnapshot()
    if (snapshot?.savedAt > shown.savedAt) {
      shown = snapshot
      this.setItems(shown.items)
    }
    const key = ["sheetEmpty", "sheetPartial"].includes(reason) ? "incomplete" : "offline"
    this.noticeText = () => t(key, dateLabel(new Date(shown.savedAt)))
    $("notice").textContent = this.noticeText()
    $("notice").hidden = false
  }

  readCache() {
    try {
      return usable(JSON.parse(localStorage.getItem(CACHE_KEY)))
    } catch { return null }
  }

  // Made by tools/snapshot.mjs. The page works without it, just slower on the first visit.
  async fetchSnapshot() {
    try {
      const response = await fetch("snapshot.json", { signal: AbortSignal.timeout(10_000) })
      return response.ok ? usable(await response.json()) : null
    } catch { return null }
  }

  setItems(items) {
    this.source = items
    // Sorted once here, so filtering keeps the order for free
    this.items = items.map((item, index) => ({
      ...item,
      index,
      haystack: fold([item.name, item.interviewer, item.notes, item.type, typeLabel(item.type), item.era, eraInfo(item.era).short, item.year].join(" ")),
    })).sort((a, b) => eraRank(a.era) - eraRank(b.era) || a.year - b.year || a.index - b.index)
    this.vocabulary = null
    $("status").hidden = false
    this.buildBeads()
    // Keeps what was already on screen when the background refresh lands
    if (this.shown) this.update({ keep: this.shown })
    else this.updateToSpot()
  }

  // ---------- Place in the list ----------

  // Kept in the history entry, so it survives a reload and the back button
  saveSpot() {
    if (this.shown) history.replaceState({ shown: this.shown, y: scrollY }, "")
  }

  updateToSpot() {
    const spot = history.state
    this.update({ keep: spot?.shown })
    if (spot) scrollTo(0, spot.y)
  }

  // ---------- URL ----------

  readUrl() {
    const params = new URLSearchParams(location.search)
    return {
      q: params.get("q") || "",
      era: ERAS.find((era) => era.key === params.get("era"))?.name || "",
      types: params.getAll("type"),
      year: params.get("year") || "",
      interviewer: params.get("interviewer") || "",
      linked: params.has("link"),
      sort: params.get("sort") === "newest" ? "newest" : "",
    }
  }

  writeUrl(push) {
    const f = this.filters
    const params = new URLSearchParams()
    if (f.q) params.set("q", f.q)
    if (f.era) params.set("era", eraInfo(f.era).key)
    f.types.forEach((type) => params.append("type", type))
    if (f.year) params.set("year", f.year)
    if (f.interviewer) params.set("interviewer", f.interviewer)
    if (f.linked) params.set("link", "1")
    if (f.sort) params.set("sort", f.sort)
    const url = `${params}` ? `?${params}` : location.pathname
    if (push) this.saveSpot()
    history[push ? "pushState" : "replaceState"](null, "", url)
  }

  // ---------- Events ----------

  setupEvents() {
    const change = (patch) => { Object.assign(this.filters, patch); this.writeUrl(); this.update() }
    const clear = () => { this.filters = emptyFilters(); this.writeUrl(true); this.update() }

    let timer
    $("search").addEventListener("input", (e) => {
      $("clearSearch").hidden = !e.target.value
      clearTimeout(timer)
      // Known at once, so a filter tapped right after typing doesn't erase the text. Only the drawing waits.
      this.filters.q = e.target.value.trim()
      timer = setTimeout(() => change({}), 150)
    })
    $("search").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur() }) // closes the phone keyboard

    $("clearSearch").addEventListener("click", () => {
      clearTimeout(timer)
      $("search").value = ""
      $("search").focus()
      change({ q: "" })
    })

    $("beads").addEventListener("click", (e) => {
      const bead = e.target.closest(".bead")
      if (bead) this.selectEra(bead.dataset.name === this.filters.era ? "" : bead.dataset.name, bead)
    })
    $("home").addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      clear()
      scrollTo(0, 0)
    })

    $("filters").addEventListener("submit", (e) => e.preventDefault())
    $("filters").addEventListener("change", () => change({
      types: [...$("typeChips").querySelectorAll(":checked")].map((input) => input.value),
      linked: $("linkFilter").checked,
      sort: $("filters").elements.sort.value,
    }))
    this.yearSelect = new Select("yearSelect", (year) => change({ year }))
    this.interviewerSelect = new Select("interviewerSelect", (interviewer) => change({ interviewer }))

    const sheet = $("sheet")
    $("openFilters").addEventListener("click", () => sheet.showModal())
    $("closeSheet").addEventListener("click", () => sheet.close())
    $("applyFilters").addEventListener("click", () => { sheet.close(); this.scrollToResults() })
    sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close() }) // backdrop
    // The search and the era have their own controls outside the sheet
    $("clearFilters").addEventListener("click", () => change({ ...emptyFilters(), q: this.filters.q, era: this.filters.era }))

    $("activeFilters").addEventListener("click", (e) => {
      const tag = e.target.closest("button")
      if (!tag) return
      const { key, value } = tag.dataset
      if (key === "all") clear()
      else change({ [key]: key === "types" ? this.filters.types.filter((type) => type !== value) : emptyFilters()[key] })
      $("results").focus({ preventScroll: true }) // the clicked tag no longer exists
    })
    $("years").addEventListener("click", (e) => {
      const button = e.target.closest("button")
      if (!button) return
      change({ year: button.dataset.year })
      $("years").querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true }) // the row was redrawn
    })
    $("emptySuggestion").addEventListener("click", (e) => change({ q: e.target.dataset.q }))
    $("emptyClear").addEventListener("click", clear)
    $("emptyAllEras").addEventListener("click", (e) => this.selectEra("", e.target))
    $("retryButton").addEventListener("click", () => this.load())
    $("loadMore").addEventListener("click", () => { this.showMore(PAGE_SIZE, true); this.saveSpot() })
    $("random").addEventListener("click", () => {
      const options = this.results.filter((item) => item.links.length)
      open(options[Math.floor(Math.random() * options.length)].links[0], "_blank", "noopener")
    })

    $("list").addEventListener("click", (e) => {
      if (!e.target.matches(".item__expand")) return
      const open = e.target.previousElementSibling.classList.toggle("is-open")
      e.target.textContent = t(open ? "readLess" : "readAll")
      e.target.setAttribute("aria-expanded", open)
    })
    // Neither event bubbles, hence the capture. YouTube answers removed videos with a 120px grey image.
    $("list").addEventListener("load", (e) => { if (e.target.naturalWidth <= 120) e.target.remove() }, true)
    $("list").addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.remove() }, true)

    $("themeToggle").addEventListener("click", (e) => {
      const root = document.documentElement
      const current = root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      const next = current === "dark" ? "light" : "dark"
      try { localStorage.setItem("theme", next) } catch {}
      reveal(e.currentTarget, () => { root.dataset.theme = next })
    })

    this.langSelect = new Select("langSelect", (code) => this.setLang(code))
    this.showLang()

    this.desktop = matchMedia("(min-width: 1024px)")
    this.desktop.addEventListener("change", () => this.placeFilters())
    history.scrollRestoration = "manual" // the browser would try before the list exists
    addEventListener("popstate", () => { this.filters = this.readUrl(); this.updateToSpot() })
    // Saved whenever scrolling stops: browsers drop what is saved while the page is closing
    let spotTimer
    addEventListener("scroll", () => {
      clearTimeout(spotTimer)
      spotTimer = setTimeout(() => this.saveSpot(), 200)
    }, { passive: true })
  }

  showLang() {
    this.langSelect.update(() => Object.entries(LOCALES).map(([code, { label }]) => [code, label]), lang, lang.toUpperCase())
  }

  setLang(code) {
    lang = code
    try { localStorage.setItem("lang", code) } catch {}
    translatePage()
    this.showLang()
    // A ?lang= in the address would win over this choice on the next visit
    this.writeUrl()
    this.beads = this.heroOf = null
    $("typeChips").innerHTML = ""
    if (this.source) this.setItems(this.source)
    else { this.buildBeads(); this.renderHero() }
    if (this.noticeText) $("notice").textContent = this.noticeText()
  }

  // One form, two homes: sidebar on desktop, bottom sheet on smaller screens
  placeFilters() {
    if (this.desktop.matches && $("sheet").open) $("sheet").close()
    $(this.desktop.matches ? "sidebar" : "sheetBody").append($("filters"))
  }

  selectEra(era, origin) {
    this.filters.era = era
    const { year } = this.filters
    if (era && year && !this.items.some((item) => item.era === era && item.year === year)) this.filters.year = ""
    this.writeUrl(true)
    this.drawArt([era])
    reveal(origin, () => { this.update(); scrollTo(0, 0) })
  }

  scrollToResults() {
    const bar = document.querySelector(".bar")
    const top = document.querySelector(".hero").offsetHeight
    if (scrollY > top) scrollTo(0, getComputedStyle(bar).position === "sticky" ? top : top + bar.offsetHeight)
  }

  // ---------- Filtering ----------

  // One pass gives the results and, for each filter, how many items each of its options would give:
  // an item that fails only one filter still counts for the options of that filter.
  filter() {
    const f = this.filters
    const words = fold(f.q).split(/\s+/).filter(Boolean)
    const counts = { era: new Map(), type: new Map(), year: new Map(), interviewer: new Map() }
    const add = (field, item) => counts[field].set(item[field], (counts[field].get(item[field]) || 0) + 1)
    let results = []

    for (const item of this.items) {
      if (f.linked && !item.links.length && !item.archives.length) continue
      if (!words.every((word) => item.haystack.includes(word))) continue
      const failed = []
      if (f.era && item.era !== f.era) failed.push("era")
      if (f.types.length && !f.types.includes(item.type)) failed.push("type")
      if (f.year && item.year !== f.year) failed.push("year")
      if (f.interviewer && item.interviewer !== f.interviewer) failed.push("interviewer")
      if (failed.length > 1) continue
      if (failed.length) add(failed[0], item)
      else {
        results.push(item)
        for (const field in counts) add(field, item)
      }
    }
    if (f.sort) {
      const noEra = results.filter((item) => item.era === NO_ERA) // always last
      results = [...results.filter((item) => item.era !== NO_ERA).reverse(), ...noEra.reverse()]
    }
    this.results = results
    this.counts = counts
  }

  update({ keep = 0 } = {}) {
    if (!this.items.length) return
    this.filter()
    this.renderControls()
    this.renderHero()
    this.renderYears()
    this.renderActiveFilters()

    const total = this.results.length
    $("resultsCount").textContent = t("entries", total)
    $("applyFilters").textContent = t("showResults", total)
    $("random").hidden = !this.results.some((item) => item.links.length)

    $("list").innerHTML = ""
    this.shown = 0
    this.showMore(Math.max(PAGE_SIZE, keep))
    this.renderEmptyState()
  }

  // Replaces words that match nothing with the closest known word: "jimy falon" -> "jimmy fallon"
  didYouMean() {
    this.vocabulary ??= [...new Set(this.items.flatMap((item) => item.haystack.match(/[a-z0-9']{3,}/g) || []))]
    let changed = false
    const words = fold(this.filters.q).split(/\s+/).filter(Boolean).map((word) => {
      if (word.length < 4 || this.vocabulary.some((known) => known.includes(word))) return word
      let [best, bestDistance] = [word, word.length > 6 ? 3 : 2] // allows 2 typos in long words, 1 in short ones
      for (const known of this.vocabulary) {
        if (Math.abs(known.length - word.length) > bestDistance) continue
        const distance = editDistance(word, known)
        // On a tie, people more often skip a letter than add one
        if (distance < bestDistance || (distance === bestDistance && best !== word && known.length > best.length)) [best, bestDistance] = [known, distance]
      }
      changed ||= best !== word
      return best
    })
    const suggestion = words.join(" ")
    return changed && this.items.some((item) => words.every((word) => item.haystack.includes(word))) ? suggestion : ""
  }

  // ---------- Rendering ----------

  showSkeleton() {
    $("status").hidden = false
    $("list").innerHTML = '<div class="skeleton" aria-hidden="true"><i></i><i></i></div>'.repeat(8)
  }

  buildBeads() {
    // Before the data arrives, assume every era has something
    const eras = this.items.length ? this.items.map((item) => item.era) : ERAS.filter((era) => era.key !== "default").map((era) => era.name)
    const present = [...new Set(eras)].sort((a, b) => eraRank(a) - eraRank(b))
    if (this.beads === present.join()) return
    this.beads = present.join()
    // Voice control needs the visible text in the name: "Red TV: Red (Taylor's Version)"
    const spoken = (full, label) => (full.includes(label) ? full : `${label}: ${full}`)
    const bead = (name, label, key) =>
      `<button class="bead" type="button" ${name && name !== NO_ERA ? 'translate="no" ' : ""}data-name="${escapeHtml(name)}" data-era="${key}" aria-label="${escapeHtml(spoken(name ? eraLabel(name) : t("allEras"), label))}">${escapeHtml(label)}</button>`
    $("beads").innerHTML = bead("", t("allErasShort"), "all") + present.map((name) => bead(name, name === NO_ERA ? t("noEra") : eraInfo(name).short, eraInfo(name).key)).join("")
  }

  renderControls() {
    const f = this.filters
    if ($("search").value.trim() !== f.q) $("search").value = f.q
    $("clearSearch").hidden = !$("search").value

    $("beads").querySelectorAll(".bead").forEach((bead) => {
      const { name } = bead.dataset
      const selected = name === f.era
      if (selected && bead.getAttribute("aria-pressed") !== "true") {
        const strip = $("beads")
        strip.scrollTo({ left: bead.offsetLeft - (strip.clientWidth - bead.offsetWidth) / 2 })
      }
      bead.setAttribute("aria-pressed", selected)
      bead.classList.toggle("is-empty", Boolean(name) && !this.counts.era.has(name))
    })

    // Fixed order (most common overall), so chips don't jump around while filtering
    const totals = new Map()
    this.items.forEach(({ type }) => totals.set(type, (totals.get(type) || 0) + 1))
    const types = [...totals.keys()].sort((a, b) => totals.get(b) - totals.get(a))
    const typeCounts = this.counts.type
    if ($("typeChips").children.length !== types.length) {
      $("typeChips").innerHTML = types.map((type) =>
        `<label class="chip"><input type="checkbox" value="${escapeHtml(type)}">${escapeHtml(typeLabel(type))}<small></small></label>`).join("")
    }
    $("typeChips").querySelectorAll("input").forEach((input) => {
      const n = typeCounts.get(input.value) || 0
      input.checked = f.types.includes(input.value)
      input.disabled = !n && !input.checked
      input.parentElement.querySelector("small").textContent = number(n)
    })

    const options = (field, compare) => () => {
      const counts = new Map(this.counts[field])
      counts.delete("")
      if (f[field] && !counts.has(f[field])) counts.set(f[field], 0)
      return [["", t("all")], ...[...counts].sort((a, b) => compare(a[0], b[0])).map(([name, n]) => [name, name, n])]
    }
    this.yearSelect.update(options("year", (a, b) => b - a), f.year)
    this.interviewerSelect.update(options("interviewer", new Intl.Collator(LOCALES[lang].locale).compare), f.interviewer)
    $("linkFilter").checked = f.linked
    $("filters").elements.sort.value = f.sort

    const active = f.types.length + Boolean(f.year) + Boolean(f.interviewer) + f.linked + Boolean(f.sort)
    $("filterBadge").hidden = !active
    $("filterBadge").textContent = active
    $("clearFilters").disabled = !active
  }

  renderHero() {
    const { era } = this.filters
    // Only the era and the data change it, so typing in the search skips this
    if (this.heroOf?.era === era && this.heroOf.items === this.items) return
    this.heroOf = { era, items: this.items }
    const items = era ? this.items.filter((item) => item.era === era) : this.items
    const years = items.map((item) => item.year).filter(Boolean).sort()
    const span = years[0] === years.at(-1) ? years[0] : `${years[0]}–${years.at(-1)}`

    if (era) document.body.dataset.era = eraInfo(era).key
    else delete document.body.dataset.era
    const title = era ? eraLabel(era) : "Taylor Swift Archive"
    $("heroTitle").textContent = title
    $("heroTitle").classList.toggle("is-long", title.length > 21)
    $("heroSub").textContent = items.length ? `${t("entries", items.length)}, ${span}` : this.failed ? "" : t("loading")
    document.title = era ? `${title} | Taylor Swift Archive` : "Taylor Swift Archive"
    // Phone browsers paint their own bar with this
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--era").trim()
  }

  // Shortcut to the year filter inside an era; long eras would take many "load more" taps
  renderYears() {
    const { era, year, sort } = this.filters
    const years = [...this.counts.year].filter(([name]) => name).sort((a, b) => (sort ? b[0] - a[0] : a[0] - b[0]))
    const row = $("years")
    row.hidden = !era || (years.length < 2 && !year)
    if (row.hidden) return
    const all = years.reduce((sum, [, n]) => sum + n, 0)
    row.innerHTML = [["", all], ...years].map(([name, n]) =>
      `<button class="chip" type="button" data-year="${name}" aria-pressed="${name === year}">${name || escapeHtml(t("all"))}<small>${number(n)}</small></button>`).join("")
    const selected = row.querySelector('[aria-pressed="true"]')
    if (selected) row.scrollLeft = selected.offsetLeft - (row.clientWidth - selected.offsetWidth) / 2
  }

  renderActiveFilters() {
    const f = this.filters
    const tags = [
      f.q && ["q", `“${f.q}”`],
      ...f.types.map((type) => ["types", typeLabel(type), type]),
      f.year && $("years").hidden && ["year", f.year], // otherwise the row of years already shows it
      f.interviewer && ["interviewer", f.interviewer],
      f.linked && ["linked", t("linked")],
    ].filter(Boolean)
    $("activeFilters").hidden = !tags.length
    $("activeFilters").innerHTML = tags.map(([key, label, value = ""]) =>
      `<button class="tag" type="button" data-key="${key}" data-value="${escapeHtml(value)}" aria-label="${escapeHtml(t("removeFilter", label))}"><span>${escapeHtml(label)}</span>${icon("close")}</button>`).join("") +
      (tags.length > 1 ? `<button class="tag tag--clear" type="button" data-key="all">${escapeHtml(t("clearAll"))}</button>` : "")
  }

  renderEmptyState() {
    const empty = !this.results.length
    $("emptyState").hidden = !empty
    if (!empty) return
    const { q } = this.filters
    const elsewhere = [...this.counts.era.values()].reduce((sum, n) => sum + n, 0)
    const suggestion = q && !elsewhere ? this.didYouMean() : ""
    $("emptySuggestion").hidden = !suggestion
    $("emptySuggestion").textContent = t("searchFor", suggestion)
    $("emptySuggestion").dataset.q = suggestion
    $("emptyAllEras").hidden = !elsewhere
    $("emptyAllEras").textContent = t("seeAllEras", number(elsewhere))
  }

  showMore(amount, moveFocus = false) {
    const from = this.shown
    const batch = this.results.slice(from, from + amount)

    let html = ""
    batch.forEach((item, i) => {
      const previous = this.results[from + i - 1]
      const newEra = item.era !== previous?.era
      if (newEra && !this.filters.era) {
        html += `<h2 data-era="${eraInfo(item.era).key}"><b${item.era === NO_ERA ? "" : ' translate="no"'}>${escapeHtml(eraLabel(item.era))}</b><span>${t("entries", this.counts.era.get(item.era))}</span></h2>`
      }
      // Inside an era its name is already the page title, but screen readers need the level between h1 and h3
      else if (newEra) html += `<h2 class="sr-only"${item.era === NO_ERA ? "" : ' translate="no"'}>${escapeHtml(eraLabel(item.era))}</h2>`
      if (newEra || item.year !== previous.year) html += `<h3>${item.year || escapeHtml(t("noDate"))}</h3>`
      html += this.itemHtml(item)
    })
    const before = $("list").children.length
    $("list").insertAdjacentHTML("beforeend", html)
    this.drawArt([...new Set(batch.map((item) => item.era))])
    this.shown = from + batch.length

    const added = [...$("list").children].slice(before)
    // Read every height first, then write, to avoid one reflow per item
    added.map((el) => el.querySelector(".item__notes")).filter((notes) => notes?.textContent.length > 80 && notes.scrollHeight > notes.clientHeight + 2)
      .forEach((notes) => notes.insertAdjacentHTML("afterend", `<button class="item__expand" type="button" aria-expanded="false">${escapeHtml(t("readAll"))}</button>`))

    $("more").hidden = this.shown >= this.results.length
    $("moreInfo").textContent = t("seen", number(this.shown), number(this.results.length))
    // Keyboard and screen reader users continue from the first new item
    if (moveFocus) {
      const first = added.find((el) => el.matches(".item"))
      first.tabIndex = -1
      first.focus({ preventScroll: true })
    }
  }

  itemHtml(item) {
    const name = item.name || t("untitled")
    const [released, conducted] = [formatDate(item.released), formatDate(item.conducted)]
    const main = item.links[0] || item.archives[0]
    const video = item.links.map(youtubeId).find(Boolean)
    const external = (url, label, aria) =>
      `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"${aria ? ` aria-label="${escapeHtml(aria)}"` : ""}>${escapeHtml(label)}</a>`

    const dates = released && conducted && released !== conducted
      ? `${released} (${t("interviewed", conducted)})`
      : released || conducted
    const source = main ? sourceName(main) : t("noLink")
    const buttons = [
      ...(item.links.length > 1 ? item.links.map((url, i) => external(url, t("link", i + 1), `${name}, ${t("link", i + 1)}, ${sourceName(url)}`)) : []),
      // Without other links, the title already opens the archived copy
      ...(item.links.length ? item.archives.map((url, i, all) => {
        const label = all.length > 1 ? `${t("archived")} ${i + 1}` : t("archived")
        return external(url, label, `${name}, ${label}`)
      }) : []),
    ]

    return `
      <article class="item${main ? "" : " item--nolink"}" data-era="${eraInfo(item.era).key}">
        <div class="item__tile" aria-hidden="true">
          ${icon(TYPE_ICONS[item.type] || "other")}
          ${video ? `<img src="https://i.ytimg.com/vi/${video}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span class="item__play">${icon("play")}</span>` : ""}
        </div>
        <div>
          <h4 class="item__title" translate="no">${main ? external(main, name) : escapeHtml(name)}</h4>
          <p class="item__meta">${[escapeHtml(typeLabel(item.type)), item.interviewer && `<span translate="no">${escapeHtml(t("by", item.interviewer))}</span>`, main ? `<span translate="no">${escapeHtml(source)}</span>` : escapeHtml(source)].filter(Boolean).join(" · ")}</p>
          ${dates ? `<p class="item__meta">${escapeHtml(dates)}</p>` : ""}
          ${item.notes ? `<p class="item__notes" lang="en">${escapeHtml(item.notes)}</p>` : ""}
          ${buttons.length ? `<div class="item__links">${buttons.join("")}</div>` : ""}
        </div>
      </article>`
  }
}

new TaylorArchive()
window.siteStarted = true // index.html shows an error when this is missing

// Relative, because GitHub Pages serves the site from a subfolder
if ("serviceWorker" in navigator) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch((error) => console.warn("SW:", error)))
}
