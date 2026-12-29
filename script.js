const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/1DuapHXlUsRBN8H7lfdLFzTelJVA0En3HbZ3_W109v04/export?format=csv&gid=646756454"

// Column G (full transcripts) is skipped: the page doesn't show it and it is ~95% of the sheet.
// Both ranges start at row 2 (the header row), so their rows line up.
const SHEET_RANGES = ["A2:F", "H2:I"]
const SHEET_COLUMNS = [
  "Era", "Type", "Name", "Conduct Date", "Release Date", "Link", "Notes/Content", "Interviewer",
]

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
  const response = await fetch(`${SHEET_CSV_URL}&range=${range}`)
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
  return parseCsv(await response.text())
}

async function fetchInterviews() {
  const [main, extra] = await Promise.all(SHEET_RANGES.map(fetchSheetRange))
  const [header, ...rows] = main.map((row, i) => [...row, ...(extra[i] || [])])

  // Fail loudly if columns are moved/renamed, or if Google returns a login page
  if (!header || SHEET_COLUMNS.some((name, i) => header[i]?.trim() !== name)) {
    throw new Error("O formato da planilha mudou ou ela não está mais pública.")
  }

  return rows
    .map((row) => Object.fromEntries(SHEET_COLUMNS.map((name, i) => [name, row[i]?.trim() || null])))
    // Year separators and "START OF THE ... ERA" milestones have neither name nor type
    .filter((item) => item.Name || item.Type)
}

class TaylorArchive {
  constructor() {
    this.rawData = []
    this.filteredData = []
    this.currentFilters = { era: "", type: "", interviewer: "" }

    this.elements = {
      loading: document.getElementById("loading"),
      error: document.getElementById("error"),
      content: document.getElementById("content"),
      emptyState: document.getElementById("emptyState"),
      resultsCount: document.getElementById("resultsCount"),
      eraFilter: document.getElementById("eraFilter"),
      typeFilter: document.getElementById("typeFilter"),
      interviewerFilter: document.getElementById("interviewerFilter"),
      clearFilters: document.getElementById("clearFilters"),
      applyFilters: document.getElementById("applyFilters"),
      retryButton: document.getElementById("retryButton"),
      errorMessage: document.getElementById("errorMessage"),
    }

    this.eraColors = {
      "Pre-Debut": "pre-debut",
      Debut: "debut",
      Fearless: "fearless",
      "Fearless (Taylor's Version)": "fearless-tv",
      "Speak Now": "speak-now",
      "Speak Now (Taylor's Version)": "speak-now-tv",
      Red: "red",
      "Red (Taylor's Version)": "red-tv",
      1989: "1989",
      "1989 (Taylor's Version)": "1989-tv",
      Reputation: "reputation",
      Lover: "lover",
      Folklore: "folklore",
      Evermore: "evermore",
      Midnights: "midnights",
      "The Tortured Poets Department": "ttpd",
      "The Life of a Showgirl": "tloas",
    }

    this.eraCanonical = {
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
      "TLOAS ERA": "The Life of a Showgirl",
      "TLOAS": "The Life of a Showgirl",
      "THE LIFE OF A SHOWGIRL": "The Life of a Showgirl",
      "TTPD": "The Tortured Poets Department",
    }

    this.normalizeEraName = (raw) => {
      if (!raw) return null
      const key = String(raw).normalize("NFKC").replace(/\s+/g, " ").trim().toUpperCase()
        // Autofill typos in the sheet: "1988 ERA", "1990 TV ERA", "1991 ERA"...
        .replace(/^(1988|199\d)(?= (TV )?ERA$)/, "1989")
      if (this.eraCanonical[key]) return this.eraCanonical[key]
      const uiMatch = Object.values(this.eraCanonical).find((v) => v.toUpperCase() === key)
      if (uiMatch) return uiMatch
      return String(raw).trim()
    }

    this.init()
  }

  async init() {
    this.setupEventListeners()
    await this.loadData()
  }

