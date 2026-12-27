import { icon } from './icons'
const fruit = [
  '',
  '<path d="M51 92C10 70 -12 15 46 23Q108 10 75 68Z" fill="#ff3c66" stroke="#ac2240"/><path d="M18 19L46 24L51 5L57 22L84 16L64 36L49 31L32 41L34 28Z" fill="#99e633" stroke="#529531"/><path d="M29 46l1 4M47 47l1 4M68 43l-1 4M56 64l-1 4M42 66l3 3" stroke="#ffeb86" stroke-width="6"/>',
  '<path d="M16 71Q69 72 67 13L78 10Q79 24 88 32Q94 81 27 88Q4 85 16 71Z" fill="#ffd62a" stroke="#b67d16"/><path d="M29 76Q73 67 77 35" stroke="#fff975" stroke-width="8" fill="none"/>',
  '<circle cx="50" cy="55" r="37" fill="#6656f6" stroke="#3b3cb6"/><ellipse cx="51" cy="37" rx="27" ry="18" fill="#98adff"/><path d="M39 21L52 30L67 22L61 38L71 47L54 44L43 53L39 41L25 35L43 32Z" fill="#4730a6"/><ellipse cx="25" cy="54" rx="5" ry="8" fill="white"/>',
  '<rect x="12" y="39" width="76" height="48" fill="#ffb318" rx="9" stroke="#cc611f"/><path d="M15 65H85" stroke="#fff5ba" stroke-width="11"/><path d="M11 46Q6 18 43 25Q94 17 89 47Q81 59 69 48Q48 73 39 47Q20 63 11 46" fill="#fff4de" stroke="#e68513"/><circle cx="52" cy="22" r="13" fill="#ff4558" stroke="#bc4a25"/>',
  '<path fill="#d898ff" stroke="#ae4dbb" d="M43 24L12 3L3 37L33 46L54 72L83 96L97 60L71 54Z"/><circle cx="49" cy="48" r="30" fill="#ff6ce1" stroke="#9632ac"/><path d="M29 62L62 29M45 72L72 45" stroke="#fff4fb" stroke-width="10"/>',
  '<rect x="8" y="20" width="84" height="63" rx="14" fill="#c06024" stroke="#883615"/><path d="M22 23V80M79 23V80M9 49H90" stroke="#ffdb33" stroke-width="11"/><rect x="38" y="42" width="24" height="25" rx="5" fill="#ffe544" stroke="#a65a17"/><circle cx="50" cy="54" r="6" fill="#924813"/>',
  '<circle cx="50" cy="51" r="40" fill="#3dddaa" stroke="#009f99"/><path d="M52 16L28 56H46L41 82L74 40H55L67 16Z" fill="#fffca2" stroke="#1eb6a6"/>',
  '',
]
export function foodArt(i: number) {
  return fruit[i]
    ? '<svg class="icon" viewBox="0 0 100 100" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">' +
        fruit[i] +
        '</svg>'
    : icon(i === 8 ? 'coin' : 'apple')
}
