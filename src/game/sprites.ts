/**
 * Hand-crafted pixel-art sprite matrices rendered once to offscreen canvases.
 * All sprites include crisp dark outlines so they pop sharply against the
 * pure white (#FFFFFF) background.
 */

type Palette = Record<string, string>

function renderMatrix(matrix: string[], palette: Palette): HTMLCanvasElement {
  const height = matrix.length
  const width = matrix[0]?.length ?? 1
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  for (let y = 0; y < height; y += 1) {
    const row = matrix[y]
    for (let x = 0; x < width; x += 1) {
      const ch = row[x]
      if (!ch || ch === '.' || ch === ' ') continue
      const color = palette[ch]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(x, y, 1, 1)
    }
  }
  return canvas
}

function flipCanvasX(src: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.translate(src.width, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(src, 0, 0)
  return canvas
}

// ============================================================================
// PALETTES
// ============================================================================

const WANAN_PALETTE: Palette = {
  K: '#1C1E30', // crisp dark navy-ink outline / eyes / shoe soles
  H: '#312E37', // charcoal-black hair & shoe tops
  h: '#54505E', // subtle side-part hair highlight
  S: '#FACEA4', // warm peach skin
  s: '#E49D7F', // soft peach shading (ear, neck, mouth)
  E: '#1C1E30', // dark eye
  W: '#FFFFFF', // crisp white shirt collar
  w: '#D2D8DE', // shirt collar shadow
  N: '#293B63', // deep navy mayor suit
  n: '#3B5387', // suit highlight
  d: '#1B2846', // dark suit shadow
  R: '#CE3235', // signature crimson red tie
  r: '#E84A4D', // tie highlight
  G: '#F5B82E', // golden lapel pin (super form)
  B: '#312E37', // dark charcoal dress shoe top
  C: '#3B5B9A', // super form suit trim
}

const WANAN_FIRE_PALETTE: Palette = {
  K: '#1C1E30', // crisp dark navy-ink outline / eyes / soles
  H: '#F4F7FC', // snow-white hair (and matching white sneakers!)
  h: '#C7D3E6', // icy-silver side-part hair shading
  S: '#FACEA4', // warm peach skin
  s: '#E49D7F', // soft peach shading (ear, neck, mouth)
  E: '#1C1E30', // dark eye
  W: '#FFFFFF', // crisp white shirt collar
  w: '#D8E2F0', // shirt collar shadow
  N: '#D62839', // vivid Fire-Mario crimson suit
  n: '#F25060', // suit highlight
  d: '#8E1725', // dark suit shadow
  R: '#2D5BE3', // blueberry-cobalt tie
  r: '#6E95FF', // tie highlight
  G: '#FFE042', // golden lapel pin
  B: '#F4F7FC', // white sneaker top
  C: '#FF7C88', // bright crimson lapel trim
}

const JENSEN_PALETTE: Palette = {
  K: '#1B1A2F', // crisp dark navy-ink outline / glasses / black crew tee / soles
  A: '#EAECEB', // bright silver-white hair highlight
  a: '#C3C8CC', // mid silver-gray hair
  g: '#7F8290', // slate-gray hair shadow & sideburn
  E: '#585360', // charcoal eyebrows
  S: '#FCCDA3', // warm peach skin
  s: '#E59A7D', // soft peach shadow (ear, blush, mouth, neck)
  W: '#F8F8F5', // crisp white glasses lenses
  J: '#302E36', // iconic black leather jacket & dark jeans
  j: '#666C7C', // leather jacket shoulder sheen & zipper stripes
  L: '#D4D6DA', // bright silver-white sneaker toe
  V: '#76B900', // NVIDIA GPU green PCB
  v: '#B8FF2C', // glowing green AI core
  Y: '#F8C630', // gold GPU pins
}

const TILE_PALETTE: Palette = {
  K: '#1C1410', // dark outline
  B: '#C85620', // brick / ground main
  b: '#E88C54', // warm highlight
  d: '#7A2C0E', // deep shadow
  m: '#F6D8BC', // mortar / bright lip
  Q: '#F7B500', // question block gold
  q: '#FFE866', // question bright shimmer
  o: '#C47200', // question dark gold
  U: '#A8744A', // used block bronze
  u: '#D4A47C', // used highlight
  x: '#5C381E', // used shadow
  G: '#24B44B', // pipe green
  g: '#7CF05A', // pipe specular highlight
  D: '#0E6E29', // pipe shadow
  H: '#C4642C', // hard block main
  h: '#F4B480', // hard block bevel light
  s: '#6A2E10', // hard block bevel dark
}

const ENEMY_PALETTE: Palette = {
  K: '#161214', // outline
  D: '#2BA8F5', // water-drop main cyan-blue
  d: '#8BE0FF', // water-drop glossy highlight
  b: '#146AB8', // water-drop deep shade
  S: '#F8D4A8', // warm accent
  W: '#FFFFFF', // eyes / white belly / milk carton white
  c: '#CBDDF2', // milk carton cool side shadow
  N: '#1E6FE8', // milk carton vivid cobalt blue
  n: '#6EB8FF', // milk carton light blue highlight
  U: '#0038A8', // KMT emblem deep cobalt blue (青天)
  u: '#2478FF', // KMT emblem bright sparkling blue
  P: '#FF8AA0', // milk carton cute rosy cheek
  G: '#32B848', // frog vivid green
  g: '#86F266', // frog bright highlight
  f: '#1A782C', // frog dark shadow
  L: '#F5EEB4', // frog pale cream belly
  A: '#0FA39A', // bluebird vivid teal / blue-green
  a: '#62EAD8', // bluebird bright aqua-mint highlight
  z: '#086366', // bluebird deep teal wing shadow
  B: '#F8BC28', // bluebird golden beak
  R: '#E63232', // red accent
  r: '#FF7070', // bright red shine
  M: '#F8D878', // coin gold
  m: '#FFF4A8', // coin shine
  o: '#C87810', // coin shadow
  I: '#3B46C4', // blueberry vivid indigo body
  i: '#8FA0FF', // blueberry bright periwinkle highlight
  v: '#1E2373', // blueberry deep shadow
  t: '#6238B8', // blueberry violet crown calyx
}

// ============================================================================
// PIXEL CHIANG WAN-AN (SMALL FORM: 16x22 — Redrawn faithfully from reference!)
// ============================================================================

const WANAN_SMALL_IDLE = [
  '.....KKKKKKK....',
  '....KHHHHHHhK...',
  '...KHKHHHHhHhK..',
  '..KHHHKKKKKHHK..',
  '..KHHHSSSSSKHK..',
  '..KHHsSSSSSSK...',
  '..KKKSSKSSKSK...',
  '..KSKSSKSSKSK...',
  '..KsSSSSSSSSK...',
  '...KsSSSssSSK...',
  '....KsSSSSSK....',
  '....KKssssKK....',
  '...KNNNWRWNNK...',
  '..KNNNNwRwNNNK..',
  '..KNKNNNRNNKNK..',
  '..KNKNNNKNNKNK..',
  '..KSKNNNKNNKSK..',
  '...KKKKKNKKKK...',
  '....KNNKKNNK....',
  '....KNK..KNK....',
  '...KHHK..KHHK...',
  '...KKKK..KKKK...',
]

const WANAN_SMALL_WALK1 = [
  '.....KKKKKKK....',
  '....KHHHHHHhK...',
  '...KHKHHHHhHhK..',
  '..KHHHKKKKKHHK..',
  '..KHHHSSSSSKHK..',
  '..KHHsSSSSSSK...',
  '..KKKSSKSSKSK...',
  '..KSKSSKSSKSK...',
  '..KsSSSSSSSSK...',
  '...KsSSSssSSK...',
  '....KsSSSSSK....',
  '....KKssssKK....',
  '...KNNNWRWNNK...',
  '..KNNNNwRwNNNK..',
  '.KSNKNNNRNNKNSK.',
  '.KSSKNNNKNNKSSK.',
  '..KKKNNNKNNNKK..',
  '....KKKKNKKKK...',
  '...KNNK..KNNNK..',
  '..KNNK....KNNK..',
  '.KHHK......KHHK.',
  '.KKKK......KKKK.',
]

const WANAN_SMALL_WALK2 = [
  '................',
  '.....KKKKKKK....',
  '....KHHHHHHhK...',
  '...KHKHHHHhHhK..',
  '..KHHHKKKKKHHK..',
  '..KHHHSSSSSKHK..',
  '..KHHsSSSSSSK...',
  '..KKKSSKSSKSK...',
  '..KSKSSKSSKSK...',
  '..KsSSSSSSSSK...',
  '...KsSSSssSSK...',
  '....KsSSSSSK....',
  '....KKssssKK....',
  '...KNNNWRWNNK...',
  '..KNNNNwRwNNNK..',
  '..KNKNNNRNNKNK..',
  '..KSKNNNKNNKSK..',
  '...KKKKKNKKKK...',
  '....KNNNNNK.....',
  '....KNNKKNK.....',
  '....KHHKHHK.....',
  '....KKKKKKK.....',
]

const WANAN_SMALL_JUMP = [
  '.....KKKKKKK....',
  '....KHHHHHHhKKK.',
  '...KHKHHHHhHKSK.',
  '..KHHHKKKKKHKNK.',
  '..KHHHSSSSSKKNK.',
  '..KHHsSSSSSKNNK.',
  '..KKKSSKSSKSKNK.',
  '..KSKSSKSSKSKNK.',
  '..KsSSSSSSSSKNK.',
  '...KsSSSssSSKNK.',
  '....KsSSSSSKNNK.',
  '....KKssssKKNNK.',
  '...KNNNWRWNNNNK.',
  '..KNNNNwRwNNKK..',
  '.KSNKNNNRNNK....',
  '.KSSKNNNKNNK....',
  '..KKKNNNKNNK....',
  '...KKKKKNKKKK...',
  '..KNNK...KNNNK..',
  '..KHHK....KHHK..',
  '..KKKK....KKKK..',
  '................',
]

const WANAN_SMALL_SKID = [
  '.....KKKKKKK....',
  '....KHHHHHHhK...',
  '...KHKHHHHhHhK..',
  '..KHHHKKKKKHHK..',
  '..KHHHSSSSSKHK..',
  '..KHHsSSSSSSK...',
  '..KKKSSKSSKSK...',
  '..KSKSSKSSKSK...',
  '..KsSSSSSSSSK...',
  '...KsSSSssSSK...',
  '....KsSSSSSK....',
  '....KKssssKK....',
  '...KNNNWRWNNK...',
  '..KNNNNwRwNNNK..',
  '.KSNKNNNRNNKNK..',
  '.KSSKNNNKNNKSK..',
  '..KKKNNNKNNNKK..',
  '...KKKKKNKKKK...',
  '..KNNK..KNNK....',
  '.KHHK....KHHK...',
  '.KKKK....KKKK...',
  '................',
]

const WANAN_SMALL_HURT = [
  '.....KKKKKKK....',
  '....KHHHHHHhK...',
  '...KHKHHHHhHhK..',
  '..KHHHKKKKKHHK..',
  '..KHHHSSSSSKHK..',
  '..KHHsSSSSSSK...',
  '..KKKSSKSSKSK...',
  '..KSKSWKSWKSK...',
  '..KsSSSSSSSSK...',
  '...KsSSKKSSSK...',
  '.KKKKSsSSsSKKKK.',
  'KSSKKKssssKKKSSK',
  '.KKKNNNWRWNNKKK.',
  '...KNNNwRwNNK...',
  '...KNNNNRNNNK...',
  '...KNNNNKNNNK...',
  '...KKKKKNKKKK...',
  '..KNNK....KNNK..',
  '..KHHK....KHHK..',
  '..KKKK....KKKK..',
  '................',
  '................',
]

// ============================================================================
// PIXEL CHIANG WAN-AN (SUPER FORM: 16x28 — Taller Mayor Suit matching reference!)
// ============================================================================

const WANAN_SUPER_IDLE = [
  '.....KKKKKKK....',
  '....KHHHHHHhK...',
  '...KHKHHHHhHhK..',
  '..KHHHKKKKKHHK..',
  '..KHHHSSSSSKHK..',
  '..KHHsSSSSSSK...',
  '..KKKSSKSSKSK...',
  '..KSKSSKSSKSK...',
  '..KsSSSSSSSSK...',
  '...KsSSSssSSK...',
  '....KsSSSSSK....',
  '....KKssssKK....',
  '...KNNNWRWNNK...',
  '..KNNNNwRwNNNK..',
  '..KNCNNNRNGCNK..',
  '..KNKNNNRNNKNK..',
  '..KNKNNNRNNKNK..',
  '..KNKNNNKNNKNK..',
  '..KNKNNNKNNKNK..',
  '..KSKNNNKNNKSK..',
  '..KSKNNNKNNKSK..',
  '...KKKKKNKKKK...',
  '....KNNKKNNK....',
  '....KNNKKNNK....',
  '....KNK..KNK....',
  '...KHHK..KHHK...',
  '...KHHK..KHHK...',
  '...KKKK..KKKK...',
]

const WANAN_SUPER_WALK1 = [
  '.....KKKKKKK....',
  '....KHHHHHHhK...',
  '...KHKHHHHhHhK..',
  '..KHHHKKKKKHHK..',
  '..KHHHSSSSSKHK..',
  '..KHHsSSSSSSK...',
  '..KKKSSKSSKSK...',
  '..KSKSSKSSKSK...',
  '..KsSSSSSSSSK...',
  '...KsSSSssSSK...',
  '....KsSSSSSK....',
  '....KKssssKK....',
  '...KNNNWRWNNK...',
  '..KNNNNwRwNNNK..',
  '.KNCNNNNRNGCNCK.',
  '.KSNKNNNRNNKNSK.',
  '.KSSKNNNRNNKSSK.',
  '..KKKNNNKNNNKK..',
  '...KNNNNKNNNK...',
  '...KNNNNKNNNK...',
  '...KKKKKNKKKK...',
  '...KNNK..KNNNK..',
  '..KNNK....KNNK..',
  '..KNNK....KNNK..',
  '.KHHK......KHHK.',
  '.KHHK......KHHK.',
  '.KKKK......KKKK.',
  '................',
]

const WANAN_SUPER_JUMP = [
  '.....KKKKKKK....',
  '....KHHHHHHhKKK.',
  '...KHKHHHHhHKSK.',
  '..KHHHKKKKKHKNK.',
  '..KHHHSSSSSKKNK.',
  '..KHHsSSSSSKNNK.',
  '..KKKSSKSSKSKNK.',
  '..KSKSSKSSKSKNK.',
  '..KsSSSSSSSSKNK.',
  '...KsSSSssSSKNK.',
  '....KsSSSSSKNNK.',
  '....KKssssKKNNK.',
  '...KNNNWRWNNNNK.',
  '..KNNNNwRwNGKK..',
  '.KNCNNNNRGNK....',
  '.KSNKNNNRNNK....',
  '.KSSKNNNKNNK....',
  '..KKKNNNKNNK....',
  '...KNNNNKNNK....',
  '...KKKKKNKKKK...',
  '..KNNK...KNNNK..',
  '..KNNK....KNNK..',
  '..KHHK....KHHK..',
  '..KHHK....KHHK..',
  '..KKKK....KKKK..',
  '................',
  '................',
  '................',
]

const WANAN_SUPER_SHOOT = [
  '.....KKKKKKK....',
  '....KHHHHHHhK...',
  '...KHKHHHHhHhK..',
  '..KHHHKKKKKHHK..',
  '..KHHHSSSSSKHK..',
  '..KHHsSSSSSSK...',
  '..KKKSSKSSKSK...',
  '..KSKSSKSSKSK...',
  '..KsSSSSSSSSK...',
  '...KsSSSssSSK...',
  '....KsSSSSSK....',
  '....KKssssKK....',
  '...KNNNWRWNNK...',
  '..KNNNNwRwNNNK..',
  '..KNCNNNRNGCKKK.',
  '..KNKNNNRNNNNSSK',
  '..KNKNNNRNNNKKK.',
  '..KNKNNNKNNK....',
  '..KNKNNNKNNK....',
  '..KSKNNNKNNK....',
  '..KSKNNNKNNK....',
  '...KKKKKNKKKK...',
  '....KNNKKNNK....',
  '....KNNKKNNK....',
  '....KNK..KNK....',
  '...KHHK..KHHK...',
  '...KHHK..KHHK...',
  '...KKKK..KKKK...',
]

// ============================================================================
// PIXEL JENSEN HUANG (16x24 — Redrawn faithfully from reference + GPU celebrate!)
// ============================================================================

const JENSEN_IDLE = [
  '................',
  '................',
  '.....KKKKKK.....',
  '....KaaAaaaK....',
  '...KAaAggggaK...',
  '..KaaAgsSSSgAK..',
  '..KgagSSSSSSgK..',
  '..KggsEEESEEgK..',
  '..KKKKWKWKKWK...',
  '..KSgSWKWSKWK...',
  '..KsSSsSSSSSK...',
  '...KsSSsssSSK...',
  '....KsSSSSSK....',
  '....KKKsssKK....',
  '...KjKJKKKJKK...',
  '..KjJJKKKKKJjK..',
  '..KJKJjKKKjKJK..',
  '..KJKJjKKKjKJK..',
  '..KSKJjKKKjKSK..',
  '...KKKKJJJKKK...',
  '....KJJKKJJK....',
  '....KJK..KJK....',
  '...KLjK..KjLK...',
  '...KKKK..KKKK...',
]

const JENSEN_CELEBRATE = [
  '..........KKKKKK',
  '..........KVVVVY',
  '.....KKKKKKVvvVY',
  '....KaaAaaKVVVVY',
  '...KAaAgggKKKKKK',
  '..KaaAgsSSSgKSK.',
  '..KgagSSSSSSKSK.',
  '..KggsEEESEEgJK.',
  '..KKKKWKWKKWKJK.',
  '..KSgSWKWSKWKJK.',
  '..KsSSsSSSSSKjK.',
  '...KsSSsssSSKJK.',
  '....KsSSSSSKJJK.',
  '....KKKsssKKJJK.',
  '...KjKJKKKJKKK..',
  '..KjJJKKKKKJK...',
  '..KJKJjKKKjK....',
  '..KJKJjKKKjK....',
  '..KSKJjKKKjK....',
  '...KKKKJJJKK....',
  '....KJJKKJJK....',
  '....KJK..KJK....',
  '...KLjK..KjLK...',
  '...KKKK..KKKK...',
]

// ============================================================================
// PORTRAITS (20x20) FOR DIALOGUE & TITLE
// ============================================================================

const PORTRAIT_JENSEN = [
  '.....KKKKKKKKKK.....',
  '....KaaaAAaaaaaK....',
  '...KAAaaAAggggaaK...',
  '..KaaaAAgSSSSSSgAK..',
  '..KggaaagSSSSSSggK..',
  '..KggggsEEESSEEggK..',
  '..KKKKKKWKWKKKWWK...',
  '..KSggSSWKWSSKWWK...',
  '..KSggSSWKWSSKWWK...',
  '..KsSSsSSSSSSSSSK...',
  '...KsSSSSSSSSSSSK...',
  '...KsSSSSssssSSSK...',
  '....KsSSSSSSSSSK....',
  '.....KKKsssssKK.....',
  '...KjjKJJKKKKJJK....',
  '..KjjJJJKKKKKKJjjK..',
  '.KJJJKJJjKKKKjKJJJK.',
  '.KJJJKJJjKKKKjKJJJK.',
  '.KJJJKJJjKKKKjKJJJK.',
  '.KKKKKKKKKKKKKKKKKK.',
]

const PORTRAIT_WANAN = [
  '.....KKKKKKKKKKK....',
  '....KHHHHHHHHHHhK...',
  '...KHKHHHHHHHHhHhK..',
  '..KHHHHKKKKKKKKHHK..',
  '..KHHHHSSSSSSSSKHK..',
  '..KHHHsSSSSSSSSSK...',
  '..KKKKSSSSSSSSSSK...',
  '..KSKKSSKKSSKKSSK...',
  '..KSKKSSKKSSKKSSK...',
  '..KsKSSSSSSSSSSSK...',
  '...KsSSSSSSSSSSSK...',
  '...KsSSSSsssSSSSK...',
  '....KsSSSSSSSSSK....',
  '.....KKssssssKK.....',
  '...KNNNNWWWRRWWNNK..',
  '..KNNNNNwwWRRwwNNNK.',
  '.KNNNNNNNNWRRWNNNNNK',
  '.KNNNNNNNNNRRNNNNNNK',
  '.KNNNNNNNNNKNNNNNNNK',
  '.KKKKKKKKKKKKKKKKKKK',
]

// ============================================================================
// TILES (16x16) — Crisp dark borders so every tile stands out on white!
// ============================================================================

const TILE_GROUND = [
  'KKKKKKKKKKKKKKKK',
  'KbbbbbbKbbbbbbbK',
  'KbBBBBBKbBBBBBBK',
  'KbBBBBBKbBBBBBBK',
  'KbBBBBdKbBBBBBdK',
  'KddddddKdddddddK',
  'KKKKKKKKKKKKKKKK',
  'KbbbKbbbbbbKbbbK',
  'KbBBKbBBBBBKbBBK',
  'KbBBKbBBBBBKbBBK',
  'KbBdKbBBBBdKbBdK',
  'KdddKddddddKdddK',
  'KKKKKKKKKKKKKKKK',
  'KbbbbbbKbbbbbbbK',
  'KbBBBBdKbBBBBBdK',
  'KKKKKKKKKKKKKKKK',
]

const TILE_BRICK = [
  'KKKKKKKKKKKKKKKK',
  'KmmmmmmmmmmmmmmK',
  'KBBBBBBKBBBBBBBK',
  'KBBBBBBKBBBBBBBK',
  'KBBBBBdKBBBBBBdK',
  'KKKKKKKKKKKKKKKK',
  'KmmmKmmmmmmKmmmK',
  'KBBBKBBBBBBKBBBK',
  'KBBBKBBBBBBKBBBK',
  'KBBdKBBBBBdKBBdK',
  'KKKKKKKKKKKKKKKK',
  'KmmmmmmKmmmmmmmK',
  'KBBBBBBKBBBBBBBK',
  'KBBBBBdKBBBBBBdK',
  'KddddddKdddddddK',
  'KKKKKKKKKKKKKKKK',
]

const TILE_QUESTION_0 = [
  'KKKKKKKKKKKKKKKK',
  'KqqqqqqqqqqqqqqK',
  'KqKQQQQQQQQQQKqK',
  'KqQQQKKKKKKQQQqK',
  'KqQQKqqqqqqKQQqK',
  'KqQQKqqKKqqKQQqK',
  'KqQQKKKKKqqKQQqK',
  'KqQQQQQQKqqKQQqK',
  'KqQQQQQKqqKQQQqK',
  'KqQQQQQKqqKQQQqK',
  'KqQQQQQQKKQQQQqK',
  'KqQQQQQKqqKQQQqK',
  'KqQQQQQKqqKQQQqK',
  'KqKQQQQQKKQQQKqK',
  'KooooooooooooooK',
  'KKKKKKKKKKKKKKKK',
]

const TILE_QUESTION_1 = [
  'KKKKKKKKKKKKKKKK',
  'KQQQQQQQQQQQQQQK',
  'KQKqqqqqqqqqqKQK',
  'KQqqqKKKKKKqqqQK',
  'KQqqKQQQQQQKqqQK',
  'KQqqKQQKKQQKqqQK',
  'KQqqKKKKKQQKqqQK',
  'KQqqqqqqKQQKqqQK',
  'KQqqqqqKQQKqqqQK',
  'KQqqqqqKQQKqqqQK',
  'KQqqqqqqKKqqqqQK',
  'KQqqqqqKQQKqqqQK',
  'KQqqqqqKQQKqqqQK',
  'KQKqqqqqKKqqqKQK',
  'KooooooooooooooK',
  'KKKKKKKKKKKKKKKK',
]

const TILE_USED = [
  'KKKKKKKKKKKKKKKK',
  'KuuuuuuuuuuuuuuK',
  'KuKUUUUUUUUUUKuK',
  'KuUUUUUUUUUUUUuK',
  'KuUUUUUUUUUUUUuK',
  'KuUUUUUUUUUUUUuK',
  'KuUUUUUUUUUUUUuK',
  'KuUUUUUUUUUUUUuK',
  'KuUUUUUUUUUUUUuK',
  'KuUUUUUUUUUUUUuK',
  'KuUUUUUUUUUUUUuK',
  'KuUUUUUUUUUUUUuK',
  'KuUUUUUUUUUUUUuK',
  'KuKUUUUUUUUUUKuK',
  'KxxxxxxxxxxxxxxK',
  'KKKKKKKKKKKKKKKK',
]

const TILE_HARD = [
  'KKKKKKKKKKKKKKKK',
  'KhhhhhhhhhhhhhsK',
  'KhHHHHHHHHHHHssK',
  'KhHhhhhhhhhHHssK',
  'KhHhHHHHHHsHHssK',
  'KhHhHHHHHHsHHssK',
  'KhHhHHHHHHsHHssK',
  'KhHhHHHHHHsHHssK',
  'KhHhHHHHHHsHHssK',
  'KhHhHHHHHHsHHssK',
  'KhHhHHHHHHsHHssK',
  'KhHssssssssHHssK',
  'KhHHHHHHHHHHHssK',
  'KhsssssssssssssK',
  'KssssssssssssssK',
  'KKKKKKKKKKKKKKKK',
]

const TILE_PIPE_TL = [
  'KKKKKKKKKKKKKKKK',
  'KggggggggggggggG',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KgGGGGgggGGGGGGD',
  'KDDDDDDDDDDDDDDD',
  'KKKKKKKKKKKKKKKK',
  '..KGGGGggGGGGGGD',
]

const TILE_PIPE_TR = [
  'KKKKKKKKKKKKKKKK',
  'GGGGGGGGGGGGGGDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'GGGGGGGGGDDDDDDK',
  'DDDDDDDDDDDDDDDK',
  'KKKKKKKKKKKKKKKK',
  'GGGGGGGDDDDDDK..',
]

const TILE_PIPE_BL = [
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
  '..KGGGGggGGGGGGD',
]

const TILE_PIPE_BR = [
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
  'GGGGGGGDDDDDDK..',
]

// ============================================================================
// ENEMIES & ITEMS (16x16)
// ============================================================================

// ============================================================================
// ENEMIES: 小水滴人 (Water-Drop), 綠色青蛙 (Green Frog), 飛行青鳥 (Bluebird)
// ============================================================================

const GOOMBA_WALK1 = [
  '.......KK.......',
  '......KddK......',
  '.....KddDDK.....',
  '....KddDDDDK....',
  '...KddDDDDDDK...',
  '..KddDDDDDDDDK..',
  '..KDDKWKDDKWKDK.',
  '.KDDDKWKDDKWKDDK',
  '.KDDDDDDDDDDDDDK',
  '.KDDDDKKKKKDDDDK',
  '.KbbDDDDDDDDDbbK',
  '..KbbbDDDDDDbbK.',
  '...KKbbbbbbbbKK.',
  '..KbbK....KbbK..',
  '.KbbbK....KbbK..',
  '.KKKK......KK...',
]

const GOOMBA_WALK2 = [
  '.......KK.......',
  '......KddK......',
  '.....KddDDK.....',
  '....KddDDDDK....',
  '...KddDDDDDDK...',
  '..KddDDDDDDDDK..',
  '..KDDKWKDDKWKDK.',
  '.KDDDKWKDDKWKDDK',
  '.KDDDDDDDDDDDDDK',
  '.KDDDDKKKKKDDDDK',
  '.KbbDDDDDDDDDbbK',
  '..KbbbDDDDDDbbK.',
  '...KKbbbbbbbbKK.',
  '....KbbKKbbK....',
  '....KbbKKbbbK...',
  '.....KK..KKKK...',
]

const GOOMBA_SQUISH = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '...KKKKKKKKKK...',
  '.KKddDDDDDDddKK.',
  'KddDKWKDDKWKDDDK',
  'KDDDDDDDDDDDDDDK',
  'KbbbDDKKKKDDbbbK',
  '.KKKKKKKKKKKKKK.',
  '................',
]

