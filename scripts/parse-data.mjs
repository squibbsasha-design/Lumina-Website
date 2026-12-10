/**
 * parse-data.mjs â€” Amber data pipeline (characters).
 *
 * Reads the raw Genshin 6.7 client data (ExcelBinOutput + TextMap) and writes:
 *   src/data/characters.json              - compact list for browsing/search
 *   src/data/character-detail/<id>.json   - full detail per character
 *
 * Usage:
 *   AMBER_RESOURCES="C:\...\resources" npm run data
 */
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const RES =
  process.env.AMBER_RESOURCES ??
  join('C:\\Users\\Angel\\Downloads', 'genshin private server', 'LunaGC-6.7.0', 'resources')
const EXCEL = join(RES, 'ExcelBinOutput')
const OUT_DIR = join(ROOT, 'src', 'data')
const OUT_PUBLIC = join(ROOT, 'public', 'data')

const RARITY = { QUALITY_ORANGE: 5, QUALITY_PURPLE: 4, QUALITY_BLUE: 3, QUALITY_GREEN: 2, QUALITY_GREY: 1 }
const WEAPON_PRETTY = {
  WEAPON_SWORD_ONE_HAND: 'Sword',
  WEAPON_CLAYMORE: 'Claymore',
  WEAPON_POLE: 'Polearm',
  WEAPON_CATALYST: 'Catalyst',
  WEAPON_BOW: 'Bow',
}
const ELEMENT_PRETTY = {
  Fire: 'Pyro',
  Water: 'Hydro',
  Wind: 'Anemo',
  Electric: 'Electro',
  Grass: 'Dendro',
  Ice: 'Cryo',
  Rock: 'GEO'.toUpperCase() === 'GEO' ? 'Geo' : 'Geo',
  None: 'None',
}
const PROP_PRETTY = {
  FIGHT_PROP_BASE_HP: 'HP',
  FIGHT_PROP_BASE_ATTACK: 'ATK',
  FIGHT_PROP_BASE_DEFENSE: 'DEF',
  FIGHT_PROP_CRITICAL: 'CRIT Rate',
  FIGHT_PROP_CRITICAL_HURT: 'CRIT DMG',
  FIGHT_PROP_CHARGE_EFFICIENCY: 'Energy Recharge',
  FIGHT_PROP_ELEMENT_MASTERY: 'Elemental Mastery',
  FIGHT_PROP_PHYSICAL_ADD_HURT: 'Physical DMG',
  FIGHT_PROP_FIRE_ADD_HURT: 'Pyro DMG',
  FIGHT_PROP_WATER_ADD_HURT: 'Hydro DMG',
  FIGHT_PROP_WIND_ADD_HURT: 'Anemo DMG',
  FIGHT_PROP_ELECTRIC_ADD_HURT: 'Electro DMG',
  FIGHT_PROP_GRASS_ADD_HURT: 'Dendro DMG',
  FIGHT_PROP_ICE_ADD_HURT: 'Cryo DMG',
  FIGHT_PROP_ROCK_ADD_HURT: 'Geo DMG',
  FIGHT_PROP_ATTACK_PERCENT: 'ATK',
  FIGHT_PROP_HP_PERCENT: 'HP',
  FIGHT_PROP_DEFENSE_PERCENT: 'DEF',
}

async function readJson(file) {
  return JSON.parse(await readFile(join(EXCEL, file), 'utf-8'))
}
const textMap = JSON.parse(await readFile(join(RES, 'TextMap', 'TextMapEN.json'), 'utf-8'))
const t = (hash) => (textMap[String(hash)] ?? '').replace(/<[^>]*>/g, '')

const [avatars, depots, skills, talents, proud, promote, curves] = await Promise.all([
  readJson('AvatarExcelConfigData.json'),
  readJson('AvatarSkillDepotExcelConfigData.json'),
  readJson('AvatarSkillExcelConfigData.json'),
  readJson('AvatarTalentExcelConfigData.json'),
  readJson('ProudSkillExcelConfigData.json'),
  readJson('AvatarPromoteExcelConfigData.json'),
  readJson('AvatarCurveExcelConfigData.json'),
])

const [weaponsRaw, weaponPromoteRaw, weaponCurveRaw, weaponAffixRaw] = await Promise.all([
  readJson('WeaponExcelConfigData.json'),
  readJson('WeaponPromoteExcelConfigData.json'),
  readJson('WeaponCurveExcelConfigData.json'),
  readJson('EquipAffixExcelConfigData.json'),
])

const [reliquarySetsRaw, reliquaryPiecesRaw, materialsRaw, fetterRaw, fettersVoiceRaw, cookBonusRaw, cookRecipeRaw, monsterExcelRaw, monsterDescribeRaw, monsterSpecialNameRaw] =
  await Promise.all([
    readJson('ReliquarySetExcelConfigData.json'),
    readJson('ReliquaryExcelConfigData.json'),
    readJson('MaterialExcelConfigData.json'),
    readJson('FetterInfoExcelConfigData.json'),
    readJson('FettersExcelConfigData.json'),
    readJson('CookBonusExcelConfigData.json'),
    readJson('CookRecipeExcelConfigData.json'),
    readJson('MonsterExcelConfigData.json'),
    readJson('MonsterDescribeExcelConfigData.json'),
    readJson('MonsterSpecialNameExcelConfigData.json'),
  ])

const depotById = new Map(depots.map((d) => [d.id, d]))
const skillById = new Map(skills.map((s) => [s.id, s]))
const talentById = new Map(talents.map((x) => [x.talentId, x]))
const proudByGroup = new Map()
for (const p of proud) {
  const list = proudByGroup.get(p.proudSkillGroupId) ?? []
  list.push(p)
  proudByGroup.set(p.proudSkillGroupId, list)
}
const promoteById = new Map()
for (const p of promote) {
  const list = promoteById.get(p.avatarPromoteId) ?? []
  list.push(p)
  promoteById.set(p.avatarPromoteId, list)
}
const curveByLevel = new Map(curves.map((c) => [c.level, c]))
const weaponCurveByLevel = new Map(weaponCurveRaw.map((c) => [c.level, c]))
const weaponPromoteById = new Map()
for (const p of weaponPromoteRaw) {
  const list = weaponPromoteById.get(p.weaponPromoteId) ?? []
  list.push(p)
  weaponPromoteById.set(p.weaponPromoteId, list)
}
const weaponAffixById = new Map()
for (const a of weaponAffixRaw) {
  const list = weaponAffixById.get(a.id) ?? []
  list.push(a)
  weaponAffixById.set(a.id, list)
}
const materialById = new Map(materialsRaw.map((m) => [m.id, m]))
const mat = (id) => {
  const m = materialById.get(id)
  return m
    ? { id, name: t(m.nameTextMapHash), icon: m.icon ?? '', rarity: Math.min(5, m.rankLevel ?? 0) }
    : { id, name: String(id), icon: '', rarity: 0 }
}
const TRAVELER_NAMES = { 10000005: 'Aether', 10000007: 'Lumine' }
// Test/trial avatar IDs that are not real playable characters.
const EXCLUDED_AVATAR_IDS = new Set([
  10000001, // Kate (unreleased/test)
  10000117, // Manekin (dummy model)
  10000118, // Manekina (dummy model)
  10000902, // "Hutao" duplicate of Hu Tao (10000046)
  10000998, // Player Boy (test form)
  10000999, // Player Girl (test form)
])
function deriveName(icon) {
  let s = (icon ?? '').replace(/^UI_AvatarIcon_Side_/, '').replace(/^UI_AvatarIcon_/, '')
  s = s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').trim()
  return s || 'Traveler'
}

