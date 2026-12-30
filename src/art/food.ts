import { icon } from './icons'
const fruit = [
  '',
  '<path d="M51 92C10 70 -12 15 46 23Q108 10 75 68Z" fill="#ff3c66" stroke="#991a38"/><path d="M24 38Q34 26 52 28Q28 36 22 52Z" fill="#ff89a3" stroke="none"/><path d="M18 19L46 24L51 5L57 22L84 16L64 36L49 31L32 41L34 28Z" fill="#99e633" stroke="#478729"/><path d="M29 46l1 4M47 47l1 4M68 43l-1 4M56 64l-1 4M42 66l3 3" stroke="#fff099" stroke-width="6"/><ellipse cx="32" cy="40" rx="5" ry="9" transform="rotate(24 32 40)" fill="#fff" opacity=".62" stroke="none"/>',
  '<path d="M16 71Q69 72 67 13L78 10Q79 24 88 32Q94 81 27 88Q4 85 16 71Z" fill="#ffd62a" stroke="#a66e11"/><path d="M29 76Q73 67 77 35" stroke="#fffba1" stroke-width="8" fill="none"/><path d="M68 13l9 -3" stroke="#7c4f13" stroke-width="7"/>',
  '<circle cx="50" cy="55" r="37" fill="#5e4ff4" stroke="#312fa6"/><ellipse cx="51" cy="39" rx="28" ry="18" fill="#8fa6ff" stroke="none"/><path d="M39 21L52 30L67 22L61 38L71 47L54 44L43 53L39 41L25 35L43 32Z" fill="#3f279c" stroke="#2c1975" stroke-width="4"/><ellipse cx="26" cy="54" rx="5.5" ry="9" transform="rotate(-14 26 54)" fill="white" opacity=".88" stroke="none"/><circle cx="34" cy="70" r="3.5" fill="white" opacity=".55" stroke="none"/>',
  '<rect x="12" y="39" width="76" height="48" fill="#ffb318" rx="9" stroke="#b85216"/><path d="M15 65H85" stroke="#fff6c4" stroke-width="11"/><path d="M15 78H85" stroke="#f28c18" stroke-width="5" opacity=".5"/><path d="M11 46Q6 18 43 25Q94 17 89 47Q81 59 69 48Q48 73 39 47Q20 63 11 46" fill="#fff7e6" stroke="#dc7a10"/><circle cx="52" cy="21" r="13" fill="#ff3e55" stroke="#a6311f"/><ellipse cx="47" cy="17" rx="4" ry="2.5" transform="rotate(-25 47 17)" fill="#fff" opacity=".85" stroke="none"/>',
  '<path fill="#d898ff" stroke="#993fa6" d="M43 24L12 3L3 37L33 46L54 72L83 96L97 60L71 54Z"/><circle cx="49" cy="48" r="30" fill="#ff66df" stroke="#8a28a0"/><path d="M29 62L62 29M45 72L72 45" stroke="#fff4fb" stroke-width="10"/><ellipse cx="36" cy="34" rx="8" ry="4" transform="rotate(-35 36 34)" fill="#fff" opacity=".72" stroke="none"/>',
  '<rect x="8" y="20" width="84" height="63" rx="14" fill="#c76424" stroke="#782d10"/><path d="M12 38H88" stroke="#df8235" stroke-width="10" opacity=".45"/><path d="M22 23V80M79 23V80M9 49H90" stroke="#ffdf3c" stroke-width="11"/><path d="M14 27H86" stroke="#fff7a8" stroke-width="3" opacity=".8"/><rect x="38" y="42" width="24" height="25" rx="5" fill="#ffea52" stroke="#944d11"/><circle cx="50" cy="54" r="6" fill="#823b0d"/>',
  '<circle cx="50" cy="51" r="40" fill="#2ee0aa" stroke="#008c87"/><circle cx="50" cy="51" r="31" fill="#63f5ca" stroke="none" opacity=".5"/><path d="M52 16L28 56H46L41 82L74 40H55L67 16Z" fill="#fffda6" stroke="#15998c"/><ellipse cx="30" cy="32" rx="7" ry="4" transform="rotate(-35 30 32)" fill="#fff" opacity=".75" stroke="none"/>',
  '',
]
export function foodArt(i: number) {
  return fruit[i]
    ? '<svg class="icon" viewBox="0 0 100 100" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">' +
        fruit[i] +
        '</svg>'
    : icon(i === 8 ? 'coin' : 'apple')
}