  setupEventListeners() {
    const isMobile = window.matchMedia("(max-width: 768px)").matches
  
    if (isMobile) {
      this.elements.eraFilter?.addEventListener("change", (e) => { this.currentFilters.era = e.target.value })
      this.elements.typeFilter?.addEventListener("change", (e) => { this.currentFilters.type = e.target.value })
      this.elements.interviewerFilter?.addEventListener("change", (e) => { this.currentFilters.interviewer = e.target.value })
      this.elements.applyFilters?.addEventListener("click", () => this.applyFilters())
    } else {
      this.elements.eraFilter?.addEventListener("change", (e) => { this.currentFilters.era = e.target.value; this.applyFilters() })
      this.elements.typeFilter?.addEventListener("change", (e) => { this.currentFilters.type = e.target.value; this.applyFilters() })
      this.elements.interviewerFilter?.addEventListener("change", (e) => { this.currentFilters.interviewer = e.target.value; this.applyFilters() })
      this.elements.applyFilters?.addEventListener("click", () => this.applyFilters())
    }
  
    this.elements.clearFilters?.addEventListener("click", () => this.clearAllFilters())
    this.elements.retryButton?.addEventListener("click", () => this.loadData())
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") this.clearAllFilters() })
  }
  

  async loadData() {
    try {
      this.showLoading()

      const data = await fetchInterviews()

      this.rawData = data.map((item) => {
        const links = this.extractLinks(item.Link)
        return {
          ...item,
          Name: item.Name || (links[0] ? new URL(links[0]).hostname : "(sem título)"),
          Era: item.Era ? this.normalizeEraName(item.Era) : "Sem Era",
          Links: links,
        }
      })

      this.populateFilters()
      this.applyFilters()

    } catch (error) {
      this.showError(error.message)
    }
  }

  // A cell may hold several links ("Part 1: https://... Part 2: https://...") or plain text
  extractLinks(text) {
    return (text?.match(/https?:\/\/[^\s;]+/g) || []).filter((url) => URL.canParse(url))
  }

  showLoading() {
    this.elements.loading && (this.elements.loading.style.display = "block")
    this.elements.error && (this.elements.error.style.display = "none")
    this.elements.content && (this.elements.content.style.display = "none")
    this.elements.emptyState && (this.elements.emptyState.style.display = "none")
  }
  showError(message) {
    this.elements.loading && (this.elements.loading.style.display = "none")
    this.elements.error && (this.elements.error.style.display = "block")
    this.elements.content && (this.elements.content.style.display = "none")
    this.elements.emptyState && (this.elements.emptyState.style.display = "none")
    if (this.elements.errorMessage) this.elements.errorMessage.textContent = message
  }
  showContent() {
    this.elements.loading && (this.elements.loading.style.display = "none")
    this.elements.error && (this.elements.error.style.display = "none")
    this.elements.content && (this.elements.content.style.display = "block")
    this.elements.emptyState && (this.elements.emptyState.style.display = "none")
  }
  showEmptyState() {
    this.elements.loading && (this.elements.loading.style.display = "none")
    this.elements.error && (this.elements.error.style.display = "none")
    this.elements.content && (this.elements.content.style.display = "none")
    this.elements.emptyState && (this.elements.emptyState.style.display = "block")
  }

  populateFilters() {
    const eras = new Set()
    const types = new Set()
    const interviewers = new Set()
  
    this.rawData.forEach((item) => {
      if (item.Era) eras.add(item.Era)
      types.add(item.Type || "—")
      interviewers.add(item.Interviewer || "—")
    })
  
    this.clearSelectOptions(this.elements.eraFilter)
    this.clearSelectOptions(this.elements.typeFilter)
    this.clearSelectOptions(this.elements.interviewerFilter)
  
    const eraOrder = [
      "Pre-Debut",
      "Debut",
      "Fearless",
      "Fearless (Taylor's Version)",
      "Speak Now",
      "Speak Now (Taylor's Version)",
      "Red",
      "Red (Taylor's Version)",
      "1989",
      "1989 (Taylor's Version)",
      "Reputation",
      "Lover",
      "Folklore",
      "Evermore",
      "Midnights",
      "The Tortured Poets Department",
      "The Life of a Showgirl",
      "Sem Era",
    ]
  
    eraOrder.forEach((era) => {
      if (eras.has(era)) {
        this.addSelectOption(this.elements.eraFilter, era)
      }
    })
  
    eras.forEach((era) => {
      if (!eraOrder.includes(era)) {
        this.addSelectOption(this.elements.eraFilter, era)
      }
    })
  
    ;[...types].sort().forEach((type) =>
      this.addSelectOption(this.elements.typeFilter, type)
    )
    ;[...interviewers].sort().forEach((i) =>
      this.addSelectOption(this.elements.interviewerFilter, i)
    )
  }
  

