<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { ELEMENT_COLORS } from '../utils/format.js'

const counts = ref({ characters: '—', weapons: '—', artifacts: '—', materials: '—' })
const birthdays = ref([])
const farming = ref(null)

const IMG = (name) => (name ? `https://enka.network/ui/${name}.png` : '')

const sideLinks = [
  { name: 'characters', label: 'Characters', emoji: '🌸' },
  { name: 'weapons', label: 'Weapons', emoji: '⚔️' },
  { name: 'artifacts', label: 'Artifacts', emoji: '🪄' },
  { name: 'materials', label: 'Materials', emoji: '🧪' },
  { name: 'food', label: 'Food & Dishes', emoji: '🍜' },
  { name: 'ingredients', label: 'Ingredients', emoji: '🥬' },
  { name: 'monsters', label: 'Monsters', emoji: '👾' },
  { name: 'server', label: 'Server Controls', emoji: '🛠️' },
]

const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const todayName = dayNames[(new Date().getDay() + 6) % 7]

function upcoming(list, windowDays = 14) {
  const now = new Date()
  return list
    .map((b) => {
      let date = new Date(now.getFullYear(), b.month - 1, b.day)
      if (date < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
        date = new Date(now.getFullYear() + 1, b.month - 1, b.day)
      }
      const days = Math.round((date - now) / 86400000)
      return { ...b, date, days }
    })
    .filter((b) => b.days >= 0 && b.days <= windowDays)
    .sort((a, b) => a.days - b.days)
}

const soonBirthdays = computed(() => upcoming(birthdays.value, 14))

onMounted(async () => {
  try {
    const [c, w, s] = await Promise.all([
      import('../data/characters.json'),
      import('../data/weapons.json'),
      import('../data/artifact-sets.json'),
    ])
    const m = await (await fetch('/data/materials.json?t=' + Date.now())).json()
    counts.value = { characters: c.default.length, weapons: w.default.length, artifacts: s.default.length, materials: m.length }
  } catch {}
  try {
    birthdays.value = await (await fetch('/data/birthdays.json?t=' + Date.now())).json()
  } catch {}
  try {
    farming.value = (await (await fetch('/data/farming.json?t=' + Date.now())).json()).week
  } catch {}
})
</script>

<template>
  <div class="flex gap-6">
    <!-- Sidebar -->
    <aside class="hidden md:block w-44 shrink-0">
      <div class="sticky top-20 space-y-1">
        <div class="mb-4 px-3">
          <span class="font-cute text-2xl text-pink-500">Lumina</span>
        </div>
        <RouterLink
          v-for="l in sideLinks"
          :key="l.name"
          :to="{ name: l.name }"
          class="flex items-center gap-2 px-3 py-2 rounded-full text-sm text-slate-500 hover:text-pink-500 hover:bg-pink-100 transition-colors"
        >
          <span>{{ l.emoji }}</span> {{ l.label }}
        </RouterLink>
      </div>
    </aside>

    <!-- Main -->
    <div class="flex-1 min-w-0">
      <section>
        <h1 class="font-cute text-5xl text-pink-500 drop-shadow-sm">
          Welcome, Traveler ✿
        </h1>
        <p class="mt-2 text-slate-500 max-w-2xl">
          Welcome to Teyvat! This little guide is here to help you explore the world of Genshin —
          characters, dishes, monsters and more — without any of the hard work. 💕
        </p>

        <div class="mt-4 flex flex-wrap gap-2 text-xs">
          <span v-for="(v, k) in counts" :key="k" class="px-3 py-1 rounded-full bg-white border border-pink-200 text-slate-600">
            {{ k }} · <span class="font-semibold text-pink-500">{{ v }}</span>
          </span>
        </div>
      </section>

      <!-- Weekly talent farming -->
      <section v-if="farming" class="mt-8">
        <h2 class="text-xl font-bold text-slate-700">This Week — Talent Farming</h2>
        <p class="text-xs text-slate-400 mb-3">Talent books available each day · <span class="text-pink-500">Today is {{ todayName }}</span></p>
        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          <div
            v-for="day in dayNames"
            :key="day"
            class="rounded-2xl border p-3"
            :class="day === todayName ? 'border-pink-400 bg-pink-50' : 'border-pink-200 bg-white'"
          >
            <div class="text-[10px] uppercase tracking-wider mb-2" :class="day === todayName ? 'text-pink-500' : 'text-slate-400'">
              {{ day }}<span v-if="day === todayName" class="ml-1 font-bold">· today</span>
            </div>
            <ul class="space-y-1">
              <li v-for="b in farming[day]" :key="b.name" class="text-xs text-slate-600">
                {{ b.name }} <span class="text-slate-400">({{ b.city }})</span>
              </li>
              <li v-if="day === 'sunday'" class="text-[10px] text-pink-500 pt-1">Everything is open!</li>
            </ul>
          </div>
        </div>
      </section>

      <!-- Upcoming birthdays -->
      <section v-if="soonBirthdays.length" class="mt-8">
        <h2 class="text-xl font-bold text-slate-700">Upcoming Birthdays</h2>
        <p class="text-xs text-slate-400 mb-3">Characters celebrating in the next 14 days</p>
        <div class="grid sm:grid-cols-2 gap-3">
          <RouterLink
            v-for="b in soonBirthdays"
            :key="b.id"
            :to="{ name: 'character-detail', params: { id: b.id } }"
            class="flex gap-3 rounded-2xl border border-pink-200 bg-white p-3 hover:border-pink-400 hover:shadow-md hover:shadow-pink-200/50 transition-all"
          >
            <div class="w-14 h-14 rounded-xl overflow-hidden bg-pink-50 shrink-0" :style="{ boxShadow: `0 0 14px ${ELEMENT_COLORS[b.element] ?? '#f472b6'}44` }">
              <img v-if="b.icon" :src="IMG(b.icon)" class="w-full h-full object-cover" @error="(e) => (e.target.style.display = 'none')" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-semibold text-slate-700">{{ b.name }}</span>
                <span class="text-xs text-pink-500 font-medium shrink-0">{{ b.days === 0 ? 'Today!' : `in ${b.days} day${b.days === 1 ? '' : 's'}` }}</span>
                <span class="text-xs text-slate-400 shrink-0">{{ b.month }}/{{ b.day }}</span>
              </div>
              <p v-if="b.line" class="mt-1 text-xs text-slate-500 leading-relaxed line-clamp-2">“{{ b.line }}”</p>
            </div>
          </RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>