const cookRecipeById = new Map(cookRecipeRaw.map((r) => [r.id, r]))

// Curated names/descriptions for unreleased dishes whose text isn't in any textmap.
const DISH_OVERRIDES = {
  3602: {
    name: 'Whisper in the Woods',
    effect:
      'Restores 34% of Max HP to the selected character and regenerates 980 HP every 5s for 30s.',
    description:
      "Lauma's specialty. Each ingredient blossoms on the tongue, setting your taste buds to dancing — a flavorful freshness unlike any other. It's as if you can hear birds chirping at dawn, and the gentle sound of dewdrops glistening under the morning sun... Could this be a blessing from the Maiden of the Grove?",
  },
  4404: {
    name: 'Gateau Debord: Magnifique',
    effect:
      "Increases all party members' ATK by 384 and CRIT Rate by 14% for 300s. In Co-Op Mode, this effect only applies to your own character(s).",
    description:
      "Escoffier's specialty. Its lavish appearance is even more dazzling than any gateau you've seen before. It has an aura that captivates at first glance and a taste that is impossible not to love, like a soft, warm blanket that envelops every tastebud and suffuses your body with joy... Without a doubt, Escoffier's culinary talents have quietly reached new heights.",
  },
  1601: {
    name: 'Long Night Alight',
    description:
      "Flins's specialty. Delicate fish slices shimmer with a gemstonesque, translucent, orange-red glow. A woody, smoky aroma complements the freshness of the fish like the gentle strains of classical music. The precision in heat control reveals a mastery of the culinary arts — a true representation of Flins's abilities.",
  },
  3019: {
    name: 'Boredom-Busting Bubblegum',
    description:
      "Lohen's specialty. Seeing that you were bored, he handed you a few candies and grandly claimed they'd help pass the time. After only a few chews, he suddenly pulled out a mirror and flashed it in front of you, looking entirely too pleased with himself. Oh no — it was a setup all along! Your tongue was already dyed a bright blue-green... So by \"help pass the time,\" he meant his own?",
  },
}

// A recipe's inputVec/qualityOutputVec can each hold the dish tiers OR the
// ingredients depending on the entry — the dish tiers are always the 108xxx
// food-material ids (Suspicious/Normal/Delicious variants).
function recipeParts(recipe) {
  const entries = []
  for (const v of recipe.inputVec ?? []) if (v && v.id) entries.push(v)
  for (const v of recipe.qualityOutputVec ?? []) if (v && v.id) entries.push(v)
  const tiers = []
  const ings = []
  for (const e of entries) {
    const m = materialById.get(e.id)
    if (!m) continue
    if (e.id >= 108000 && e.id < 110000) tiers.push(m)
    else ings.push({ id: e.id, count: e.count ?? 0 })
  }
  const dish =
    tiers.find((m) => {
      const n = t(m.nameTextMapHash).trim().toLowerCase()
      return n && !n.startsWith('suspicious') && !n.startsWith('delicious')
    }) ??
    tiers[1] ??
    tiers[0] ??
    null
  return { dish, ings }
}

// Curated welcome lines for characters whose voice text isn't in any textmap.
const WELCOME_OVERRIDES = {
  10000119: "Open your eyes. My name is Lauma, and here in the stillness of these woods, the light of the frost moon shines down generously on all. The gaze of the heavens will fall on you wherever you go. Now, close your eyes... you are no longer lost.",
  10000112: "Well met. I am Escoffier, Patissiere Supreme and master of precision gastronomy. As an esteemed guest of the divine, you deserve the finest cuisine Teyvat has to offer. I hope my work is to your satisfaction.\nIf you have an interest in the culinary arts, allow me to introduce you to the wonderful world of haute cuisine. I just hope you're mentally prepared for the undertaking. I don't tolerate a quitter.",
  10000128: "Allow me to introduce myself again, though you're probably bored of hearing it by now. I am Varka, Grand Master of the Knights of Favonius, Mondstadt's Knight of Boreas. I'm here to fulfill the Favonian pledge: I swear by my sword, you shall not fall while I stand.",
  10000123: "It's been a long time. I'm Durin. Everyone used to call me Mini Durin, but as you can see, I'm not really \"mini\" anymore... Do you find my appearance strange? To tell you the truth, it's still a little strange to me... I have so much to learn — I hope you don't mind if I ask you for help.",
  10000120: "Greetings, I am Kyryll Chudomirovich Flins. It is considered good etiquette to give my full name when greeting important guests, but this no doubt leaves you wondering what to call me on a day-to-day basis... Well, in the past, I was customarily addressed as \"Chudomirovich\" by most — but for simplicity's sake, you can just call me Flins. That's my surname.",
  10000129: "Nice to meet you, I'm Lohen, Vice Captain of the 5th Company. If you require assistance from the Knights of Favonius, please direct your request to headquarters. But if you need something from me, I'm all ears.",
}

function findWelcomeLine(avatarId) {
  const ov = WELCOME_OVERRIDES[avatarId]
  if (ov) return { text: ov, voiceId: 0 }
  for (const v of fettersVoiceRaw) {
    if (v.avatarId !== avatarId || v.type !== 1) continue
    if (/^hello$/i.test(t(v.voiceTitleTextMapHash))) {
      const line = t(v.voiceFileTextTextMapHash)
      if (line) return { text: line, voiceId: v.voiceFile ?? 0 }
    }
  }
  return null
}

// Avatar-keyed special dish overrides for characters whose signature dish
// is a variant of a base recipe (kept separate from recipe renames).
const SPECIAL_DISH_OVERRIDES = {
  10000128: {
    name: 'Hearty Indulgence',
    icon: 'UI_ItemIcon_HeartyIndulgence',
    description:
      "Varka's specialty. Generous cuts of smoked chicken thigh and tall glasses of Apple Cider, laid out in a rugged, bold style, say everything you need to know about its owner: whether in battle or at the table, he never holds back.",
    effect: 'Restores 80 Stamina.',
  },
}

function findSpecialDish(avatarId) {
  const bonus = cookBonusRaw.find((b) => b.avatarId === avatarId)
  if (!bonus) return null
  const recipe = cookRecipeById.get(bonus.recipeId)
  if (!recipe) return null
  const { dish } = recipeParts(recipe)
  if (!dish) return null
  const ov = DISH_OVERRIDES[recipe.id] ?? SPECIAL_DISH_OVERRIDES[avatarId]
  const name = t(dish.nameTextMapHash).trim()
  return {
    id: dish.id,
    name: ov?.name || name || 'Unnamed Special Dish',
    icon: ov?.icon || dish.icon || '',
    rarity: Math.min(5, dish.rankLevel ?? 0),
    description: ov?.description || t(dish.descTextMapHash),
    effect: ov?.effect || t(dish.effectDescTextMapHash),
  }
}

function baseStat(avatar, type, level = 1) {
  const curveInfos = avatar.propGrowCurves ?? []
  const entry = curveInfos.find((c) => c.type === type)
  if (!entry) return null
  const curve = curveByLevel.get(level)
  const factor = curve?.curveInfos?.find((c) => c.type === entry.value)?.value ?? 1
  const base =
    type === 'FIGHT_PROP_BASE_HP' ? avatar.hpBase
    : type === 'FIGHT_PROP_BASE_ATTACK' ? avatar.attackBase
    : avatar.defenseBase
  return Math.round(base * factor * 10) / 10
}

