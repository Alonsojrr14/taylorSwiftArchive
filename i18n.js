// Interface languages. To add one: copy a block below, translate it and add its hreflang line to index.html.
// Loaded in the <head>, so the page never flashes in the wrong language.
//
// Never translated:
// - era and album names, "Taylor's Version", names of people, shows and magazines (also marked translate="no",
//   or the browser's own translator would turn Red into "Vermelho")
// - "PR / Puff piece": there is no settled word for it, and the near ones ("publi", "publirreportaje") mean paid content
// - summaries and partial dates, which are shown as written in the sheet
const count = (n, one, many) => `${n.toLocaleString(LOCALES[lang].locale)} ${n === 1 ? one : many}`

const LOCALES = {
  pt: {
    label: "Português", locale: "pt-BR",
    date: (d, m, y) => `${d} ${m} ${y}`,
    text: {
      description: "Entrevistas, matérias e aparições da Taylor Swift, era por era.",
      skip: "Pular para os resultados", language: "Idioma", theme: "Mudar tema", loading: "Carregando…",
      entries: (n) => count(n, "registro", "registros"),
      search: "Buscar no arquivo", clearSearch: "Limpar busca",
      filters: "Filtros", closeFilters: "Fechar filtros", clear: "Limpar",
      type: "Tipo", year: "Ano", interviewer: "Entrevistador(a)", all: "Todos", findName: "Buscar nome", noName: "Nenhum nome",
      order: "Ordem", oldest: "Mais antigos", newest: "Mais recentes", linked: "Só com link",
      eras: "Eras", allEras: "Todas as eras", allErasShort: "Todas", noEra: "Sem era",
      showResults: (n) => (n ? `Ver ${count(n, "resultado", "resultados")}` : "Nenhum resultado"),
      random: "Aleatório", removeFilter: (name) => `Remover ${name}`, clearAll: "Limpar tudo",
      loadMore: "Carregar mais", seen: (n, total) => `${n} de ${total}`,
      noDate: "Sem data", untitled: "Sem título", noLink: "Sem link",
      by: (name) => `com ${name}`, interviewed: (date) => `entrevista: ${date}`,
      link: (n) => `Link ${n}`, archived: "Cópia arquivada", readAll: "Ler tudo", readLess: "Ler menos",
      emptyTitle: "Nada encontrado", searchFor: (q) => `Buscar “${q}”`, seeAllEras: (n) => `Ver ${n} em todas as eras`,
      errorTitle: "Não deu para carregar", errorHelp: "Verifique sua conexão.", retry: "Tentar de novo",
      sheetFormat: "A planilha mudou de formato ou não é mais pública.", sheetChanged: "A planilha mudou durante o carregamento.",
      sheetEmpty: "A planilha está vazia.", sheetPartial: "A planilha parece incompleta.", sheetBusy: "O Google não respondeu. Tente em alguns minutos.",
      incomplete: (date) => `A planilha parece incompleta. Dados de ${date}.`,
      offline: (date) => `Sem acesso à planilha. Dados de ${date}.`,
      madeBy: "Criado por", basedOn: "Dados:", disclaimer: "Projeto de fã, sem vínculo com Taylor Swift.",
    },
    types: {
      "MAGAZINE": "Revista", "ABOUT TAYLOR": "Sobre a Taylor", "RADIO": "Rádio", "NEWS": "Notícias", "TV SHOW": "Programa de TV",
      "BTS": "Bastidores", "VIDEO": "Vídeo", "AWARDS SHOW": "Premiação", "OTHER": "Outros", "EVENT": "Evento",
      "PR/PUFF PIECE": "PR / Puff piece", "BOOK": "Livro", "SPEECHES": "Discurso", "DOCUMENTARY": "Documentário", "?": "Não identificado",
    },
  },

  en: {
    label: "English", locale: "en-US",
    date: (d, m, y) => `${m} ${d}, ${y}`,
    text: {
      description: "Taylor Swift interviews, articles and appearances, era by era.",
      skip: "Skip to results", language: "Language", theme: "Change theme", loading: "Loading…",
      entries: (n) => count(n, "entry", "entries"),
      search: "Search the archive", clearSearch: "Clear search",
      filters: "Filters", closeFilters: "Close filters", clear: "Clear",
      type: "Type", year: "Year", interviewer: "Interviewer", all: "All", findName: "Search name", noName: "No names",
      order: "Order", oldest: "Oldest first", newest: "Newest first", linked: "With a link",
      eras: "Eras", allEras: "All eras", allErasShort: "All", noEra: "No era",
      showResults: (n) => (n ? `Show ${count(n, "result", "results")}` : "No results"),
      random: "Random", removeFilter: (name) => `Remove ${name}`, clearAll: "Clear all",
      loadMore: "Load more", seen: (n, total) => `${n} of ${total}`,
      noDate: "No date", untitled: "Untitled", noLink: "No link",
      by: (name) => `with ${name}`, interviewed: (date) => `interviewed: ${date}`,
      link: (n) => `Link ${n}`, archived: "Archived copy", readAll: "Read all", readLess: "Read less",
      emptyTitle: "Nothing found", searchFor: (q) => `Search “${q}”`, seeAllEras: (n) => `See ${n} in all eras`,
      errorTitle: "Couldn't load", errorHelp: "Check your connection.", retry: "Try again",
      sheetFormat: "The spreadsheet changed format or is no longer public.", sheetChanged: "The spreadsheet changed while loading.",
      sheetEmpty: "The spreadsheet is empty.", sheetPartial: "The spreadsheet looks incomplete.", sheetBusy: "Google didn't respond. Try again in a few minutes.",
      incomplete: (date) => `The spreadsheet looks incomplete. Data from ${date}.`,
      offline: (date) => `Can't reach the spreadsheet. Data from ${date}.`,
      madeBy: "Created by", basedOn: "Data:", disclaimer: "Fan project, not affiliated with Taylor Swift.",
    },
    types: {
      "MAGAZINE": "Magazine", "ABOUT TAYLOR": "About Taylor", "RADIO": "Radio", "NEWS": "News", "TV SHOW": "TV show",
      "BTS": "Behind the scenes", "VIDEO": "Video", "AWARDS SHOW": "Awards show", "OTHER": "Other", "EVENT": "Event",
      "PR/PUFF PIECE": "PR / Puff piece", "BOOK": "Book", "SPEECHES": "Speech", "DOCUMENTARY": "Documentary", "?": "Unidentified",
    },
  },

  es: {
    label: "Español", locale: "es",
    date: (d, m, y) => `${d} ${m} ${y}`,
    text: {
      description: "Entrevistas, artículos y apariciones de Taylor Swift, era por era.",
      skip: "Ir a los resultados", language: "Idioma", theme: "Cambiar tema", loading: "Cargando…",
      entries: (n) => count(n, "registro", "registros"),
      search: "Buscar en el archivo", clearSearch: "Borrar búsqueda",
      filters: "Filtros", closeFilters: "Cerrar filtros", clear: "Borrar",
      type: "Tipo", year: "Año", interviewer: "Entrevistador/a", all: "Todos", findName: "Buscar nombre", noName: "Ningún nombre",
      order: "Orden", oldest: "Más antiguos", newest: "Más recientes", linked: "Con enlace",
      eras: "Eras", allEras: "Todas las eras", allErasShort: "Todas", noEra: "Sin era",
      showResults: (n) => (n ? `Ver ${count(n, "resultado", "resultados")}` : "Sin resultados"),
      random: "Al azar", removeFilter: (name) => `Quitar ${name}`, clearAll: "Borrar todo",
      loadMore: "Cargar más", seen: (n, total) => `${n} de ${total}`,
      noDate: "Sin fecha", untitled: "Sin título", noLink: "Sin enlace",
      by: (name) => `con ${name}`, interviewed: (date) => `entrevista: ${date}`,
      link: (n) => `Enlace ${n}`, archived: "Copia archivada", readAll: "Leer todo", readLess: "Leer menos",
      emptyTitle: "Nada encontrado", searchFor: (q) => `Buscar “${q}”`, seeAllEras: (n) => `Ver ${n} en todas las eras`,
      errorTitle: "No se pudo cargar", errorHelp: "Revisa tu conexión.", retry: "Reintentar",
      sheetFormat: "La hoja de cálculo cambió de formato o ya no es pública.", sheetChanged: "La hoja de cálculo cambió durante la carga.",
      sheetEmpty: "La hoja de cálculo está vacía.", sheetPartial: "La hoja de cálculo parece incompleta.", sheetBusy: "Google no respondió. Inténtalo en unos minutos.",
      incomplete: (date) => `La hoja de cálculo parece incompleta. Datos del ${date}.`,
      offline: (date) => `Sin acceso a la hoja de cálculo. Datos del ${date}.`,
      madeBy: "Creado por", basedOn: "Datos:", disclaimer: "Proyecto de fans, sin vínculo con Taylor Swift.",
    },
    types: {
      "MAGAZINE": "Revista", "ABOUT TAYLOR": "Sobre Taylor", "RADIO": "Radio", "NEWS": "Noticias", "TV SHOW": "Programa de TV",
      "BTS": "Detrás de cámaras", "VIDEO": "Video", "AWARDS SHOW": "Premios", "OTHER": "Otros", "EVENT": "Evento",
      "PR/PUFF PIECE": "PR / Puff piece", "BOOK": "Libro", "SPEECHES": "Discurso", "DOCUMENTARY": "Documental", "?": "Sin identificar",
    },
  },
}

