import { styles } from '../engine/Arena'
import { W, H, TAU, clamp, sq } from '../engine/core'
import { characters, tints } from '../data/characters'
import { foods } from '../engine/FoodManager'
import { mascot, plain, petArt, type Outfit } from '../art/mascot'
import { foodArt } from '../art/food'
import { pigments } from '../art/icons'
import type { GameEngine } from '../engine/GameEngine'
import type { SnakeController } from '../engine/SnakeController'
import type { Profile } from '../systems/SaveManager'
type Context = CanvasRenderingContext2D
// SVG IDs must be unique in the DOM, but standalone images have their own
// namespace. Normalize that prefix to reuse decoded art across restarts.
const sprites = new Map<string, HTMLImageElement>()
function sprite(markup: string) {
  const svg = markup.replace(/hero\d+/g, 'avatar')
  const cached = sprites.get(svg)
  if (cached) return cached
  const image = new Image()
  const defs = pigments().match(/<defs>.*<\/defs>/)![0]
  const src = svg.replace(
    /<svg[^>]+>/,
    (tag) =>
      tag
        .replace('>', ' width="160" height="160">')
        .replace(
          '<svg ',
          tag.includes('xmlns=') ? '<svg ' : '<svg xmlns="http://www.w3.org/2000/svg" ',
        ) + defs,
  )
  image.src = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(src)
  if (sprites.size >= 48) sprites.delete(sprites.keys().next().value!)
  sprites.set(svg, image)
  return image
}
function circle(c: Context, x: number, y: number, r: number, color: string, stroke = '', width = 2) {
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  if (color) {
    c.fillStyle = color
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}
function line(c: Context, x: number, y: number, ex: number, ey: number, color: string, width: number) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(ex, ey)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function label(c: Context, text: string, x: number, y: number, color = '#fff', size = 15) {
  c.font = '900 ' + size + 'px Nunito,"Noto Sans SC",sans-serif'
  c.lineJoin = 'round'
  c.lineWidth = 4
  c.strokeStyle = '#563329'
  c.textAlign = 'center'
  c.strokeText(text, x, y)
  c.fillStyle = color
  c.fillText(text, x, y)
}
// Two ground tiles, their detail colour and the shaded land outside the wall.
const palette = [
  ['#bceb83', '#b6e57e', '#96d268', '#44845b'],
  ['#ceefff', '#c2eaff', '#95d7f5', '#5088aa'],
  ['#fbc295', '#ffcb9d', '#f0aa7e', '#aa604e'],
  ['#827bc4', '#887fce', '#a69ae5', '#393463'],
  ['#ffedb1', '#ffe6a7', '#ecce85', '#ad8047'],
  ['#a8d7db', '#b0dfe0', '#89beca', '#3c707a'],
]
const mapInset = 8
function terrain(world: number) {
  const surface = document.createElement('canvas')
  surface.width = W
  surface.height = H
  const c = surface.getContext('2d')!,
    colors = palette[world]
  for (let y = 0; y < H; y += 40)
    for (let x = 0; x < W; x += 40) {
      c.fillStyle = colors[((x + y) / 40) % 2]
      c.fillRect(x, y, 40, 40)
      if (world === 1 && Math.sin((x + 20) / 90) * Math.sin((y + 20) / 100) > 0.54) {
        c.fillStyle = '#ecfdff'
        c.fillRect(x, y, 40, 40)
      }
      if ((x * 7 + y * 3) % 520 === 0) {
        c.lineCap = 'round'
        line(c, x + 16, y + 20, x + 14, y + 15, colors[2], 3)
        line(c, x + 21, y + 20, x + 25, y + 14, colors[2], 3)
      }
      if ((x * 3 + y * 7) % 1040 === 0) {
        const px = x + 20,
          py = y + 21
        if (world === 0) {
          for (let i = 0; i < 5; i++)
            circle(
              c,
              px + Math.cos((i * TAU) / 5) * 5,
              py + Math.sin((i * TAU) / 5) * 5,
              3.3,
              '#ffffdbb0',
            )
          circle(c, px, py, 3, '#efcb54')
        } else if (world === 1) {
          for (let i = 0; i < 3; i++)
            line(
              c,
              px - Math.cos(i * 1.047) * 7,
              py - Math.sin(i * 1.047) * 7,
              px + Math.cos(i * 1.047) * 7,
              py + Math.sin(i * 1.047) * 7,
              '#ffffffab',
              2,
            )
        } else if (world === 2) {
          line(c, px - 5, py - 6, px + 3, py, '#ef975e', 2)
          line(c, px + 3, py, px - 2, py + 7, '#ef975e', 2)
        } else if (world === 3) {
          line(c, px, py - 6, px, py + 6, '#fffedfbd', 2)
          line(c, px - 4, py, px + 4, py, '#fffedfbd', 2)
        } else if (world === 4) {
          c.beginPath()
          c.arc(px, py, 9, 0.1, Math.PI - 0.1)
          c.strokeStyle = '#e9c67c'
          c.stroke()
        } else {
          line(c, px - 8, py, px + 9, py, '#85bfca', 2)
          circle(c, px - 8, py, 3, '#85bfca')
          circle(c, px + 8, py, 3, '#85bfca')
        }
      }
      if ((x + 5 * y) % 1240 === 0) circle(c, x + 28, y + 31, 2, '#ffffff94')
    }
  return surface
}
const available = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0
export class Renderer {
  private field: HTMLCanvasElement
  private world: number
  private surround: CanvasPattern
  private mapWidth = 0
  private food = foods.map((_, i) => sprite(foodArt(i)))
  private rivals: HTMLImageElement[] = []
  private head: HTMLImageElement
  private eating: HTMLImageElement
  private hurt: HTMLImageElement
  private effectColors = ['', '#ffe36a', '#7afcff', '#ff83de']
  private buddy: HTMLImageElement
  private pen: Context
  private scale = 1
  private ox = 0
  private oy = 0
  private w = 0
  private h = 0
  private ratio = 1
  constructor(
    public canvas: HTMLCanvasElement,
    public g: GameEngine,
    public p: Profile,
  ) {
    this.pen = canvas.getContext('2d', { alpha: false })!
    this.world = g.levels.world
    this.field = terrain(this.world)
    this.surround = this.pen.createPattern(this.field, 'repeat')!
    if (g.arena) this.rivals = styles.map((_, i) => sprite(mascot({ ...plain, skin: i + 1 }, true)))
    const face = mascot(p.outfit, true)
    this.head = sprite(face)
    this.eating = sprite(face.replace('class="smile"', 'transform="translate(-45 -46) scale(1.2 1.22)"'))
    this.hurt = sprite(
      face
        .replace('class="eyes"', 'transform="translate(0 126) scale(1 .15)"')
        .replace('class="smile"', 'transform="translate(0 398) scale(1 -1)"'),
    )
    this.buddy = sprite(petArt(p.pet))
    this.resize()
  }
  resize = () => {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight,
      ratio = this.p.settings.low ? 1 : Math.min(2, devicePixelRatio)
    if (!w || !h || (w === this.w && h === this.h && ratio === this.ratio)) return
    this.w = w
    this.h = h
    this.ratio = ratio
    this.canvas.width = Math.round(w * ratio)
    this.canvas.height = Math.round(h * ratio)
    // Limit zoom on tall phones and short landscape boards, even if a wall comes into view.
    this.scale = Math.min(Math.max(h / H, w / W), w / 640, h / 440)
    this.mapWidth = w >= 260 && h >= 160 ? clamp(Math.round(Math.min(w * 0.2, h * 0.29)), 58, 96) : 0
    const reserve = this.mapWidth ? this.mapWidth + 2 * mapInset : mapInset
    this.canvas.parentElement?.style.setProperty('--map-space', reserve + 'px')
  }
  aim(x: number, y: number) {
    const b = this.canvas.getBoundingClientRect(),
      s = this.g.snake
    const dx = (x - b.left) / this.scale + this.ox - s.x,
      dy = (y - b.top) / this.scale + this.oy - s.y
    if (dx * dx + dy * dy > 12 ** 2) s.steer(Math.atan2(dy, dx))
  }
  private drawSnake(s: SnakeController, o: Outfit, head: HTMLImageElement, player = true) {
    const c = this.pen,
      g = this.g,
      t = g.time
    const [, base, shade, light] = characters[o.skin],
      main = tints[o.color] || base
    const size = player ? (g.giant > 0 ? 1.52 : g.radius / 10) : 1
    c.save()
    if (s.hurt > 0) c.globalAlpha = 0.71 + Math.cos(t * 15) * 0.13
    if (player && g.skills.rank('poison'))
      for (let i = 0; i < s.body.length; i += 3) circle(c, s.body[i].x, s.body[i].y, 36, '#bf63e52b')
    if (player && (g.slow > 0 || g.skills.rank('eat')))
      circle(c, s.x, s.y, g.slow > 0 ? 265 : 35 + 15 * g.skills.rank('eat'), '#c8ffff21', '#53cff6a0', 2)
    const n = s.body.length
    // Continuous outline eliminates seams inside tight curves.
    c.beginPath()
    c.moveTo(s.x, s.y)
    for (const b of s.body) c.lineTo(b.x, b.y)
    c.strokeStyle = '#275525'
    c.lineWidth = 23 * size
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.stroke()
    c.strokeStyle = main
    c.lineWidth = 19 * size
    c.stroke()
    for (let i = n - 1; i >= 0; i--) {
      const b = s.body[i],
        r = size * (10 + Math.max(0, s.chew * 15 - i * 0.48))
      circle(c, b.x, b.y, r, main)
      const type = o.skin % 5,
        flip = i % 2 ? 1 : -1
      if (!type) circle(c, b.x, b.y + 3 * size, r * 0.74, i % 3 === 0 ? light : shade + '55')
      else if (type === 1) {
        circle(c, b.x + 3 * flip, b.y, r * 0.35, light)
        circle(c, b.x - 4 * flip, b.y + 3, r * 0.19, shade)
      } else if (type === 2) line(c, b.x - 4, b.y - 4 * flip, b.x + 4, b.y + 4 * flip, shade, 4)
      else if (type === 3) circle(c, b.x, b.y, r * 0.57, light, shade, 2)
      else {
        line(c, b.x - 6, b.y - 3, b.x, b.y + 3, light, 3)
        line(c, b.x, b.y + 3, b.x + 6, b.y - 3, light, 3)
      }
      if (o.skin >= 5 && i % (2 + Math.floor(o.skin / 5)) === 0) circle(c, b.x, b.y, r * 0.6, shade)
      circle(c, b.x - 1, b.y - 4 * size, r * 0.36, '#ffffff7c')
      if ((o.trail || s.boosting) && i % 4 === 0)
        circle(
          c,
          b.x + Math.cos(t * 4 + i) * 15,
          b.y + Math.sin(t * 4 + i) * 13,
          2.5,
          this.effectColors[o.trail] || '#fff7a9',
        )
    }
    const tail = s.body[n - 1]
    if (o.tail) label(c, '★', tail.x, tail.y + 7, o.tail === 1 ? '#ffe148' : '#ff87d5', 21)
    if (player && g.shield) circle(c, s.x, s.y, 31 * size, '#9bffff5c', '#f7ffff', 3)
    const a = s.heading,
      z = size * (1 + s.chew * (0.52 + (o.skin % 4) * 0.15)),
      bounce = Math.sin(t * 8)
    if (player && s.chew > 0) head = this.eating
    if (player && s.hurt > 1.71) head = this.hurt
    const dx = Math.cos(a),
      dy = Math.sin(a)
    c.save()
    c.translate(s.x, s.y)
    c.rotate(dx * 0.15 + Math.min(0.14, s.turn) * dy + ((o.skin % 7) - 3) * s.chew * 0.22)
    c.scale(z, z * (1 + s.chew * (o.skin % 3) * 0.26))
    if (available(head)) c.drawImage(head, -23, -28 + bounce, 46, 46)
    else circle(c, 0, 0, 16, main, shade)
    c.restore()
    // Small arrow beyond the nose keeps screen-relative controls unambiguous.
    if (player) {
      c.save()
      c.translate(s.x + dx * 31 * z, s.y + dy * 31 * z)
      c.rotate(a)
      c.beginPath()
      c.moveTo(4, 0)
      c.lineTo(-4, -5)
      c.lineTo(-4, 5)
      c.closePath()
      c.fillStyle = '#fff'
      c.fill()
      c.strokeStyle = '#296920'
      c.lineWidth = 2
      c.stroke()
      c.restore()
    }
    c.restore()
  }
  draw() {
    const c = this.pen,
      g = this.g,
      s = g.snake,
      t = g.time,
      k = this.scale
    const w = this.w / k,
      h = this.h / k
    if (g.levels.world !== this.world) {
      this.world = g.levels.world
      this.field = terrain(this.world)
      this.surround = c.createPattern(this.field, 'repeat')!
    }
    const shake = !this.p.settings.low && s.hurt > 0 ? Math.sin(t * 62) * 5 * Math.min(1, s.hurt * 2) : 0
    // Keep the full viewport (including negative origins) for aiming and visibility tests.
    this.ox = (w > W ? (W - w) / 2 : clamp(s.x - w / 2, 0, W - w)) + shake
    this.oy = (h > H ? (H - h) / 2 : clamp(s.y - h / 2, 0, H - h)) - shake * 0.7
    const outside = w > W || h > H || shake !== 0
    if (outside) {
      // Clear in backing pixels so damage flashes never accumulate outside the play area.
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.fillStyle = palette[this.world][3]
      c.fillRect(0, 0, this.canvas.width, this.canvas.height)
    }
    const zoom = k * this.ratio
    c.setTransform(zoom, 0, 0, zoom, -this.ox * zoom, -this.oy * zoom)
    if (outside) {
      c.fillStyle = this.surround
      c.globalAlpha = 0.4
      c.fillRect(this.ox, this.oy, w, h)
      c.globalAlpha = 1
    }
    c.drawImage(this.field, 0, 0)
    const map = g.map,
      m = map.border
    if (m) {
      c.fillStyle = '#ef49475e'
      c.fillRect(0, 0, W, m)
      c.fillRect(0, H - m, W, m)
      c.fillRect(0, m, m, H - 2 * m)
      c.fillRect(W - m, m, m, H - 2 * m)
    }
    c.strokeStyle = '#c66440'
    c.lineWidth = 12
    c.strokeRect(m, m, W - 2 * m, H - 2 * m)
    c.strokeStyle = '#fff6bd'
    c.lineWidth = 8
    c.setLineDash([15, 15])
    c.strokeRect(m, m, W - 2 * m, H - 2 * m)
    c.setLineDash([])
    for (const z of map.zones) {
      circle(c, z.x, z.y, z.r, z.time < 4 ? '#ff394482' : '#ff93434f', '#fb5d31', 3)
      if (z.time >= 4) label(c, '!', z.x, z.y + 9, '#fff', 28)
    }
    for (const rock of map.rocks) {
      const { x, y, r } = rock
      circle(c, x, y + 4, r, '#77906d66')
      circle(c, x, y, r, '#8591a5', '#505976', 3)
      circle(c, x - 3, y - 5, r * 0.78, '#a6b6c6')
      circle(c, x - r * 0.33, y - r * 0.5, r * 0.23, '#d6ece9')
    }
    const seekingChest = g.levels.adventure && g.levels.current.goal === 'treasure'
    let chestInView = false
    let nearestChest
    for (const f of g.food.items) {
      if (seekingChest && f.type === 6) {
        if (f.x >= this.ox && f.x <= this.ox + w && f.y >= this.oy && f.y <= this.oy + h)
          chestInView = true
        else if (!nearestChest || sq(f, s) < sq(nearestChest, s)) nearestChest = f
      }
      if (f.x < this.ox - 30 || f.x > this.ox + w + 30 || f.y < this.oy - 30 || f.y > this.oy + h + 30)
        continue
      const rare = f.type >= 4 && f.type <= 7,
        sz = rare ? 38 : 29
      const y = f.y + (this.p.settings.low ? 0 : Math.sin(t * 3 + f.phase) * 2)
      if (rare) {
        circle(c, f.x, y, 21 + Math.sin(t * 4 + f.phase) * 2, '#fff8b885', '#fffedd', 2)
        circle(c, f.x + 16, y - 14, 2.7, '#fff')
      }
      c.fillStyle = '#466c2340'
      c.beginPath()
      c.ellipse(f.x, f.y + sz * 0.38, sz * 0.34, 3, 0, 0, TAU)
      c.fill()
      const img = this.food[f.type]
      if (available(img)) c.drawImage(img, f.x - sz / 2, y - sz / 2, sz, sz)
      else circle(c, f.x, f.y, 10, foods[f.type][4])
    }
    if (!chestInView && nearestChest) {
      label(
        c,
        '宝箱',
        clamp(nearestChest.x, this.ox + 26, this.ox + w - 26),
        clamp(nearestChest.y, this.oy + 23, this.oy + h - 14),
        '#fff196',
        Math.max(16, 12 / k),
      )
    }
    for (const e of g.enemies.list) {
      const { r, x, y, kind } = e
      if (kind === 2 && e.reload < 0.6)
        line(c, x, y, x + Math.cos(e.dir) * 110, y + Math.sin(e.dir) * 110, '#e9494199', 5)
      const body =
        e.ice > 0
          ? '#71dafa'
          : e.flash > 0
            ? '#fff1d7'
            : [
                '#b67cf5',
                '#ff7393',
                '#ff9345',
                ['#fa8d4c', '#66cbf4', '#e84c38', '#9954f1', '#e7942b', '#6e819a'][g.levels.world],
              ][kind]
      circle(c, x, y + 4, r, '#46263832')
      for (let i = -1; i <= 1; i += 2) circle(c, x + i * r * 0.6, y - r * 0.7, r * 0.4, body, '#663045')
      circle(c, x, y, r, body, '#633953', 2.5)
      for (let i = -1; i <= 1; i += 2) {
        circle(c, x + i * r * 0.37, y, r * 0.23, '#fff')
        circle(c, x + i * r * 0.32, y, r * 0.13, '#3c2832')
        line(c, x + i * r * 0.64, y - r * 0.4, x + i * r * 0.19, y - r * 0.2, '#3c2832', 3)
      }
      if (kind === 3 && (x < this.ox || y < this.oy || x > this.ox + w || y > this.oy + h))
        label(
          c,
          '首领',
          clamp(x, this.ox + 26, this.ox + w - 26),
          clamp(y, this.oy + 21, this.oy + h - 14),
          '#fff196',
          16,
        )
      if (kind === 3) {
        const world = g.levels.world
        c.beginPath()
        c.moveTo(x - 19, y - r + 3)
        c.lineTo(x - 23, y - r - 15)
        c.lineTo(x - 10, y - r - 10)
        c.lineTo(x, y - r - 23)
        c.lineTo(x + 10, y - r - 10)
        c.lineTo(x + 23, y - r - 15)
        c.lineTo(x + 19, y - r + 3)
        c.closePath()
        c.fillStyle = '#ffdf42'
        c.fill()
        c.strokeStyle = '#953921'
        c.lineWidth = 2.5
        c.stroke()
        for (let j = 0; j <= world; j++) {
          const a = (TAU * j) / (world + 1) + t
          circle(c, x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), 4, '#ffeb65', '#9c5345')
        }
      }
      if (kind === 3 || e.hp < e.max) {
        line(c, x - r, y + r + 6, x + r, y + r + 6, '#612842', 6)
        line(c, x - r, y + r + 6, x - r + (2 * r * e.hp) / e.max, y + r + 6, '#ff5058', 4)
      }
    }
    for (const shot of g.enemies.shots) circle(c, shot.x, shot.y, 6, '#ff343f', '#fffbd5')
    if (g.twin > 0) {
      c.save()
      c.globalAlpha = 0.68
      for (let i = 4; i > 0; i--)
        circle(c, g.clone.x - i * 9, g.clone.y + Math.sin(i + t * 9) * 5, 8, '#46c6ea')
      if (available(this.head)) c.drawImage(this.head, g.clone.x - 18, g.clone.y - 22, 36, 36)
      c.restore()
    }
    const follow = s.body[Math.min(3, s.body.length - 1)]
    if (available(this.buddy))
      c.drawImage(
        this.buddy,
        follow.x - 14 - Math.sin(s.heading) * 25,
        follow.y - 16 + Math.cos(s.heading) * 25 + Math.sin(t * 6) * 3,
        28,
        28,
      )
    if (g.arena)
      for (const bot of g.arena.bots) {
        this.drawSnake(bot, { ...plain, skin: bot.style + 1 }, this.rivals[bot.style], false)
        label(c, styles[bot.style] + ' ' + bot.length, bot.x, bot.y - 33, '#fff', 13)
      }
    this.drawSnake(s, this.p.outfit, this.head)
    for (let i = 0; i < g.skills.rank('blade'); i++) {
      const a = t * 4 + (TAU * i) / g.skills.rank('blade'),
        x = s.x + Math.cos(a) * 62,
        y = s.y + Math.sin(a) * 62
      circle(c, x, y, 10, '#affaff', '#207d9b')
      line(
        c,
        x + Math.cos(a) * 16,
        y + Math.sin(a) * 16,
        x - Math.cos(a) * 16,
        y - Math.sin(a) * 16,
        'white',
        5,
      )
    }
    for (const e of g.fx.active) {
      const { x, y, r, color, dx, dy } = e,
        p = 1 - e.ttl / e.life
      c.globalAlpha = Math.min(1, (1 - p) * 2)
      switch (e.kind) {
        case 'spark':
          if (!this.p.settings.low)
            circle(c, x + p * e.life * dx, y + p * e.life * dy, r * (1 - p), color)
          break
        case 'ring':
          circle(c, x, y, r * p, '', color, 5 * (1 - p))
          break
        case 'bolt':
          line(c, x, y, x + dx * 0.5 + 10, y + dy * 0.5 - 10, color, 4)
          line(c, x + dx * 0.5 + 10, y + dy * 0.5 - 10, x + dx, y + dy, '#fff', 4)
          break
        case 'seed':
          circle(c, x + dx * p, y + dy * p, r, color, '#a07a19')
          break
        case 'text':
          label(c, e.text, x + dx, y - 27 - 32 * p + dy, color, r)
      }
    }
    if (!this.p.settings.low) {
      const world = g.levels.world
      const particleColors = ['#ff9ecb', '#e2f6ff', '#ff8c38', '#bfe6ff', '#f3c97b', '#7ef9ff']
      c.fillStyle = particleColors[world % particleColors.length]
      for (let i = 0; i < 14; i++) {
        const px = ((i * 197 + t * (16 + (i % 4) * 7)) % W + W) % W
        const py = ((i * 131 + Math.sin(t * 1.4 + i) * 28 + (world === 1 || world === 2 ? t * 24 : t * 10)) % H + H) % H
        if (px >= this.ox && px <= this.ox + w && py >= this.oy && py <= this.oy + h) {
          c.globalAlpha = 0.35 + (i % 3) * 0.12
          circle(c, px, py, world === 3 ? 2.1 : 3, c.fillStyle)
        }
      }
    }
    c.globalAlpha = 1
    // Off-screen threat arrows for charging enemies and boss
    for (const e of g.enemies.list) {
      if ((e.kind === 2 || e.kind === 3) && (e.x < this.ox || e.y < this.oy || e.x > this.ox + w || e.y > this.oy + h)) {
        const ax = clamp(e.x, this.ox + 22, this.ox + w - 22)
        const ay = clamp(e.y, this.oy + 22, this.oy + h - 22)
        const ang = Math.atan2(e.y - s.y, e.x - s.x)
        c.save()
        c.translate(ax, ay)
        c.rotate(ang)
        c.beginPath()
        c.moveTo(9, 0)
        c.lineTo(-5, -6)
        c.lineTo(-5, 6)
        c.closePath()
        c.fillStyle = '#ff5768'
        c.fill()
        c.strokeStyle = '#fff'
        c.lineWidth = 1.5
        c.stroke()
        c.restore()
      }
    }
    // Screen-space overlays: hurt / low-HP pulse & corner minimap
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
    if (s.hurt > 0 || g.hp <= 1) {
      const pulse = s.hurt > 0 ? Math.min(0.42, s.hurt * 0.65) : 0.14 + Math.sin(t * 6) * 0.08
      const grad = c.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.25, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.72)
      grad.addColorStop(0, 'rgba(255,40,60,0)')
      grad.addColorStop(1, `rgba(255,36,54,${pulse.toFixed(3)})`)
      c.fillStyle = grad
      c.fillRect(0, 0, this.w, this.h)
    }
    if (this.mapWidth) {
      const mw = this.mapWidth
      const mh = Math.round((mw * H) / W)
      const mx = this.w - mw - mapInset
      const my = mapInset
      c.save()
      c.globalAlpha = 0.78
      c.fillStyle = 'rgba(20, 32, 26, 0.56)'
      c.strokeStyle = 'rgba(255, 255, 255, 0.45)'
      c.lineWidth = 1.5
      c.beginPath()
      c.roundRect(mx, my, mw, mh, 8)
      c.fill()
      c.stroke()
      const sx = mw / W
      const sy = mh / H
      if (m > 0) {
        c.strokeStyle = 'rgba(255, 84, 84, 0.85)'
        c.lineWidth = 1.5
        c.strokeRect(mx + m * sx, my + m * sy, (W - 2 * m) * sx, (H - 2 * m) * sy)
      }
      for (const f of g.food.items) {
        if (f.type !== 6) continue
        c.fillStyle = '#ffd94a'
        c.fillRect(mx + f.x * sx - 1.5, my + f.y * sy - 1.5, 3, 3)
      }
      for (const e of g.enemies.list) {
        c.fillStyle = e.kind === 3 ? '#ff4252' : '#ff9468'
        const er = e.kind === 3 ? 3.5 : 1.6
        c.beginPath()
        c.arc(mx + e.x * sx, my + e.y * sy, er, 0, TAU)
        c.fill()
      }
      c.fillStyle = '#5cff7a'
      c.beginPath()
      c.arc(mx + s.x * sx, my + s.y * sy, 2.8, 0, TAU)
      c.fill()
      c.restore()
    }
    c.globalAlpha = 1
  }
}