// 綠色青蛙 (Green Frog — Facing RIGHT, flipped automatically for LEFT)
const KOOPA_WALK1 = [
  '...KKKK..KKKK...',
  '...KWWK..KWWK...',
  '..KGGWKGGGWKGK..',
  '..KGGggggggggK..',
  '.KGGGGggggggggK.',
  '.KGGGGGGGGGGGGK.',
  '.KGGGGGGGGKKKKK.',
  '.KGGGGGLLLLLLK..',
  '.KffGGGLLLLLLK..',
  '..KffGGLLLLLK...',
  '..KfffGGGGGGK...',
  '.KGGKKKKKKGGGK..',
  'KGGK......KGGGK.',
  'KffK.......KffK.',
  'KKKK.......KKKK.',
  '................',
]

const KOOPA_WALK2 = [
  '................',
  '...KKKK..KKKK...',
  '...KWWK..KWWK...',
  '..KGGWKGGGWKGK..',
  '..KGGggggggggK..',
  '.KGGGGggggggggK.',
  '.KGGGGGGGGGGGGK.',
  '.KGGGGGGGGKKKKK.',
  '.KGGGGGLLLLLLK..',
  '.KffGGGLLLLLLK..',
  '..KffGGLLLLLK...',
  '..KfffGGGGGGK...',
  '...KGGKKKKGGK...',
  '...KffK..KffK...',
  '..KGGGKKKKGGGK..',
  '..KKKKKKKKKKKK..',
]