function proudCostItems(p) {
  // 6.7 obfuscated field names: costItems is aliased as KPCDDDCMLNB.
  const items = Array.isArray(p.costItems) && p.costItems.length ? p.costItems : p.KPCDDDCMLNB ?? []
  return (Array.isArray(items) ? items : []).filter((c) => c && c.id)
}

function talentInfo(skillId) {
  const skill = skillById.get(skillId)
  if (!skill) return null
  const proudList = (proudByGroup.get(skill.proudSkillGroupId) ?? []).sort((a, b) => a.level - b.level)
  return {
    name: t(skill.nameTextMapHash),
    description: t(skill.descTextMapHash),
    icon: skill.skillIcon ?? '',
    cdTime: skill.cdTime ?? 0,
    costElemVal: skill.costElemVal ?? 0,
    costStamina: skill.costStamina ?? 0,
    proudSkillGroupId: skill.proudSkillGroupId ?? 0,
    levels: proudList.map((p) => ({
      level: p.level,
      params: (p.paramDescList ?? []).map((h) => t(h)),
      values: p.paramList ?? [],
      coinCost: p.coinCost ?? 0,
      costItems: proudCostItems(p).map((c) => ({ ...mat(c.id), count: c.count })),
    })),
    maxMaterials: proudList
      .filter((p) => p.level >= 2 && p.level <= 10)
      .flatMap((p) => proudCostItems(p).map((c) => ({ ...mat(c.id), count: c.count }))),
  }
}

function passives(depot) {
  const result = []
  for (const open of depot.inherentProudSkillOpens ?? []) {
    const gid = open.proudSkillGroupId
    if (!gid) continue
    const p = (proudByGroup.get(gid) ?? [])[0]
    if (!p) continue
    result.push({
      name: t(p.nameTextMapHash),
      description: t(p.descTextMapHash),
      icon: p.icon ?? '',
      unlockPromote: open.needAvatarPromoteLevel ?? 0,
    })
  }
  return result
}

// Curated constellation names and descriptions for unreleased characters.
const CONSTELLATION_OVERRIDES = {
  10000129: [
    {
      name: 'O Breezes, That So Oft Bear Sorrowful Lament',
      description: `Lohen's maximum Will to Win limit is increased to 300% of its original value. Additionally, when other nearby party members deal DMG while Lohen is in Masterstroke mode, they accumulate 500% as much Will to Win for him as they originally would have.

• Will to Win
A special resource accumulated when other nearby party members deal DMG while Lohen is in Masterstroke mode. Up to 100 Will to Win may be accumulated at any one time.
While Masterstroke mode is active, when other nearby party members deal DMG, if that DMG is not less than 1000% of Lohen's Base ATK, he accumulates 20 Will to Win. Otherwise, he accumulates 1 Will to Win.`,
    },
    {
      name: 'In Flight, I Strike Whatever Flies',
      description: `When in Masterstroke mode, after the special Elemental Skill Etched Into Bone and Soul hits an opponent or the Elemental Burst Manifest Judgment is unleashed, Lohen gains "Evilsbane Blade" for 4s: The next time Lohen hits an opponent with a Normal or Charged Attack while in Masterstroke mode, he will follow up with an additional strike that deals AoE Cryo DMG equal to 500% of his ATK, and increase the Elemental Mastery of other nearby party members by 200 for 8s. Evilsbane Blade can be triggered once every 4s.

• Masterstroke
Lohen switches to this mode after he unleashes the Elemental Skill Unforeseen Strike. Masterstroke mode has the following characteristics:
· DMG dealt by Lohen's Normal Attacks, Charged Attacks, and Plunging Attacks are converted to Cryo DMG that cannot be overridden by other infusions.
· When Lohen hits an opponent with a Normal Attack or Charged Attack, he accumulates Joy that can be used to unleash the special Elemental Skill Etched Into Bone and Soul. Lohen can unleash Etched Into Bone and Soul up to 3 times while in Masterstroke mode, after which, he will no longer be able to accumulate Joy.
· When nearby party members deal DMG, they also accumulate Will to Win for Lohen that can be used to increase the DMG dealt by Etched Into Bone and Soul.
· Masterstroke mode ends when Lohen leaves the field. When Masterstroke mode ends, Joy and Will to Win will be reset to zero.

• Etched Into Bone and Soul
A special Elemental Skill that Lohen can use after his Joy reaches the max limit.
After hitting an opponent, consumes all Joy and Will to Win to deal Cryo DMG. This DMG increases based on the amount of Will to Win consumed.
Each character can accumulate Will to Win for Lohen once every 0.1s.`,
    },
    {
      name: 'Only the Spear That Wounds Can Heal',
      description: `Increases the Level of Unforeseen Strike by 3.
Maximum upgrade level is 15.`,
    },
    {
      name: 'Radiant Love, Laughing Death',
      description: `When Lohen unleashes the Elemental Burst Manifest Judgment while in Masterstroke mode, his Will to Win will be maxed out, causing this instance of his Elemental Burst to gain the maximum possible DMG increase.

Additionally, when Lohen switches to Masterstroke mode, the following will occur depending on how much Elemental Energy he has:
· When Elemental Energy is not full: Lohen recovers 15 Elemental Energy.
· When Elemental Energy is full: If, during the next 15s, Lohen unleashes the Elemental Burst Manifest Judgment, he will recover 15 Elemental Energy.

• Masterstroke
Lohen switches to this mode after he unleashes the Elemental Skill Unforeseen Strike. Masterstroke mode has the following characteristics:
· DMG dealt by Lohen's Normal Attacks, Charged Attacks, and Plunging Attacks are converted to Cryo DMG that cannot be overridden by other infusions.
· When Lohen hits an opponent with a Normal Attack or Charged Attack, he accumulates Joy that can be used to unleash the special Elemental Skill Etched Into Bone and Soul. Lohen can unleash Etched Into Bone and Soul up to 3 times while in Masterstroke mode, after which, he will no longer be able to accumulate Joy.
· When nearby party members deal DMG, they also accumulate Will to Win for Lohen that can be used to increase the DMG dealt by Etched Into Bone and Soul.
· Masterstroke mode ends when Lohen leaves the field. When Masterstroke mode ends, Joy and Will to Win will be reset to zero.

• Will to Win
A special resource accumulated when other nearby party members deal DMG while Lohen is in Masterstroke mode. Up to 100 Will to Win may be accumulated at any one time.
While Masterstroke mode is active, when other nearby party members deal DMG, if that DMG is not less than 1000% of Lohen's Base ATK, he accumulates 20 Will to Win. Otherwise, he accumulates 1 Will to Win.
Each character can accumulate Will to Win for Lohen once every 0.1s.`,
    },
    {
      name: 'Never Ask, Nor Trouble You to Know',
      description: `Increases the Level of Manifest Judgment by 3.
Maximum upgrade level is 15.`,
    },
    {
      name: 'To Drown, to Sink, Unconscious — Supreme Joy',
      description: `Using the special Elemental Skill Etched Into Bone and Soul and hitting an opponent with it or, while Masterstroke mode is active, unleashing the Elemental Burst Manifest Judgment, will not consume any Will to Win. Instead, Lohen's Joy will be maxed out, and if he hits an opponent the next time he uses the special Elemental Skill Etched Into Bone and Soul, the duration of this instance of Masterstroke will be extended by 1.25s. This effect can be triggered once every 7s.
Additionally, the CRIT DMG of all the DMG described above is increased by 175%, and the number of times Lohen can unleash Etched Into Bone and Soul during this instance of Masterstroke is increased by 2.

• Etched Into Bone and Soul
A special Elemental Skill that Lohen can use after his Joy reaches the max limit.
After hitting an opponent, consumes all Joy and Will to Win to deal Cryo DMG. This DMG increases based on the amount of Will to Win consumed.

• Masterstroke
Lohen switches to this mode after he unleashes the Elemental Skill Unforeseen Strike. Masterstroke mode has the following characteristics:
· DMG dealt by Lohen's Normal Attacks, Charged Attacks, and Plunging Attacks are converted to Cryo DMG that cannot be overridden by other infusions.
· When Lohen hits an opponent with a Normal Attack or Charged Attack, he accumulates Joy that can be used to unleash the special Elemental Skill Etched Into Bone and Soul. Lohen can unleash Etched Into Bone and Soul up to 3 times while in Masterstroke mode, after which, he will no longer be able to accumulate Joy.
· When nearby party members deal DMG, they also accumulate Will to Win for Lohen that can be used to increase the DMG dealt by Etched Into Bone and Soul.
· Masterstroke mode ends when Lohen leaves the field. When Masterstroke mode ends, Joy and Will to Win will be reset to zero.

• Will to Win
A special resource accumulated when other nearby party members deal DMG while Lohen is in Masterstroke mode. Up to 100 Will to Win may be accumulated at any one time.
While Masterstroke mode is active, when other nearby party members deal DMG, if that DMG is not less than 1000% of Lohen's Base ATK, he accumulates 20 Will to Win. Otherwise, he accumulates 1 Will to Win.
Each character can accumulate Will to Win for Lohen once every 0.1s.

• Joy
When Lohen hits opponents with a Normal Attack or Charged Attack while in Masterstroke mode, he will accumulate 17 Joy. Up to 100 Joy may be accumulated at any one time.
Joy can be accumulated once every 0.1s. Once Joy reaches its max limit, Lohen's Elemental Skill Unforeseen Strike will be replaced with the special Elemental Skill Etched Into Bone and Soul.`,
    },
  ],
}

