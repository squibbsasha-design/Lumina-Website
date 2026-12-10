<script setup>
import { ref, computed, onMounted } from 'vue'
import CuteImg from '../components/CuteImg.vue'
import AddButton from '../components/AddButton.vue'

const materials = ref(null)
const query = ref('')
const type = ref('all')

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

const filtered = computed(() => {
  if (!materials.value) return []
  const q = query.value.trim().toLowerCase()
  return materials.value.filter((m) => {
    if (q && !m.name.toLowerCase().includes(q)) return false
    if (type.value !== 'all' && m.type !== type.value) return false
    return true
  })
})

const types = computed(() => {
  if (!materials.value) return []
  return [...new Set(materials.value.map((m) => m.type))].sort()
})

onMounted(async () => {
  try {
    const res = await fetch('/data/materials.json?t=' + Date.now())
    materials.value = res.ok ? await res.json() : null
  } catch {
    materials.value = null
  }
})
</script>

<template>
  <section>
    <h1 class="font-cute text-3xl text-pink-500">Materials</h1>
    <p class="mt-1 text-sm text-slate-500">{{ materials ? `${materials.length} materials` : 'Loading…' }}</p>

    <div class="mt-4 flex flex-wrap gap-2">
      <input v-model="query" placeholder="Search materials…" class="px-4 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-pink-400" />
      <select v-model="type" class="px-3 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700">
        <option value="all">All types</option>
        <option v-for="t in types" :key="t" :value="t">{{ t }}</option>
      </select>
    </div>

    <div v-if="filtered.length" class="mt-6 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
      <div v-for="m in filtered" :key="m.id" class="group rounded-xl border border-pink-100 bg-white p-2 text-center hover:border-pink-300 transition-colors">
        <div class="relative aspect-square bg-pink-50 rounded-lg overflow-hidden">
          <CuteImg :icon="m.icon" :alt="m.name" />
        </div>
        <div class="mt-1 text-[11px] font-medium text-slate-700 leading-tight line-clamp-2">{{ m.name }}</div>
        <div class="text-[10px] text-amber-500">{{ m.rarity }}★</div>
        <div class="mt-1"><AddButton type="item" :id="m.id" count="99" label="＋ Add" /></div>
      </div>
    </div>

    <div v-else class="mt-8 rounded-2xl border border-dashed border-pink-300 p-8 text-center text-slate-500">No materials match.</div>
  </section>
</template>