// Stomped Green Frog curled into a kickable green frog ball!
const KOOPA_SHELL = [
  '................',
  '................',
  '................',
  '................',
  '....KKKKKKKK....',
  '..KKGGggggGGKK..',
  '.KGGGgGGGGGGfGK.',
  '.KGGKWKGGKWKGGK.',
  'KGGGGGGGGGGGGGGK',
  'KGGffGGGGGGffGGK',
  'KffGGLLLLLLGGffK',
  '.KfffLLLLLLfffK.',
  '..KKKKKKKKKKKK..',
  '................',
  '................',
  '................',
]

// 飛行青鳥 (Flying Bluebird — Facing RIGHT, 2-frame flapping wings!)
const BLUEBIRD_FLAP_UP = [
  '.....KKKK.......',
  '....KaaAAK......',
  '...KaaaAAAK.....',
  '....KaaAAAKKK...',
  '.....KAAAAaaAK..',
  '.KK..KAAAAKWKKK.',
  'KzzKKKAAAAKWKBBK',
  'KzzAAAAAAAWWBBBK',
  '.KzzAAAAAAWWKKK.',
  '..KKzAAAAWWK....',
  '....KKAAWWK.....',
  '......KKKK......',
  '................',
  '................',
  '................',
  '................',
]

const BLUEBIRD_FLAP_DOWN = [
  '................',
  '................',
  '................',
  '.........KKKK...',
  '........KAAaaK..',
  '.KK...KKAAKWKKK.',
  'KzzKKKAAAAKWKBBK',
  'KzzAAAAAAAWWBBBK',
  '.KzzKKAAAAWWKKK.',
  '..KKaaAAAAWK....',
  '...KaaaAAKK.....',
  '....KaaAAK......',
  '.....KKKK.......',
  '................',
  '................',
  '................',
]