function constellations(depot, avatarId) {
  const list = (depot.talents ?? []).map((id) => talentById.get(id)).filter(Boolean)
  list.sort((a, b) => (a.prevTalent ?? 0) - (b.prevTalent ?? 0))
  const ov = CONSTELLATION_OVERRIDES[avatarId] ?? []
  return list.map((x, i) => ({
    name: ov[i]?.name || t(x.nameTextMapHash),
    description: ov[i]?.description || t(x.descTextMapHash),
    icon: x.icon ?? '',
  }))
}

function ascension(avatar) {
  const list = promoteById.get(avatar.avatarPromoteId) ?? []
  list.sort((a, b) => (a.promoteLevel ?? 0) - (b.promoteLevel ?? 0))
  return list.map((p) => ({
    level: p.promoteLevel ?? 0,
    unlockMaxLevel: p.unlockMaxLevel ?? 0,
    bonus: (p.addProps ?? [])
      .filter((x) => x && x.value)
      .map((x) => ({ name: PROP_PRETTY[x.propType] ?? x.propType, value: Math.round(x.value * 1000) / 1000 })),
    materials: (p.costItems ?? []).filter((c) => c && c.id).map((c) => ({ ...mat(c.id), count: c.count })),
  }))
}

// Materials needed to fully ascend a character to level 90 (promote levels 1-6).
function ascensionMaterialsTotal(avatar) {
  const list = promoteById.get(avatar.avatarPromoteId) ?? []
  return list
    .filter((p) => (p.promoteLevel ?? 0) >= 1)
    .flatMap((p) => (p.costItems ?? []).filter((c) => c && c.id).map((c) => ({ ...mat(c.id), count: c.count })))
}

function weaponStatAt(prop, level) {
  const curve = weaponCurveByLevel.get(level)
  const factor = curve?.curveInfos?.find((c) => c.type === prop.type)?.value ?? 1
  return Math.round(prop.initValue * factor * 1000) / 1000
}

async function buildWeapons() {
  await mkdir(join(OUT_PUBLIC, 'weapon-detail'), { recursive: true })
  const list = []
  for (const w of weaponsRaw) {
    if (!w || !w.id || !w.nameTextMapHash) continue
    const atk = w.weaponProp?.find((p) => p.propType === 'FIGHT_PROP_BASE_ATTACK')
    const sub = w.weaponProp?.find((p) => p.propType !== 'FIGHT_PROP_BASE_ATTACK')
    const name = t(w.nameTextMapHash)

    const affixGroup = w.skillAffix?.[0]
    const refinements = (affixGroup ? weaponAffixById.get(affixGroup) ?? [] : [])
      .filter((a) => a.level >= 0 && a.level <= 4)
      .sort((a, b) => a.level - b.level)
      .map((a) => ({
        level: a.level + 1,
        name: t(a.nameTextMapHash),
        description: t(a.descTextMapHash),
        values: a.paramList ?? [],
      }))

    const ascension = (weaponPromoteById.get(w.weaponPromoteId) ?? [])
      .sort((a, b) => (a.promoteLevel ?? 0) - (b.promoteLevel ?? 0))
      .map((p) => ({
        level: p.promoteLevel ?? 0,
        unlockMaxLevel: p.unlockMaxLevel ?? 0,
        materials: (p.costItems ?? []).filter((c) => c && c.id).map((c) => ({ ...mat(c.id), count: c.count })),
      }))

    const summary = {
      id: w.id,
      name,
      rarity: w.rankLevel ?? 0,
      weaponType: WEAPON_PRETTY[w.weaponType] ?? w.weaponType ?? '',
      icon: w.icon ?? '',
    }
    list.push(summary)

    const detail = {
      ...summary,
      description: t(w.descTextMapHash),
      baseAtk: {
        level1: atk ? weaponStatAt(atk, 1) : 0,
        level90: atk ? weaponStatAt(atk, 90) : 0,
      },
      subStat: sub
        ? {
            name: PROP_PRETTY[sub.propType] ?? sub.propType,
            level1: weaponStatAt(sub, 1),
            level90: weaponStatAt(sub, 90),
          }
        : null,
      refinement: refinements,
      ascension,
    }
    await writeFile(join(OUT_PUBLIC, 'weapon-detail', `${w.id}.json`), JSON.stringify(detail, null, 2))
  }
  list.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name))
  await writeFile(join(OUT_DIR, 'weapons.json'), JSON.stringify(list, null, 2))
  console.log(`Wrote ${list.length} weapons (+ per-weapon detail files)`)
}

const EQUIP_PRETTY = {
  EQUIP_BRACER: 'Flower',
  EQUIP_NECKLACE: 'Plume',
  EQUIP_SHOES: 'Sands',
  EQUIP_RING: 'Goblet',
  EQUIP_DRESS: 'Circlet',
}

