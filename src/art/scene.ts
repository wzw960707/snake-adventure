import { Random } from '../engine/core'
// The clearing is intentionally quiet behind the mascot. Each depth plane has
// a different palette and detail density, so the edges can crop on phones.
export function scene() {
  const rand = new Random(25324),
    r = () => rand.next()
  const many = (n: number, fn: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => fn(i)).join('')
  const use = (id: string, x: number, y: number, s = 1, a = 0) =>
    `<use href="#${id}" transform="translate(${x | 0} ${y | 0}) rotate(${a | 0}) scale(${s.toFixed(2)})"/>`
  const ellipse = (x: number, y: number, w: number, h: number, c: string, opacity = 1) =>
    `<ellipse cx="${x | 0}" cy="${y | 0}" rx="${w.toFixed(1)}" ry="${h.toFixed(1)}" fill="${c}" opacity="${opacity}"/>`
  const gradients = {
    sky: ['5bc7ff', 'a8ecff', 'fffee2'],
    cloud: ['ffffff', 'fffefa', 'd2f7ff'],
    far: ['87dee0', 'a7f3cf'],
    hill: ['93ebad', '4fcca1'],
    hill2: ['b4ef75', '7dd944'],
    field: ['a5ed55', 'd1f871', '9ce547', '56c852'],
    water: ['73eedc', '36c4ec', '92f9fd'],
    icing: ['fff', 'fff9ec', 'ffdaed'],
    cake: ['ffb5cf', 'f693cc', 'd898dc'],
    cake2: ['c3b2ff', 'a7a5fc', '89c0fd'],
    bark: ['b6764c', '96553e', '774131'],
    bush: ['dbff62', '88e137', '39ba52', '239858'],
    tree: ['abf038', '60ce30', '249b52', '167850'],
    dark: ['62d946', '20af5a', '147758'],
    red: ['ff9266', 'ff474e', 'd12452'],
    stalk: ['c58765', 'ffe1aa', 'fff1cb'],
    pop: ['ff9abb', 'ff5f8c', 'ef3b74'],
    leaf: ['b6ef39', '63cd29', '28ac44'],
    mint: ['ecffa0', '83efb8', '3bcdc5'],
    wood: ['ffdf88', 'dd8a48', 'aa5e3b'],
    stone: ['d4efc9', '8fcfb6', '69ac9e'],
  }
  const cloud = (x: number, y: number, s: number) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path fill="url(#cloud)" d="M-180 0Q-173 -26 -133 -24Q-116 -69 -69 -48C-56 -132 59 -141 79 -62Q127 -81 151 -33Q203 -33 221 -1Q144 12 40 5Q-99 14 -180 0"/><path d="M-63 -55Q-34 -122 36 -96Q-28 -111 -63 -55" fill="white"/><ellipse cx="206" cy="15" rx="52" ry="5" fill="#ffffffa0"/></g>`
  const hills = many(12, (i) => {
    const x = i * 160 - 80,
      y = 315 + Math.floor(68 * r()),
      w = 44 + 62 * r(),
      h = 80 + 125 * r()
    return `<g transform="translate(${x} ${y}) scale(${(w / 85).toFixed(2)} ${(h / 180).toFixed(2)})"><rect x="-85" width="170" height="320" rx="85" fill="url(#${i % 3 === 0 ? 'cake' : 'cake2'})"/><path fill="url(#icing)" d="M-85 93Q-89 -1 0 0Q90 2 85 85Q79 110 66 85Q55 72 43 89Q25 128 10 93Q0 68 -15 95Q-35 156 -50 103Q-53 83 -65 98Q-78 116 -85 93"/><path stroke="#ffffff82" stroke-width="10" stroke-linecap="round" d="M-60 132v50m0 15v8"/></g>`
  })
  const grass = (n: number, y0: number, h: number) =>
    many(n, () => {
      const x = r() * 1600,
        y = y0 + r() * h,
        t = (y - 460) / 540,
        s = 0.25 + t * 1.4
      return r() > 0.65
        ? use('tuft', x, y, s * (0.5 + r() * 0.6))
        : ellipse(x, y, s * (3 + r() * 11), s * (1 + 3 * r()), r() > 0.4 ? '#fffda0' : '#5bc644', 0.57)
    })
  const flowers = (n: number, x0: number, w: number, y0: number, h: number, scale: number) =>
    many(n, () => {
      const x = x0 + w * r(),
        y = y0 + h * r()
      if (Math.abs(x - 800) < 225 && y < 700) return ''
      const s = scale * (0.4 + 0.78 * r()) * (y / 800)
      return use(rand.pick(['daisy', 'daisy', 'pink', 'gold']), x, y, s, -38 + r() * 76)
    })
  const bush = (x: number, y: number, s: number, name: string) =>
    `<g transform="translate(${x | 0} ${y | 0}) scale(${s.toFixed(2)})"><path fill="url(#${name})" d="M-122 32 Q-138 -22 -88 -29Q-85 -75 -41 -71C-18 -134 71 -112 67 -55Q123 -60 124 -2Q162 13 135 46Q-10 71 -122 32"/><path d="M-84 -45Q-75 -71 -39 -62Q-6 -125 46 -85Q-11 -108 -34 -46Q-58 -63 -84 -45" fill="#fff89a" opacity=".39"/>${many(21, () => ellipse(-84 + r() * 172, -66 + r() * 83, 4 + r() * 7, 3 + r() * 4, r() > 0.5 ? '#ebfe72' : '#188f52', 0.32))}</g>`
  const branch =
    many(3, (i) => bush(18 + i * 145, 34 - i * 41, 2 - i * 0.28, 'tree')) +
    many(7, (i) => use('vine', 100 + i * 49, -28, 1.4 - i * 0.12, r() * 24 - 20))
  const frame = `<path fill="url(#bark)" d="M-90 -33L116 -33Q58 292 162 320Q180 322 234 255L244 277Q224 340 141 370Q94 448 220 636L-20 684Z"/><path d="M28 60Q-9 370 96 524M82 403Q36 306 64 218" fill="none" stroke="#ffc46d" opacity=".28" stroke-width="19" stroke-linecap="round"/>${bush(27, 228, 1.49, 'dark')}${bush(125, 157, 1.25, 'tree')}${bush(0, 56, 2.15, 'tree')}${branch}${use('vine', 34, 298, 1.42)}${use('vine', 164, 174, 1.02, -8)}${use('vine', 132, 191, 0.53, 6)}${many(7, () => use('berry', 20 + r() * 174, 70 + r() * 124, 0.4 + r() * 0.5))}`
  const flower = (id: string, c: string) =>
    `<g id="${id}"><g fill="${c}" stroke="#ad84363d" stroke-width="1">${many(6, (i) => `<ellipse cy="-11" rx="7.2" ry="10" transform="rotate(${i * 60})"/>`)}</g><circle r="8.3" fill="#f2981e"/><circle cy="-2" r="7.2" fill="#ffdf34"/><ellipse cx="-2" cy="-5" rx="3" ry="2" fill="#fff6a3"/></g>`
  return `<div class="scene" aria-hidden="true"><svg viewBox="0 0 1600 1000" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
 <defs>${Object.entries(gradients)
   .map(
     ([k, v]) =>
       `<linearGradient id="${k}" x2="0" y2="1">${v.map((c, i) => `<stop offset="${i / (v.length - 1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`,
   )
   .join('')}
 <radialGradient id="sun"><stop stop-color="#fffdd6"/><stop offset="1" stop-color="#fffe9f" stop-opacity="0"/></radialGradient>
 <g id="tuft" fill="#4fc73c" opacity=".66"><path d="M-12 1Q-16 -8 -21 -10Q-11 -11 -5 -5Q-3 -17 4 -21L4 -4Q9 -12 17 -10L11 1Z"/></g>
 ${flower('daisy', '#fffdf4')}${flower('pink', '#ff8fa7')}${flower('gold', '#ffe739')}
 <g id="vine"><path d="M0 0Q-12 90 2 127" fill="none" stroke="#209344" stroke-width="5"/>${many(5, (i) => `<path transform="translate(${i < 4 ? -4 : 1} ${i * 24 + 21}) scale(${i % 2 ? -1 : 1} 1)" fill="url(#leaf)" d="M0 0Q-4 24 27 34Q29 4 0 0"/>`)}</g>
 <g id="berry"><path fill="#48762d" d="M2 0l9 -28h6L7 1"/><circle r="19" fill="url(#red)"/><ellipse cx="-5" cy="-9" rx="7" ry="4" fill="#fff3cb"/></g>
 <g id="lolly">
 <rect x="-10" y="-7" width="20" height="222" rx="9" fill="#c28b72"/><rect x="-10" width="16" height="222" rx="8" fill="#fff6d6"/>
 <circle cy="3" r="78" fill="#d95278"/><circle r="77" fill="url(#pop)"/>
 <path d="M-72 22C-55 84 44 86 61 17C76 -44 4 -85 -40 -45C-80 -9 -44 54 3 42C39 34 43 -12 13 -20Q-16 -28 -20 -3Q-20 14 1 12" fill="none" stroke="#fff6dc" stroke-width="18" stroke-linecap="round"/>
 <path d="M-55 -30Q-44 -54 -14 -61" stroke="white" stroke-width="10" stroke-linecap="round" opacity=".83" fill="none"/><circle cx="2" cy="-63" r="5" fill="#fff"/>
 </g>
 <g id="mush">
 <ellipse cy="3" rx="72" ry="16" fill="#1e9855" opacity=".42"/>
 <path fill="url(#stalk)" d="M-26 -83C-23 -44 -56 0 -7 3Q48 9 32 -35L23 -82"/>
 <ellipse cy="-74" rx="71" ry="21" fill="#ffcb91"/>
 <path fill="url(#red)" d="M-76 -72C-80 -107 -48 -160 0 -159Q61 -160 77 -85C94 -34 -60 -40 -76 -72"/>
 <ellipse cx="-4" cy="-127" rx="22" ry="18" fill="#fff6dc"/><ellipse cx="-51" cy="-87" rx="13" ry="16" fill="#fff6dc"/><ellipse cx="46" cy="-95" rx="15" ry="18" fill="#fff6dc"/>
 <path d="M-53 -118Q-44 -134 -28 -140" stroke="#ffffffa0" stroke-width="7" stroke-linecap="round" fill="none"/></g>
 <g id="balloon"><path fill="none" stroke="#93787a" stroke-width="3" d="M-18 48L-11 82H11L18 48"/><rect x="-14" y="73" width="28" height="20" fill="#ce865c" rx="6"/><rect x="-15" y="72" width="30" height="6" fill="#ffe68a" rx="3"/><path d="M-14 59C-94 -11 -38 -54 0 -54C42 -54 88 -9 14 59Z" fill="url(#pop)"/><path d="M-8 59C-49 3 -32 -54 0 -54C34 -54 46 6 8 59Z" fill="#fff6d5"/><path d="M-3 59C-17 -4 -10 -54 0 -54C10 -54 18 10 3 59Z" fill="#ffad57"/><path fill="none" stroke="white" stroke-width="7" stroke-linecap="round" opacity=".68" d="M-39 -13Q-35 -29 -19 -38"/></g>
 <g id="bird" fill="none" stroke="white" stroke-linecap="round" stroke-width="5"><path d="M-18 -7Q-1 -6 0 6Q6 -9 21 -10"/></g>
 </defs>
 <rect width="1600" height="660" fill="url(#sky)"/>
 <ellipse cx="717" cy="350" rx="444" ry="331" opacity=".69" fill="url(#sun)"/>
 <g class="clouds">${cloud(125, 251, 1.47)}${cloud(492, 327, 0.83)}${cloud(1230, 265, 0.98)}${cloud(1544, 305, 1.65)}${cloud(1620, 172, 0.95)}${cloud(281, 92, 0.51)}</g>
 ${use('bird', 461, 167, 0.68, -3)}${use('bird', 415, 190, 0.45, 5)}${use('bird', 1205, 153, 0.5, 4)}
 <g class="balloon">${use('balloon', 1174, 292, 0.84, 10)}</g>
 <g opacity=".64">${hills}</g>
 <path d="M0 382Q154 276 380 440Q562 311 771 469Q924 355 1052 441Q1210 340 1320 417Q1498 324 1600 380V660H0" fill="url(#far)"/>
 ${many(25, (i) => `<rect x="${i * 72 - 32}" y="${385 + ((r() * 93) | 0)}" width="${58 + ((r() * 65) | 0)}" height="179" rx="51" fill="url(#hill)" />`)}
 <path fill="url(#hill2)" d="M0 379Q416 563 745 495T1600 420V679H0"/>
 ${use('lolly', 275, 397, 0.86, -17)}${use('lolly', 374, 464, 0.37, 16)}${use('lolly', 1337, 417, 0.7, 17)}
 ${many(16, (i) => bush(i * 123 - 54, 474 + r() * 76, 0.29 + r() * 0.52, 'bush'))}
 <path fill="url(#water)" stroke="#ddffba" stroke-width="8" d="M0 521Q410 491 800 527T1600 488V700H0Z"/>
 ${many(64, () => ellipse(r() * 1600, 520 + r() * 90, r() * 48 + 10, 1 + r() * 3, '#d4fff1', 0.7))}
 <path d="M0 597Q259 654 453 560Q633 488 1084 562Q1401 641 1600 540V1000H0" fill="url(#field)"/>
 ${grass(260, 590, 410)}
 ${flowers(75, 0, 1600, 599, 190, 0.57)}
 <ellipse cx="814" cy="622" rx="388" ry="101" opacity=".36" fill="url(#sun)"/>
 ${frame}<g transform="translate(1600 15) scale(-1 1.03)">${frame}</g>
 ${bush(212, 561, 1.04, 'tree')}${bush(40, 530, 1.59, 'bush')}${bush(1420, 546, 1.15, 'tree')}${bush(1565, 509, 1.4, 'bush')}
 ${use('mush', 282, 679, 0.89, -13)}${use('mush', 346, 684, 0.51, 11)}
 ${use('mush', 1333, 657, 0.69, 15)}${use('mush', 1276, 668, 0.4, -7)}
 ${bush(63, 673, 1.19, 'bush')}${bush(1522, 644, 1.28, 'bush')}
 ${flowers(29, 0, 410, 667, 125, 0.94)}${flowers(28, 1190, 410, 652, 131, 0.98)}
 ${bush(35, 882, 1.26, 'dark')}${bush(1528, 877, 1.17, 'dark')}
 ${many(9, (i) => bush(i < 5 ? i * 112 - 120 : 1600 - (i - 5) * 120, 950 + 61 * r(), 1.45, 'tree'))}
 ${flowers(36, 0, 460, 886, 125, 1.39)}${flowers(34, 1150, 460, 869, 145, 1.38)}
 ${many(26, () => `<path class="mote" transform="translate(${(170 + r() * 1260) | 0} ${(116 + r() * 716) | 0}) scale(${0.2 + r() * 0.73})" style="animation-delay:-${r() * 5}s" d="M0 -16Q1 -2 12 0Q1 2 0 16Q-2 2 -12 0Q-2 -2 0 -16" fill="#fffed0"/>`)}
 </svg></div>`
}
