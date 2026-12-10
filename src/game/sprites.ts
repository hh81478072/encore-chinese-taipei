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
  K: '#141722', // dark crisp outline
  H: '#1E212E', // sleek black hair
  h: '#424A63', // hair gloss highlight (side part)
  S: '#FFD0A8', // warm skin
  s: '#E5A67E', // skin shading
  E: '#11131A', // eye / eyebrow
  W: '#FFFFFF', // white shirt / eye glint
  w: '#D4DFEC', // shirt collar shadow
  N: '#1C3B6E', // navy mayor suit
  n: '#2E5EA8', // suit lapel highlight
  d: '#122649', // dark suit shadow
  R: '#E02838', // signature red tie
  r: '#FF5E6C', // tie highlight
  G: '#F5B82E', // golden lapel pin (super form)
  B: '#181B24', // black dress shoes
  C: '#2980FF', // super form cobalt trim
}

const JENSEN_PALETTE: Palette = {
  K: '#14161F', // crisp dark outline
  A: '#F1F5FA', // iconic silver-white hair bright
  a: '#C9D3E0', // silver hair midtone
  g: '#8F9CAE', // silver hair shadow
  S: '#F7C49A', // warm skin
  s: '#DC9F72', // skin shadow
  F: '#181B24', // glasses dark frame
  L: '#D7F3FF', // glasses lens tint
  W: '#FFFFFF', // glasses sparkle / smile
  J: '#1D202A', // iconic black leather jacket
  j: '#3D4457', // leather sheen highlight
  z: '#B8C4D4', // silver jacket zipper / snap
  T: '#111218', // black crew tee
  P: '#283142', // dark jeans
  p: '#3D4B63', // jeans highlight
  B: '#161820', // black sneakers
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
}

// ============================================================================
// PIXEL CHIANG WAN-AN (SMALL FORM: 16x22 — Facing RIGHT cleanly!)
// ============================================================================

const WANAN_SMALL_IDLE = [
  '....KKKKKKKK....',
  '...KHHHHhhHHK...',
  '..KHHHHHhhHHHK..',
  '..KHHHhhHHHHHK..',
  '..KHHHSSSSSSSK..',
  '..KHHSWESSWESK..',
  '..KSHSSESSSESK..',
  '..KSSSSSSSSSSK..',
  '..KsSSSSKWWKSK..',
  '...KssSSSSSSK...',
  '....KKKWWRWK....',
  '...KNNNWRRWNK...',
  '..KnnNNWRRWNnK..',
  '..KNNNNWWRWNNK..',
  '..KSnNNWRRWSnK..',
  '..KSKNdNNdNKSK..',
  '...KKNNNNNNKK...',
  '....KNNKKNNK....',
  '....KNNKKNNK....',
  '...KdNNKKNNdK...',
  '...KBBBKKBBBK...',
  '...KKKKKKKKKK...',
]

const WANAN_SMALL_WALK1 = [
  '....KKKKKKKK....',
  '...KHHHHhhHHK...',
  '..KHHHHHhhHHHK..',
  '..KHHHhhHHHHHK..',
  '..KHHHSSSSSSSK..',
  '..KHHSWESSWESK..',
  '..KSHSSESSSESK..',
  '..KSSSSSSSSSSK..',
  '..KsSSSSKWWKSK..',
  '...KssSSSSSSK...',
  '....KKKWWRWK....',
  '...KNNNWRRWNK...',
  '..KnnNNWRRWNnK..',
  '.KSNNNNWWRWNNSK.',
  '.KSSKNWRRWNKSSK.',
  '..KKKNdNNdNKKK..',
  '....KNNNNNNK....',
  '...KNNNKKNNNK...',
  '..KNNK....KNNK..',
  '..KBBK.....KBBK.',
  '..KKKK.....KKKK.',
  '................',
]