// 長眼睛牛奶方盒 (Power-Up Square Milk Carton with Eyes — 16x16)
const POWERUP_MUSHROOM = [
  '....KKKKKKKK....',
  '...KnnnnNNNNK...',
  '..KKKKKKKKKKKK..',
  '..KnnNNNNNNccK..',
  '.KKKKKKKKKKKKKK.',
  '.KWWWWWWWWWWccK.',
  '.KWWKKWWKKWWccK.',
  '.KWWnKWWnKWWccK.',
  '.KWWKKWWKKWWccK.',
  '.KWPWWKKWWPWccK.',
  '.KWWWWWWWWWWccK.',
  '.KnnNNNNNNNNccK.',
  '.KNNNWWWWNNNccK.',
  '.KNNNNNNNNNNccK.',
  '.KWWWWWWWWWWccK.',
  '.KKKKKKKKKKKKKK.',
]

// 長眼睛的國民黨徽 (Invincibility Starman — Blue Sky, 12-Ray White Sun with Cute Eyes, 16x16)
const POWERUP_STAR_FRAMES = [
  [
    '.....KKKKKK.....',
    '...KKUUUUUUKK...',
    '..KUUUUWWUUUUK..',
    '.KUUWUUWWUUWUUK.',
    '.KUUWWUUUUWWUUK.',
    'KUWUUUWWWWUUUWUK',
    'KUWWUWKWWKWUWWUK',
    'KWWUUWKWWKWUUWWK',
    'KWWUUWKWWKWUUWWK',
    'KUWWUWWWWWWUWWUK',
    'KUWUUUWWWWUUUWUK',
    '.KUUWWUUUUWWUUK.',
    '.KUUWUUWWUUWUUK.',
    '..KUUUUWWUUUUK..',
    '...KKUUUUUUKK...',
    '.....KKKKKK.....',
  ],
  [
    '.....KKKKKK.....',
    '...KKuuuuuuKK...',
    '..KuuuuWWuuuuK..',
    '.KuuWuuWWuuWuuK.',
    '.KuuWWuuuuWWuuK.',
    'KuWuuuWWWWuuuWuK',
    'KuWWuWKWWKWuWWuK',
    'KWWuuWKWWKWuuWWK',
    'KWWuuWKWWKWuuWWK',
    'KuWWuWWWWWWuWWuK',
    'KuWuuuWWWWuuuWuK',
    '.KuuWWuuuuWWuuK.',
    '.KuuWuuWWuuWuuK.',
    '..KuuuuWWuuuuK..',
    '...KKuuuuuuKK...',
    '.....KKKKKK.....',
  ],
]

