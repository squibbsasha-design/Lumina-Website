<script setup>
import { ref, computed, onMounted } from 'vue'
import AddButton from '../components/AddButton.vue'

const sets = ref(null)
const query = ref('')

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

const filtered = computed(() => {
  if (!sets.value) return []
  const q = query.value.trim().toLowerCase()
  return sets.value.filter((s) => (q ? s.name.toLowerCase().includes(q) : true))
})

onMounted(async () => {
  try {
    sets.value = (await import('../data/artifact-sets.json')).default
  } catch {
    sets.value = null
  }
})
</script>

<template>
  <section>
    <h1 class="font-cute text-3xl text-pink-500">Artifacts</h1>
    <p class="mt-1 text-sm text-slate-500">{{ sets ? `${sets.length} artifact sets from 6.7 data` : 'No data yet — run `npm run data`.' }}</p>

    <input v-model="query" placeholder="Search artifact sets…" class="mt-4 px-4 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-pink-400" />

    <div v-if="filtered.length" class="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
      <RouterLink
        v-for="s in filtered"
        :key="s.id"
        :to="{ name: 'artifact-set-detail', params: { id: s.id } }"
        class="group rounded-2xl border border-pink-200 bg-white overflow-hidden hover:border-pink-400 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-200/50 transition-all"
      >
        <div class="relative aspect-square bg-gradient-to-b from-violet-100/60 to-pink-100/60">
          <img v-if="s.icon" :src="IMG(s.icon)" :alt="s.name" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform" @error="(e) => (e.target.style.display = 'none')" />
          <div v-if="!s.icon" class="w-full h-full grid place-items-center text-3xl font-black text-slate-500">{{ s.name[0] }}</div>
          <div class="absolute bottom-0 left-0 right-0 px-1 pb-0.5 flex justify-center text-[9px] text-amber-500 leading-none">{{ '★'.repeat(s.rarity) }}</div>
        </div>
        <div class="p-1.5 text-center">
          <div class="text-xs font-semibold text-slate-700 truncate">{{ s.name }}</div>
          <div class="mt-1"><AddButton type="artifact_set" :id="s.id" label="＋ Add set" /></div>
        </div>
      </RouterLink>
    </div>

    <div v-else class="mt-8 rounded-2xl border border-dashed border-pink-300 p-8 text-center text-slate-500">No artifact sets match.</div>
  </section>
</template>
