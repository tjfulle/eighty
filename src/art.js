// The picture on the front page: the muscles for a strength day, and a drawing for everything else.
// The body is drawn for one half and mirrored. '' is a part that never lights up.
const FRONT = [
  ['', 'M0 6C9 6 14 13 13 23C12 33 6 41 0 41Z'], ['', 'M0 42L8 41L10 50L20 55L0 57Z'],
  ['shoulders', 'M24 55C38 53 48 62 47 80C41 81 35 77 32 70C29 63 24 61 24 55Z'],
  ['chest', 'M1 60L22 58C27 65 32 72 32 81C27 94 11 96 1 89Z'],
  ['biceps', 'M35 81C40 84 45 84 47 84C50 98 49 112 45 121C38 118 35 106 35 81Z'],
  ['', 'M44 124C51 120 56 132 57 147L55 168L49 168C45 152 41 138 44 124Z'], ['', 'M49 171H56C58 180 56 189 52 191C48 189 47 180 49 171Z'],
  ['trunk', 'M1 93C8 98 16 97 19 95L19 140C17 152 8 161 1 164Z'], ['trunk', 'M22 94L31 88C30 104 28 122 30 141L22 148Z'],
  ['hips', 'M1 168C7 167 13 174 14 184C14 198 10 212 5 222L2 200Z'],
  ['quads', 'M30 146C39 164 41 192 37 217C35 233 28 243 20 243C12 239 8 230 9 219C17 202 19 182 16 170C20 161 26 153 30 146Z'],
  ['', 'M12 247C18 251 26 250 31 245L31 258C25 262 17 262 12 258Z'],
  ['', 'M13 263C21 266 28 265 32 261C35 285 29 312 25 334L17 334C15 310 10 288 13 263Z'], ['', 'M16 338H26L33 350C28 353 19 353 15 350Z'],
]
const BACK = [
  ['', 'M0 6C9 6 14 13 13 23C12 33 6 39 0 39Z'],
  ['back', 'M1 42L8 40C10 50 17 54 24 57C18 68 10 84 1 96Z'],
  ['rear', 'M26 56C39 54 48 63 47 80C41 81 36 77 33 70C31 64 27 62 26 56Z'],
  ['triceps', 'M35 81C40 84 45 84 47 84C50 98 49 112 45 121C38 118 35 106 35 81Z'],
  ['', 'M44 124C51 120 56 132 57 147L55 168L49 168C45 152 41 138 44 124Z'], ['', 'M49 171H56C58 180 56 189 52 191C48 189 47 180 49 171Z'],
  ['back', 'M27 63C31 71 33 82 32 94C28 112 18 126 2 132L2 100C12 88 21 75 27 63Z'],
  ['trunk', 'M2 136C12 133 22 125 28 115C27 126 28 136 30 146C20 145 8 149 2 157Z'],
  ['glutes', 'M2 161C10 149 24 149 32 151C41 166 39 184 31 190C18 195 6 191 2 183Z'],
  ['hams', 'M5 195C14 199 28 199 36 193C38 212 34 233 29 247C22 241 14 241 10 247C6 230 3 211 5 195Z'],
  ['calves', 'M10 254C18 249 26 251 31 257C35 275 31 295 26 307C20 301 16 301 12 305C8 289 7 269 10 254Z'],
  ['', 'M13 309C17 305 21 305 25 311L24 334H17Z'], ['', 'M15 338H26L30 349C26 353 18 353 14 349Z'],
]

const half = (shapes, fill) => shapes.map(([m, d]) => `<path d="${d}" ${m ? `style="fill:${fill(m)}"` : ''}/>`).join('')
const figure = (shapes, fill, x) => `<g transform="translate(${x},0)">${half(shapes, fill)}<g transform="scale(-1,1)">${half(shapes, fill)}</g></g>`

const bodyMap=on=>`<svg class="body" viewBox="0 0 270 356" aria-hidden="true">${figure(FRONT,m=>on.includes(m)?'var(--accent)':'var(--raise)',65)}${figure(BACK,m=>on.includes(m)?'var(--accent)':'var(--raise)',205)}</svg>`
const A=['quads','glutes','chest','back','trunk','calves'],B=['hams','glutes','back','shoulders','rear','trunk']

const BASES='<path class="dim" d="M70 18 122 70 70 122 18 70z"/>'
const base=(x,y)=>`<rect class="solid" x="${x-6}" y="${y-6}" width="12" height="12" transform="rotate(45 ${x} ${y})"/>`
const BALL='<circle class="solid" r="11"/><path class="seam" d="M-7-8c4 4 4 12 0 16M7-8c-4 4-4 12 0 16"/>'
const at=(x,y)=>`<g transform="translate(${x},${y})">${BALL}</g>`
const TEE=`<path class="dim" d="M34 124h72"/><path d="M58 124c0-8 24-8 24 0M70 118V74"/>${at(70,60)}<path class="dash" d="M20 86C36 40 96 22 124 44"/>`
const PICTURES={
  speed:`${BASES}<path d="M70 122 122 70 70 18"/>${base(70,122)}${base(122,70)}${base(70,18)}${base(18,70)}`,
  infield:`${BASES}${base(70,122)}${base(122,70)}${base(70,18)}${base(18,70)}<path class="dash" d="M70 116C64 92 54 72 44 50"/>${at(42,44)}`,
  catching:`<path class="dim" d="M40 14h60v72H40zM60 14v72M80 14v72M40 38h60M40 62h60"/>${at(90,74)}<path d="M50 104h40v10L70 128 50 114z"/>`,
  throwing:`<path class="dash" d="M12 116C30 50 78 26 116 40"/>${at(116,40)}<path class="dim" d="M8 124h124"/>`,
  hitting:TEE,
  done:'<circle class="dim" cx="70" cy="70" r="50"/><path d="M46 72 64 90l32-38"/>'
}
export const art=(skill,routine)=>skill==='strength'?bodyMap({'strength-a':A,'strength-b':B}[routine]||[...A,...B]):PICTURES[skill]?`<svg class="art" viewBox="0 0 140 140" aria-hidden="true">${PICTURES[skill]}</svg>`:''