const FALLBACK_LANG = "en"

// 1. ?lang= in the address, 2. what the person chose before, 3. the device's languages, in order
function detectLang() {
  let saved
  try { saved = localStorage.getItem("lang") } catch {}
  return [new URLSearchParams(location.search).get("lang"), saved, ...(navigator.languages || [])]
    .map((code) => code?.slice(0, 2).toLowerCase())
    .find((code) => Object.hasOwn(LOCALES, code)) || FALLBACK_LANG
}

let lang = detectLang()

function t(key, ...values) {
  const text = LOCALES[lang].text[key] ?? LOCALES[FALLBACK_LANG].text[key] ?? key
  return typeof text === "function" ? text(...values) : text
}

// A type the sheet adds later still shows up, with its original name
const typeLabel = (type) => LOCALES[lang].types[type] ?? type

function dateLabel(date) {
  const month = date.toLocaleDateString(LOCALES[lang].locale, { month: "short" }).replace(".", "")
  return LOCALES[lang].date(date.getDate(), month, date.getFullYear())
}

// Fixed texts: data-t="key" sets the content, data-t-attr="attribute:key, ..." sets attributes
function translatePage() {
  document.documentElement.lang = LOCALES[lang].locale
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t) })
  document.querySelectorAll("[data-t-attr]").forEach((el) => {
    for (const pair of el.dataset.tAttr.split(",")) {
      const [attribute, key] = pair.trim().split(":")
      el.setAttribute(attribute, t(key))
    }
  })
}
document.documentElement.lang = LOCALES[lang].locale
