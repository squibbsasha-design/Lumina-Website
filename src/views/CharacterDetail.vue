<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { formatParam, ELEMENT_COLORS } from '../utils/format.js'

const route = useRoute()
const character = ref(null)
const talentLevel = ref(1)
const typed = ref('')
const showDish = ref(false)
let typeTimer = null

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

async function load(id) {
  talentLevel.value = 1
  stopTypewriter()
  typed.value = ''
  try {
    const res = await fetch(`/data/character-detail/${id}.json`)
    character.value = res.ok ? await res.json() : null
    if (character.value?.welcome) startTypewriter()
  } catch {
    character.value = null
  }
}
watch(() => route.params.id, (id) => load(id), { immediate: true })

function startTypewriter() {
  stopTypewriter()
  const line = character.value?.welcome ?? ''
  let i = 0
  typeTimer = setInterval(() => {
    i++
    typed.value = line.slice(0, i)
    if (i >= line.length) stopTypewriter()
  }, 28)
}
function stopTypewriter() {
  if (typeTimer) {
    clearInterval(typeTimer)
    typeTimer = null
  }
}
onUnmounted(stopTypewriter)

const element = computed(() => character.value?.element ?? '')
const color = computed(() => ELEMENT_COLORS[element.value] ?? '#f472b6')

function maxLevel(talent) {
  return talent?.levels?.length ? talent.levels[talent.levels.length - 1].level : 1
}
function showTalent(talent) {
  if (!talent) return
  const level = Math.min(talentLevel.value, maxLevel(talent))
  return talent.levels?.find((l) => l.level === level)
}
function aggregate(items) {
  const map = new Map()
  for (const it of items ?? []) {
    const cur = map.get(it.id) ?? { ...it, count: 0 }
    cur.count += it.count
    map.set(it.id, cur)
  }
  return [...map.values()]
}
</script>