// 小草 (Fire Flower Replacement — Swaying Vibrant Green Grass Sprout with Cute Eyes, 16x16)
const POWERUP_FLOWER_FRAMES = [
  [
    '.......KK.......',
    '......KggK......',
    '.....KgGGK......',
    '..KK.KgGGK..KK..',
    '.KggKKgGGK.KggK.',
    '.KGGgKgGGKKGGgK.',
    '..KGGKgGGKGGGK..',
    '..KGGKgGGKGGK...',
    '...KGKgGGKGGK...',
    '...KGGGGGGGGK...',
    '..KGGKWGGKWGGK..',
    '..KGGKWGGKWGGK..',
    '..KffGGGGGGffK..',
    '...KffGGGGffK...',
    '....KffffffK....',
    '....KKKKKKKK....',
  ],
  [
    '.......KK.......',
    '......KggK......',
    '......KGGgK.....',
    '..KK..KGGgK.KK..',
    '.KggK.KGGgKKggK.',
    '.KgGGKKGGgKgGGK.',
    '..KGGGKGGgKGGK..',
    '...KGGKGGgKGGK..',
    '...KGGKGGgKGK...',
    '...KGGGGGGGGK...',
    '..KGGKWGGKWGGK..',
    '..KGGKWGGKWGGK..',
    '..KffGGGGGGffK..',
    '...KffGGGGffK...',
    '....KffffffK....',
    '....KKKKKKKK....',
  ],
]