  clearSelectOptions(select) {
    if (!select) return
    while (select.children.length > 1) select.removeChild(select.lastChild)
  }
  addSelectOption(select, value) {
    if (!select) return
    const option = document.createElement("option")
    option.value = value
    option.textContent = value
    select.appendChild(option)
  }

  applyFilters() {
    this.filteredData = this.rawData.filter((item) => {
      if (!item.Name) return false
      const eraMatch = !this.currentFilters.era || item.Era === this.currentFilters.era
      const typeMatch = !this.currentFilters.type || (item.Type || "—") === this.currentFilters.type
      const interviewerMatch =
        !this.currentFilters.interviewer || (item.Interviewer || "—") === this.currentFilters.interviewer
      return eraMatch && typeMatch && interviewerMatch
    })

    this.updateResultsCount()
    this.renderContent()
  }

  clearAllFilters() {
    this.currentFilters = { era: "", type: "", interviewer: "" }
    this.elements.eraFilter && (this.elements.eraFilter.value = "")
    this.elements.typeFilter && (this.elements.typeFilter.value = "")
    this.elements.interviewerFilter && (this.elements.interviewerFilter.value = "")
    this.applyFilters()
  }

  updateResultsCount() {
    const count = this.filteredData.length
    const total = this.rawData.length
    this.elements.resultsCount && (this.elements.resultsCount.textContent = `Mostrando ${count} de ${total} itens`)
  }

  renderContent() {
    if (!this.elements.content) return
    if (this.filteredData.length === 0) { this.showEmptyState(); return }

    this.showContent()
    const groupedData = this.groupByEra(this.filteredData)
    this.elements.content.innerHTML = ""

    groupedData.forEach((items, era) => {
      const eraSection = this.createEraSection(era, items)
      this.elements.content.appendChild(eraSection)
    })
  }

  groupByEra(data) {
    const grouped = {}
    data.forEach((item) => {
      const era = item.Era || "Sem Era"
      if (!grouped[era]) grouped[era] = []
      grouped[era].push(item)
    })

    const eraOrder = [
      "Pre-Debut","Debut","Fearless","Fearless (Taylor's Version)",
      "Speak Now","Speak Now (Taylor's Version)","Red","Red (Taylor's Version)",
      "1989","1989 (Taylor's Version)","Reputation","Lover","Folklore","Evermore",
      "Midnights","The Tortured Poets Department","The Life of a Showgirl","Sem Era",
    ]

    // A Map, because plain objects always put integer-like keys ("1989") first
    const sortedGrouped = new Map()
    eraOrder.forEach((era) => { if (grouped[era]) sortedGrouped.set(era, grouped[era]) })
    Object.keys(grouped).forEach((era) => { if (!sortedGrouped.has(era)) sortedGrouped.set(era, grouped[era]) })
    return sortedGrouped
  }

  createEraSection(era, items) {
    const section = document.createElement("section")
    section.className = "era-section"

    const title = document.createElement("h2")
    title.className = `era-title era-title--${this.getEraClass(era)}`
    title.textContent = era
    section.appendChild(title)

    const grid = document.createElement("div")
    grid.className = "cards-grid"

    items.forEach((item) => {
      const card = this.createCard(item, era)
      grid.appendChild(card)
    })

    section.appendChild(grid)
    return section
  }

  createCard(item, era) {
    const card = document.createElement("article")
    card.className = `card card--${this.getEraClass(era)}`
    card.innerHTML = `
      <header class="card__header">
        <h3 class="card__title">${this.escapeHtml(item.Name)}</h3>
        <span class="card__type">${this.escapeHtml(item.Type || "—")}</span>
      </header>
      <div class="card__meta">
        <div class="card__meta-item">
          <span class="card__meta-label">Data da Entrevista:</span>
          <span class="card__meta-value">${this.formatDate(item["Conduct Date"]) || "—"}</span>
        </div>
        <div class="card__meta-item">
          <span class="card__meta-label">Publicação:</span>
          <span class="card__meta-value">${this.formatDate(item["Release Date"]) || "—"}</span>
        </div>
        <div class="card__meta-item">
          <span class="card__meta-label">Entrevistador:</span>
          <span class="card__meta-value">${this.escapeHtml(item.Interviewer || "—")}</span>
        </div>
      </div>
      <div class="card__content">
        <p class="card__description">${this.escapeHtml(item["Notes/Content"] || "Sem descrição disponível.")}</p>
        ${item.Links.map((url, i) => `<a href="${this.escapeAttr(url)}" target="_blank" rel="noopener noreferrer" class="card__link">🔗 Ver fonte${item.Links.length > 1 ? ` ${i + 1}` : ""}</a>`).join(" ")}
      </div>
    `
    return card
  }

