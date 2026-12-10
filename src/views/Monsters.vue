<script setup>
import { ref, computed, onMounted } from 'vue'
import CuteImg from '../components/CuteImg.vue'
import AddButton from '../components/AddButton.vue'

const monsters = ref(null)
const query = ref('')
const type = ref('all')
const selected = ref(null)

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

const ELEMENT_COLOR = {
  Pyro: '#f97316',
  Hydro: '#38bdf8',
  Electro: '#a78bfa',
  Cryo: '#7dd3fc',
  Dendro: '#4ade80',
  Geo: '#eab308',
  Anemo: '#34d399',
}

const TYPE_LABEL = {
  MONSTER_BOSS: 'Boss',
  MONSTER_ELITE: 'Elite',
  MONSTER_ORDINARY: 'Ordinary',
  MONSTER_NORMAL: 'Wild',
}

const types = ['MONSTER_BOSS', 'MONSTER_ELITE', 'MONSTER_ORDINARY', 'MONSTER_NORMAL']

const filtered = computed(() => {
  if (!monsters.value) return []
  const q = query.value.trim().toLowerCase()
  return monsters.value.filter((m) => {
    if (q && !m.name.toLowerCase().includes(q)) return false
    if (type.value !== 'all' && m.type !== type.value) return false
    return true
  })
})

onMounted(async () => {
  try {
    const res = await fetch('/data/monsters.json?t=' + Date.now())
    monsters.value = res.ok ? await res.json() : null
  } catch {
    monsters.value = null
  }
})
</script>

<template>
  <section>
    <h1 class="font-cute text-3xl text-pink-500">Monsters &amp; Beasts 👾</h1>
    <p v-if="monsters" class="mt-1 text-sm text-slate-500">
      {{ monsters.length }} creatures from 6.7 data — click one to see drops, locations, and counters.
    </p>

    <div class="mt-4 flex flex-wrap gap-2">
      <input v-model="query" placeholder="Search monsters…" class="px-4 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-pink-400" />
      <select v-model="type" class="px-3 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700">
        <option value="all">All types</option>
        <option v-for="t in types" :key="t" :value="t">{{ TYPE_LABEL[t] }}</option>
      </select>
    </div>

    <div v-if="filtered.length" class="mt-6 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
      <button
        v-for="mo in filtered"
        :key="mo.id"
        @click="selected = mo"
        class="group rounded-xl border border-pink-100 bg-white p-2 text-center hover:border-pink-400 hover:shadow-md transition-all"
      >
        <div class="relative aspect-square bg-pink-50 rounded-lg overflow-hidden">
          <CuteImg :icon="mo.icon" :alt="mo.name" />
          <span
            v-if="mo.element"
            class="absolute top-0.5 left-0.5 h-2.5 w-2.5 rounded-full ring-1 ring-white"
            :style="{ backgroundColor: ELEMENT_COLOR[mo.element] }"
            :title="mo.element"
          ></span>
        </div>
        <div class="mt-1 text-[11px] font-medium text-slate-700 leading-tight line-clamp-2">{{ mo.name }}</div>
        <div class="text-[9px] uppercase tracking-wide text-slate-400">{{ TYPE_LABEL[mo.type] || mo.type }}</div>
        <div class="mt-1"><AddButton type="monster" :id="mo.monsterId" label="＋ Spawn" /></div>
      </button>
    </div>

    <div v-else class="mt-8 rounded-2xl border border-dashed border-pink-300 p-8 text-center text-slate-500">No monsters match.</div>

    <!-- Detail modal -->
    <div v-if="selected" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="selected = null">
      <div class="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
        <div class="relative flex-none bg-gradient-to-br from-violet-100 to-pink-100 p-6 text-center">
          <div class="mx-auto h-28 w-28 rounded-2xl bg-white overflow-hidden ring-4 ring-violet-200">
            <CuteImg :icon="selected.icon" :alt="selected.name" />
          </div>
          <h2 class="mt-3 font-cute text-2xl text-slate-800">{{ selected.name }}</h2>
          <div class="mt-0.5 flex items-center justify-center gap-2 text-xs">
            <span class="px-2 py-0.5 rounded-full bg-white/80 text-slate-600 font-semibold">{{ TYPE_LABEL[selected.type] || selected.type }}</span>
            <span
              v-if="selected.element"
              class="px-2 py-0.5 rounded-full text-white font-semibold"
              :style="{ backgroundColor: ELEMENT_COLOR[selected.element] }"
            >{{ selected.element }}</span>
          </div>
          <p v-if="selected.subtitle" class="mt-1 text-xs text-slate-500 italic">“{{ selected.subtitle }}”</p>
          <button class="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/80 text-slate-500 hover:bg-white" @click="selected = null">✕</button>
        </div>

        <div class="overflow-y-auto p-5 space-y-4">
          <div>
            <div class="text-xs font-bold uppercase tracking-wider text-pink-400">📍 Where to find</div>
            <p class="mt-1 text-sm text-slate-700">{{ selected.region }}</p>
          </div>

          <div>
            <div class="text-xs font-bold uppercase tracking-wider text-pink-400">Drops on defeat</div>
            <div v-if="selected.drops.length" class="mt-2 flex flex-wrap gap-2">
              <div v-for="d in selected.drops" :key="d.id" class="flex flex-col items-center w-16">
                <div class="h-12 w-12 rounded-xl bg-pink-50 overflow-hidden ring-1 ring-pink-200">
                  <CuteImg :icon="d.icon" :alt="d.name" />
                </div>
                <div class="mt-0.5 text-[10px] text-slate-600 text-center leading-tight">{{ d.name }}</div>
              </div>
            </div>
            <p v-else class="mt-1 text-sm text-slate-600">Defeating it yields assorted materials, Mora, and experience.</p>
          </div>

          <div>
            <div class="text-xs font-bold uppercase tracking-wider text-pink-400">💡 Best teams</div>
            <p class="mt-1 text-sm text-slate-700">{{ selected.team }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
