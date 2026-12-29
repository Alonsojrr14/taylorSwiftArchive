// A small fake sheet with the awkward cases of the real one

export const HEADER = ["Era", "Type", "Name", "Conduct Date", "Release Date", "Link", "Transcript/Content", "Notes/Content", "Interviewer", "Archive"]
const yt = (id) => `https://www.youtube.com/watch?v=${id}`
export const row = (era, type, name, conduct, release, link = "", notes = "", interviewer = "", archive = "") =>
  ({ Era: era, Type: type, Name: name, "Conduct Date": conduct, "Release Date": release, Link: link, "Transcript/Content": "long transcript, never shown", "Notes/Content": notes, Interviewer: interviewer, Archive: archive })

export const LONG_NOTE = "This is a very long summary that keeps going so it cannot fit in three lines. ".repeat(8).trim()

// 60 numbered rows: 40 in 2012 and 20 in 2013, one per day
const redShows = Array.from({ length: 60 }, (_, i) => {
  const year = i < 40 ? 2012 : 2013
  const date = `${i % 40 < 28 ? "Mar" : "Apr"} ${(i % 40) % 28 + 1}, ${year}`
  return row("RED ERA", i % 3 ? "RADIO" : "TV SHOW", `Red Show ${String(i + 1).padStart(2, "0")}`, date, date, yt(`redshow${String(i).padStart(4, "0")}`), "", i === 5 ? "Ryan Seacrest" : "")
})

export const ROWS = [
  row("PRE-DEBUT ERA", "NEWS", "Reading Eagle", "Apr 5, 2002", "Apr 19, 2002", "https://www.tumblr.com/reading-eagle", "About the 76ers Game", "Jeremy Carroll"),
  row("PRE-DEBUT ERA", "MAGAZINE", "Wood & Steel", "Spring 2005", "Spring 2005", "", 'Said "hello", then\nleft', "/"),
  row("2006", "", "", "", ""), // year separator: not an item
  row("DEBUT ERA", "PODCAST", "New Type Show", "Oct 24, 2006", "Oct 24, 2006", "https://example.com/podcast"), // a type the site doesn't know
  row("DEBUT ERA", "VIDEO", "Two Parts", "Nov 1, 2006", "Nov 1, 2006", "Part 1: https://example.com/p1 Part 2: https://example.com/p2"),
  row("DEBUT ERA", "VIDEO", "Hidden Parts", "Nov 2, 2006", "Nov 2, 2006", "Part 1; Part 2"),
  row("DEBUT ERA", "NEWS", "Archived One", "Nov 3, 2006", "Nov 3, 2006", "https://example.com/original", "", "", "X"),
  row("DEBUT ERA", "NEWS", "Rescued Link", "Nov 4, 2006", "Nov 4, 2006", "dead"),
  row("START OF THE RED ERA", "", "", "", ""), // milestone: not an item
  ...redShows.slice(0, 10),
  row("", "RADIO", "Forgotten Era", "Mar 10, 2012", "Mar 10, 2012", "https://soundcloud.com/x/y"), // between Red and Red
  ...redShows.slice(10),
  row("", "RADIO", "Undecided Era", "Sep 1, 2014", "Sep 1, 2014", "https://example.com/undecided"), // between Red and 1989
  row("1989 ERA", "MAGAZINE", "Rolling Stone", "Sep 8, 2014", "Sep 8, 2014", "https://www.rollingstone.com/a", LONG_NOTE, "Josh Eells"),
  row("1990 ERA", "MAGAZINE", "Autofill Typo", "Oct 1, 2014", "Oct 1, 2014", "https://example.com/typo"), // 1989 dragged down the column
  row("1989 ERA", "RADIO", "Beyoncé Report", "October", "Oct 5, 2014", "https://example.com/beyonce", "", "Jimmy Fallon"),
  row("1989 ERA", "OTHER", "<img src=x onerror=window.hacked=1>", "Oct 6, 2014", "Oct 6, 2014", "javascript:window.hacked=1", "<script>window.hacked=1</script>"),
  row("1989 ERA", "OTHER", "", "Oct 7, 2014", "Oct 7, 2014", "https://www.billboard.com/untitled"),
  row("1989 ERA", "OTHER", "", "Oct 8, 2014", "Oct 8, 2014"),
  row("1989 ERA", "OTHER", "Broken Address", "Oct 9, 2014", "Oct 9, 2014", "https://[broken https://example.com/fine"),
  row("RED TV ERA", "TV SHOW", "Seth Meyers", "Nov 11, 2021", "Nov 11, 2021", yt("sethmeyers1")),
  row("MIDNIGHTS ERA", "EVENT", "TIFF", "Sep 9, 2022", "Sep 9, 2022", yt("tifftifftif")),
  row("SPEAK NOW TV ERA", "NEWS", "People", "Jul 7, 2023", "Jul 7, 2023", "https://people.com/x"),
]
export const ITEMS = ROWS.filter((r) => r.Name || r.Type)
export const TOTAL = ITEMS.length

// What each text hides in the sheet's HTML view
export const HIDDEN = { "Part 1; Part 2": ["https://example.com/h1", "https://example.com/h2"], X: ["https://web.archive.org/web/archived-one"] }
export const EXTRA = { "Rescued Link|Nov 4, 2006": ["https://example.com/rescued"] }

export function grid(rows = ROWS, header = HEADER) {
  return [["Notice: community sheet"], header, ...rows.map((r) => header.map((name) => r[name] ?? "private column"))]
}
