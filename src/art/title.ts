import { glyphs } from './lettering'
const letters = [
  [glyphs[0], 23, 57, -9],
  [glyphs[1], 132, 35, -5],
  [glyphs[2], 242, 26, 1],
  [
    'M9 5H91V43H9ZM23 14V20H77V14ZM23 28V34H77V28ZM16 48H84V97H70V94H30V97H16ZM30 56V61H70V56ZM30 68V73H70V68ZM30 80V85H70V80Z',
    354,
    36,
    5,
  ],
  [glyphs[4], 459, 58, 9],
] as const
export function title() {
  const layer = (width: number, fill: string, offset: number) =>
    `<g stroke-width="${width}" transform="translate(0 ${offset})">${letters.map(([path, x, y, a], i) => `<path fill="${fill || 'url(#' + (i < 2 ? 'ltGreen' : 'ltGold') + ')'}" transform="translate(${x} ${y}) rotate(${a} 50 50)" stroke="${fill || 'url(#' + (i < 2 ? 'ltGreen' : 'ltGold') + ')'}" d="${path}"/>`).join('')}</g>`
  return `<svg class="title" role="img" aria-label="蛇蛇大冒险" viewBox="-15 -4 624 210">
 <defs><linearGradient id="ltGold" x2="0" y2="1"><stop stop-color="#ffff93"/><stop offset=".46" stop-color="#ffdf3a"/><stop offset="1" stop-color="#ffab14"/></linearGradient>
 <linearGradient id="ltGreen" x2="0" y2="1"><stop stop-color="#eeff78"/><stop offset=".46" stop-color="#bcf339"/><stop offset="1" stop-color="#63da39"/></linearGradient></defs>
 <g fill="none" stroke-linejoin="round" stroke-linecap="round">
 ${layer(33, '#fffde7', 11)}${layer(33, '#fffde7', 0)}${layer(21, '#6b341d', 11)}${layer(21, '#71391b', 0)}
 ${layer(11, '#b95815', 6)}${layer(7, '#6b341d', 1)}${layer(0.3, '#fffbad', 0)}${layer(0.4, '', 1)}
 <path d="M38 84l6 -1M145 59l5 -1M257 59h11M290 33v3M371 44l11 1M477 63l7 1" stroke="#fff" stroke-width="5" opacity=".9"/>
 <path d="M88 56Q56 57 43 21Q72 13 88 42Q88 2 138 5Q128 46 88 56Z" fill="#83dd28" stroke="#fffde7" stroke-width="15"/>
 <path d="M88 56Q56 57 43 21Q72 13 88 42Q88 2 138 5Q128 46 88 56Z" fill="url(#ltGreen)" stroke="#623818" stroke-width="7"/>
 <path d="M88 53Q99 36 111 29M88 53L68 36" stroke="#459f20" stroke-width="5"/>
 <path d="M534 28l12 7 15 -6 -3 16 10 12 -16 2 -9 13 -7 -15 -15 -5 12 -10Z" fill="url(#ltGold)" stroke="#fffde7" stroke-width="14"/>
 <path d="M534 28l12 7 15 -6 -3 16 10 12 -16 2 -9 13 -7 -15 -15 -5 12 -10Z" fill="url(#ltGold)" stroke="#864419" stroke-width="6"/>
 </g><path d="M582 94Q584 111 600 114Q584 115 582 134Q580 116 566 114Q580 111 582 94M21 24Q23 39 36 42Q24 44 21 60Q18 45 6 42Q19 40 21 24" fill="#fffda7" stroke="#fff" stroke-width="3"/></svg>`
}
