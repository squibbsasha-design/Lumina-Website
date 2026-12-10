<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const query = ref('')
const focus = ref(false)
const characters = ref([])
const weapons = ref([])
const sets = ref([])
const loaded = ref(false)

async function ensureLoaded() {
  if (loaded.value) return
  loaded.value = true
  try {
    const [c, w, s] = await Promise.all([
      import('../data/characters.json'),
      import('../data/weapons.json'),
      import('../data/artifact-sets.json'),
    ])
    characters.value = c.default
    weapons.value = w.default
    sets.value = s.default
  } catch {
    loaded.value = true
  }
}

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return null
  const pick = (list) => list.filter((x) => x.name.toLowerCase().includes(q)).slice(0, 4)
  return {
    characters: pick(characters.value),
    weapons: pick(weapons.value),
    sets: pick(sets.value),
  }
})

function go(route) {
  query.value = ''
  focus.value = false
  router.push(route)
}

function onKeydown(e) {
  if (e.key === 'Enter' && results.value) {
    const r = results.value
    if (r.characters.length) return go({ name: 'character-detail', params: { id: r.characters[0].id } })
    if (r.weapons.length) return go({ name: 'weapon-detail', params: { id: r.weapons[0].id } })
    if (r.sets.length) return go({ name: 'artifact-set-detail', params: { id: r.sets[0].id } })
  }
  if (e.key === 'Escape') focus.value = false
}

watch(() => query.value, () => query.value && ensureLoaded())
</script>

<template>
  <div class="relative flex-1 max-w-md">
    <input
      v-model="query"
      @focus="focus = true; ensureLoaded()"
      @blur="setTimeout(() => (focus = false), 150)"
      @keydown="onKeydown"
      placeholder="Search characters, weapons, artifacts…"
      class="w-full px-4 py-2 rounded-full bg-white border border-pink-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-pink-400"
    />
    <div v-if="focus && results" class="absolute top-full mt-2 w-full rounded-2xl border border-pink-200 bg-white shadow-lg overflow-hidden z-20">
      <template v-if="results.characters.length || results.weapons.length || results.sets.length">
        <div v-for="(group, key) in [['Characters', results.characters], ['Weapons', results.weapons], ['Artifact Sets', results.sets]]" :key="key">
          <div v-if="group[1].length" class="px-3 pt-2 text-[10px] uppercase tracking-wider text-slate-400">{{ group[0] }}</div>
          <button
            v-for="item in group[1]"
            :key="item.id"
            class="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-pink-50"
            @mousedown.prevent="go(
              group[0] === 'Characters' ? { name: 'character-detail', params: { id: item.id } }
              : group[0] === 'Weapons' ? { name: 'weapon-detail', params: { id: item.id } }
              : { name: 'artifact-set-detail', params: { id: item.id } }
            )"
          >
            <span class="text-xs text-slate-700">{{ item.name }}</span>
            <span class="ml-auto text-[10px] text-amber-500">{{ '★'.repeat(item.rarity) }}</span>
          </button>
        </div>
      </template>
      <div v-else class="px-3 py-3 text-sm text-slate-500">No results.</div>
    </div>
  </div>
</template>
