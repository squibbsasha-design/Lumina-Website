<script setup>
import { ref, computed, onMounted } from 'vue'
import handbook from '../data/handbook.json'
import { getUid, control } from '../utils/serverApi.js'

const uid = ref(getUid())
const msg = ref('')
const busy = ref(false)
const search = ref('')
const openChapter = ref(null)

/** The spine of the book. Order follows the in-game handbook. */
const sections = [
  { key: 'Experience', label: 'Experience', glyph: '✦' },
  { key: 'Guide', label: 'Guide', glyph: '❋' },
  { key: 'Domains', label: 'Domains', glyph: '⛩' },
  { key: 'Enemies', label: 'Enemies', glyph: '☠' },
  { key: 'Serenitea Pot', label: 'Serenitea Pot', glyph: '⌂' },
  { key: 'Card Game', label: 'Card Game', glyph: '♠' },
  { key: 'Main Quest', label: 'Main Quest', glyph: '✧' },
]
const section = ref('Experience')

/* Progress, read from the running server. Only what the server genuinely knows is shown:
   adventure rank, which domains have been cleared, and which enemies the codex has recorded. */
const progress = ref({ adventureRank: 0, clearedDungeons: [], seenEnemies: {}, online: false })
const progressError = ref('')

async function loadProgress() {
  try {
    const res = await control(uid.value, 'handbook_progress')
    if (res && res.ok) {
      progress.value = res
      progressError.value = ''
    } else {
      progressError.value = (res && res.error) || 'Could not read progress'
    }
  } catch (err) {
    progressError.value = 'Server offline - showing the book without your progress'
  }
}

/* Claims are the website's own ledger. The server keeps no record of handbook rewards, so what has
   been collected is remembered here, per account. */
const claimKey = computed(() => 'lumina_handbook_claimed_' + uid.value)
const claimed = ref(new Set())

function loadClaims() {
  try {
    claimed.value = new Set(JSON.parse(localStorage.getItem(claimKey.value) || '[]'))
  } catch (err) {
    claimed.value = new Set()
  }
}

function rememberClaim(key) {
  claimed.value = new Set([...claimed.value, key])
  localStorage.setItem(claimKey.value, JSON.stringify([...claimed.value]))
}

onMounted(() => {
  loadClaims()
  loadProgress()
})

const clearedSet = computed(() => new Set(progress.value.clearedDungeons || []))
const isChapterUnlocked = (c) => !c.unlockLevel || progress.value.adventureRank >= c.unlockLevel
const isDomainCleared = (d) => d.floors.some((f) => clearedSet.value.has(f.id))
const isEnemySeen = (e) => Boolean((progress.value.seenEnemies || {})[String(e.id)])
const enemyKills = (e) => (progress.value.seenEnemies || {})[String(e.id)] || 0

const chaptersFor = computed(() => handbook.chapters.filter((c) => c.kind === section.value))
const chapterDone = computed(() => {
  const list = chaptersFor.value
  return list.filter((c) => isChapterUnlocked(c)).length + '/' + list.length
})

const domains = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return handbook.domains
  return handbook.domains.filter(
    (d) => d.description.toLowerCase().includes(q) || d.floors.some((f) => f.name.toLowerCase().includes(q)),
  )
})

const enemies = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return handbook.enemies
  return handbook.enemies.filter((e) => e.name.toLowerCase().includes(q))
})

function toggle(id) {
  openChapter.value = openChapter.value === id ? null : id
}

async function claim(rewards, label, key) {
  if (!rewards.length) {
    msg.value = 'Nothing attached to this one'
    setTimeout(() => (msg.value = ''), 3000)
    return
  }
  busy.value = true
  msg.value = ''
  const items = rewards.map((r) => r.id + ':' + r.count).join(',')
  try {
    const res = await control(uid.value, 'give_items', { items })
    if (res && res.ok) {
      rememberClaim(key)
      msg.value = '✓ ' + label + ': ' + rewards.map((r) => r.name + ' x' + r.count).join(', ')
    } else {
      msg.value = '✗ ' + ((res && (res.error || res.message)) || 'failed')
    }
  } catch (err) {
    msg.value = '✗ Could not reach the server'
  }
  busy.value = false
  setTimeout(() => (msg.value = ''), 5000)
}
</script>

