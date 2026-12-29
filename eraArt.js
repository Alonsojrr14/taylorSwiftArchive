// Draws one decorative texture per era and exposes it to the CSS as --art.
// Everything is decorative: if this file fails to load, the page keeps its flat colors.
const ART_W = 1600
const ART_H = 560
const ART_SCALE = .75 // the canvas is smaller than the drawing: much faster to encode

// Same seed, same drawing on every visit
function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const between = (r, min, max) => min + r() * (max - min)

function each(count, draw) { for (let i = 0; i < count; i++) draw(i) }

function at(g, x, y, angle, scale, draw) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.scale(scale, scale)
  g.beginPath()
  draw()
  g.restore()
}

// Four-pointed sparkle
function sparkle(g, x, y, size, alpha) {
  g.globalAlpha = alpha
  at(g, x, y, 0, size, () => {
    g.moveTo(0, -1)
    g.quadraticCurveTo(.1, -.1, 1, 0)
    g.quadraticCurveTo(.1, .1, 0, 1)
    g.quadraticCurveTo(-.1, .1, -1, 0)
    g.quadraticCurveTo(-.1, -.1, 0, -1)
    g.fill()
  })
}

function glitter(g, r, { light, dark, count = 9000 }) {
  each(count, () => {
    g.fillStyle = r() < .55 ? light : dark
    g.globalAlpha = between(r, .04, .3)
    const size = between(r, 2, 6)
    at(g, r() * ART_W, r() * ART_H, r() * 3, 1, () => g.fillRect(0, 0, size, size * .8))
  })
  g.fillStyle = light
  each(26, () => sparkle(g, r() * ART_W, r() * ART_H, between(r, 8, 24), between(r, .4, .8)))
}

function gulls(g, r, on, count) {
  g.strokeStyle = on
  g.lineCap = "round"
  each(count, () => {
    const scale = between(r, .5, 1.7)
    g.globalAlpha = between(r, .25, .6)
    g.lineWidth = 4
    at(g, r() * ART_W, between(r, 20, ART_H * .75), between(r, -.3, .3), scale, () => {
      g.moveTo(-34, -6)
      g.quadraticCurveTo(-16, -22, 0, 0)
      g.quadraticCurveTo(16, -22, 34, -6)
      g.stroke()
    })
  })
}

function waves(g, on, from) {
  g.strokeStyle = on
  g.lineWidth = 3
  for (let y = from, row = 0; y < ART_H + 20; y += 26, row++) {
    g.globalAlpha = .3
    g.beginPath()
    for (let x = -40; x <= ART_W + 40; x += 8) g.lineTo(x, y + Math.sin(x / 38 + row * 1.9) * 7)
    g.stroke()
  }
}

