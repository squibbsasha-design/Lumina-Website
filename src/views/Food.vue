<script setup>
import { ref, computed, onMounted } from 'vue'
import CuteImg from '../components/CuteImg.vue'
import AddButton from '../components/AddButton.vue'

const foods = ref(null)
const query = ref('')
const onlySpecial = ref(false)
const selected = ref(null)

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

const filtered = computed(() => {
  if (!foods.value) return []
  const q = query.value.trim().toLowerCase()
  return foods.value.filter((f) => {
    if (q && !f.name.toLowerCase().includes(q)) return false
    if (onlySpecial.value && !f.isSpecial) return false
    return true
  })
})

const counts = computed(() => ({
  total: foods.value?.length ?? 0,
  special: foods.value?.filter((f) => f.isSpecial).length ?? 0,
}))

onMounted(async () => {
  try {
    const res = await fetch('/data/foods.json?t=' + Date.now())
    foods.value = res.ok ? await res.json() : null
  } catch {
    foods.value = null
  }
})
</script>

<template>
  <section>
    <h1 class="font-cute text-3xl text-pink-500">Food &amp; Dishes 🍜</h1>
    <p v-if="counts.total" class="mt-1 text-sm text-slate-500">
      {{ counts.total }} dishes — {{ counts.special }} are character specials. Click a dish to see its recipe.
    </p>

    <div class="mt-4 flex flex-wrap gap-2">
      <input v-model="query" placeholder="Search dishes…" class="px-4 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-pink-400" />
      <label class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-pink-200 text-sm text-slate-600 cursor-pointer">
        <input v-model="onlySpecial" type="checkbox" class="accent-pink-500" />
        Special dishes only
      </label>
    </div>

    <div v-if="filtered.length" class="mt-6 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
      <button
        v-for="f in filtered"
        :key="f.id"
        @click="selected = f"
        class="group rounded-xl border border-pink-100 bg-white p-2 text-center hover:border-pink-400 hover:shadow-md transition-all"
      >
        <div class="relative aspect-square bg-pink-50 rounded-lg overflow-hidden">
          <CuteImg :icon="f.icon" :alt="f.name" />
          <span
            v-if="f.isSpecial"
            class="absolute top-0.5 right-0.5 px-1 rounded-full bg-pink-500 text-white text-[8px] font-bold"
            title="Special dish"
          >★</span>
        </div>
        <div class="mt-1 text-[11px] font-medium text-slate-700 leading-tight line-clamp-2">{{ f.name }}</div>
        <div class="text-[10px] text-amber-500">{{ f.rarity }}★</div>
        <div class="mt-1"><AddButton type="item" :id="f.materialId" label="＋ Add" /></div>
      </button>
    </div>

    <div v-else class="mt-8 rounded-2xl border border-dashed border-pink-300 p-8 text-center text-slate-500">No dishes match.</div>

    <!-- Dish detail modal -->
    <div v-if="selected" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="selected = null">
      <div class="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
        <div class="relative flex-none bg-gradient-to-br from-pink-100 to-violet-100 p-6 text-center">
          <div class="mx-auto h-28 w-28 rounded-2xl bg-white overflow-hidden ring-4 ring-pink-200">
            <CuteImg :icon="selected.icon" :alt="selected.name" />
          </div>
          <h2 class="mt-3 font-cute text-2xl text-slate-800">{{ selected.name }}</h2>
          <div class="text-amber-500 text-sm">{{ selected.rarity }}★</div>
          <button class="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/80 text-slate-500 hover:bg-white" @click="selected = null">✕</button>
        </div>

        <div class="overflow-y-auto p-5 space-y-4">
          <div>
            <div class="text-xs font-bold uppercase tracking-wider text-pink-400">Effect</div>
            <p class="mt-1 text-sm text-slate-700">{{ selected.effect || 'No effect.' }}</p>
            <p v-if="selected.description" class="mt-1 text-xs text-slate-500 italic">{{ selected.description }}</p>
          </div>

          <div>
            <div class="text-xs font-bold uppercase tracking-wider text-pink-400">Ingredients needed</div>
            <div v-if="selected.ingredients.length" class="mt-2 flex flex-wrap gap-2">
              <div v-for="ing in selected.ingredients" :key="ing.id" class="flex flex-col items-center w-16">
                <div class="h-12 w-12 rounded-xl bg-pink-50 overflow-hidden ring-1 ring-pink-200">
                  <CuteImg :icon="ing.icon" :alt="ing.name" />
                </div>
                <div class="mt-0.5 text-[10px] text-slate-600 text-center leading-tight">{{ ing.name }}</div>
                <div class="text-[10px] font-bold text-pink-500">×{{ ing.count }}</div>
              </div>
            </div>
            <p v-else class="mt-1 text-xs text-slate-500">None — something you craft, not cook.</p>
          </div>

          <div>
            <div class="text-xs font-bold uppercase tracking-wider text-pink-400">Belongs to</div>
            <div v-if="selected.specialFor.length" class="mt-2 flex flex-wrap gap-2">
              <span
                v-for="c in selected.specialFor"
                :key="c.id"
                class="px-3 py-1 rounded-full bg-gradient-to-r from-pink-100 to-violet-100 text-xs font-semibold text-slate-700"
              >
                💗 {{ c.name }}'s special dish
              </span>
            </div>
            <p v-else class="mt-1 text-sm text-slate-600">A regular dish — no character's special.</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
