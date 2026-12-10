/**
 * parse-handbook.mjs - Adventure Handbook data pipeline.
 *
 * Reads the 7.0 client data (ExcelBinOutput + TextMap) and writes:
 *   src/data/handbook.json   - chapters and their tasks, domains, and elite enemies
 *
 * The names in these excels are partly scrambled in the 7.0 dump, so anything read here is a
 * field that survived: id, investigationId, questId, progress, rewardId, cityId and the text
 * hashes. Nothing is inferred from a scrambled column.
 *
 * Usage:
 *   LUMINA_RESOURCES="C:\...\resources" npm run handbook
 */
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const RES =
  process.env.LUMINA_RESOURCES ??
  'C:/Users/Angel/Downloads/genshin 7.0/LunaGC_7.0.0-latest/LunaGC_7.0.0-latest/resources'

const EXCEL = join(RES, 'ExcelBinOutput')
const OUT_DIR = join(ROOT, 'src', 'data')

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'))
const excel = (name) => readJson(join(EXCEL, name))

/** Chapter families, in the order the handbook shows them. */
const CHAPTER_KIND = {
  INVESTIGATION_ADVENTURE: 'Experience',
  INVESTIGATION_EDCATION: 'Guide',
  INVESTIGATION_HOMEWORLD: 'Serenitea Pot',
  INVESTIGATION_GCG: 'Card Game',
  INVESTIGATION_MAIN_QUEST: 'Main Quest',
}

async function main() {
  const textMap = await readJson(join(RES, 'TextMap', 'TextMapEN.json'))
  const text = (hash) => (hash == null ? '' : textMap[String(hash)] ?? '')

  const [chapters, tasks, rewards, dungeonEntries, dungeons, monsters, avatars] = await Promise.all([
    excel('InvestigationConfigData.json'),
    excel('InvestigationTargetConfigData.json'),
    excel('RewardExcelConfigData.json'),
    excel('DungeonEntryExcelConfigData.json'),
    excel('DungeonExcelConfigData.json'),
    excel('InvestigationMonsterConfigData.json'),
    excel('AvatarExcelConfigData.json'),
  ])

  const rewardById = new Map(rewards.map((r) => [r.rewardId ?? r.id, r]))

  // Rewards mix materials, artifacts and weapons, and each lives in its own table - a reward that
  // hands over Lucky Dog's Clover finds nothing in the material list.
  const [materials, reliquaries, weapons] = await Promise.all([
    excel('MaterialExcelConfigData.json'),
    excel('ReliquaryExcelConfigData.json'),
    excel('WeaponExcelConfigData.json'),
  ])
  const itemName = new Map()
  for (const table of [materials, reliquaries, weapons]) {
    for (const row of table) if (row.id != null) itemName.set(row.id, text(row.nameTextMapHash))
  }

  /** Turn a reward id into a readable list of what it hands over. */
  const rewardItems = (rewardId) => {
    const reward = rewardById.get(rewardId)
    if (!reward) return []
    const list = reward.rewardItemList ?? []
    return list
      .filter((i) => i.itemId)
      .map((i) => ({
        id: i.itemId,
        count: i.itemCount ?? 1,
        name: itemName.get(i.itemId) ?? `Item ${i.itemId}`,
      }))
  }

  const tasksByChapter = new Map()
  for (const t of tasks) {
    if (t.isDisuse) continue
    if (!tasksByChapter.has(t.investigationId)) tasksByChapter.set(t.investigationId, [])
    tasksByChapter.get(t.investigationId).push({
      id: t.id,
      questId: t.questId ?? 0,
      goal: t.progress ?? 0,
      sortOrder: t.sortOrder ?? 0,
      description: text(t.infoDesTextMapHash),
      icon: t.icon ?? '',
      rewardId: t.rewardId ?? 0,
      rewards: rewardItems(t.rewardId),
    })
  }
  for (const list of tasksByChapter.values()) list.sort((a, b) => a.sortOrder - b.sortOrder)

  const outChapters = chapters.map((c) => {
    const list = tasksByChapter.get(c.id) ?? []
    return {
      id: c.id,
      kind: CHAPTER_KIND[c.investigationType] ?? c.investigationType ?? 'Other',
      title: text(c.titleTextMapHash),
      unlockLevel: c.unlockLevel ?? 0,
      cityId: c.cityId ?? 0,
      rewardId: c.rewardId ?? 0,
      rewards: rewardItems(c.rewardId),
      taskCount: list.length,
      tasks: list,
    }
  })

  const dungeonById = new Map(dungeons.map((d) => [d.id, d]))
  const outDomains = dungeonEntries
    .filter((e) => e.isShowInAdvHandbook)
    .map((e) => {
      const floors = (e.cooldownTipsDungeonId ?? []).map((id) => dungeonById.get(id)).filter(Boolean)
      return {
        entryId: e.dungeonEntryId,
        configId: e.id,
        sceneId: e.sceneId,
        description: text(e.descTextMapHash),
        type: e.type ?? '',
        floors: floors.map((d) => ({ id: d.id, name: text(d.nameTextMapHash) })),
      }
    })

  const avatarName = new Map(avatars.map((a) => [a.id, text(a.nameTextMapHash)]))
  const outEnemies = monsters.map((m) => ({
    id: m.id,
    cityId: m.cityId ?? 0,
    name: text(m.nameTextMapHash),
    description: text(m.descTextMapHash),
    icon: m.icon ?? '',
    category: m.monsterCategory ?? '',
    rewardId: m.rewardPreviewId ?? 0,
    rewards: rewardItems(m.rewardPreviewId),
  }))

  await mkdir(OUT_DIR, { recursive: true })
  const out = {
    generatedFrom: RES,
    chapters: outChapters,
    domains: outDomains,
    enemies: outEnemies,
    avatarNames: Object.fromEntries(avatarName),
  }
  await writeFile(join(OUT_DIR, 'handbook.json'), JSON.stringify(out), 'utf8')

  console.log(
    `handbook.json written: ${outChapters.length} chapters, ` +
      `${[...tasksByChapter.values()].reduce((n, l) => n + l.length, 0)} tasks, ` +
      `${outDomains.length} domains, ${outEnemies.length} enemies`,
  )
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