// 藍莓子彈 (Blueberry Projectile — Bouncing 8x8 Indigo Berry with Crown Calyx)
const BLUEBERRY_FRAMES = [
  [
    '..KttK..',
    '.KKIIKK.',
    'KiiIIIIK',
    'KiIIIIIK',
    'KIIIIIvK',
    'KIIIIvvK',
    '.KvvvvK.',
    '..KKKK..',
  ],
  [
    '..KttK..',
    '.KKIIKK.',
    'KIIIIiiK',
    'KIIIIIiK',
    'KvIIIIIK',
    'KvvIIIIK',
    '.KvvvvK.',
    '..KKKK..',
  ],
]

const COIN_FRAMES = [
  [
    '.....KKKKKK.....',
    '...KKMMmmMMKK...',
    '..KMMmmMMoMMMK..',
    '..KMmMKMMKoMMK..',
    '.KMMmMKMMKoMMMK.',
    '.KMMmMKMMKoMMMK.',
    '.KMMmMKMMKoMMMK.',
    '.KMMmMKMMKoMMMK.',
    '.KMMmMKMMKoMMMK.',
    '.KMMmMKMMKoMMMK.',
    '..KMmMKMMKoMMK..',
    '..KMMMoMMoMMMK..',
    '...KKMMooMMKK...',
    '.....KKKKKK.....',
  ],
  [
    '......KKKK......',
    '.....KMMmmK.....',
    '....KMMmMoMK....',
    '....KMmMKKMK....',
    '....KMmMKKMK....',
    '....KMmMKKMK....',
    '....KMmMKKMK....',
    '....KMmMKKMK....',
    '....KMmMKKMK....',
    '....KMmMKKMK....',
    '....KMmMoMMK....',
    '.....KMMooK.....',
    '......KKKK......',
    '................',
  ],
  [
    '.......KK.......',
    '......KmMK......',
    '......KmMK......',
    '......KmMK......',
    '......KmMK......',
    '......KmMK......',
    '......KmMK......',
    '......KmMK......',
    '......KmMK......',
    '......KmMK......',
    '......KMoK......',
    '......KMoK......',
    '.......KK.......',
    '................',
  ],
]

