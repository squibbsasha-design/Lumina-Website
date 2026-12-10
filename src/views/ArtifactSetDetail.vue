<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const set = ref(null)

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

async function load(id) {
  try {
    const res = await fetch(`/data/artifact-set/${id}.json`)
    set.value = res.ok ? await res.json() : null
  } catch {
    set.value = null
  }
}
watch(() => route.params.id, (id) => load(id), { immediate: true })
</script>

<template>
  <section v-if="set" class="space-y-6">
    <header class="flex flex-col sm:flex-row gap-5">
      <div class="shrink-0 w-24 h-24 rounded-2xl overflow-hidden ring-4 ring-pink-200 bg-white" :style="{ boxShadow: `0 0 24px #c084fc44` }">
        <img v-if="set.icon" :src="IMG(set.icon)" :alt="set.name" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" />
      </div>
      <div class="flex-1">
        <div class="flex items-center gap-3">
          <h1 class="font-cute text-4xl text-slate-800">{{ set.name }}</h1>
          <span class="text-sm text-amber-500 font-medium">{{ '★'.repeat(set.rarity) }}</span>
        </div>
      </div>
    </header>

    <section>
      <h2 class="text-xl font-bold text-slate-700 mb-3">Set Bonuses</h2>
      <div class="grid gap-3">
        <div v-for="b in set.bonuses" :key="b.pieces" class="rounded-2xl border border-pink-200 bg-white p-4">
          <div class="font-semibold text-slate-700">{{ b.pieces }}-Piece Set Bonus</div>
          <p class="mt-1 text-sm text-slate-500">{{ b.description }}</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="text-xl font-bold text-slate-700 mb-3">Pieces</h2>
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div v-for="p in set.pieces" :key="p.type" class="rounded-2xl border border-pink-200 bg-white p-3 text-center">
          <div class="mx-auto w-16 h-16 rounded-xl overflow-hidden bg-pink-50">
            <img v-if="p.icon" :src="IMG(p.icon)" :alt="p.name" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" />
          </div>
          <div class="mt-2 text-[10px] uppercase text-slate-400">{{ p.type }}</div>
          <div class="text-sm font-medium text-slate-700">{{ p.name }}</div>
        </div>
      </div>
    </section>
  </section>

  <div v-else class="p-8 text-center text-slate-500">Artifact set not found.</div>
</template>
