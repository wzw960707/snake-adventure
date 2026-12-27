import { characters, pets, tints } from '../data/characters'
export interface Outfit {
  skin: number
  color: number
  hat: number
  tail: number
  trail: number
  face: number
}
export const plain: Outfit = { skin: 0, color: 0, hat: 0, tail: 0, trail: 0, face: 0 }
let counter = 0
const mirror = (s: string, mid = 224) =>
  s + '<g transform="translate(' + mid * 2 + ' 0) scale(-1 1)">' + s + '</g>'
const gloss =
  '<ellipse cx="154" cy="95" rx="26" ry="10" transform="rotate(-26 154 95)" fill="#fff" opacity=".77"/><circle cx="128" cy="113" r="5" fill="white" opacity=".66"/>'
const star = 'M0 -18L6 -7 19 -5 9 4 12 17 0 11 -12 17 -9 4 -19 -5 -6 -7Z'
export function mascot(o: Outfit = plain, portrait = false) {
  const [name, base, shade, light, motif] = characters[o.skin]
  const id = 'hero' + counter++
  const variant = o.skin
  const mark =
    variant === 0
      ? ''
      : variant % 4 === 0
        ? '<path d="M203 82L223 94L243 82" fill="none" stroke="' + shade + '" stroke-width="7"/>'
        : variant % 4 === 1
          ? '<g fill="' +
            light +
            '"><ellipse cx="205" cy="101" rx="5" ry="7"/><ellipse cx="223" cy="92" rx="5" ry="7"/><ellipse cx="241" cy="101" rx="5" ry="7"/></g>'
          : variant % 4 === 2
            ? '<path transform="translate(223 91) scale(.65)" d="' + star + '" fill="' + light + '"/>'
            : '<path d="M206 83L223 74L240 83L223 99Z" fill="' + light + '"/>'
  const trail = o.trail
    ? Array.from(
        { length: 7 },
        (_, i) =>
          '<path d="' +
          star +
          '" fill="' +
          ['', '#ffda31', '#63faff', '#ff99ef'][o.trail] +
          '" stroke="white" stroke-width="3" transform="translate(' +
          (35 + i * 48) +
          ' ' +
          (309 + 12 * Math.sin(i * 5)) +
          ') scale(.55)"/>',
      ).join('')
    : ''
  const tint = tints[o.color] || base
  const top: Record<string, string> = {
    sprout:
      '<path d="M213 69Q216 49 211 32" fill="none" stroke="#4a9726" stroke-width="10"/><path d="M214 48Q175 53 158 20Q191 6 214 37Q218 2 266 5Q266 42 214 48" fill="url(#SP)" stroke="#398c2b" stroke-width="5"/><path d="M215 46L235 25M211 46L188 32" stroke-width="4" stroke="#64b31f"/>',
    berry:
      '<path d="M158 71L190 40L180 19L213 40L245 10L240 46L292 61L247 67L226 96L207 66Z" fill="#6dce43" stroke="#397b22" stroke-width="5"/>',
    melon:
      '<path stroke="#165c4b" d="M150 70l20 22m28 -38l16 37m50 -36l-12 34m49 -17l-12 20" stroke-width="14"/>',
    penguin:
      '<path d="M192 64Q159 50 183 29Q205 28 216 53Q211 9 240 16Q266 26 242 63" fill="' +
      base +
      '"/><path d="M183 190q39 -31 80 0l-40 31Z" fill="#ffb22d"/>',
    dino:
      mirror(
        '<path d="M124 94L124 32L191 64L164 95" fill="#f49634" stroke="#b96d29" stroke-width="6"/>',
      ) + '<path fill="#ff9236" d="M192 65L224 9L258 65Z"/>',
    rabbit: mirror(
      '<ellipse transform="rotate(-28 159 58)" cx="159" cy="58" rx="28" ry="58" fill="#ffafd1" stroke="#fff4ef" stroke-width="14"/>',
    ),
    panda: mirror(
      '<circle cx="121" cy="79" r="38" fill="#3f3544"/><ellipse cx="155" cy="151" rx="42" ry="47" fill="#4b3d50"/>',
    ),
    dragon: mirror(
      '<path d="M152 88L117 23L157 44L162 7L185 69Z" fill="#ffdc49" stroke="#be6829" stroke-width="6"/>',
    ),
    ghost: '<path d="M152 68Q173 40 228 23L273 68" fill="' + base + '"/>',
    crown:
      '<path d="M165 72L150 16L196 41L224 5L254 41L294 15L282 72Z" fill="#ffc636" stroke="#bc6b1b" stroke-width="6"/><path fill="#ff477d" d="M224 31l15 19 -15 15 -15 -15Z"/>',
    stars: mirror('<path d="' + star + '" transform="translate(136 87) scale(1.7)" fill="#ffe365"/>'),
    robot:
      '<rect x="179" y="33" width="90" height="65" rx="20" fill="#4d678e"/><rect x="191" y="46" width="66" height="32" rx="10" fill="#3bffff"/>',
    mint: mirror('<path fill="#2c9d85" d="M225 62Q166 0 143 19Q152 81 225 62"/>'),
    peach: '<path fill="#79c541" d="M210 64Q235 4 302 36Q294 66 210 64"/>',
    lemon:
      '<circle cx="243" cy="55" r="40" stroke="white" stroke-width="6" fill="#ffcb32"/><path d="M216 28l55 55m-55 0l55 -55m-28 -9v72m-36 -36h72" stroke="white" stroke-width="5"/>',
    bubble:
      '<circle cx="154" cy="49" r="28" stroke="#fff" stroke-width="6" fill="#d8fffcaa"/><circle cx="190" cy="21" r="15" fill="white"/>',
    witch:
      '<path d="M147 65L187 9L253 1L226 26L282 65Z" fill="#473485"/><ellipse cx="214" cy="66" rx="93" ry="13" fill="#7258be"/><path d="' +
      star +
      '" transform="translate(199 43)" fill="#ffd443"/>',
    cow: mirror(
      '<path d="M141 94Q86 95 76 38L146 64" fill="#694c46"/><path d="M150 78L148 16L187 63" fill="#ffbf68"/>',
    ),
    flame: '<path d="M177 79Q156 65 179 24Q186 53 205 45L230 3Q274 46 261 80" fill="#ffb732"/>',
    moon: '<path fill="#ffe58e" d="M237 9A47 47 0 1 0 268 74Q206 79 237 9"/>',
    aurora: mirror('<path d="M180 80Q154 38 114 8L120 39L81 25Q120 99 180 80" fill="#ffa6da"/>'),
  }
  const head = `<g class="head">
 <path d="M99 163C87 90 140 53 217 52C302 47 357 94 352 164C364 220 295 242 224 241Q83 242 99 163" fill="url(#GR)" stroke="#33772d" stroke-width="5"/>
 <path d="M103 175Q119 153 154 169Q183 185 206 171Q222 163 244 172Q271 185 300 168Q335 151 349 176C358 221 288 238 224 238Q111 237 103 175" fill="url(#BEL)"/>
 ${gloss}${mark}
 ${mirror('<ellipse cx="123" cy="181" rx="23" ry="12" fill="#ff8782"/><path stroke="#ec645e" stroke-width="3" d="M114 179l-2 5m10 -5l-2 5m10 -5l-2 5"/><path fill="none" stroke="#437632" stroke-width="5" d="M153 106Q162 98 173 104"/>')}
 ${top[o.hat ? ['', 'crown', 'witch', 'stars'][o.hat] : motif] || ''}
 <g class="eyes">${mirror(`<ellipse cx="157" cy="148" rx="31" ry="${36 - (o.skin % 4)}" fill="#fffff7"/><ellipse cx="160" cy="148" rx="26" ry="32" fill="url(#EYE)" stroke="#492e21" stroke-width="2"/><ellipse cx="161" cy="144" rx="20" ry="25" fill="#291e21"/><path d="M145 165Q153 176 169 171" stroke="#ea9d37" stroke-width="4" opacity=".9" fill="none"/>`)}
 ${[160, 288].map((x) => `<ellipse cx="${x - 8}" cy="133" rx="9.2" ry="10.4" fill="white"/><circle cx="${x + 11}" cy="155" r="5" fill="#fff"/>`).join('')}</g>
 ${mirror('<ellipse cx="215" cy="166" rx="3.1" ry="4.8" fill="#4d8f37"/>')}
 <g transform="translate(${224 * (1 - (1 - (variant % 5) * 0.055))} ${206 * (1 - (1 - (variant % 3) * 0.08))}) scale(${1 - (variant % 5) * 0.055} ${1 - (variant % 3) * 0.08})"><g class="smile"><path d="M191 186Q224 192 257 185C253 228 200 229 191 186" fill="#762d2d"/>
 <path d="M203 205Q219 190 246 204Q227 227 203 205" fill="#ff777c"/>
 <path d="M191 186Q224 192 257 185C253 228 200 229 191 186" stroke="#562e25" stroke-width="4" fill="none"/></g></g>
 ${o.face ? mirror('<path transform="translate(157 149) scale(1.2)" fill="#ff5573" d="M0 13Q-22 -2 -13 -11Q-6 -15 0 -8Q8 -17 14 -10Q21 1 0 13"/>') : ''}</g>`
  const body = `<ellipse cx="199" cy="325" rx="173" ry="17" fill="#399c27" opacity=".34"/>
 <path class="tail" d="M159 260C94 276 51 252 34 197Q28 182 21 198C-10 288 61 336 161 318" fill="url(#BG)" stroke="#367f28" stroke-width="5"/>
 <path d="M28 233Q30 266 61 281" fill="none" stroke="#fff" opacity=".5" stroke-width="8"/>
 <path d="M171 211Q150 255 130 252C47 228 35 303 100 320Q146 332 209 326C337 350 390 306 346 266Q322 248 285 253L279 211Z" fill="url(#BG)" stroke="#367f28" stroke-width="5"/>
 <path d="M201 225Q206 280 157 304Q208 323 256 287Q281 269 273 221" fill="url(#BEL)" stroke="#7aac31" stroke-width="3"/>
 <path d="M197 260Q229 269 267 257M188 279Q218 290 252 279" fill="none" stroke="#e9b559" stroke-width="3"/>
 <path d="M305 274Q276 329 147 284Q116 269 102 282Q69 307 129 323Q248 352 327 310" fill="url(#BG)" stroke="#378e2c" stroke-width="4"/>
 <path d="M128 289Q141 287 165 300M310 264q16 -3 24 7" fill="none" stroke="#f2ffbc" stroke-width="8"/>
 ${[178, 226, 275].map((x, i) => `<ellipse cx="${x}" cy="${309 + (i === 1 ? 6 : 0)}" rx="12" ry="8" fill="${light}" opacity=".78"/>`).join('')}
 <path d="M147 221L120 250L130 266L162 256L149 278L176 269L188 239Q236 271 292 234L295 211Z" fill="#f04a26" stroke="#ad3921" stroke-width="4"/>
 <path d="M151 224Q214 261 289 222" fill="none" stroke="#ff7835" stroke-width="14"/>
 <circle cx="167" cy="238" r="16" fill="#ff652a" stroke="#ae441f" stroke-width="4"/>
 ${o.tail ? `<path transform="translate(27 201)" d="${star}" fill="${o.tail === 1 ? '#ffd431' : '#ff75c7'}" stroke="#ae5417" stroke-width="3"/>` : ''}`
  const svg = `<svg class="mascot" role="img" aria-label="${name}" xmlns="http://www.w3.org/2000/svg" viewBox="${portrait ? '76 0 296 257' : '0 0 381 350'}" stroke-linejoin="round" stroke-linecap="round">
 <defs><radialGradient id="GR" cx=".48" cy=".25" r=".76"><stop stop-color="${light}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${shade}"/></radialGradient>
 <linearGradient id="BG" x2="0" y2="1"><stop stop-color="${light}"/><stop offset=".48" stop-color="${tint}"/><stop offset=".78" stop-color="${tint}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
 <linearGradient id="BEL" x2="0" y2="1"><stop stop-color="#fffce2"/><stop offset="1" stop-color="#ffdd87"/></linearGradient>
 <linearGradient id="SP" x2="0" y2="1"><stop stop-color="#e6ff64"/><stop offset="1" stop-color="#65c52a"/></linearGradient>
 <linearGradient id="EYE" x2="0" y2="1"><stop stop-color="#231d1f"/><stop offset="1" stop-color="#ad5d20"/></linearGradient></defs>${portrait ? '' : body}${head}${portrait ? '' : trail}</svg>`
  return svg.replace(/(id="|url\(#)(GR|BG|BEL|EYE|SP)/g, '$1' + id + '$2')
}
export function petArt(i = 0) {
  const [name, c] = pets[i]
  const ears = [
    'M45 74C7 5 52 -28 69 67',
    'M27 80L20 16L74 56',
    'M33 83C-10 43 58 12 65 65',
    'M20 87L26 26L67 64',
    'M26 68L6 34L32 42L42 11L66 63',
    'M64 64Q39 17 75 50',
    'M40 102Q-28 -5 57 67',
    'M25 91Q-10 61 49 66',
    'M66 67Q31 4 37 28',
    'M79 69Q39 15 75 42',
    'M70 65L48 29L74 40',
    'M42 75L18 26L39 35L47 10L59 63',
    'M39 82L16 23L70 64',
  ][i]
  return `<svg role="img" aria-label="${name}" viewBox="0 0 160 165" stroke-linejoin="round" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><ellipse cx="83" cy="151" rx="57" ry="8" fill="#237626" opacity=".31"/>
 <g class="buddy"><circle cx="132" cy="121" r="15" fill="white" stroke="#9c6442" stroke-width="4"/>
 <ellipse cx="80" cy="125" rx="43" ry="31" fill="${c}" stroke="#8a5035" stroke-width="4"/>
 ${mirror(`<path d="${ears}" fill="${c}" stroke="#8a5035" stroke-width="4"/>${i === 0 ? '<ellipse cx="48" cy="43" rx="7" ry="22" fill="#ff9f9f" transform="rotate(-15 48 43)"/>' : ''}<ellipse cx="45" cy="145" rx="16" ry="12" fill="${c}" stroke="#8a5035" stroke-width="4"/>`, 80)}
 <path d="M23 87C23 27 139 30 138 86Q148 123 83 124Q10 125 23 87" fill="${c}" stroke="#8a5035" stroke-width="4"/>
 <path d="M33 104Q81 128 132 104Q114 124 80 121Q46 121 33 104" fill="#f3a47b" opacity=".38"/>
 ${mirror('<ellipse cx="50" cy="85" rx="8" ry="11" fill="#402721"/><circle cx="48" cy="81" r="3" fill="white"/><ellipse cx="39" cy="100" rx="10" ry="6" fill="#ff9a9a"/>', 80)}
 <path d="M68 95Q73 104 79 95Q85 104 91 95" stroke="#673b2c" stroke-width="3.5" fill="none"/><ellipse cx="79" cy="91" rx="4.5" ry="3" fill="#bd6453"/>
 <path d="M55 119Q62 111 81 127Q100 112 107 121L104 140Q96 146 80 133Q58 147 56 137Z" stroke="#b64830" stroke-width="3" fill="#ff6945"/><circle cx="81" cy="130" r="8" fill="#ffcf31"/>
 </g></svg>`
}