export interface SpriteBank {
  wananSmall: {
    idleR: HTMLCanvasElement
    idleL: HTMLCanvasElement
    walk1R: HTMLCanvasElement
    walk1L: HTMLCanvasElement
    walk2R: HTMLCanvasElement
    walk2L: HTMLCanvasElement
    jumpR: HTMLCanvasElement
    jumpL: HTMLCanvasElement
    skidR: HTMLCanvasElement
    skidL: HTMLCanvasElement
    hurt: HTMLCanvasElement
  }
  wananSuper: {
    idleR: HTMLCanvasElement
    idleL: HTMLCanvasElement
    walk1R: HTMLCanvasElement
    walk1L: HTMLCanvasElement
    jumpR: HTMLCanvasElement
    jumpL: HTMLCanvasElement
  }
  wananFire: {
    idleR: HTMLCanvasElement
    idleL: HTMLCanvasElement
    walk1R: HTMLCanvasElement
    walk1L: HTMLCanvasElement
    jumpR: HTMLCanvasElement
    jumpL: HTMLCanvasElement
    shootR: HTMLCanvasElement
    shootL: HTMLCanvasElement
  }
  jensen: {
    idle: HTMLCanvasElement
    celebrate: HTMLCanvasElement
    idleLeft: HTMLCanvasElement
    celebrateLeft: HTMLCanvasElement
  }
  portraits: {
    jensen: HTMLCanvasElement
    wanan: HTMLCanvasElement
  }
  tiles: {
    ground: HTMLCanvasElement
    brick: HTMLCanvasElement
    question0: HTMLCanvasElement
    question1: HTMLCanvasElement
    used: HTMLCanvasElement
    hard: HTMLCanvasElement
    pipeTL: HTMLCanvasElement
    pipeTR: HTMLCanvasElement
    pipeBL: HTMLCanvasElement
    pipeBR: HTMLCanvasElement
  }
  enemies: {
    goomba1: HTMLCanvasElement
    goomba2: HTMLCanvasElement
    goombaSquish: HTMLCanvasElement
    koopa1R: HTMLCanvasElement
    koopa1L: HTMLCanvasElement
    koopa2R: HTMLCanvasElement
    koopa2L: HTMLCanvasElement
    koopaShell: HTMLCanvasElement
    bluebird1R: HTMLCanvasElement
    bluebird1L: HTMLCanvasElement
    bluebird2R: HTMLCanvasElement
    bluebird2L: HTMLCanvasElement
  }
  items: {
    mushroom: HTMLCanvasElement
    flowers: HTMLCanvasElement[]
    stars: HTMLCanvasElement[]
    blueberries: HTMLCanvasElement[]
    coins: HTMLCanvasElement[]
  }
}

let cachedBank: SpriteBank | null = null

