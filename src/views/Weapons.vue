<script setup>
import { ref, computed, onMounted } from 'vue'
import CuteImg from '../components/CuteImg.vue'
import AddButton from '../components/AddButton.vue'

const weapons = ref(null)
const query = ref('')
const type = ref('all')
const rarity = ref('all')

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

const RARITY_COLOR = { 5: '#f59e0b', 4: '#8b5cf6', 3: '#0ea5e9' }
const types = ['Sword', 'Claymore', 'Polearm', 'Catalyst', 'Bow']

const filtered = computed(() => {
  if (!weapons.value) return []
  const q = query.value.trim().toLowerCase()
  return weapons.value.filter((w) => {
    if (q && !w.name.toLowerCase().includes(q)) return false
    if (type.value !== 'all' && w.weaponType !== type.value) return false
    if (rarity.value !== 'all' && w.rarity !== Number(rarity.value)) return false
    return true
  })
})

onMounted(async () => {
  try {
    weapons.value = (await import('../data/weapons.json')).default
  } catch {
    weapons.value = null
  }
})
</script>

<template>
  <section>
    <h1 class="font-cute text-3xl text-pink-500">Weapons</h1>
    <p class="mt-1 text-sm text-slate-500">{{ weapons ? `${weapons.length} weapons from 6.7 data` : 'No data yet — run `npm run data`.' }}</p>

    <div class="mt-4 flex flex-wrap gap-2">
      <input v-model="query" placeholder="Search weapons…" class="px-4 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-pink-400" />
      <select v-model="type" class="px-3 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700">
        <option value="all">All types</option>
        <option v-for="t in types" :key="t" :value="t">{{ t }}</option>
      </select>
      <select v-model="rarity" class="px-3 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700">
        <option value="all">All rarities</option>
        <option v-for="r in [5, 4, 3]" :key="r" :value="r">{{ r }}★</option>
      </select>
    </div>

    <div v-if="filtered.length" class="mt-6 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
      <RouterLink
        v-for="w in filtered"
        :key="w.id"
        :to="{ name: 'weapon-detail', params: { id: w.id } }"
        class="group rounded-2xl border border-pink-200 bg-white overflow-hidden hover:border-pink-400 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-200/50 transition-all"
      >
        <div class="relative aspect-square bg-gradient-to-b from-pink-100/60 to-violet-100/60" :style="{ boxShadow: `inset 0 0 0 1px ${RARITY_COLOR[w.rarity] ?? '#f9a8d4'}55` }">
          <CuteImg :icon="w.icon" :alt="w.name" />
          <div class="absolute bottom-0 left-0 right-0 px-1 pb-0.5 flex justify-center text-[9px] leading-none" :style="{ color: RARITY_COLOR[w.rarity] ?? '#888' }">{{ '★'.repeat(w.rarity) }}</div>
        </div>
        <div class="p-1.5 text-center">
          <div class="text-xs font-semibold text-slate-700 truncate">{{ w.name }}</div>
          <div class="text-[10px] text-slate-400">{{ w.weaponType }}</div>
          <div class="mt-1"><AddButton type="weapon" :id="w.id" label="＋ Add" /></div>
        </div>
      </RouterLink>
    </div>

    <div v-else class="mt-8 rounded-2xl border border-dashed border-pink-300 p-8 text-center text-slate-500">No weapons match.</div>
  </section>
</template>
