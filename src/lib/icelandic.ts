/** Icelandic display labels; stored identifiers stay unchanged. */
const CATEGORIES: Record<string, string> = {
  BUILD: 'Byggingar', COMBAT: 'Bardagar', SURVIVAL: 'Lífsbarátta',
  QOL: 'Þægindi', STRUCTURE: 'Mannvirki', SOCIAL: 'Samspil',
  LOOT: 'Fengur', TRADE: 'Viðskipti', CRAFT: 'Smíðar', WORLD: 'Heimurinn',
};
export const categoryLabel = (value: string): string => CATEGORIES[value] ?? value;
const MAP_LABELS: Record<string, string> = {
  pin: 'Staður', zone: 'Svæði', land: 'Landspilda', lake: 'Vatn', mountain: 'Fjall',
  river: 'Á', road: 'Vegur', border: 'Mörk', surface: 'Á yfirborði',
  underground: 'Neðanjarðar', island: 'Eyja', aerial: 'Úr lofti',
  blue: 'Blár', orange: 'Appelsínugulur', green: 'Grænn', purple: 'Fjólublár',
};
export const mapLabel = (value: string): string => MAP_LABELS[value] ?? value;

const LEGACY_CONTENT: Record<string, string> = {
  "BALLOON PARADISE": "Blöðruparadís",
  "CITY HALL": "Ráðhúsið",
  "FAR AWAY LANDS": "Fjarlæg lönd",
  "FARAWAY LANDS": "Fjarlæg lönd",
  "GOÐI CASTLE": "Kastali Goða",
  "J CLUB": "J-klúbburinn",
  "JOÐ VILLE": "Joðbær",
  "MUSHROOM ISLAND": "Sveppaeyja",
  "NEW BASE": "Nýja byggðin",
  "NEW BASE AT NIGHT": "Nýja byggðin að nóttu",
  "NEW BASE · COASTAL": "Nýja byggðin · við ströndina",
  "NEW BASE · FROM ABOVE": "Nýja byggðin · úr lofti",
  "NEW BASE · MAIN STREET": "Nýja byggðin · aðalgatan",
  "NEW BASE · NIGHT": "Nýja byggðin · að nóttu",
  "NEW BASE, COASTAL": "Nýja byggðin, við ströndina",
  "NEW BASE, FROM ABOVE": "Nýja byggðin, úr lofti",
  "NEW BASE, MAIN STREET": "Nýja byggðin, aðalgatan",
  "NEW TOWN": "Nýibær",
  "OLD BASE": "Gamla byggðin",
  "OLD BASE · SPAWN": "Gamla byggðin · upphafsstaður",
  "OLD BASE, SPAWN": "Gamla byggðin, upphafsstaður",
  "PINK ESTATE": "Bleika setrið",
  "POTIONS TOWER": "Seyðaturninn",
  "RIVER": "Á",
  "SECRET UNDERGROUND CLUB": "Leynilegur klúbbur neðanjarðar",
  "SHROOMY HEAVEN": "Sveppaparadís",
  "THE VILLAGE": "Þorpið",
  "TOWN HALL": "Ráðhúsið",
  "VENICE": "Feneyjar",
  "A GRAVE MARKS YOUR DEATH; YOUR LOOT STAYS SAFE": "Gröf birtist þar sem þú deyrð og dótið þitt helst öruggt",
  "COLOR-CODED TEAM NAMETAGS VISIBLE ABOVE PLAYERS": "Sýnir lituð liðsnöfn fyrir ofan leikmenn",
  "COMPLETELY REDESIGNED MINESHAFT STRUCTURES TO EXPLORE": "Alveg endurhannaðar námur til að kanna",
  "CREATE CUSTOM PIXEL-ART PAINTINGS IN-GAME": "Búðu til þín eigin myndpunktamálverk í leiknum",
  "FLOATING HOLOGRAPHIC TEXT DISPLAYED!": "Sýnir svífandi textamerki",
  "JAPANESE-INSPIRED STRUCTURES SCATTERED ACROSS THE WORLD": "Mannvirki innblásin af Japan á víð og dreif um heiminn",
  "MAKES MOBS HUGE!": "Gerir verurnar RISASTÓRAR!",
  "MORE VANILLA PAINTINGS": "Fleiri málverk í stíl við upprunalega leikinn",
  "NEW ITEMS, RECIPES AND MECHANICS THAT FEEL VANILLA": "Nýir hlutir, uppskriftir og eiginleikar í anda upprunalega leiksins",
  "OVERHAULED DUNGEONS AND TAVERN STRUCTURES IN WORLDGEN": "Ný og endurbætt dýflissu- og kráarmannvirki í heiminum",
  "PLACE WAYSTONES TO FAST-TRAVEL ACROSS THE WORLD": "Settu niður ferðasteina til að ferðast hratt um heiminn",
  "PLANT BANNERS AS FLAGS ANYWHERE IN THE WORLD": "Settu fána niður hvar sem er í heiminum",
  "SEE OTHER PLAYERS' HEALTH IN TAB LIST": "Sjáðu heilsu annarra leikmanna í listanum sem opnast með Tab",
  "SPEEDY GHASTS!": "Elddraugar á fullri ferð!",
  "ANCIENT & MYSTERIOUS": "Fornt og dularfullt",
  "HJÁ VENICE": "Hjá Feneyjum",
  /* packs taken in with their own page's words, some of them cut short on the way */
  "RARE APPEARANCES, UNSETTLING MOMENTS, AND THE OCCASIONAL HEART DROP WHEN YOU NOTICE HIM.": "Sést sjaldan, starir lengi og lætur hjartað taka kipp þegar þú tekur eftir honum.",
  "COPPER ITEM PIPES ADDS FUNCTIONALITY TO ALL VARIANTS OF COPPER GRATES, TURNING THEM INTO A SIMPLE ITEM TRANSPORT SYSTEM. THE PIPES CAN BE OXIDIZED, WAXED, OR ANY STATE OF COPPER WITHOUT AFFECTING FUNCTIONALITY.": "Koparristar verða að pípum sem flytja hluti á milli kistna. Spanskgræna og vax gera þeim ekkert til.",
  "DISPLAYS WHERE YOU DIED IN THE OVERWORLD, NETHER OR END, DIRECTLY IN CHAT.": "Segir þér í spjallinu hvar þú dóst, í hvaða heimi sem það var.",
  "MOBS HAVE NEW VARIANTS THROUGH CUSTOM HEADS OR THROUGH UNUSED VANILLA MOBS! THIS PACK USES OVER 85 CUSTOM PLAYER HEADS T": "Verurnar fá ný afbrigði: yfir 85 ný höfuð, og verur sem leikurinn á til en notar ekki.",
  "SLEEP NOTIFICATIONS WITH CUSTOMIZABLE TEXT AND COLORS!": "Segir í spjallinu hver er farinn að sofa, í litum sem við veljum.",
  "CHANGE THE AMOUNT OF PLAYERS TO SKIP THE NIGHT - SIMPLE WAY TO CUSTOMIZE SLEEP! [SLEEP WARP, DISPLAYS SLEEPING PLAYERS & MORE]": "Ekki þurfa öll að sofa til að nóttin líði. Sýnir líka hver eru komin í rúmið.",
  "THIS DATAPACK/MOD LETS YOU EASILY CHANGE THE VARIANT OF YOUR PET WOLF.": "Skiptu um feld á úlfinum þínum ef hinn klæðir hann ekki.",
  "A FUN LITTLE DATA PACK THAT TELLS YOU A RANDOM JOKE EVERY MINECRAFT DAY!": "Einn brandari á hverjum degi í leiknum. Misgóðir.",
  "SHOWS THE IN-GAME DATE, TIME, AND WEEKDAY AT THE TOP OF THE SCREEN!": "Sýnir dagsetningu, tíma og vikudag í leiknum efst á skjánum.",
  "GRUNNPAKKINN: ÍSLENSKT DAGSETNINGAR- OG KLUKKUKERFI, KVEÐJUSKILABOÐ MEÐ NÓTNALAGI ÞEGAR SPILARI TENGIST, DÁNARHNIT OG AU": "Grunnpakkinn: íslenskt dagsetningar- og klukkukerfi, kveðjuskilaboð með nótnalagi þegar spilari tengist, dánarhnit og fleira.",
  "BETRI HUNDAR MEÐ EIGIN HUNDARÚMUM: HUNDURINN TENGIST RÚMINU SÍNU, HÆGT ER AÐ KALLA HANN HEIM Í ÞAÐ OG HANN ENDURLÍFGAST": "Betri hundar með eigin hundarúmum: hundurinn tengist rúminu sínu, hægt er að kalla hann heim í það og hann endurlífgast þar.",
  /* our own packs, by the names they go by in the game */
  "JOD ESSENTIALS": "JOÐ Essentials",
  "JOD KRONA": "JOÐ Króna",
  "JOD PETS": "JOÐ Pets",
  "JOD PLOTUR": "JOÐ Plötur",
  "JOD SKIP": "JOÐ Skip",
  "JOD TECH": "JOÐ Tech",
};
export function localizeContent(value: string): string {
  return LEGACY_CONTENT[value.trim().toUpperCase()] ?? value;
}

/** A pack's version as a number to read, without what its maker put round it: "v4.4.0.0" and "1.3.8-datapack". */
export const versionLabel = (v: string): string => v.trim().replace(/^v(?=\d)/i, '').replace(/[-+_ ](?:datapack|data-pack|dp|mod|fabric|forge)$/i, '');

/** Keep library/browser errors in the same language as the surrounding UI. */
export function errorMessage(error: unknown, fallback = 'Óvænt villa kom upp. Reyndu aftur.'): string {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return /[áðéíóúýþæö]/i.test(message) ? message : fallback;
}