<template>
  <section class="max-w-6xl mx-auto px-4 py-6">
    <div class="rounded-3xl border border-amber-300/70 bg-[#f6efe2] shadow-lg overflow-hidden">
      <div class="px-6 py-4 bg-[#3b3324] text-amber-50 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 class="text-xl font-semibold tracking-wide">Adventurer Handbook</h1>
          <p class="text-xs text-amber-200/80">
            <span v-if="progress.online">{{ progress.nickname }} - AR {{ progress.adventureRank }} - WL {{ progress.worldLevel }}</span>
            <span v-else-if="progressError">{{ progressError }}</span>
            <span v-else>Reading your progress...</span>
          </p>
        </div>
        <button @click="loadProgress" class="px-3 py-1.5 rounded-full bg-amber-200/20 border border-amber-200/40 text-xs hover:bg-amber-200/30">
          Refresh progress
        </button>
      </div>

      <div class="flex flex-col sm:flex-row min-h-[28rem]">
        <aside class="sm:w-52 shrink-0 bg-[#ece0cc] border-r border-amber-300/60 py-3">
          <button
            v-for="s in sections"
            :key="s.key"
            @click="section = s.key; openChapter = null; search = ''"
            :class="section === s.key
              ? 'bg-[#f6efe2] text-[#5b4a2f] border-l-4 border-amber-600 font-semibold'
              : 'text-[#7a6a52] border-l-4 border-transparent hover:bg-[#f1e7d5]'"
            class="w-full text-left px-4 py-2.5 text-sm flex items-center gap-2"
          >
            <span class="opacity-70">{{ s.glyph }}</span>{{ s.label }}
          </button>
        </aside>

        <div class="flex-1 p-5">
          <div class="flex items-center justify-between gap-3 flex-wrap">
            <h2 class="text-lg font-semibold text-[#5b4a2f]">{{ section }}</h2>
            <span v-if="!['Domains', 'Enemies'].includes(section)" class="text-xs text-[#8a7a60]">{{ chapterDone }} unlocked</span>
            <input
              v-else
              v-model="search"
              placeholder="Search..."
              class="px-3 py-1.5 rounded-full bg-white/70 text-sm text-[#5b4a2f] border border-amber-300 w-56"
            />
          </div>

          <p v-if="msg" class="mt-3 text-sm font-medium text-[#5b4a2f]">{{ msg }}</p>

          <div v-if="!['Domains', 'Enemies'].includes(section)" class="mt-4 space-y-3">
            <div
              v-for="c in chaptersFor"
              :key="c.id"
              class="rounded-xl border bg-white/70"
              :class="isChapterUnlocked(c) ? 'border-amber-300' : 'border-slate-200 opacity-60'"
            >
              <button @click="toggle(c.id)" class="w-full text-left px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <span class="font-semibold text-[#5b4a2f]">{{ c.title || 'Chapter ' + c.id }}</span>
                  <span class="ml-2 text-xs text-[#8a7a60]">{{ c.taskCount }} tasks</span>
                  <span v-if="!isChapterUnlocked(c)" class="ml-2 text-xs text-rose-500">Unlocks at AR {{ c.unlockLevel }}</span>
                </div>
                <span class="text-[#8a7a60] text-sm">{{ openChapter === c.id ? '&#9650;' : '&#9660;' }}</span>
              </button>

              <div v-if="openChapter === c.id" class="px-4 pb-4">
                <div v-if="c.rewards.length" class="mb-3 flex items-center gap-2 flex-wrap">
                  <span class="text-xs text-[#8a7a60]">Chapter reward:</span>
                  <span
                    v-for="r in c.rewards"
                    :key="r.id"
                    class="text-xs px-2 py-1 rounded-full bg-amber-100 border border-amber-300 text-[#5b4a2f]"
                  >
                    {{ r.name }} x{{ r.count }}
                  </span>
                  <button
                    @click="claim(c.rewards, c.title, 'c' + c.id)"
                    :disabled="busy || claimed.has('c' + c.id)"
                    class="px-3 py-1 rounded-full text-white text-xs"
                    :class="claimed.has('c' + c.id) ? 'bg-slate-400' : 'bg-amber-600 hover:bg-amber-700'"
                  >
                    {{ claimed.has('c' + c.id) ? 'Claimed' : 'Claim' }}
                  </button>
                </div>

                <ul class="divide-y divide-amber-200/70">
                  <li v-for="t in c.tasks" :key="t.id" class="py-2 flex items-start justify-between gap-3">
                    <div class="min-w-0">
                      <p class="text-sm text-[#4a3f2c]">{{ t.description || 'Task ' + t.id }}</p>
                      <p class="text-xs text-[#8a7a60]">
                        goal {{ t.goal }}<span v-for="r in t.rewards" :key="r.id"> - {{ r.name }} x{{ r.count }}</span>
                      </p>
                    </div>
                    <button
                      @click="claim(t.rewards, t.description || 'Task ' + t.id, 't' + t.id)"
                      :disabled="busy || claimed.has('t' + t.id)"
                      class="shrink-0 px-3 py-1 rounded-full text-white text-xs"
                      :class="claimed.has('t' + t.id) ? 'bg-slate-400' : 'bg-[#8a6d3b] hover:bg-[#755c31]'"
                    >
                      {{ claimed.has('t' + t.id) ? 'Claimed' : 'Claim' }}
                    </button>
                  </li>
                </ul>
              </div>
            </div>
            <p v-if="!chaptersFor.length" class="text-sm text-[#8a7a60]">Nothing in this section.</p>
          </div>

          <div v-else-if="section === 'Domains'" class="mt-4 grid gap-3 sm:grid-cols-2">
            <div
              v-for="d in domains"
              :key="d.configId"
              class="rounded-xl border bg-white/70 p-4"
              :class="isDomainCleared(d) ? 'border-emerald-400' : 'border-amber-300'"
            >
              <div class="flex items-start justify-between gap-2">
                <p class="font-semibold text-[#5b4a2f]">{{ d.floors[0]?.name || 'Domain ' + d.entryId }}</p>
                <span v-if="isDomainCleared(d)" class="text-xs text-emerald-600 shrink-0">cleared</span>
              </div>
              <p class="mt-1 text-xs text-[#7a6a52] line-clamp-3">{{ d.description }}</p>
              <p class="mt-2 text-xs text-[#9a8a70]">entry {{ d.entryId }} - {{ d.floors.length }} floor(s)</p>
            </div>
            <p v-if="!domains.length" class="text-sm text-[#8a7a60]">No domains match.</p>
          </div>

          <div v-else class="mt-4 grid gap-3 sm:grid-cols-2">
            <div
              v-for="e in enemies"
              :key="e.id"
              class="rounded-xl border bg-white/70 p-4"
              :class="isEnemySeen(e) ? 'border-emerald-400' : 'border-amber-300'"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="font-semibold text-[#5b4a2f]">
                    {{ e.name || 'Enemy ' + e.id }}
                    <span v-if="isEnemySeen(e)" class="ml-1 text-xs text-emerald-600">{{ enemyKills(e) }} defeated</span>
                  </p>
                  <p class="mt-1 text-xs text-[#7a6a52] line-clamp-3">{{ e.description }}</p>
                  <p class="mt-2 text-xs text-[#9a8a70]">
                    {{ e.category }}<span v-for="r in e.rewards" :key="r.id"> - {{ r.name }} x{{ r.count }}</span>
                  </p>
                </div>
                <button
                  v-if="e.rewards.length"
                  @click="claim(e.rewards, e.name, 'e' + e.id)"
                  :disabled="busy || claimed.has('e' + e.id)"
                  class="shrink-0 px-3 py-1 rounded-full text-white text-xs"
                  :class="claimed.has('e' + e.id) ? 'bg-slate-400' : 'bg-[#6b5a8a] hover:bg-[#5b4c76]'"
                >
                  {{ claimed.has('e' + e.id) ? 'Claimed' : 'Claim' }}
                </button>
              </div>
            </div>
            <p v-if="!enemies.length" class="text-sm text-[#8a7a60]">No enemies match.</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
