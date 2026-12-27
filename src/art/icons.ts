import { mascot, petArt, plain } from './mascot'
const star = 'M50 12L61 35 87 39 68 58 72 84 50 72 27 85 32 58 13 39 39 35Z'
const smallStar =
  '<path d="' +
  star +
  '" transform="translate(23 20) scale(.54)" fill="#fff584" stroke="#db8611" stroke-width="5"/>'
const shine =
  '<path d="M17 6Q19 20 30 22Q18 24 16 36Q15 24 4 22Q15 20 17 6" fill="#ffffd5" stroke="#ffb620" stroke-width="2"/>'
const shapes: Record<string, string> = {
  coin:
    '<circle cx="50" cy="53" r="44" fill="#da7818" stroke="#a95812"/><circle cx="50" cy="47" r="43" fill="url(#golden)" stroke="#e28a0f"/><circle cx="50" cy="47" r="33" stroke="#fffa90" fill="#ffa920"/><path d="M21 33Q33 8 65 18" stroke-width="6" fill="none" stroke="#fffddc"/>' +
    smallStar,
  gem: '<path d="M5 36L25 12H75L95 36L50 88Z" fill="#1598ed" stroke="#1a5eae" stroke-width="7"/><path fill="#65edff" d="M5 36L25 12H75L95 36Z"/><path d="M5 36L31 36L50 88Z" fill="#32cfff"/><path d="M31 36L69 36L50 88" fill="#6afaff"/><path fill="white" d="M31 36L48 12L25 12Z"/><path fill="#27b6ff" d="M69 36L48 12L75 12Z"/><path d="M21 31l8 -12" stroke="#fff" stroke-width="5"/><path d="M6 36H94" stroke="#cffbff" stroke-width="3"/>',
  gear: '<path d="M40 6H60L64 20L74 25L88 22L97 40L86 50V60L94 71L81 85L68 80L60 85L56 96H37L34 83L25 78L12 81L3 65L13 54L12 43L4 34L14 18L28 22L36 18Z" stroke="#735232" fill="url(#cream)" stroke-width="6"/><circle cx="50" cy="51" r="18" fill="#ad9167" stroke="#6c4b35"/><circle cx="50" cy="54" r="13" fill="#fff2ce"/>',
  trophy:
    '<path d="M28 24H9Q5 57 37 57M72 24H91Q96 57 62 57" fill="none" stroke="#9f4e18" stroke-width="13"/><path d="M28 24H9Q5 57 37 57M72 24H91Q96 57 62 57" fill="none" stroke="#ffcc3f" stroke-width="6"/><path d="M43 55H57L59 75H41Z" fill="#ffc52b" stroke="#9e4714"/><path d="M18 14H82Q81 64 50 65Q18 61 18 14Z" fill="url(#golden)" stroke="#a45112"/><rect x="14" y="9" width="72" height="13" rx="6" fill="#ffe56c" stroke="#b45e0a"/><path d="M29 28l3 11" stroke="#ffffd2" stroke-width="6"/><rect x="24" y="72" width="52" height="18" rx="5" fill="#985130" stroke="#723519"/><rect x="34" y="76" width="32" height="10" rx="2" fill="#ffcf42"/><path d="' +
    star +
    '" transform="translate(29 21) scale(.43)" fill="#fffbd0" stroke="#e78908"/>' +
    shine,
  gift:
    '<g transform="rotate(7 50 50)"><rect x="14" y="35" width="72" height="54" rx="8" fill="url(#ruby)" stroke="#972737"/><path d="M41 41H60V88H41Z" fill="#ffcc3d"/><path d="M51 29C12 46 3 -15 43 14L51 23C80 -16 102 35 51 29" fill="#ffbe29" stroke="#ad501e"/><path d="M39 23Q19 23 25 16M61 24Q78 11 75 20" fill="none" stroke="#ee6c13" stroke-width="5"/><rect x="7" y="28" width="86" height="23" rx="7" fill="#ff5959" stroke="#982739"/><path d="M42 31H59V49H42Z" fill="#ffe04f"/><path d="M16 37H34M23 60V72" stroke="#ffa28e" stroke-width="5"/><circle cx="50" cy="23" r="11" fill="url(#golden)" stroke="#c97020"/></g>' +
    shine,
  pass:
    '<path d="M11 94L23 49H78L91 94L66 85L50 95L33 85Z" fill="#fe475a" stroke="#9d2840"/><path d="M50 5L92 21L85 69L50 89L13 68L8 21Z" fill="url(#golden)" stroke="#9a4d27"/><path d="M50 16L81 28L75 62L50 77L24 62L18 28Z" fill="url(#purple)" stroke="#c46230"/><path d="M31 53L27 34L41 42L50 27L59 42L74 33L68 55Z" fill="url(#golden)" stroke="#9c4211" stroke-width="3"/><path d="M36 60H63" stroke="#ffc322" stroke-width="6"/>' +
    shine,
  book:
    '<g transform="rotate(-11 50 50)"><rect x="17" y="13" width="70" height="78" rx="11" fill="#2971bf" stroke="#294585"/><rect x="15" y="69" width="71" height="17" rx="8" fill="#fff2bb" stroke="#3e507b"/><path d="M68 79H34" stroke="#eeb575" stroke-width="3"/><rect x="15" y="7" width="69" height="66" rx="8" fill="url(#blue)" stroke="#1d5489"/><path d="M25 11L25 71" stroke="#b4f4ff" stroke-width="4"/><path d="M50 74V95L60 89L69 94V74" fill="#ff4356" stroke="#b23d45" stroke-width="3"/><path transform="translate(26 14) scale(.56)" fill="url(#golden)" stroke="#a86a12" d="' +
    star +
    '"/><path d="M74 17L74 24M74 54V62" stroke="#ffdf6d" stroke-width="6"/></g>',
  quest:
    '<g transform="rotate(9 50 50)"><rect x="15" y="13" width="71" height="79" rx="9" fill="#cf8241" stroke="#83411c"/><rect x="23" y="20" width="55" height="63" rx="5" fill="url(#cream)" stroke="#ab5b28" stroke-width="3"/><path d="M33 26V15H43Q43 2 51 4Q61 4 60 15H68V26Z" fill="url(#golden)" stroke="#aa5c21"/><path d="M34 63H64M34 73H55" stroke="#dbaf71" stroke-width="5"/><path d="M35 43L46 53L66 34" stroke="#2ac968" stroke-width="10" fill="none"/></g>',
  shop: '<rect x="14" y="28" width="72" height="57" rx="7" fill="url(#golden)" stroke="#8a4a26"/><path fill="#975034" d="M23 85V65Q23 55 35 55Q47 55 47 65V85Z"/><rect x="54" y="54" width="24" height="19" rx="4" fill="url(#blue)" stroke="#9f602f"/><path d="M8 35L21 11H79L93 35V43Q83 57 72 44Q63 55 51 43Q39 56 29 44Q18 57 8 44Z" fill="#ff574f" stroke="#972f22"/><path d="M33 14H46L41 39Q41 52 27 43L26 36Z M56 14H70L76 37Q76 51 62 44Z" fill="#fffde3"/><path d="M10 37H89" stroke="#aa3b1e" stroke-width="3" opacity=".4"/><path d="M12 87H89" stroke="#914427" stroke-width="8"/>',
  map: '<path d="M6 26L33 13L64 26L91 14L96 76L65 89L34 76L6 88Z" fill="#fff0b0" stroke="#955326"/><path d="M33 16L34 74L64 86L64 28Z" fill="#9bdb52"/><path d="M14 68Q29 41 50 62T87 44" stroke-dasharray="5 8" stroke="#a36b2d" stroke-width="5" fill="none"/><path d="M58 56Q20 13 58 5Q99 9 58 56" stroke="#9b3d22" fill="url(#ruby)"/><circle cx="58" cy="24" r="8" fill="#fff5bb"/>',
  tree:
    '<path d="M28 91Q52 55 10 40L17 31L44 46L49 18L58 18L60 54L84 38Q56 60 72 91Z" fill="#c07232" stroke="#803a27"/><path d="M22 60Q-2 58 6 34Q8 21 23 21Q32 -1 54 9Q74 4 78 24Q104 34 92 54Q86 69 62 61Q45 74 22 60" fill="url(#lime)" stroke="#307534"/><path d="M22 34Q29 24 37 24" stroke="#edffba" stroke-width="7" fill="none"/>' +
    smallStar,
  heart:
    '<path d="M50 87C-41 26 34 -15 50 27C77 -13 135 29 50 87" fill="url(#ruby)" stroke="#b03651"/><path d="M22 38Q21 28 31 27" fill="none" stroke="white" stroke-width="7"/>',
  star:
    '<path d="' +
    star +
    '" stroke="#bf701a" stroke-width="7" fill="url(#golden)"/><path d="M44 36L49 25" stroke="white" stroke-width="5"/>',
  apple:
    '<path d="M50 36L44 9" stroke="#61311d" stroke-width="7"/><path d="M51 27Q59 1 85 10Q78 32 51 27" fill="#93e945" stroke="#387936"/><path d="M49 32C-1 8 3 100 47 87C88 105 111 9 49 32" fill="url(#ruby)" stroke="#9e3723"/><ellipse cx="29" cy="47" rx="6" ry="10" fill="#fffbc4" transform="rotate(30 29 47)"/>',
  shield:
    '<path d="M50 6Q72 19 91 18Q96 74 50 94Q2 66 10 18Q28 18 50 6Z" fill="url(#blue)" stroke="#335792"/>' +
    smallStar,
}
const strokes: Record<string, string> = {
  play: 'M28 14L84 50L28 86Z',
  close: 'M22 22L78 78M78 22L22 78',
  add: 'M50 18V82M18 50H82',
  pause: 'M32 22V78M68 22V78',
  chev: 'M36 21L65 50L36 79',
  back: 'M64 18L32 50L64 82',
  swap: 'M12 33H84L66 14M88 67H16L34 86',
  lock: 'M24 42H76V84H24ZM33 41V30A17 17 0 0 1 67 30V41',
  check: 'M16 50L40 74L84 24',
  sound: 'M14 37H35L55 21V81L35 64H14ZM72 34Q87 50 72 66',
  mute: 'M14 37H35L55 21V81L35 64H14ZM72 37L94 63M94 37L72 63',
  share:
    'M21 51L77 21M21 51L77 79M15 51a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M70 21a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M70 79a7 7 0 1 0 14 0a7 7 0 1 0 -14 0',
  endless: 'M50 50C21 -1 -12 82 31 69Q42 66 50 50C86 -2 113 84 70 69Q57 64 50 50',
  flame: 'M49 10Q50 38 25 45Q7 76 49 89Q93 78 74 34L65 49Z',
  bolt: 'M52 12L21 58H49L45 88L81 38H55L65 12Z',
  drop: 'M50 9Q6 59 32 79Q50 94 68 79Q94 59 50 9ZM36 57L41 67',
  snow: 'M50 11V89M17 30L83 70M17 70L83 30M39 16L50 28L61 16M39 84L50 72L61 84',
  blade: 'M50 51Q31 18 69 10L53 48Q84 30 89 68L54 52Q73 84 30 90L48 52Q18 73 10 32Z',
  thorn: 'M13 85L35 33L45 55L65 10L64 50L89 37L72 85Z',
  seed: 'M49 87V46Q49 14 13 21Q14 52 48 46Q57 13 87 21Q86 50 49 46',
  meteor: 'M25 41L86 12L64 73Q43 101 20 75Q7 51 25 41ZM44 47L66 31',
  wind: 'M14 38H59Q81 37 70 19Q62 12 55 23M10 58H74Q95 57 84 41M23 74H54Q64 76 56 87',
  shrink: 'M13 14L39 40V16M39 40H15M87 86L61 60V84M61 60H85',
  wing: 'M20 86L14 33Q36 51 85 12L75 41L48 55L65 56Q52 80 20 86Z',
  plus: 'M36 12H64V36H88V64H64V88H36V64H12V36H36Z',
  bubble: 'M48 16a34 34 0 1 0 1 0M28 46L38 32M74 21L84 11',
  sun: 'M50 30a20 20 0 1 0 .1 0M50 10V15M10 50H15M50 90V85M90 50H85M21 21L25 25M75 75L80 80M21 80L25 75M75 25L80 20',
  magnet: 'M16 24V56A34 34 0 0 0 84 56V24H63V57A13 13 0 0 1 37 57V24ZM17 42H36M63 42H84',
  up: 'M14 51L50 15L86 51M14 83L50 47L86 83',
  clover:
    'M50 50C-14 -16 115 -16 50 50C116 -16 116 116 50 50C115 116 -14 116 50 50C-16 116 -16 -16 50 50',
  combo: 'M37 23L71 75M71 23L37 75M13 40H22M78 60H87',
  bag: 'M37 31L28 12H72L63 31Q117 87 50 87Q-17 87 37 31ZM35 33H65M50 49V70M39 60H61',
  clone: 'M46 31H83V81H33V31ZM16 64V16H65',
  clock: 'M50 13a37 37 0 1 0 .1 0M50 32V53L66 62',
  rocket:
    'M26 58Q42 15 87 13Q85 52 42 76ZM25 57L10 52L25 36H39M42 76L48 90L63 75V60M13 87L24 74M60 39L61 38',
  crown: 'M20 76L11 28L34 47L50 18L67 47L89 28L80 76Z',
  vortex: 'M53 90Q-9 78 22 32Q52 -8 83 32Q102 79 50 70Q26 62 43 41Q55 30 65 49',
  candy: 'M31 40Q56 9 78 36Q96 65 66 80Q27 92 27 50ZM27 48L10 25L34 12L41 31M78 61L93 80L71 91L63 79',
  shoe: 'M14 26H42Q53 60 83 62Q93 64 84 82H17ZM66 23H86M73 39H89',
  arena: 'M14 12L32 17L81 80M64 74L80 58M86 12L68 17L19 80M36 74L20 58',
  daily: 'M16 23H84V84H16ZM17 41H83M34 11V30M66 11V30M36 62L45 71L65 52',
}
export function pigments() {
  const colors = {
    golden: ['fff77a', 'ffce27', 'ff9615'],
    blue: ['8df5ff', '47bfff', '3987ec'],
    ruby: ['ff9672', 'ff5345', 'e32745'],
    purple: ['da84ff', 'a445e5', '6726c2'],
    cream: ['fff', 'fff9d9', 'ffd897'],
    lime: ['dbff58', '93ec43', '21be76'],
  }
  return (
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    Object.entries(colors)
      .map(
        ([k, v]) =>
          `<linearGradient id="${k}" x2="0" y2="1">${v.map((c, i) => `<stop offset="${i / 2}" stop-color="#${c}"/>`).join('')}</linearGradient>`,
      )
      .join('') +
    '</defs></svg>'
  )
}
export function icon(name: string) {
  if (name === 'snake') return mascot(plain, true)
  if (name === 'pet') return petArt()
  const stroke = strokes[name]
  return `<svg class="icon i-${name}" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="5">${shapes[name] || `<path d="${stroke}" fill="${name === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${['pause', 'add', 'close', 'chev', 'play'].includes(name) ? 15 : 10}"/>`}</svg>`
}