  getEraClass(era) { return this.eraColors[era] || "default" }

  formatDate(dateString) {
    if (!dateString) return null
    // Keep partial dates ("Spring 2005", "Aug 2009", "Oct 1, 2006?") exactly as written
    if (!/^[A-Za-z]+ \d{1,2}, \d{4}$/.test(dateString)) return this.escapeHtml(dateString)
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return this.escapeHtml(dateString)
      return date.toLocaleDateString("pt-BR", { year: "numeric", month: "long", day: "numeric" })
    } catch { return this.escapeHtml(dateString) }
  }

  escapeHtml(text) {
    if (!text) return ""
    const div = document.createElement("div")
    div.textContent = text
    return div.innerHTML
  }

  escapeAttr(text) { return this.escapeHtml(text).replace(/"/g, "&quot;") }
}

document.addEventListener("DOMContentLoaded", () => new TaylorArchive())

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const resp = await fetch("/sw.js", { method: "HEAD" })
      if (resp.ok) {
        const reg = await navigator.serviceWorker.register("/sw.js")
        console.log("SW registered:", reg)
      } else {
        console.log("SW skip: /sw.js não encontrado")
      }
    } catch (err) {
      console.log("SW skip:", err?.message || err)
    }
  })
}

(() => {
  const filtersSection  = document.querySelector(".filters-section")
  const showFiltersBtn  = document.getElementById("showFiltersBtn")
  const filtersBackdrop = document.getElementById("filtersBackdrop")

  function openFiltersOverlay() {
    if (!filtersSection) return
    filtersSection.classList.remove("oculto")
    filtersSection.classList.add("overlay")
    filtersBackdrop?.classList.add("is-open")
    filtersSection.setAttribute("role", "dialog")
    filtersSection.setAttribute("aria-modal", "true")

    if (showFiltersBtn) {
      showFiltersBtn.textContent = "Fechar"
      showFiltersBtn.setAttribute("aria-label", "Fechar filtros")
      showFiltersBtn.setAttribute("aria-expanded", "true")
      showFiltersBtn.style.display = "block"
    }
  }

  function closeFiltersOverlay() {
    if (!filtersSection) return
    filtersSection.classList.remove("overlay")
    filtersBackdrop?.classList.remove("is-open")
    filtersSection.removeAttribute("role")
    filtersSection.removeAttribute("aria-modal")

    const scrollTop = window.pageYOffset || document.documentElement.scrollTop
    const shouldHideBar = scrollTop > 50

    if (shouldHideBar) {
      filtersSection.classList.add("oculto")
      if (showFiltersBtn) showFiltersBtn.style.display = "block"
    } else {
      filtersSection.classList.remove("oculto")
      if (showFiltersBtn) showFiltersBtn.style.display = "none"
    }

    if (showFiltersBtn) {
      showFiltersBtn.textContent = "Filtrar"
      showFiltersBtn.setAttribute("aria-label", "Mostrar filtros")
      showFiltersBtn.setAttribute("aria-expanded", "false")
    }
  }

  showFiltersBtn?.addEventListener("click", (e) => {
    e.stopPropagation()
    if (filtersSection?.classList.contains("overlay")) {
      closeFiltersOverlay()
    } else {
      openFiltersOverlay()
    }
  })

  filtersBackdrop?.addEventListener("click", closeFiltersOverlay)

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && filtersSection?.classList.contains("overlay")) {
      closeFiltersOverlay()
    }
  })

  window.addEventListener("scroll", () => {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop
    if (!filtersSection || !showFiltersBtn) return
    if (!filtersSection.classList.contains("overlay")) {
      if (scrollTop > 50) {
        filtersSection.classList.add("oculto")
        showFiltersBtn.style.display = "block"
      } else {
        filtersSection.classList.remove("oculto")
        showFiltersBtn.style.display = "none"
      }
    }
  })
})();