async function buildArtifacts() {
  await mkdir(join(OUT_PUBLIC, 'artifact-set'), { recursive: true })
  const list = []
  for (const s of reliquarySetsRaw) {
    if (!s || !s.setId) continue
    const affList = (s.equipAffixId ? weaponAffixById.get(s.equipAffixId) ?? [] : []).sort((a, b) => a.level - b.level)
    const name = affList[0] ? t(affList[0].nameTextMapHash) : ''
    if (!name) continue

    const piecesMap = {}
    for (const p of reliquaryPiecesRaw) {
      if (p.setId !== s.setId) continue
      const cur = piecesMap[p.equipType]
      if (!cur || p.rankLevel > cur.rarity) {
        piecesMap[p.equipType] = {
          type: EQUIP_PRETTY[p.equipType] ?? p.equipType,
          name: t(p.nameTextMapHash),
          icon: p.icon ?? '',
          rarity: p.rankLevel ?? 0,
        }
      }
    }
    const pieces = Object.values(piecesMap)
    const rarity = Math.max(0, ...pieces.map((p) => p.rarity))

    const summary = { id: s.setId, name, rarity, icon: s.setIcon ?? '', pieces: pieces.length }
    list.push(summary)

    const detail = {
      ...summary,
      bonuses: (s.setNeedNum ?? []).map((n, i) => ({
        pieces: n,
        description: affList[i] ? t(affList[i].descTextMapHash) : '',
      })),
      pieces,
    }
    await writeFile(join(OUT_PUBLIC, 'artifact-set', `${s.setId}.json`), JSON.stringify(detail, null, 2))
  }
  list.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name))
  await writeFile(join(OUT_DIR, 'artifact-sets.json'), JSON.stringify(list, null, 2))
  console.log(`Wrote ${list.length} artifact sets (+ per-set detail files)`)
}

async function buildMaterials() {
  // The 7.0 resource item exists, but its English TextMap entry is missing.
  const nameFallbacks = {
    101275: 'Frostfairy Flower',
    112146: 'Ethereal Glimmershard',
    112131: 'Lightless Bone',
    112123: 'Reinforced Drive Shaft',
    112124: 'Precision Drive Shaft',
    112132: 'Glowing Remains',
    114081: 'Sundered Glory of the Far-North Scions',
    114082: 'Unyielding Delusion of the Far-North Scions',
    114083: 'Oblation of the Far-North Scions',
    114084: 'Aureate Radiance of the Far-North Scions',
  }
  const list = []
  for (const m of materialsRaw) {
    if (!m || !m.id || !m.nameTextMapHash || !m.icon) continue
    const name = t(m.nameTextMapHash) || nameFallbacks[m.id] || ''
    if (!name) continue
    const rarity = Math.min(5, m.rankLevel ?? 0)
    list.push({
      id: m.id,
      name,
      icon: m.icon,
      rarity,
      type: (m.materialType ?? '').replace(/^MATERIAL_/, ''),
    })
  }
  list.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name))
  await writeFile(join(OUT_PUBLIC, 'materials.json'), JSON.stringify(list, null, 2))
  console.log(`Wrote ${list.length} materials`)
}

async function buildBirthdays(characters) {
  const byId = new Map(characters.map((c) => [c.id, c]))
  // Find each character's "Birthday" voice line (fetter type 1, title "Birthday").
  const birthdayLineById = new Map()
  for (const v of fettersVoiceRaw) {
    if (v.type !== 1 || !v.avatarId) continue
    const title = t(v.voiceTitleTextMapHash)
    if (!title || !/^birthday$/i.test(title)) continue
    const line = t(v.voiceFileTextTextMapHash)
    if (line) birthdayLineById.set(v.avatarId, line)
  }

  const list = []
  for (const f of fetterRaw) {
    const c = byId.get(f.avatarId)
    if (!c) continue
    const month = f.infoBirthMonth
    const day = f.infoBirthDay
    if (!month || !day) continue
    list.push({
      id: c.id,
      name: c.name,
      icon: c.icon,
      rarity: c.rarity,
      element: c.element,
      month,
      day,
      line: birthdayLineById.get(f.avatarId) ?? '',
    })
  }
  list.sort((a, b) => a.month - b.month || a.day - b.day)
  await writeFile(join(OUT_PUBLIC, 'birthdays.json'), JSON.stringify(list, null, 2))
  console.log(`Wrote ${list.length} birthdays`)
}

const DAILY_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
// Fixed Genshin talent-book schedule: each city's 3 books rotate Mon/Thu, Tue/Fri, Wed/Sat.
const TALENT_BOOKS = {
  Freedom: { id: 104301, city: 'Mondstadt' },
  Resistance: { id: 104304, city: 'Mondstadt' },
  Ballad: { id: 104307, city: 'Mondstadt' },
  Prosperity: { id: 104310, city: 'Liyue' },
  Diligence: { id: 104313, city: 'Liyue' },
  Gold: { id: 104316, city: 'Liyue' },
  Transience: { id: 104320, city: 'Inazuma' },
  Elegance: { id: 104323, city: 'Inazuma' },
  Light: { id: 104326, city: 'Inazuma' },
  Admonition: { id: 104329, city: 'Sumeru' },
  Ingenuity: { id: 104332, city: 'Sumeru' },
  Praxis: { id: 104335, city: 'Sumeru' },
  Equity: { id: 104338, city: 'Fontaine' },
  Justice: { id: 104341, city: 'Fontaine' },
  Order: { id: 104344, city: 'Fontaine' },
  Contention: { id: 104347, city: 'Natlan' },
  Kindling: { id: 104350, city: 'Natlan' },
  Conflict: { id: 104353, city: 'Natlan' },
}
const TALENT_SCHEDULE = {
  monday: ['Freedom', 'Prosperity', 'Transience', 'Admonition', 'Equity', 'Contention'],
  tuesday: ['Resistance', 'Diligence', 'Elegance', 'Ingenuity', 'Justice', 'Kindling'],
  wednesday: ['Ballad', 'Gold', 'Light', 'Praxis', 'Order', 'Conflict'],
  thursday: ['Freedom', 'Prosperity', 'Transience', 'Admonition', 'Equity', 'Contention'],
  friday: ['Resistance', 'Diligence', 'Elegance', 'Ingenuity', 'Justice', 'Kindling'],
  saturday: ['Ballad', 'Gold', 'Light', 'Praxis', 'Order', 'Conflict'],
  sunday: Object.keys(TALENT_BOOKS),
}

async function buildFarming() {
  const week = {}
  for (const day of DAILY_ORDER) {
    week[day] = TALENT_SCHEDULE[day].map((name) => ({
      name,
      city: TALENT_BOOKS[name].city,
      materialId: TALENT_BOOKS[name].id,
    }))
  }
  await writeFile(join(OUT_PUBLIC, 'farming.json'), JSON.stringify({ week }, null, 2))
  console.log('Wrote weekly talent farming schedule')
}

