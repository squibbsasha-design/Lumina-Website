<script setup>
import { ref, computed, onMounted } from 'vue'
import { ELEMENT_COLORS } from '../utils/format.js'
import AddButton from '../components/AddButton.vue'

const characters = ref(null)
const query = ref('')
const element = ref('all')
const rarity = ref('all')
const weaponType = ref('all')

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

const RARITY_COLOR = { 5: '#f59e0b', 4: '#8b5cf6', 3: '#0ea5e9', 2: '#10b981', 1: '#94a3b8' }

const elements = ['Pyro', 'Hydro', 'Anemo', 'Electro', 'Dendro', 'Cryo', 'Geo']
const weapons = ['Sword', 'Claymore', 'Polearm', 'Catalyst', 'Bow']

const filtered = computed(() => {
  if (!characters.value) return []
  const q = query.value.trim().toLowerCase()
  return characters.value.filter((c) => {
    if (q && !c.name.toLowerCase().includes(q)) return false
    if (element.value !== 'all' && c.element !== element.value) return false
    if (rarity.value !== 'all' && c.rarity !== Number(rarity.value)) return false
    if (weaponType.value !== 'all' && c.weaponType !== weaponType.value) return false
    return true
  })
})

onMounted(async () => {
  try {
    characters.value = (await import('../data/characters.json')).default
  } catch {
    characters.value = null
  }
})
</script>

<template>
  <section>
    <h1 class="font-cute text-3xl text-pink-500">Characters</h1>
    <p class="mt-1 text-sm text-slate-500">{{ characters ? `${characters.length} characters from 6.7 data` : 'No data yet — run `npm run data`.' }}</p>

    <div class="mt-4 flex flex-wrap gap-2">
      <input v-model="query" placeholder="Search characters…" class="px-4 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-pink-400" />
      <select v-model="element" class="px-3 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700">
        <option value="all">All elements</option>
        <option v-for="e in elements" :key="e" :value="e">{{ e }}</option>
      </select>
      <select v-model="rarity" class="px-3 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700">
        <option value="all">All rarities</option>
        <option v-for="r in [5, 4]" :key="r" :value="r">{{ r }}★</option>
      </select>
      <select v-model="weaponType" class="px-3 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700">
        <option value="all">All weapons</option>
        <option v-for="w in weapons" :key="w" :value="w">{{ w }}</option>
      </select>
    </div>

    <div v-if="filtered.length" class="mt-6 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
      <RouterLink
        v-for="c in filtered"
        :key="c.id"
        :to="{ name: 'character-detail', params: { id: c.id } }"
        class="group rounded-2xl border border-pink-200 bg-white overflow-hidden hover:border-pink-400 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-200/50 transition-all"
      >
        <div class="relative aspect-square bg-gradient-to-b from-pink-100/60 to-violet-100/60" :style="{ boxShadow: `inset 0 0 0 1px ${RARITY_COLOR[c.rarity] ?? '#f9a8d4'}55` }">
          <img v-if="c.icon" :src="IMG(c.icon)" :alt="c.name" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform" @error="(e) => (e.target.style.display = 'none')" />
          <div v-if="!c.icon" class="w-full h-full grid place-items-center text-3xl font-black" :style="{ color: ELEMENT_COLORS[c.element] ?? '#888' }">{{ c.name[0] }}</div>
          <div class="absolute bottom-0 left-0 right-0 px-1 pb-0.5 flex justify-center text-[9px] leading-none" :style="{ color: RARITY_COLOR[c.rarity] ?? '#888' }">{{ '★'.repeat(c.rarity) }}</div>
        </div>
        <div class="p-1.5 text-center">
          <div class="text-xs font-semibold text-slate-700 truncate">{{ c.name }}</div>
          <div class="text-[10px]" :style="{ color: ELEMENT_COLORS[c.element] ?? '#888' }">{{ c.element }}</div>
          <div class="mt-1"><AddButton type="char" :id="c.id" label="＋ Add" /></div>
        </div>
      </RouterLink>
    </div>

    <div v-else class="mt-8 rounded-2xl border border-dashed border-pink-300 p-8 text-center text-slate-500">
      {{ characters ? 'No characters match your filters.' : 'Character data will appear here once the pipeline is run.' }}
    </div>
  </section>
</template>