export function getSpriteBank(): SpriteBank {
  if (cachedBank) return cachedBank

  const wsIdle = renderMatrix(WANAN_SMALL_IDLE, WANAN_PALETTE)
  const wsWalk1 = renderMatrix(WANAN_SMALL_WALK1, WANAN_PALETTE)
  const wsWalk2 = renderMatrix(WANAN_SMALL_WALK2, WANAN_PALETTE)
  const wsJump = renderMatrix(WANAN_SMALL_JUMP, WANAN_PALETTE)
  const wsSkid = renderMatrix(WANAN_SMALL_SKID, WANAN_PALETTE)
  const wsHurt = renderMatrix(WANAN_SMALL_HURT, WANAN_PALETTE)

  const wbIdle = renderMatrix(WANAN_SUPER_IDLE, WANAN_PALETTE)
  const wbWalk1 = renderMatrix(WANAN_SUPER_WALK1, WANAN_PALETTE)
  const wbJump = renderMatrix(WANAN_SUPER_JUMP, WANAN_PALETTE)

  const wfIdle = renderMatrix(WANAN_SUPER_IDLE, WANAN_FIRE_PALETTE)
  const wfWalk1 = renderMatrix(WANAN_SUPER_WALK1, WANAN_FIRE_PALETTE)
  const wfJump = renderMatrix(WANAN_SUPER_JUMP, WANAN_FIRE_PALETTE)
  const wfShoot = renderMatrix(WANAN_SUPER_SHOOT, WANAN_FIRE_PALETTE)

  const jIdle = renderMatrix(JENSEN_IDLE, JENSEN_PALETTE)
  const jCeleb = renderMatrix(JENSEN_CELEBRATE, JENSEN_PALETTE)

  const koopa1R = renderMatrix(KOOPA_WALK1, ENEMY_PALETTE)
  const koopa2R = renderMatrix(KOOPA_WALK2, ENEMY_PALETTE)
  const bluebird1R = renderMatrix(BLUEBIRD_FLAP_UP, ENEMY_PALETTE)
  const bluebird2R = renderMatrix(BLUEBIRD_FLAP_DOWN, ENEMY_PALETTE)

  cachedBank = {
    wananSmall: {
      idleR: wsIdle,
      idleL: flipCanvasX(wsIdle),
      walk1R: wsWalk1,
      walk1L: flipCanvasX(wsWalk1),
      walk2R: wsWalk2,
      walk2L: flipCanvasX(wsWalk2),
      jumpR: wsJump,
      jumpL: flipCanvasX(wsJump),
      skidR: wsSkid,
      skidL: flipCanvasX(wsSkid),
      hurt: wsHurt,
    },
    wananSuper: {
      idleR: wbIdle,
      idleL: flipCanvasX(wbIdle),
      walk1R: wbWalk1,
      walk1L: flipCanvasX(wbWalk1),
      jumpR: wbJump,
      jumpL: flipCanvasX(wbJump),
    },
    wananFire: {
      idleR: wfIdle,
      idleL: flipCanvasX(wfIdle),
      walk1R: wfWalk1,
      walk1L: flipCanvasX(wfWalk1),
      jumpR: wfJump,
      jumpL: flipCanvasX(wfJump),
      shootR: wfShoot,
      shootL: flipCanvasX(wfShoot),
    },
    jensen: {
      idle: jIdle,
      celebrate: jCeleb,
      idleLeft: flipCanvasX(jIdle),
      celebrateLeft: flipCanvasX(jCeleb),
    },
    portraits: {
      jensen: renderMatrix(PORTRAIT_JENSEN, JENSEN_PALETTE),
      wanan: renderMatrix(PORTRAIT_WANAN, WANAN_PALETTE),
    },
    tiles: {
      ground: renderMatrix(TILE_GROUND, TILE_PALETTE),
      brick: renderMatrix(TILE_BRICK, TILE_PALETTE),
      question0: renderMatrix(TILE_QUESTION_0, TILE_PALETTE),
      question1: renderMatrix(TILE_QUESTION_1, TILE_PALETTE),
      used: renderMatrix(TILE_USED, TILE_PALETTE),
      hard: renderMatrix(TILE_HARD, TILE_PALETTE),
      pipeTL: renderMatrix(TILE_PIPE_TL, TILE_PALETTE),
      pipeTR: renderMatrix(TILE_PIPE_TR, TILE_PALETTE),
      pipeBL: renderMatrix(TILE_PIPE_BL, TILE_PALETTE),
      pipeBR: renderMatrix(TILE_PIPE_BR, TILE_PALETTE),
    },
    enemies: {
      goomba1: renderMatrix(GOOMBA_WALK1, ENEMY_PALETTE),
      goomba2: renderMatrix(GOOMBA_WALK2, ENEMY_PALETTE),
      goombaSquish: renderMatrix(GOOMBA_SQUISH, ENEMY_PALETTE),
      koopa1R,
      koopa1L: flipCanvasX(koopa1R),
      koopa2R,
      koopa2L: flipCanvasX(koopa2R),
      koopaShell: renderMatrix(KOOPA_SHELL, ENEMY_PALETTE),
      bluebird1R,
      bluebird1L: flipCanvasX(bluebird1R),
      bluebird2R,
      bluebird2L: flipCanvasX(bluebird2R),
    },
    items: {
      mushroom: renderMatrix(POWERUP_MUSHROOM, ENEMY_PALETTE),
      flowers: POWERUP_FLOWER_FRAMES.map((m) => renderMatrix(m, ENEMY_PALETTE)),
      stars: POWERUP_STAR_FRAMES.map((m) => renderMatrix(m, ENEMY_PALETTE)),
      blueberries: BLUEBERRY_FRAMES.map((m) => renderMatrix(m, ENEMY_PALETTE)),
      coins: COIN_FRAMES.map((m) => renderMatrix(m, ENEMY_PALETTE)),
    },
  }

  return cachedBank
}

/**
 * Helper to convert a pixel sprite canvas into a crisp data URL (for React dialogue portraits).
 */
export function spriteToDataUrl(canvas: HTMLCanvasElement, scale = 4): string {
  const out = document.createElement('canvas')
  out.width = canvas.width * scale
  out.height = canvas.height * scale
  const ctx = out.getContext('2d')
  if (!ctx) return ''
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(canvas, 0, 0, out.width, out.height)
  return out.toDataURL('image/png')
}