async function buildFood(characters) {
  const charById = new Map(characters.map((c) => [c.id, c]))
  // recipeId -> avatars who cook it as their special dish
  const specialMap = new Map()
  for (const b of cookBonusRaw) {
    const list = specialMap.get(b.recipeId) ?? []
    list.push(b.avatarId)
    specialMap.set(b.recipeId, list)
  }
  const foodByName = new Map()
  for (const m of materialsRaw) {
    const n = t(m.nameTextMapHash).toLowerCase().trim()
    if (n) foodByName.set(n, m)
  }

  const list = []
  for (const r of cookRecipeRaw) {
    if (!r || !r.id) continue
    const { dish, ings } = recipeParts(r)
    const recipeName = t(r.nameTextMapHash).trim()
    const dishName = dish ? t(dish.nameTextMapHash).trim() : ''
    const ov = DISH_OVERRIDES[r.id]
    const name = ov?.name || recipeName || dishName || `Unnamed Dish #${r.id}`
    const ingredients = ings.map((i) => ({ ...mat(i.id), count: i.count }))
    const specialFor = (specialMap.get(r.id) ?? []).map((id) => {
      const c = charById.get(id)
      return { id, name: c?.name ?? String(id) }
    })
    list.push({
      id: r.id,
      materialId: dish?.id ?? 0,
      name,
      icon: dish?.icon ?? r.icon ?? '',
      rarity: dish ? Math.min(5, dish.rankLevel ?? 0) : Math.min(5, r.rankLevel ?? 0),
      description: ov?.description || (dish ? t(dish.descTextMapHash) : ''),
      effect: ov?.effect || (dish ? t(dish.effectDescTextMapHash) : ''),
      ingredients,
      specialFor,
      isSpecial: specialFor.length > 0,
    })
  }
  list.sort((a, b) => a.name.localeCompare(b.name))
  await writeFile(join(OUT_PUBLIC, 'foods.json'), JSON.stringify(list, null, 2))
  console.log(`Wrote ${list.length} dishes`)
}

const INGREDIENT_SOURCES = {
  'Ajilenakh Nut': 'Sumeru — harvested from date palms in the desert (e.g., around Aaru Village and the oasis).',
  'Almond': 'Found on almond trees in the wild; also sold by general goods shops.',
  'Apple': 'Mondstadt — near Dawn Winery and Stormbearer Mountains; sold at shops.',
  'Bacon': 'Sold by general goods shops — processed meat.',
  'Bamboo Shoot': 'Liyue — near bamboo groves, e.g. by the bamboo forest outside Qingce Village.',
  'Berry': 'Found in the wilds of Mondstadt; sold at shops.',
  'Bird Egg': 'Found in nests in the wild across Teyvat.',
  'Bulle Fruit': 'Fontaine — grows on floating bulle fruit trees near water.',
  'Butter': 'Sold by general goods shops — processed dairy.',
  'Cabbage': 'Sold at shops; also found growing in fields across Teyvat.',
  'Cacahuatl': 'Natlan — grows in the wild across the nation.',
  'Calla Lily': 'Mondstadt — near lakes and rivers (Springvale, Starfell Lake).',
  'Carrot': 'Sold at shops; found growing in fields across Teyvat.',
  'Cheese': 'Sold by general goods shops — processed dairy.',
  'Chenyu Adeptea': 'Liyue — grown in Chenyu Vale.',
  'Chilled Meat': 'Dragonspine — dropped by boars and foxes on the cold mountain.',
  'Coffee Beans': 'Sumeru — grown on coffee trees; sold at Port Ormos.',
  'Crab': 'Found on beaches and riverbanks across Teyvat.',
  'Crab Roe': 'Processed from crab — catch crabs near the shore.',
  'Cream': 'Sold by general goods shops — processed dairy.',
  'Eel Meat': 'Wetlands across Teyvat — e.g. Dihua Marsh in Liyue.',
  'Embercore Flower': 'Natlan — blooms in volcanic and fiery zones.',
  'Fermented Juice': 'Fontaine — sold at shops; a local beverage ingredient.',
  'Fish': 'Caught by fishing or found in waters across Teyvat.',
  'Flour': 'Sold by general goods shops — milled from Wheat.',
  'Fowl': 'Dropped by hunting wild birds (pigeons, ducks) across Teyvat.',
  'Glabrous Beans': 'Sumeru — sold at shops; a common Sumeru crop.',
  'Grainfruit': 'Natlan — grown in fields across the nation.',
  'Ham': 'Sold by general goods shops — processed meat.',
  'Horsetail': 'Liyue — near wetlands and reeds, e.g. Dihua Marsh.',
  'Jam': 'Sold by general goods shops — processed fruit preserve.',
  'Jueyun Chili': 'Liyue — grows on cliffs in Jueyun Karst.',
  'Lavender Melon': 'Inazuma — grows on trees along the coast.',
  'Lotus Head': 'Liyue — found in ponds and lakes (Dihua Marsh, etc.).',
  'Marcotte': 'Fontaine — grows near water throughout the nation.',
  'Matsutake': 'Mondstadt and Liyue — forests and shady spots; sometimes sold.',
  'Milk': 'Sold by general goods shops — dairy from cattle.',
  'Mint': 'Common herb found everywhere across Teyvat.',
  'Mushroom': 'Found in forests and caves across Teyvat; sold at shops.',
  'Mysterious Meat': 'Sumeru — dropped by large forest beasts like the Rishboland Tiger.',
  'Onion': 'Sold by general goods shops.',
  'Padisarah': 'Sumeru — grows in the City of Sumeru, near the Akademiya.',
  'Pepper': 'Sold by general goods shops.',
  'Pinecone': 'Mondstadt — dropped from trees in forests (e.g., Whispering Woods).',
  'Potato': 'Sold by general goods shops.',
  'Qingxin': 'Liyue — blooms on high mountain peaks (Jueyun Karst, Guyun Stone Forest).',
  'Quenepa Berry': 'Natlan — grows on quenepa trees in the wild.',
  'Radish': 'Sold at shops; found in fields across Teyvat.',
  'Raw Meat': 'Dropped by hunting boars and wild animals across Teyvat.',
  'Rice': 'Sold by general goods shops.',
  'Romaritime Flower': 'Fontaine — found underwater and near the coast.',
  'Rukkhashava Mushrooms': 'Sumeru — under trees in the rainforest.',
  'Sakura Bloom': 'Inazuma — sakura trees on Narukami Island; collect with Electro.',
  'Salt': 'Sold by general goods shops.',
  'Sausage': 'Sold by general goods shops — processed meat.',
  'Seagrass': 'Inazuma — grows in coastal shallows (e.g., Ritou).',
  'Shrimp Meat': 'From shrimp caught in the wild; sold at shops.',
  'Small Lamp Grass': 'Mondstadt — glows at night in the wilds (Stormbearer Mountains).',
  'Smoked Fowl': 'Sold by general goods shops — smoked from fowl.',
  'Snapdragon': 'Mondstadt — grows near water (e.g., near Cider Lake).',
  'Spice': 'Sumeru — processed from Harra Fruit via crafting.',
  'Spinel Fruit': 'Natlan — grows in the wild across the nation.',
  'Starshroom': 'Sumeru — found underground and in caves (Mawtiyima Forest).',
  'Sugar': 'Sold by general goods shops — processed from Sweet Flower.',
  'Sumeru Rose': 'Sumeru — grows in the City of Sumeru and the rainforest.',
  'Sunsettia': 'Fruit trees across Teyvat — everywhere.',
  'Sweet Flower': 'Common flower found everywhere across Teyvat.',
  'Tidalga': 'Fontaine — grows underwater near the coast.',
  'Tofu': 'Sold by general goods shops — made from Glabrous Beans.',
  'Tomato': 'Sold by general goods shops.',
  'Violetgrass': 'Liyue — grows on cliffsides near water (Qingce Village, etc.).',
  'Wheat': 'Sold at shops; found growing in fields across Teyvat.',
  'Wolfhook': 'Mondstadt — red berries in Wolvendom.',
  'Zaytun Peach': 'Sumeru — grows in the rainforest and near settlements.',
}