const WANAN_SMALL_WALK2 = [
  '................',
  '....KKKKKKKK....',
  '...KHHHHhhHHK...',
  '..KHHHHHhhHHHK..',
  '..KHHHhhHHHHHK..',
  '..KHHHSSSSSSSK..',
  '..KHHSWESSWESK..',
  '..KSHSSESSSESK..',
  '..KSSSSSSSSSSK..',
  '..KsSSSSKWWKSK..',
  '...KssSSSSSSK...',
  '....KKKWWRWK....',
  '...KNNNWRRWNK...',
  '..KnnNNWRRWNnK..',
  '..KNNNNWWRWNNK..',
  '..KSnNNWRRWSnK..',
  '...KKNdNNdNKK...',
  '....KNNNNNNK....',
  '....KNNKKNNK....',
  '....KBBKKBBK....',
  '....KKKKKKKK....',
  '................',
]

const WANAN_SMALL_JUMP = [
  '..........KKK...',
  '....KKKKKKSSK...',
  '...KHHHHhhNSK...',
  '..KHHHHHhhNNK...',
  '..KHHHhhHHNNK...',
  '..KHHHSSSSSSK...',
  '..KHHSWESSWESK..',
  '..KSHSSESSSESK..',
  '..KSSSSSSSSSSK..',
  '..KsSSSSKWWKSK..',
  '...KssSSSSSSK...',
  '...KKKWWRWNNK...',
  '..KnnNWRRWNNK...',
  '.KSNNNWWRWNNK...',
  '.KSSKNWRRWNK....',
  '..KKKNdNNdNK....',
  '...KNNNNNNNK....',
  '..KNNK..KNNNK...',
  '..KBBK...KBBK...',
  '..KKKK...KKKK...',
  '................',
  '................',
]

const WANAN_SMALL_SKID = [
  '....KKKKKKKK....',
  '...KHHHHhhHHK...',
  '..KHHHHHhhHHHK..',
  '..KHHHhhHHHHHK..',
  '..KHHHSSSSSSSK..',
  '..KHHSWESSWESK..',
  '..KSHSSESSSESK..',
  '..KSSSSSSSSSSK..',
  '..KsSSSSKWWKSK..',
  '...KssSSSSSSK...',
  '...KKKWWRWKK....',
  '..KNNNWRRWNNK...',
  '.KSnnNWRRWNNnK..',
  '.KSSNNWWRWNNNK..',
  '..KKKNWRRWNSnK..',
  '....KNdNNdNKSK..',
  '...KNNNNNNNKK...',
  '..KNNK..KNNK....',
  '.KBBK....KBBK...',
  '.KKKK....KKKK...',
  '................',
  '................',
]

const WANAN_SMALL_HURT = [
  '....KKKKKKKK....',
  '...KHHhhHHHHK...',
  '..KHHHhhHHHHHK..',
  '..KHHHHHHhhHHK..',
  '..KHSSSSSSSHHK..',
  '..KSWESSSEWSSK..',
  '..KSSKSSSKSSSK..',
  '..KSSSSKKSSSSK..',
  '..KsSSKWWKSSsK..',
  '.KKKssSSSSssKKK.',
  'KSSKKKWWRWKKKSSK',
  '.KKKNNWRRWNNKKK.',
  '...KnNWRRWNnK...',
  '...KNNWWRWNNK...',
  '...KNNdNNdNNK...',
  '...KNNNNNNNNK...',
  '..KNNK....KNNK..',
  '..KBBK....KBBK..',
  '..KKKK....KKKK..',
  '................',
  '................',
  '................',
]

// ============================================================================
// PIXEL CHIANG WAN-AN (SUPER FORM: 16x28 — Facing RIGHT cleanly!)
// ============================================================================

const WANAN_SUPER_IDLE = [
  '....KKKKKKKK....',
  '...KHHHHhhHHK...',
  '..KHHHHHhhHHHK..',
  '..KHHHhhHHHHHK..',
  '..KHHHSSSSSSSK..',
  '..KHHSSSSSSSSK..',
  '..KHHSWESSWESK..',
  '..KSHSSESSSESK..',
  '..KSSSSSSSSSSK..',
  '..KsSSSSKWWKSK..',
  '...KssSSSSSSK...',
  '....KKKWWRWK....',
  '...KNNNWRRWNK...',
  '..KnnNNWRRWGnK..',
  '..KCCNNWRRWGCK..',
  '..KNNNNWWRWNNK..',
  '..KNNNNWRRWNNK..',
  '..KSnNNWRRWSnK..',
  '..KSKNdNNdNKSK..',
  '..KSKNNNNNNKSK..',
  '...KKNNNNNNKK...',
  '....KNNKKNNK....',
  '....KNNKKNNK....',
  '....KNNKKNNK....',
  '...KdNNKKNNdK...',
  '...KBBBKKBBBK...',
  '...KBBBKKBBBK...',
  '...KKKKKKKKKK...',
]

