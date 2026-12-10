<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { formatParam } from '../utils/format.js'

const route = useRoute()
const weapon = ref(null)
const tab = ref('overview')
const refineLevel = ref(1)

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

async function load(id) {
  refineLevel.value = 1
  tab.value = 'overview'
  try {
    const res = await fetch(`/data/weapon-detail/${id}.json`)
    weapon.value = res.ok ? await res.json() : null
  } catch {
    weapon.value = null
  }
}
watch(() => route.params.id, (id) => load(id), { immediate: true })

const refinement = computed(() => weapon.value?.refinement?.find((r) => r.level === refineLevel.value))
const rarityColor = computed(() =>
  weapon.value?.rarity === 5 ? '#f59e0b' : weapon.value?.rarity === 4 ? '#8b5cf6' : '#0ea5e9',
)
const tabs = ['overview', 'ascension']
</script>

<template>
  <section v-if="weapon" class="space-y-6">
    <!-- Header -->
    <header class="flex flex-col sm:flex-row gap-5">
      <div class="shrink-0 w-24 h-24 rounded-2xl overflow-hidden ring-4 ring-pink-200 bg-white" :style="{ boxShadow: `0 0 24px ${rarityColor}44` }">
        <img v-if="weapon.icon" :src="IMG(weapon.icon)" :alt="weapon.name" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" />
      </div>
      <div class="flex-1">
        <div class="flex items-center gap-3 flex-wrap">
          <h1 class="font-cute text-4xl text-slate-800">{{ weapon.name }}</h1>
          <span class="text-sm font-medium" :style="{ color: rarityColor }">{{ '★'.repeat(weapon.rarity) }}</span>
          <span class="text-xs px-2 py-1 rounded-full bg-pink-100 text-pink-600">{{ weapon.weaponType }}</span>
        </div>
      </div>
    </header>

    <!-- Tabs -->
    <nav class="flex gap-1 border-b border-pink-200">
      <button v-for="t in tabs" :key="t" @click="tab = t"
        class="px-4 py-2 text-sm capitalize text-slate-500 hover:text-pink-500 border-b-2 transition-colors"
        :class="tab === t ? '!text-pink-500 border-pink-400' : 'border-transparent'">
        {{ t }}
      </button>
    </nav>

    <!-- Overview -->
    <section v-if="tab === 'overview'" class="space-y-6">
      <p v-if="weapon.description" class="max-w-2xl text-slate-600 leading-relaxed">{{ weapon.description }}</p>

      <div class="grid grid-cols-2 gap-2 max-w-md">
        <div class="rounded-xl bg-white border border-pink-200 px-3 py-2">
          <div class="text-[10px] text-slate-400 uppercase">Base ATK</div>
          <div class="text-sm font-semibold text-slate-700">{{ weapon.baseAtk.level1 }} → {{ weapon.baseAtk.level90 }}</div>
        </div>
        <div v-if="weapon.subStat" class="rounded-xl bg-white border border-pink-200 px-3 py-2">
          <div class="text-[10px] text-slate-400 uppercase">{{ weapon.subStat.name }}</div>
          <div class="text-sm font-semibold text-slate-700">{{ (weapon.subStat.level1 * 100).toFixed(1) }}% → {{ (weapon.subStat.level90 * 100).toFixed(1) }}%</div>
        </div>
      </div>

      <div v-if="weapon.refinement?.length">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-xl font-bold text-slate-700">Passive</h2>
          <label class="flex items-center gap-2 text-sm text-slate-500">
            Refinement
            <input type="range" min="1" :max="weapon.refinement.length" v-model.number="refineLevel" class="w-32 accent-pink-500" />
            <span class="font-semibold text-slate-700">R{{ refineLevel }}</span>
          </label>
        </div>
        <div class="rounded-2xl border border-pink-200 bg-white p-4">
          <div class="font-semibold text-slate-700">{{ refinement?.name }}</div>
          <p class="mt-2 text-sm text-slate-500 leading-relaxed">{{ formatParam(refinement?.description ?? '', refinement?.values) }}</p>
        </div>
      </div>
    </section>

    <!-- Ascension -->
    <section v-if="tab === 'ascension' && weapon.ascension?.length" class="space-y-4">
      <h2 class="text-xl font-bold text-slate-700">Ascension</h2>
      <div class="overflow-x-auto rounded-2xl border border-pink-200">
        <table class="w-full text-sm">
          <thead class="bg-pink-50 text-slate-500 text-left">
            <tr><th class="px-3 py-2">Asc</th><th class="px-3 py-2">Max Lv</th><th class="px-3 py-2">Materials</th></tr>
          </thead>
          <tbody class="divide-y divide-pink-100">
            <tr v-for="a in weapon.ascension" :key="a.level" class="bg-white/60">
              <td class="px-3 py-2 text-slate-400">{{ a.level }}</td>
              <td class="px-3 py-2 font-semibold text-slate-700">{{ a.unlockMaxLevel }}</td>
              <td class="px-3 py-2 text-slate-600">
                <span v-if="a.materials.length">{{ a.materials.map((m) => `${m.name}×${m.count}`).join(', ') }}</span>
                <span v-else class="text-slate-400">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </section>

  <div v-else class="p-8 text-center text-slate-500">Weapon not found.</div>
</template>