async function buildIngredients() {
  const used = new Set()
  for (const r of cookRecipeRaw) {
    const { ings } = recipeParts(r)
    for (const i of ings) used.add(i.id)
  }
  const list = [...used].map((id) => ({ ...mat(id), source: INGREDIENT_SOURCES[mat(id).name] ?? '' })).filter((x) => x.name && x.icon)
  list.sort((a, b) => a.name.localeCompare(b.name))
  await writeFile(join(OUT_PUBLIC, 'ingredients.json'), JSON.stringify(list, null, 2))
  console.log(`Wrote ${list.length} ingredients`)
}

// Monster drop categories (curated from known Genshin drops, resolved by material name)
const MONSTER_DROP_CATEGORIES = {
  slime: ['Slime Condensate', 'Slime Secretions', 'Slime Concentrate'],
  hilichurl: ['Damaged Mask', 'Stained Mask', 'Ominous Mask'],
  shooter: ['Firm Arrowhead', 'Sharp Arrowhead', 'Weathered Arrowhead'],
  samachurl: ['Divining Scroll', 'Sealed Scroll', 'Forbidden Curse Scroll'],
  mitachurl: ['Heavy Horn', 'Black Bronze Horn', 'Black Crystal Horn'],
  fatui: ["Recruit's Insignia", "Sergeant's Insignia", "Lieutenant's Insignia"],
  thief: ['Treasure Hoarder Insignia', 'Silver Raven Insignia', 'Golden Raven Insignia'],
  flower: ['Whopperflower Nectar', 'Refreshing Whopperflower Nectar', 'Energy Nectar'],
  specter: ['Spectral Husk', 'Spectral Heart', 'Spectral Nucleus'],
  abyss: ['Slime Condensate', 'Slime Secretions', 'Slime Concentrate'],
  ruin: ['Chaos Device', 'Chaos Circuit', 'Chaos Core'],
}

// name -> boss material name (world bosses drop these + Mora + artifacts)
const BOSS_DROPS = {
  'Electro Hypostasis': ['Lightning Prism'],
  'Anemo Hypostasis': ['Hurricane Seed'],
  'Geo Hypostasis': ['Basalt Pillar'],
  'Pyro Hypostasis': ['Smoldering Pearl'],
  'Cryo Hypostasis': ['Crystalline Bloom'],
  'Hydro Hypostasis': ['Dew of Repudiation'],
  'Dendro Hypostasis': ['Majestic Hooked Beak'],
  'Pyro Regisvine': ['Everflame Seed'],
  'Cryo Regisvine': ['Hoarfrost Core'],
  'Oceanid': ['Cleansing Heart'],
  'Primal Geovishap': ['Juvenile Jade'],
  'Azhdaha': ["Dragonheir's False Fin"],
  'Andrius': ['Spirit Locket of Boreas'],
  'Childe': ['Tusk of Monoceros Caeli'],
  'Raiden no Inazuma Tono': ['Storm Beads'],
  'Everlasting Lord of Arcane Wisdom': ["Daka's Bell"],
  'Evolved From an Apocalyptic Millennium': ['Worldspan Fern'],
}

const BOSS_REGIONS = {
  'Electro Hypostasis': 'Inazuma — on an islet south of Kannazuka',
  'Anemo Hypostasis': 'Mondstadt — Stormbearer Mountains',
  'Geo Hypostasis': 'Liyue — Guyun Stone Forest',
  'Pyro Hypostasis': 'Inazuma — Kannazuka',
  'Cryo Hypostasis': 'Mondstadt — Dragonspine',
  'Hydro Hypostasis': 'Inazuma — Watatsumi Island (Sangonomiya)',
  'Dendro Hypostasis': 'Sumeru — Land of Lower Setekh',
  'Pyro Regisvine': 'Liyue — near Stone Gate',
  'Cryo Regisvine': 'Mondstadt — south of Dawn Winery',
  'Oceanid': 'Liyue — near Luhua Pool',
  'Primal Geovishap': 'Liyue — in burrows around the Chasm and Tianqiu Valley',
  'Azhdaha': 'Liyue — beneath Nantianmen',
  'Andrius': 'Mondstadt — Wolvendom',
  'Childe': 'Liyue — the Golden House',
  'Raiden no Inazuma Tono': 'Inazuma — beneath Grand Narukami Shrine',
  'Everlasting Lord of Arcane Wisdom': 'Sumeru — below Aaru Village',
  'Evolved From an Apocalyptic Millennium': 'Sumeru — near Dar al-Shifa',
}

const MONSTER_REGION_BY_CATEGORY = {
  slime: 'Across all of Teyvat, wherever elemental energy gathers.',
  hilichurl: 'Hilichurl camps and wilds across every nation.',
  shooter: 'Hilichurl camps across every nation.',
  samachurl: 'Hilichurl camps across every nation.',
  mitachurl: 'Hilichurl camps and the wilds across every nation.',
  fatui: 'Near Fatui operations in every nation.',
  thief: 'Across Teyvat, in ruins, caves, and bandit camps.',
  flower: 'Across Teyvat, often hidden among plants.',
  specter: 'Inazuma and beyond — floating in the wild.',
  abyss: 'Near Abyss rifts and corrupted zones across Teyvat.',
  ruin: 'Ancient ruins, domains, and abandoned machinery sites.',
  other: 'Across Teyvat in the wild.',
}

const ELEMENT_TEAM = {
  Pyro: 'Bring Hydro (Vaporize), Cryo (Melt), or Electro (Overloaded). Avoid Pyro attackers — Pyro Slimes are immune to Pyro.',
  Hydro: 'Bring Cryo (Freeze), Electro (Electro-Charged), or Dendro (Bloom). Avoid Hydro — Hydro Slimes are immune to Hydro.',
  Electro: 'Bring Cryo (Superconduct), Hydro (Electro-Charged), or Pyro (Overloaded). Electro Slimes are immune to Electro.',
  Cryo: 'Bring Pyro (Melt), Electro (Superconduct), or Hydro (Freeze). Cryo Slimes are immune to Cryo.',
  Dendro: 'Bring Pyro (Burning), Hydro (Bloom), or Electro (Aggravate). Dendro Slimes are immune to Dendro.',
  Geo: 'Use Claymores or heavy attacks to shatter Geo shields, then finish with any DPS.',
  Anemo: 'Swirl elements to your advantage — but avoid relying on Anemo damage, which it resists.',
}

const GENERAL_TEAM = 'Bring a balanced team — one main DPS, one support/sub-DPS, and a healer or shielder.'

function monsterCategory(icon, name) {
  const s = `${icon} ${name}`.toLowerCase()
  if (s.includes('slime')) return 'slime'
  if (s.includes('samachurl')) return 'samachurl'
  if (s.includes('mitachurl') || s.includes('lawachurl') || s.includes('mita')) return 'mitachurl'
  if (s.includes('shooter') || s.includes('arrowhead') || s.includes('range')) return 'shooter'
  if (s.includes('hilichurl') || s.includes('hili')) return 'hilichurl'
  if (s.includes('whopperflower')) return 'flower'
  if (s.includes('specter') || s.includes('spectral')) return 'specter'
  if (s.includes('treasure hoarder') || s.includes('thief')) return 'thief'
  if (s.includes('fatui')) return 'fatui'
  if (s.includes('abyss mage') || s.includes('abyss herald') || s.includes('abyss lector') || s.includes('abyss')) return 'abyss'
  if (s.includes('ruin') || s.includes('automatron') || s.includes('machina')) return 'ruin'
  return 'other'
}