const WANAN_SUPER_WALK1 = [
  '....KKKKKKKK....',
  '...KHHHHhhHHK...',
  '..KHHHHHhhHHHK..',
  '..KHHHhhHHHHHK..',
  '..KHHHSSSSSSSK..',
  '..KHHSSSSSSSSK..',
  '..KHHSWESSWESK..',
  '..KSHSSESSSESK..',
  '..KSSSSSSSSSSK..',
  '..KsSSSSKWWKSK..',
  '...KssSSSSSSK...',
  '....KKKWWRWK....',
  '...KNNNWRRWNK...',
  '..KnnNNWRRWGnK..',
  '.KCCNNNWRRWGCCK.',
  '.KSNNNNWWRWNNSK.',
  '.KSSKNWRRWNKSSK.',
  '..KKKNdNNdNKKK..',
  '....KNNNNNNK....',
  '...KNNNNNNNNK...',
  '...KNNNKKNNNK...',
  '..KNNK....KNNK..',
  '..KNNK....KNNK..',
  '.KdNNK.....KNNdK',
  '.KBBBK.....KBBBK',
  '.KKKKK.....KKKKK',
  '................',
  '................',
]

const WANAN_SUPER_JUMP = [
  '..........KKK...',
  '....KKKKKKSSK...',
  '...KHHHHhhNSK...',
  '..KHHHHHhhNNK...',
  '..KHHHhhHHNNK...',
  '..KHHHSSSSSSK...',
  '..KHHSSSSSSSSK..',
  '..KHHSWESSWESK..',
  '..KSHSSESSSESK..',
  '..KSSSSSSSSSSK..',
  '..KsSSSSKWWKSK..',
  '...KssSSSSSSK...',
  '...KKKWWRWNNK...',
  '..KnnNWRRWNGK...',
  '.KCCNNWWRWNGK...',
  '.KSNNNWRRWNNK...',
  '.KSSKNWRRWNK....',
  '..KKKNdNNdNK....',
  '...KNNNNNNNK....',
  '...KNNNNNNNK....',
  '..KNNK..KNNNK...',
  '..KNNK...KNNK...',
  '..KBBK...KBBK...',
  '..KKKK...KKKK...',
  '................',
  '................',
  '................',
  '................',
]

// ============================================================================
// PIXEL JENSEN HUANG (20x28 — Silver Hair, Glasses, Black Leather Jacket + GPU!)
// ============================================================================

const JENSEN_IDLE = [
  '.....KKKKKKKKKK.....',
  '....KAAaaAAAAaaK....',
  '...KAAAAaaAAAAaaK...',
  '...KAaaAAAAAAaaAK...',
  '...KagSSSSSSSSgaK...',
  '...KagSSSSSSSSgaK...',
  '..KSKFFFFKKFFFFKSK..',
  '..KSKFWLFKKFWLFKSK..',
  '..KSSFFFFSSFFFFSSK..',
  '...KSSSSSSSSSSSSK...',
  '...KsSSKWWWWKSSsK...',
  '....KssSSSSSSssK....',
  '.....KKKTTTTKKK.....',
  '...KKJJJzTTzJJJKK...',
  '..KjjJJJzTTzJJJjjK..',
  '..KJJJJJzTTzJJJJJK..',
  '..KJJJJJzTTzJJJKK...',
  '..KJjJJJzTTzJJKSK...',
  '..KJSKJJzTTzJJSSK...',
  '..KSSKJJJJJJJKKKK...',
  '...KKKPPPPPPPPK.....',
  '.....KPPPppPPPK.....',
  '.....KPPPKKPPPK.....',
  '.....KPPPKKPPPK.....',
  '.....KPPPKKPPPK.....',
  '....KBBBBKKBBBBK....',
  '....KBBBBKKBBBBK....',
  '....KKKKKKKKKKKK....',
]