<template>
  <div v-if="character">
    <!-- Full-bleed splash hero (not boxed) with the welcome line "playing" -->
    <section class="relative -mx-4 sm:-mx-6 -mt-6">
      <img
        v-if="character.splash"
        :src="IMG(character.splash)"
        :alt="character.name"
        class="w-full h-[62vh] min-h-[340px] object-cover object-top"
        @error="(e) => (e.target.style.display = 'none')"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-[#fbf5ff] via-[#fbf5ff]/20 to-transparent"></div>

      <div class="absolute bottom-0 left-0 right-0 px-4 sm:px-6 pb-6">
        <div class="flex items-center gap-3">
          <span class="font-cute text-5xl text-slate-800 drop-shadow-sm">{{ character.name }}</span>
          <span v-if="character.element" class="text-xs font-semibold px-2 py-1 rounded-full" :style="{ color, background: `${color}33` }">{{ character.element }}</span>
          <span class="text-lg text-amber-500 font-medium drop-shadow-sm">{{ '★'.repeat(character.rarity) }}</span>
        </div>
        <p class="mt-1 text-sm text-slate-600">{{ character.weaponType }}</p>
        <p v-if="character.welcome" class="mt-3 max-w-2xl text-slate-700 italic text-base leading-relaxed drop-shadow-sm whitespace-pre-line">
          “{{ typed }}<span v-if="typed.length < (character.welcome?.length ?? 0)" class="text-pink-400 animate-pulse">▌</span>”
        </p>
      </div>
    </section>

    <!-- Scroll-down profile -->
    <div class="space-y-8 mt-6">
      <!-- Stats -->
      <section>
        <h2 class="font-cute text-2xl text-pink-500 mb-3">Profile</h2>
        <p v-if="character.description" class="max-w-2xl text-slate-600 leading-relaxed mb-4">{{ character.description }}</p>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 max-w-3xl">
          <div v-for="(label, key) in { hp: 'HP', atk: 'ATK', def: 'DEF', critRate: 'CRIT Rate', critDmg: 'CRIT DMG', chargeEff: 'ER' }" :key="key" class="rounded-xl bg-white border border-pink-200 px-3 py-2">
            <div class="text-[10px] text-slate-400 uppercase">{{ label }}</div>
            <div class="text-sm font-semibold text-slate-700">
              {{ key.endsWith('Rate') || key.endsWith('Dmg') || key === 'chargeEff'
                ? (character.baseStats[key] * 100).toFixed(0) + '%'
                : character.baseStats[key] }}
            </div>
          </div>
        </div>
      </section>

      <!-- Special dish -->
      <section v-if="character.specialDish" class="flex items-center gap-4 rounded-2xl border border-pink-200 bg-white p-4 max-w-3xl cursor-pointer hover:border-pink-400 hover:shadow-md transition-all" @click="showDish = true">
        <div class="w-16 h-16 rounded-2xl overflow-hidden bg-pink-50 shrink-0">
          <img v-if="character.specialDish.icon" :src="IMG(character.specialDish.icon)" :alt="character.specialDish.name" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" />
        </div>
        <div>
          <div class="text-[10px] uppercase text-slate-400">Special Dish · click for details</div>
          <div class="font-semibold text-slate-700">{{ character.specialDish.name }}</div>
        </div>
      </section>

      <!-- Level / Ascension -->
      <section v-if="character.ascension?.length">
        <h2 class="font-cute text-2xl text-pink-500 mb-3">Level &amp; Ascension</h2>
        <p class="text-xs text-slate-400 mb-3">Levels and ascension materials to max this character</p>
        <div class="overflow-x-auto rounded-2xl border border-pink-200">
          <table class="w-full text-sm">
            <thead class="bg-pink-50 text-slate-500 text-left">
              <tr><th class="px-3 py-2">Asc</th><th class="px-3 py-2">Max Lv</th><th class="px-3 py-2">Bonus</th><th class="px-3 py-2">Materials</th></tr>
            </thead>
            <tbody class="divide-y divide-pink-100">
              <tr v-for="a in character.ascension" :key="a.level" class="bg-white/60">
                <td class="px-3 py-2 text-slate-400">{{ a.level }}</td>
                <td class="px-3 py-2 font-semibold text-slate-700">{{ a.unlockMaxLevel }}</td>
                <td class="px-3 py-2 text-slate-600">
                  <span v-if="a.bonus.length">{{ a.bonus.map((b) => `${b.name} ${b.value}`).join(', ') }}</span>
                  <span v-else class="text-slate-400">—</span>
                </td>
                <td class="px-3 py-2 text-slate-600">
                  <span v-if="a.materials.length">{{ a.materials.map((m) => `${m.name}×${m.count}`).join(', ') }}</span>
                  <span v-else class="text-slate-400">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Talents / skills -->
      <section>
        <div class="flex items-center justify-between">
          <h2 class="font-cute text-2xl text-pink-500">Skills</h2>
          <label class="flex items-center gap-2 text-sm text-slate-500">
            Level
            <input type="range" min="1" :max="15" v-model.number="talentLevel" class="w-40 accent-pink-500" />
            <span class="font-semibold text-slate-700">{{ talentLevel }}</span>
          </label>
        </div>
        <p class="text-xs text-slate-400 mb-3">Normal Attack, Elemental Skill, and Elemental Burst</p>
        <div class="grid md:grid-cols-3 gap-4">
          <div v-for="(talent, key) in character.talents" :key="key" class="rounded-2xl border border-pink-200 bg-white p-4">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-xl overflow-hidden bg-pink-100">
                <img v-if="talent?.icon" :src="IMG(talent.icon)" :alt="talent.name" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" />
              </div>
              <div>
                <div class="text-[10px] uppercase tracking-wider text-slate-400">{{ key }}</div>
                <div class="font-semibold text-slate-700">{{ talent?.name }}</div>
              </div>
            </div>
            <p v-if="talent?.description" class="mt-3 text-sm text-slate-500 leading-relaxed">{{ talent.description }}</p>
            <div class="mt-3 flex gap-3 text-xs text-slate-400">
              <span v-if="talent?.cdTime">CD: {{ talent.cdTime }}s</span>
              <span v-if="talent?.costElemVal">{{ talent.costElemVal }} Energy</span>
            </div>
            <div v-if="talent?.levels?.length" class="mt-3 border-t border-pink-100 pt-3">
              <div class="text-xs text-slate-400 mb-1">Level {{ talentLevel }} / {{ maxLevel(talent) }}</div>
              <ul class="space-y-1">
                <li v-for="(p, i) in showTalent(talent)?.params ?? []" :key="i" class="text-sm text-slate-600">{{ formatParam(p, showTalent(talent)?.values) }}</li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Passives -->
        <div v-if="character.passives?.length" class="mt-6">
          <h3 class="font-bold text-slate-700 mb-3">Passive Talents</h3>
          <div class="grid md:grid-cols-3 gap-4">
            <div v-for="(p, i) in character.passives" :key="i" class="rounded-2xl border border-pink-200 bg-white p-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl overflow-hidden bg-pink-100">
                  <img v-if="p.icon" :src="IMG(p.icon)" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" />
                </div>
                <div>
                  <div class="text-[10px] uppercase text-slate-400">{{ p.unlockPromote >= 4 ? 'Ascension 4' : p.unlockPromote === 1 ? 'Ascension 1' : 'Passive' }}</div>
                  <div class="font-semibold text-slate-700">{{ p.name }}</div>
                </div>
              </div>
              <p class="mt-3 text-sm text-slate-500 leading-relaxed">{{ p.description }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Constellations -->
      <section v-if="character.constellations?.length">
        <h2 class="font-cute text-2xl text-pink-500 mb-3">Constellations</h2>
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div v-for="(c, i) in character.constellations" :key="i" class="rounded-2xl border border-pink-200 bg-white p-4">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl overflow-hidden bg-violet-100">
                <img v-if="c.icon" :src="IMG(c.icon)" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" />
              </div>
              <div>
                <div class="text-[10px] uppercase text-pink-500">C{{ i + 1 }}</div>
                <div class="font-semibold text-slate-700">{{ c.name }}</div>
              </div>
            </div>
            <p class="mt-3 text-sm text-slate-500 leading-relaxed whitespace-pre-line">{{ c.description }}</p>
          </div>
        </div>
      </section>

      <!-- Materials -->
      <section v-if="character.materials">
        <h2 class="font-cute text-2xl text-pink-500 mb-1">Materials</h2>
        <p class="text-xs text-slate-400 mb-3">Everything needed to max ascension (90) and all talents (10).</p>
        <div class="grid md:grid-cols-2 gap-4">
          <div class="rounded-2xl border border-pink-200 bg-white p-4">
            <h3 class="font-semibold text-slate-700 mb-3">Ascension (to Lv. 90)</h3>
            <div v-if="aggregate(character.materials.ascension).length" class="flex flex-wrap gap-2">
              <div v-for="m in aggregate(character.materials.ascension)" :key="m.id" class="flex items-center gap-2 rounded-full bg-pink-50 px-2 py-1">
                <div class="w-7 h-7 rounded-full overflow-hidden bg-white"><img v-if="m.icon" :src="IMG(m.icon)" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" /></div>
                <span class="text-xs text-slate-600">{{ m.name }}</span>
                <span class="text-xs font-semibold text-pink-500">×{{ m.count }}</span>
              </div>
            </div>
            <div v-else class="text-sm text-slate-400">—</div>
          </div>
          <div v-for="(items, key) in character.materials.talents" :key="key" class="rounded-2xl border border-pink-200 bg-white p-4">
            <h3 class="font-semibold text-slate-700 mb-3 capitalize">{{ key }} (to Lv. 10)</h3>
            <div v-if="aggregate(items).length" class="flex flex-wrap gap-2">
              <div v-for="m in aggregate(items)" :key="m.id" class="flex items-center gap-2 rounded-full bg-pink-50 px-2 py-1">
                <div class="w-7 h-7 rounded-full overflow-hidden bg-white"><img v-if="m.icon" :src="IMG(m.icon)" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" /></div>
                <span class="text-xs text-slate-600">{{ m.name }}</span>
                <span class="text-xs font-semibold text-pink-500">×{{ m.count }}</span>
              </div>
            </div>
            <div v-else class="text-sm text-slate-400">—</div>
          </div>
        </div>
      </section>
    </div>

    <!-- Special dish modal -->
    <div v-if="showDish && character.specialDish" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40" @click="showDish = false">
      <div class="rounded-3xl bg-white border border-pink-200 p-6 max-w-sm w-full shadow-xl" @click.stop>
        <div class="flex items-center gap-4">
          <div class="w-20 h-20 rounded-2xl overflow-hidden bg-pink-50 shrink-0">
            <img v-if="character.specialDish.icon" :src="IMG(character.specialDish.icon)" :alt="character.specialDish.name" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" />
          </div>
          <div>
            <div class="text-[10px] uppercase text-slate-400">Special Dish</div>
            <div class="font-cute text-2xl text-pink-500">{{ character.specialDish.name }}</div>
            <div class="text-amber-500 text-sm">{{ '★'.repeat(character.specialDish.rarity) }}</div>
          </div>
        </div>
        <p v-if="character.specialDish.description" class="mt-4 text-sm text-slate-600 leading-relaxed">{{ character.specialDish.description }}</p>
        <div v-if="character.specialDish.effect" class="mt-3 rounded-2xl bg-pink-50 p-3 text-sm text-slate-700">{{ character.specialDish.effect }}</div>
        <button class="mt-5 w-full rounded-full bg-pink-100 text-pink-600 py-2 text-sm font-semibold hover:bg-pink-200 transition-colors" @click="showDish = false">
          Close
        </button>
      </div>
    </div>
  </div>

  <div v-else class="p-8 text-center text-slate-500">Character not found.</div>
</template>
