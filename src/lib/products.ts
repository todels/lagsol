export type LampId = 'dagg' | 'stam' | 'kupa'

export type Finish =
  | { kind: 'paint'; hex: string }
  | { kind: 'brass' }

export type ColourOption = {
  id: string
  name: string
  /** Swatch colour in the interface */
  swatch: string
  finish: Finish
  price: number
  delivery: string
}

export type Product = {
  id: LampId
  name: string
  type: string
  typePlural: string
  tagline: string
  description: string[]
  colours: ColourOption[]
  specs: { label: string; value: string }[]
  light: { lumen: number; watt: number }
}

const inStock = 'Finns i lager. Skickas inom 2–4 arbetsdagar.'
const madeToOrder = 'Tillverkas på beställning. Skickas inom 2–3 veckor.'

export const KELVIN_MIN = 2200
export const KELVIN_MAX = 4000
export const KELVIN_DEFAULT = 2700

export const products: Product[] = [
  {
    id: 'dagg',
    name: 'Dagg',
    type: 'Bordslampa',
    typePlural: 'bordslampor',
    tagline: 'En låg kupa över en glob av opalglas.',
    description: [
      'Dagg är ritad för fönsterbrädan, sängbordet och skänken. Kupan trycks i ett stycke och skärmar av ljuset uppåt, så att det faller mjukt över bordsytan utan att blända den som sitter bredvid.',
      'Globen blåses i opalglas och sprider ljuset jämnt åt alla håll. Foten är svarvad i massivt stål och väger nog för att lampan ska stå stadigt.',
    ],
    colours: [
      { id: 'kalk', name: 'Kalk', swatch: '#e4e2d9', finish: { kind: 'paint', hex: '#dedcd2' }, price: 3400, delivery: inStock },
      { id: 'mossa', name: 'Mossa', swatch: '#4a5540', finish: { kind: 'paint', hex: '#414c38' }, price: 3400, delivery: inStock },
      { id: 'massing', name: 'Borstad mässing', swatch: '#b9954f', finish: { kind: 'brass' }, price: 3900, delivery: madeToOrder },
    ],
    specs: [
      { label: 'Mått', value: 'Höjd 38 cm, kupa Ø 28 cm, fot Ø 16 cm' },
      { label: 'Vikt', value: '2,3 kg' },
      { label: 'Material', value: 'Tryckt aluminium eller mässing, munblåst opalglas, fot i svarvat stål' },
      { label: 'Ljuskälla', value: 'Inbyggd LED-modul, 9 W, 800 lm, CRI 95' },
      { label: 'Dimring', value: 'Steglös, med vred på sladden' },
      { label: 'Färgtemperatur', value: '2200–4000 K, ställs in på lampan' },
      { label: 'Sladd', value: 'Textilklädd, 2 m, med stickpropp' },
      { label: 'Kapslingsklass', value: 'IP20, för torra rum' },
    ],
    light: { lumen: 800, watt: 9 },
  },
  {
    id: 'stam',
    name: 'Stam',
    type: 'Golvlampa',
    typePlural: 'golvlampor',
    tagline: 'En rak stam i stål med skärm av oblekt linne.',
    description: [
      'Stam är en läslampa och en rumslampa i samma stativ. Skärmen sys i oblekt linne från Hälsingland och släpper igenom ett varmt sken åt sidorna, medan det mesta av ljuset går nedåt mot boken och uppåt mot taket.',
      'Röret är draget i ett stycke och foten är gjuten för att hålla lampan stadig även på en ojämn trägolv. Stativ, fot och skärmringar lackeras i samma kulör.',
    ],
    colours: [
      { id: 'kalk', name: 'Kalk', swatch: '#e4e2d9', finish: { kind: 'paint', hex: '#dedcd2' }, price: 6900, delivery: inStock },
      { id: 'dimbla', name: 'Dimblå', swatch: '#74879a', finish: { kind: 'paint', hex: '#687d92' }, price: 6900, delivery: inStock },
      { id: 'svart', name: 'Svart', swatch: '#1c1c1d', finish: { kind: 'paint', hex: '#161617' }, price: 7400, delivery: inStock },
    ],
    specs: [
      { label: 'Mått', value: 'Höjd 150 cm, skärm Ø 36 cm, fot Ø 28 cm' },
      { label: 'Vikt', value: '6,8 kg' },
      { label: 'Material', value: 'Pulverlackerat stål, skärm i oblekt linne, glob i opalglas' },
      { label: 'Ljuskälla', value: 'Inbyggd LED-modul, 14 W, 1 350 lm, CRI 95' },
      { label: 'Dimring', value: 'Steglös, med fotdimmer på sladden' },
      { label: 'Färgtemperatur', value: '2200–4000 K, ställs in på lampan' },
      { label: 'Sladd', value: 'Textilklädd, 2,5 m, med stickpropp' },
      { label: 'Kapslingsklass', value: 'IP20, för torra rum' },
    ],
    light: { lumen: 1350, watt: 14 },
  },
  {
    id: 'kupa',
    name: 'Kupa',
    type: 'Pendel',
    typePlural: 'pendlar',
    tagline: 'En djup, tryckt skärm som samlar ljuset över bordet.',
    description: [
      'Kupa hänger lågt över ett matbord eller en köksbänk. Den djupa formen döljer ljuskällan från sidan och ger ett tydligt, samlat ljus på bordsskivan, med ett svagt sken mot taket genom den öppna toppen.',
      'Insidan lackeras matt vit för att ge så mycket ljus som möjligt. Takkoppen och sladden följer med, och höjden ställs in med ett lås i koppen.',
    ],
    colours: [
      { id: 'kalk', name: 'Kalk', swatch: '#e4e2d9', finish: { kind: 'paint', hex: '#dedcd2' }, price: 2900, delivery: inStock },
      { id: 'oxblod', name: 'Oxblod', swatch: '#6b2b2a', finish: { kind: 'paint', hex: '#5e2423' }, price: 2900, delivery: inStock },
      { id: 'massing', name: 'Borstad mässing', swatch: '#b9954f', finish: { kind: 'brass' }, price: 3600, delivery: madeToOrder },
    ],
    specs: [
      { label: 'Mått', value: 'Höjd 26 cm, Ø 32 cm, sladd upp till 180 cm' },
      { label: 'Vikt', value: '1,6 kg' },
      { label: 'Material', value: 'Tryckt aluminium eller mässing, glob i opalglas' },
      { label: 'Ljuskälla', value: 'Inbyggd LED-modul, 11 W, 1 050 lm, CRI 95' },
      { label: 'Dimring', value: 'Steglös, med vanlig väggdimmer för LED' },
      { label: 'Färgtemperatur', value: '2200–4000 K, ställs in på lampan' },
      { label: 'Montering', value: 'Takkopp Ø 10 cm, sockerbit eller DCL-kontakt' },
      { label: 'Kapslingsklass', value: 'IP20, för torra rum' },
    ],
    light: { lumen: 1050, watt: 11 },
  },
]

export const productById = (id: string | undefined) => products.find((p) => p.id === id)

export const colourOf = (product: Product, colourId: string) =>
  product.colours.find((c) => c.id === colourId) ?? product.colours[0]

export const lowestPrice = (product: Product) => Math.min(...product.colours.map((c) => c.price))

const nf = new Intl.NumberFormat('sv-SE')
export const kr = (amount: number) => `${nf.format(amount).replace(/ /g, ' ')} kr`