const JENSEN_CELEBRATE = [
  '.............KKKKKK.',
  '.............KVVVVKY',
  '.....KKKKKKKKKVvvVKY',
  '....KAAaaAAAAKVvvVKY',
  '...KAAAAaaAAAKVVVVKY',
  '...KAaaAAAAAAKKKKKK.',
  '...KagSSSSSSSSgaKSK.',
  '...KagSSSSSSSSgaSSK.',
  '..KSKFFFFKKFFFFKJSK.',
  '..KSKFWLFKKFWLFKJJK.',
  '..KSSFFFFSSFFFFSJJK.',
  '...KSSSSSSSSSSSSJJK.',
  '...KsSSKWWWWKSSsJJK.',
  '....KssSSSSSSssKjjK.',
  '....KKKKTTTTKKKJJK..',
  '..KKjjJJzTTzJJJJJK..',
  '.KSSKJJJzTTzJJJJJK..',
  '.KSKKJJJzTTzJJJKK...',
  '..KK.KJJzTTzJJJK....',
  '.....KJJJJJJJJJK....',
  '.....KPPPPPPPPPK....',
  '.....KPPPppPPPK.....',
  '.....KPPPKKPPPK.....',
  '.....KPPPKKPPPK.....',
  '.....KPPPKKPPPK.....',
  '....KBBBBKKBBBBK....',
  '....KBBBBKKBBBBK....',
  '....KKKKKKKKKKKK....',
]

// ============================================================================
// PORTRAITS (20x20) FOR DIALOGUE & TITLE
// ============================================================================

const PORTRAIT_JENSEN = [
  '....KKKKKKKKKKKK....',
  '...KAAaaAAAAaaAAK...',
  '..KAAAAaaAAAAaaAAK..',
  '..KAaaAAAAAAAAaaAK..',
  '..KagSSSSSSSSSSgaK..',
  '..KagSSSSSSSSSSgaK..',
  '.KSKFFFFFKKFFFFFKSK.',
  '.KSKFWLLFKKFWLLFKSK.',
  '.KSKFFFFFKKFFFFFKSK.',
  '..KSSSSSSSSSSSSSSK..',
  '..KsSSSSSSSSSSSSsK..',
  '..KsSSKWWWWWWKSSsK..',
  '...KssSSWWWWSSssK...',
  '....KssSSSSSSssK....',
  '..KKJJJJzTTzJJJJKK..',
  '.KjjJJJJzTTzJJJJjjK.',
  '.KJJJJJJzTTzJJJJJJK.',
  '.KJJJJJJzTTzJJJJJJK.',
  '.KJJJJJJzTTzJJJJJJK.',
  '.KKKKKKKKKKKKKKKKKK.',
]

const PORTRAIT_WANAN = [
  '....KKKKKKKKKKKK....',
  '...KHHHhhHHHHHHHK...',
  '..KHHHHhhHHHHHHHHK..',
  '..KHHHHHHHHhhHHHHK..',
  '..KHHSSSSSSSSSSHHK..',
  '..KHSSSSSSSSSSSSHK..',
  '..KSSSEESSSSEESSSK..',
  '..KSSSEWSSSSEWSSSK..',
  '..KSSSSSSSSSSSSSSK..',
  '..KSSSSSSSSSSSSSSK..',
  '..KsSSKWWWWWWKSSsK..',
  '...KssSSWWWWSSssK...',
  '....KssSSSSSSssK....',
  '....KKWWWRRWWWKK....',
  '..KKnnNNWRRWNNnnKK..',
  '.KNNNNNWWWRRWWNNNNK.',
  '.KNNNNNNWRRWNNNNNNK.',
  '.KNNNNNNWRRWNNGNNNK.',
  '.KNNNNNNWRRWNNNNNNK.',
  '.KKKKKKKKKKKKKKKKKK.',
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
    stars: HTMLCanvasElement[]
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
      stars: POWERUP_STAR_FRAMES.map((m) => renderMatrix(m, ENEMY_PALETTE)),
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