const MOTIFS = {
  "all": (g, r, on) => glitter(g, r, { light: "#ff9a66", dark: "#4a1204" }),

  // Guitar neck
  "pre-debut": (g, r, on) => {
    g.fillStyle = g.strokeStyle = on
    g.globalAlpha = .3
    for (let x = 90, step = 210; x < ART_W; x += step, step *= .94) g.fillRect(x, 0, 6, ART_H)
    each(6, (i) => { g.globalAlpha = .4; g.fillRect(0, 50 + i * 92, ART_W, 1.5 + i * .9) })
    ;[405, 780, 1110, 1390].forEach((x) => { g.globalAlpha = .35; at(g, x, ART_H / 2, 0, 1, () => { g.arc(0, 0, 17, 0, 7); g.fill() }) })
  },

  // Butterflies
  "debut": (g, r, on) => {
    g.fillStyle = on
    each(30, () => {
      g.globalAlpha = between(r, .14, .42)
      at(g, r() * ART_W, r() * ART_H, between(r, -.8, .8), between(r, .5, 1.6), () => {
        for (const side of [-1, 1]) {
          g.moveTo(0, 0)
          g.bezierCurveTo(side * 12, -38, side * 52, -40, side * 44, -8)
          g.bezierCurveTo(side * 40, 4, side * 16, 6, 0, 0)
          g.bezierCurveTo(side * 26, 4, side * 36, 20, side * 22, 32)
          g.bezierCurveTo(side * 10, 36, side * 3, 16, 0, 0)
        }
        g.fill()
      })
    })
  },

  "fearless": (g, r) => glitter(g, r, { light: "#fff6cf", dark: "#a8730c" }),
  "fearless-tv": (g, r) => glitter(g, r, { light: "#ffe2a0", dark: "#7a4c08" }),

  // Swirls of the ball gown
  "speak-now": (g, r, on) => {
    g.strokeStyle = on
    const y = between(r, -60, 60)
    each(46, (i) => {
      g.globalAlpha = .1 + .3 * Math.abs(Math.sin(i / 6))
      g.lineWidth = 1 + 2.5 * Math.abs(Math.sin(i / 4))
      g.beginPath()
      g.moveTo(-20, 620 - i * 7 + y)
      g.bezierCurveTo(380 + i * 9, 640 - i * 18, 560 + i * 4, -160 + i * 15, 1000 + i * 3, 160 + i * 5)
      g.bezierCurveTo(1230 + i * 2, 330 + i * 3, 1420, 60 + i * 11, ART_W + 30, -40 + i * 13)
      g.stroke()
    })
    g.fillStyle = on
    each(14, () => sparkle(g, r() * ART_W, r() * ART_H, between(r, 6, 16), .6))
  },

  // Knitted scarf
  "red": (g, r, on) => {
    g.strokeStyle = on
    g.lineWidth = 7
    g.lineCap = "round"
    for (let row = 0, y = -10; y < ART_H + 20; y += 22, row++) {
      g.globalAlpha = [.09, .09, .09, .24, .24, .09, .09, .16][row % 8]
      for (let x = 0; x < ART_W; x += 34) {
        g.beginPath()
        g.moveTo(x + 3, y)
        g.lineTo(x + 17, y + 17)
        g.lineTo(x + 31, y)
        g.stroke()
      }
    }
  },

  // Autumn leaves
  "red-tv": (g, r, on) => {
    each(44, () => {
      g.fillStyle = r() < .5 ? on : "#d8502f"
      g.strokeStyle = g.fillStyle
      g.globalAlpha = between(r, .18, .5)
      at(g, r() * ART_W, r() * ART_H, r() * 6.3, between(r, .5, 1.3), () => {
        g.moveTo(0, -46)
        g.bezierCurveTo(30, -26, 30, 16, 0, 40)
        g.bezierCurveTo(-30, 16, -30, -26, 0, -46)
        g.fill()
        g.lineWidth = 4
        g.beginPath()
        g.moveTo(0, 36)
        g.lineTo(5, 62)
        g.stroke()
      })
    })
  },

  "1989": (g, r, on) => gulls(g, r, "#ffffff", 34),
  "1989-tv": (g, r, on) => { gulls(g, r, "#ffffff", 20); waves(g, "#ffffff", ART_H * .72) },

  // Snake scales
  "reputation": (g, r, on) => {
    g.strokeStyle = on
    g.lineWidth = 2
    for (let row = 0, y = -20; y < ART_H + 40; y += 24, row++) {
      for (let x = row % 2 ? 0 : -28; x < ART_W + 56; x += 56) {
        g.globalAlpha = .1 + .26 * Math.max(0, Math.sin(x / 210 + y / 130))
        g.beginPath()
        g.moveTo(x - 28, y)
        g.quadraticCurveTo(x - 24, y + 30, x, y + 44)
        g.quadraticCurveTo(x + 24, y + 30, x + 28, y)
        g.stroke()
      }
    }
  },

  // Clouds and hearts
  "lover": (g, r, on) => {
    each(16, () => {
      const [x, y, tint] = [r() * ART_W, r() * ART_H, ["#ffffff", "#a9d8ff", "#ffe6a8"][Math.floor(r() * 3)]]
      each(6, () => {
        const [cx, cy, radius] = [x + between(r, -120, 120), y + between(r, -30, 30), between(r, 60, 130)]
        const cloud = g.createRadialGradient(cx, cy, 0, cx, cy, radius)
        cloud.addColorStop(0, tint)
        cloud.addColorStop(1, `${tint}00`)
        g.globalAlpha = .28
        g.fillStyle = cloud
        g.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)
      })
    })
    each(22, () => {
      g.fillStyle = r() < .6 ? "#ffffff" : "#d9468f"
      g.globalAlpha = between(r, .3, .6)
      at(g, r() * ART_W, r() * ART_H, between(r, -.4, .4), between(r, .4, 1.1), () => {
        g.moveTo(0, 24)
        g.bezierCurveTo(-46, -8, -22, -38, 0, -14)
        g.bezierCurveTo(22, -38, 46, -8, 0, 24)
        g.fill()
      })
    })
  },

  // Trees in the fog, one layer in front of the other
  "folklore": (g, r, on) => {
    each(3, (layer) => {
      g.strokeStyle = g.fillStyle = on
      each(20 - layer * 5, () => {
        const [x, width] = [r() * ART_W, (layer + 1) * between(r, 4, 9)]
        g.globalAlpha = .1 + layer * .09
        g.beginPath()
        g.moveTo(x - width * .3, 0)
        g.lineTo(x + width * .3, 0)
        g.lineTo(x + width, ART_H)
        g.lineTo(x - width, ART_H)
        g.fill()
        each(7, () => {
          const [y, side] = [between(r, 10, ART_H * .6), r() < .5 ? -1 : 1]
          g.lineWidth = 1 + layer
          g.beginPath()
          g.moveTo(x, y + 40)
          g.quadraticCurveTo(x + side * 26, y + 26, x + side * between(r, 40, 90), y - between(r, 0, 30))
          g.stroke()
        })
      })
      const fog = g.createLinearGradient(0, 0, 0, ART_H)
      fog.addColorStop(0, "#ffffff00")
      fog.addColorStop(1, "#ffffff")
      g.fillStyle = fog
      g.globalAlpha = .16
      g.fillRect(0, 0, ART_W, ART_H)
    })
  },

  // Plaid coat
  "evermore": (g, r, on) => {
    g.fillStyle = on
    for (const [offset, width, alpha] of [[0, 54, .11], [74, 8, .24], [104, 26, .08], [150, 4, .3]]) {
      g.globalAlpha = alpha
      for (let x = offset; x < ART_W; x += 190) g.fillRect(x, 0, width, ART_H)
      for (let y = offset; y < ART_H; y += 190) g.fillRect(0, y, ART_W, width)
    }
    g.strokeStyle = "#2d1204"
    g.lineWidth = 2
    g.globalAlpha = .16
    g.beginPath()
    for (let x = -ART_H; x < ART_W; x += 9) { g.moveTo(x, 0); g.lineTo(x + ART_H, ART_H) }
    g.stroke()
  },

  // Night sky
  "midnights": (g, r, on) => {
    g.fillStyle = on
    each(420, () => {
      g.globalAlpha = between(r, .15, .75)
      at(g, r() * ART_W, r() * ART_H, 0, between(r, .7, 2.4), () => { g.arc(0, 0, 1, 0, 7); g.fill() })
    })
    each(20, () => sparkle(g, r() * ART_W, r() * ART_H, between(r, 9, 26), between(r, .5, .9)))
    g.globalAlpha = .85
    at(g, 1335, 310, -.5, .95, () => { g.arc(0, 0, 84, .6, 5.7); g.arc(34, 0, 60, 5.45, .85, true); g.fill() })
  },

  // Handwritten manuscript
  "ttpd": (g, r, on) => {
    g.strokeStyle = on
    for (let y = 46; y < ART_H; y += 46) {
      g.globalAlpha = .13
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(ART_W, y)
      g.stroke()
      g.globalAlpha = .3
      g.lineWidth = 2.2
      for (let x = between(r, 20, 80); x < ART_W - 60;) {
        const end = x + between(r, 40, 150)
        g.beginPath()
        for (let t = x; t < end; t += 4) g.lineTo(t + Math.sin(t / 3.4) * 4, y - 9 + Math.sin(t / 5) * between(r, 3, 10))
        g.stroke()
        if (r() < .07) { g.lineWidth = 4; g.beginPath(); g.moveTo(x - 4, y - 8); g.lineTo(end + 4, y - 12); g.stroke(); g.lineWidth = 2.2 }
        x = end + 24
      }
    }
  },

  // Stage lights and sequins
  "tloas": (g, r, on) => {
    each(52, (i) => {
      const [from, to] = [Math.PI * i / 26, Math.PI * (i + .5) / 26]
      g.fillStyle = "#ffe0a8"
      g.globalAlpha = .3
      g.beginPath()
      g.moveTo(ART_W * .92, ART_H * .5)
      g.lineTo(ART_W * .92 + Math.cos(from) * 2000, ART_H * .5 + Math.sin(from) * 2000)
      g.lineTo(ART_W * .92 + Math.cos(to) * 2000, ART_H * .5 + Math.sin(to) * 2000)
      g.fill()
    })
    glitter(g, r, { light: "#fff0cf", dark: "#c23f12", count: 3500 })
  },
}
MOTIFS["speak-now-tv"] = MOTIFS["speak-now"]