function monsterElement(icon, name) {
  const s = `${icon} ${name}`.toLowerCase()
  if (/(fire|pyro)/.test(s)) return 'Pyro'
  if (/(water|hydro)/.test(s)) return 'Hydro'
  if (/(electric|electro)/.test(s)) return 'Electro'
  if (/(ice|cryo)/.test(s)) return 'Cryo'
  if (/(grass|dendro)/.test(s)) return 'Dendro'
  if (/(rock|geo)/.test(s)) return 'Geo'
  if (/(wind|anemo)/.test(s)) return 'Anemo'
  return ''
}

async function buildMonsters() {
  const matByName = new Map()
  for (const m of materialsRaw) {
    const n = t(m.nameTextMapHash).toLowerCase().trim()
    if (n) matByName.set(n, m)
  }
  const resolveMat = (n) => {
    const m = matByName.get(n.toLowerCase().trim())
    return m ? { id: m.id, name: n, icon: m.icon ?? '' } : null
  }

  const describeMap = new Map()
  for (const d of monsterDescribeRaw) describeMap.set(d.id, d)
  const specialMap = new Map()
  for (const s of monsterSpecialNameRaw) specialMap.set(s.specialNameLabID, t(s.specialNameTextMapHash))

  const seen = new Set()
  const list = []
  for (const mon of monsterExcelRaw) {
    const allowed = ['MONSTER_ORDINARY', 'MONSTER_BOSS', 'MONSTER_ELITE', 'MONSTER_NORMAL']
    if (!mon || !allowed.includes(mon.type)) continue
    const did = mon.describeId
    if (!did || seen.has(did)) continue
    const d = describeMap.get(did)
    if (!d) continue
    const name = t(d.nameTextMapHash).trim()
    const icon = d.icon ?? ''
    if (!name || !icon) continue
    seen.add(did)

    const type = mon.type ?? 'MONSTER_ORDINARY'
    const category = monsterCategory(icon, name)
    const element = monsterElement(icon, name)

    let drops = []
    if (type === 'MONSTER_BOSS') {
      drops = (BOSS_DROPS[name] ?? []).map(resolveMat).filter(Boolean)
    } else {
      drops = (MONSTER_DROP_CATEGORIES[category] ?? []).map(resolveMat).filter(Boolean)
    }

    const region =
      type === 'MONSTER_BOSS'
        ? BOSS_REGIONS[name] ?? 'In its own boss arena or Trounce Domain.'
        : MONSTER_REGION_BY_CATEGORY[category] ?? MONSTER_REGION_BY_CATEGORY.other

    const team = element ? ELEMENT_TEAM[element] : GENERAL_TEAM

    list.push({
      id: did,
      monsterId: mon.id,
      name,
      icon,
      element,
      type,
      subtitle: specialMap.get(d.specialNameLabID) ?? '',
      category,
      drops,
      region,
      team,
    })
  }
  list.sort((a, b) => a.name.localeCompare(b.name))
  await writeFile(join(OUT_PUBLIC, 'monsters.json'), JSON.stringify(list, null, 2))
  console.log(`Wrote ${list.length} monsters`)
}

async function main() {
  console.log(`Amber data pipeline\n  resources: ${RES}\n  output:    ${OUT_DIR}`)
  // Remove stale per-item output so removed entries don't linger.
  for (const dir of ['character-detail', 'weapon-detail', 'artifact-set']) {
    await rm(join(OUT_PUBLIC, dir), { recursive: true, force: true })
  }
  await mkdir(join(OUT_PUBLIC, 'character-detail'), { recursive: true })

  const list = []
  const seenNames = new Set()
  for (const a of avatars) {
    if (!a || !a.id || !a.nameTextMapHash) continue
    if (a.id >= 11000000 || EXCLUDED_AVATAR_IDS.has(a.id)) continue
    const depot = depotById.get(a.skillDepotId)
    if (!depot) continue

    // Element comes from the burst skill's cost type.
    const burst = depot.energySkill ? skillById.get(depot.energySkill) : null
    const elementRaw = burst?.costElemType ?? null
    const element = ELEMENT_PRETTY[elementRaw] ?? elementRaw ?? ''
    const name = TRAVELER_NAMES[a.id] || t(a.nameTextMapHash) || deriveName(a.iconName)
    const norm = name.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (seenNames.has(norm)) continue // skip duplicate/trial avatar entries
    seenNames.add(norm)

    const summary = {
      id: a.id,
      name,
      rarity: a.id === 10000062 ? 5 : (RARITY[a.qualityType] ?? 0), // Aloy is a collab 5-star
      element,
      weaponType: WEAPON_PRETTY[a.weaponType] ?? a.weaponType ?? '',
      icon: a.iconName ?? '',
      splash: a.iconName ? `UI_Gacha_AvatarImg_${a.iconName.replace('UI_AvatarIcon_', '')}` : '',
    }
    list.push(summary)

    const detail = {
      ...summary,
      description: t(a.descTextMapHash),
      welcome: findWelcomeLine(a.id)?.text ?? '',
      welcomeVoice: findWelcomeLine(a.id)?.voiceId ?? 0,
      specialDish: findSpecialDish(a.id),
      baseStats: {
        hp: baseStat(a, 'FIGHT_PROP_BASE_HP'),
        atk: baseStat(a, 'FIGHT_PROP_BASE_ATTACK'),
        def: baseStat(a, 'FIGHT_PROP_BASE_DEFENSE'),
        critRate: Math.round((a.critical ?? 0) * 100) / 100,
        critDmg: Math.round((a.criticalHurt ?? 0) * 100) / 100,
        chargeEff: Math.round((a.chargeEfficiency ?? 0) * 100) / 100,
        elementMastery: a.elementMastery ?? 0,
      },
      talents: {
        normal: talentInfo(depot.skills?.[0]),
        skill: talentInfo(depot.skills?.[1]),
        burst: talentInfo(depot.energySkill ?? depot.skills?.[2]),
      },
      materials: {
        ascension: ascensionMaterialsTotal(a),
        talents: {
          normal: talentInfo(depot.skills?.[0])?.maxMaterials ?? [],
          skill: talentInfo(depot.skills?.[1])?.maxMaterials ?? [],
          burst: talentInfo(depot.energySkill ?? depot.skills?.[2])?.maxMaterials ?? [],
        },
      },
      passives: passives(depot),
      constellations: constellations(depot, a.id),
      ascension: ascension(a),
    }
    await writeFile(join(OUT_PUBLIC, 'character-detail', `${a.id}.json`), JSON.stringify(detail, null, 2))
  }

  list.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name))
  await writeFile(join(OUT_DIR, 'characters.json'), JSON.stringify(list, null, 2))
  console.log(`Wrote ${list.length} characters (+ per-character detail files)`)

  await buildWeapons()
  await buildArtifacts()
  await buildMaterials()
  await buildBirthdays(list)
  await buildFarming()
  await buildFood(list)
  await buildIngredients()
  await buildMonsters()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
