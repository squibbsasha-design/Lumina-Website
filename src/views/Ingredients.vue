<script setup>
import { ref, computed, onMounted } from 'vue'
import CuteImg from '../components/CuteImg.vue'
import AddButton from '../components/AddButton.vue'

const ingredients = ref(null)
const query = ref('')
const selected = ref(null)

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

const filtered = computed(() => {
  if (!ingredients.value) return []
  const q = query.value.trim().toLowerCase()
  if (!q) return ingredients.value
  return ingredients.value.filter((i) => i.name.toLowerCase().includes(q))
})

onMounted(async () => {
  try {
    const res = await fetch('/data/ingredients.json?t=' + Date.now())
    ingredients.value = res.ok ? await res.json() : null
  } catch {
    ingredients.value = null
  }
})
</script>

<template>
  <section>
    <h1 class="font-cute text-3xl text-pink-500">Cooking Ingredients 🥬</h1>
    <p v-if="ingredients" class="mt-1 text-sm text-slate-500">
      {{ ingredients.length }} ingredients used in recipes — click one to see where to find it.
    </p>

    <div class="mt-4">
      <input v-model="query" placeholder="Search ingredients…" class="px-4 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-pink-400" />
    </div>

    <div v-if="filtered.length" class="mt-6 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
      <button
        v-for="i in filtered"
        :key="i.id"
        @click="selected = i"
        class="group rounded-xl border border-pink-100 bg-white p-2 text-center hover:border-pink-400 hover:shadow-md transition-all"
      >
        <div class="relative aspect-square bg-pink-50 rounded-lg overflow-hidden">
          <CuteImg :icon="i.icon" :alt="i.name" />
        </div>
        <div class="mt-1 text-[11px] font-medium text-slate-700 leading-tight line-clamp-2">{{ i.name }}</div>
        <div class="text-[10px] text-amber-500">{{ i.rarity }}★</div>
        <div class="mt-1"><AddButton type="item" :id="i.id" count="99" label="＋ Add" /></div>
      </button>
    </div>

    <div v-else class="mt-8 rounded-2xl border border-dashed border-pink-300 p-8 text-center text-slate-500">No ingredients match.</div>

    <!-- Detail modal -->
    <div v-if="selected" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="selected = null">
      <div class="w-full max-w-sm rounded-3xl bg-white shadow-2xl overflow-hidden">
        <div class="relative bg-gradient-to-br from-pink-100 to-violet-100 p-6 text-center">
          <div class="mx-auto h-24 w-24 rounded-2xl bg-white overflow-hidden ring-4 ring-pink-200">
            <CuteImg :icon="selected.icon" :alt="selected.name" />
          </div>
          <h2 class="mt-3 font-cute text-2xl text-slate-800">{{ selected.name }}</h2>
          <div class="text-amber-500 text-sm">{{ selected.rarity }}★</div>
          <button class="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/80 text-slate-500 hover:bg-white" @click="selected = null">✕</button>
        </div>
        <div class="p-5">
          <div class="text-xs font-bold uppercase tracking-wider text-pink-400">📍 Where to find</div>
          <p class="mt-1 text-sm text-slate-700">{{ selected.source || 'Found across Teyvat.' }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