const artStyle = document.head.appendChild(document.createElement("style"))
const artReady = new Map()

// Draws an era once; later calls do nothing
function drawArt(key) {
  if (!MOTIFS[key] || artReady.has(key)) return artReady.get(key)
  const probe = document.createElement("i")
  probe.dataset.era = key
  document.body.append(probe)
  const on = getComputedStyle(probe).getPropertyValue("--on").trim()
  probe.remove()

  const canvas = document.createElement("canvas")
  canvas.width = ART_W * ART_SCALE
  canvas.height = ART_H * ART_SCALE
  const g = canvas.getContext("2d")
  g.scale(ART_SCALE, ART_SCALE)
  MOTIFS[key](g, seededRandom([...key].reduce((sum, c) => sum * 31 + c.charCodeAt(0) | 0, 7)), on)
  const ready = new Promise((resolve) => canvas.toBlob((blob) => {
    if (blob) {
      const url = URL.createObjectURL(blob)
      artStyle.append(`${key === "all" ? ":root, " : ""}[data-era="${key}"] { --art: url("${url}"); }\n`)
    }
    resolve()
  }, "image/webp", .9))
  artReady.set(key, ready)
  return ready
}

// One at a time, so slow phones stay responsive
async function drawAllArt(keys) {
  for (const key of keys) {
    if (artReady.has(key)) continue
    await new Promise((resolve) => setTimeout(resolve, 60))
    await drawArt(key)
  }
}
