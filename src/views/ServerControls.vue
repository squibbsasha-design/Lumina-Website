<script setup>
import { ref, computed, onMounted } from 'vue'
import { getUid, setUid, control, grant, apiGet, session } from '../utils/serverApi.js'

const uid = ref(getUid())
const accounts = ['10005', '10007'] // admin quick-targets only
function useAccount(a) {
  uid.value = String(a)
  setUid(String(a))
  msg.value = `Commands now target UID ${a} (make sure THIS account is the one logged into the game)`
  setTimeout(() => (msg.value = ''), 4000)
}
const msg = ref('')
const busy = ref(false)
const questId = ref('')
const quests = ref([])
const questFilter = ref('')
const showQuests = ref(false)
const triggerId = ref('')
const level = ref('60')
const worldLevel = ref('8')
const god = ref(false)
const fly = ref(false)
const element = ref('anemo')
const elements = ['anemo', 'geo', 'electro', 'dendro', 'hydro', 'pyro', 'cryo']
const timeOfDay = ref('12:00')
const daysSkip = ref('0')
const timePresets = [
  { label: 'Dawn', time: '06:00' },
  { label: 'Noon', time: '12:00' },
  { label: 'Dusk', time: '18:00' },
  { label: 'Night', time: '00:00' },
]

// Interiors - the Cathedral, taverns, houses. Loaded from the server so the list matches the
// world's own doorway data rather than being typed out here.
const places = ref([])
const placeFilter = ref('')
const showPlaces = ref(false)
const placesLoaded = ref(false)
const sceneId = ref('')

const filteredPlaces = computed(() => {
  const q = placeFilter.value.trim().toLowerCase()
  const list = q
    ? places.value.filter((p) => (p.name || '').toLowerCase().includes(q) || String(p.scene).includes(q))
    : places.value
  return list.slice(0, 80)
})

async function loadPlaces() {
  showPlaces.value = !showPlaces.value
  if (placesLoaded.value) return
  try {
    const data = await apiGet('/lumina/places')
    places.value = data.places || []
    placesLoaded.value = true
    if (!data.ok && data.error) msg.value = '✗ ' + data.error
  } catch {
    msg.value = '✗ Could not reach the server'
  }
}

// The arrival position matters: an interior entered at your outdoor coordinates drops you
// through the floor, so the doorway's own landing spot goes with the scene id.
function goToPlace(p) {
  showPlaces.value = false
  run('teleport', { scene: p.scene, x: p.x, y: p.y, z: p.z }, `Entered ${p.name}`)
}

function goToScene() {
  const id = parseInt(sceneId.value)
  if (!id) {
    msg.value = 'Enter a scene id'
    return
  }
  run('teleport', { scene: id }, `Moved to scene ${id}`)
}

const filteredQuests = computed(() => {
  const q = questFilter.value.trim().toLowerCase()
  if (!q) return quests.value.slice(0, 60)
  return quests.value.filter((x) => String(x.id).includes(q) || (x.name || '').toLowerCase().includes(q)).slice(0, 60)
})

async function loadQuests() {
  showQuests.value = !showQuests.value
  if (!quests.value.length) {
    try {
      const data = await apiGet('/lumina/quests', session.admin ? { uid: uid.value } : {})
      quests.value = Array.isArray(data) ? data : (data.quests || [])
      if (!data.ok && data.error) msg.value = '✗ ' + data.error
    } catch {
      msg.value = '✗ Could not reach the server'
    }
  }
}

function pickQuest(q) {
  questId.value = String(q.id)
  showQuests.value = false
}

async function run(action, extra = {}, okText = 'Done') {
  busy.value = true
  msg.value = ''
  try {
    const res = await control(uid.value, action, extra)
    msg.value = res?.ok ? `✓ ${okText}` : `✗ ${res?.error || 'failed'}`
  } catch {
    msg.value = '✗ Could not reach the server'
  }
  busy.value = false
  setTimeout(() => (msg.value = ''), 3000)
}

async function setTime(value) {
  const time = value || timeOfDay.value
  if (!/^\d{1,2}:\d{2}$/.test(time)) {
    msg.value = 'Enter a time like 18:30'
    return
  }
  timeOfDay.value = time
  busy.value = true
  msg.value = ''
  try {
    const res = await control(uid.value, 'set_time', { time, days: parseInt(daysSkip.value) || 0 })
    msg.value = res?.ok ? `✓ ${res.before} → ${res.after}` : `✗ ${res?.message || res?.error || 'failed'}`
  } catch {
    msg.value = '✗ Could not reach the server'
  }
  busy.value = false
  setTimeout(() => (msg.value = ''), 4000)
}

function startQuest() {
  const id = parseInt(questId.value)
  if (!id) {
    msg.value = 'Enter a main quest id'
    return
  }
  run('quest_start', { id }, `Started quest ${id}`)
}
// Meets the stuck step's own finish condition rather than skipping past it, so the step's
// finishExec still runs and the quest continues normally.
function advanceQuest() {
  const id = parseInt(questId.value)
  if (!id) {
    msg.value = 'Enter the quest id that is stuck (e.g. 1000)'
    return
  }
  run('quest_advance', { id }, `Pushed quest ${id}`)
}
function skipQuest() {
  const id = parseInt(questId.value) || 0
  run('quest_skip', { id }, id ? `Finished quest ${id}` : 'Skipped current quest')
}
function addPrimos() {
  const amt = parseInt(level.value) || 0
  if (amt <= 0) return
  grant(uid.value, 'primogems', 0, amt).then((r) => {
    msg.value = r?.ok ? `✓ Added ${amt} Primogems` : '✗ failed'
    setTimeout(() => (msg.value = ''), 3000)
  })
}

onMounted(() => {
  uid.value = getUid()
})
</script>

<template>
  <section>
    <h1 class="font-cute text-3xl text-pink-500">Server Controls 🛠️</h1>
    <p class="mt-1 text-sm text-slate-500">
      Manage your game from here. UID comes from the box in the top bar (set it once).
    </p>

    <div class="mt-5 max-w-xl space-y-4">
      <div class="rounded-2xl border border-pink-200 bg-white p-4">
        <h2 class="font-semibold text-slate-700">Account</h2>
        <p class="mt-1 text-xs text-slate-400">
          <template v-if="session.token">Signed in as <b>{{ session.username }}</b> - commands act on your character
            (UID {{ session.uid || 'not created yet - log into the game once' }}).</template>
          <template v-else>Sign in (top right) to use these controls.</template>
        </p>
        <div v-if="session.admin" class="mt-2 flex gap-2">
          <button v-for="a in accounts" :key="a" @click="useAccount(a)"
            :class="uid === a ? 'bg-pink-500 text-white' : 'bg-pink-50 text-pink-500'"
            class="px-4 py-1.5 rounded-full text-sm font-semibold hover:opacity-90">
            {{ a }}
          </button>
        </div>
      </div>

      <div class="rounded-2xl border border-pink-200 bg-white p-4">
        <h2 class="font-semibold text-slate-700">Quests</h2>
        <div class="mt-2 flex flex-wrap gap-2">
          <div class="relative">
            <input v-model="questId" placeholder="Main quest id (e.g. 355)" class="px-3 py-1.5 rounded-full bg-pink-50 text-sm text-slate-700 border border-pink-200 w-52" @focus="loadQuests" @input="showQuests = true" />
            <div v-if="showQuests" class="absolute z-20 mt-1 w-80 max-h-72 overflow-auto rounded-2xl bg-white border border-pink-200 shadow-lg p-2">
              <input v-model="questFilter" placeholder="Search quests…" class="w-full px-3 py-1.5 rounded-full bg-pink-50 text-sm text-slate-700 border border-pink-200 mb-1" />
              <button v-for="q in filteredQuests" :key="q.id" @click="pickQuest(q)" class="block w-full text-left px-3 py-1.5 rounded-lg text-sm text-slate-600 hover:bg-pink-50 truncate">
                <span class="font-semibold text-pink-500">{{ q.id }}</span> · {{ q.name }}
              </button>
              <div v-if="!filteredQuests.length" class="text-xs text-slate-400 px-2 py-2">No quests match.</div>
            </div>
          </div>
          <button @click="startQuest" :disabled="busy" class="px-3 py-1.5 rounded-full bg-pink-500 text-white text-sm hover:bg-pink-600">Start</button>
          <button @click="skipQuest" :disabled="busy" class="px-3 py-1.5 rounded-full bg-violet-400 text-white text-sm hover:bg-violet-500">Skip current</button>
          <button @click="run('quest_finish_all', {}, 'Finished all quests')" :disabled="busy" class="px-3 py-1.5 rounded-full bg-rose-400 text-white text-sm hover:bg-rose-500">Finish all</button>
          <button @click="run('quest_refresh', {}, 'Quest book rebuilt')" :disabled="busy" class="px-3 py-1.5 rounded-full bg-slate-500 text-white text-sm hover:bg-slate-600">Refresh book</button>
        </div>
        <div class="mt-3 flex items-center gap-2">
          <input v-model="triggerId" placeholder="Stuck trigger id (e.g. 1067)" class="px-3 py-1.5 rounded-full bg-pink-50 text-sm text-slate-700 border border-pink-200 w-56" />
          <button @click="run('quest_fire', { id: parseInt(triggerId) }, 'Trigger fired')" :disabled="busy || !parseInt(triggerId)" class="px-3 py-1.5 rounded-full bg-orange-400 text-white text-sm hover:bg-orange-500">Force trigger</button>
        </div>
        <div class="mt-3 flex items-center gap-2">
          <button @click="advanceQuest" :disabled="busy" class="px-3 py-1.5 rounded-full bg-lime-500 text-white text-sm hover:bg-lime-600">Unstick current step</button>
          <span class="text-xs text-slate-400">
            Meets the active step's own condition — for when a cutscene never played. Uses the quest id box; not a skip.
          </span>
        </div>
      </div>

      <div class="rounded-2xl border border-pink-200 bg-white p-4">
        <h2 class="font-semibold text-slate-700">Places 🚪</h2>
        <p class="mt-1 text-xs text-slate-400">
          Walk into interiors the world will not let you press F on — the Cathedral, taverns, houses.
        </p>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <div class="relative">
            <button @click="loadPlaces" :disabled="busy"
              class="px-3 py-1.5 rounded-full bg-fuchsia-500 text-white text-sm hover:bg-fuchsia-600">
              Pick a place ▾
            </button>
            <div v-if="showPlaces"
              class="absolute z-20 mt-1 w-80 max-h-72 overflow-auto rounded-2xl bg-white border border-pink-200 shadow-lg p-2">
              <input v-model="placeFilter" placeholder="Search places…"
                class="w-full px-3 py-1.5 rounded-full bg-pink-50 text-sm text-slate-700 border border-pink-200 mb-1" />
              <button v-for="p in filteredPlaces" :key="p.fromScene + '_' + p.pointId" @click="goToPlace(p)"
                class="block w-full text-left px-3 py-1.5 rounded-lg text-sm text-slate-600 hover:bg-pink-50 truncate">
                <span class="font-semibold text-fuchsia-500">{{ p.scene }}</span> · {{ p.name }}
              </button>
              <div v-if="!filteredPlaces.length" class="text-xs text-slate-400 px-2 py-2">
                {{ placesLoaded ? 'No places match.' : 'Loading…' }}
              </div>
            </div>
          </div>
          <span class="text-xs text-slate-400">or</span>
          <input v-model="sceneId" placeholder="Scene id (e.g. 1008)"
            class="px-3 py-1.5 rounded-full bg-pink-50 text-sm text-slate-700 border border-pink-200 w-44" />
          <button @click="goToScene" :disabled="busy"
            class="px-3 py-1.5 rounded-full bg-fuchsia-500 text-white text-sm hover:bg-fuchsia-600">Go</button>
          <button @click="run('teleport', { scene: 3 }, 'Back outside')" :disabled="busy"
            class="px-3 py-1.5 rounded-full bg-slate-500 text-white text-sm hover:bg-slate-600">Back outside</button>
        </div>
      </div>

      <div class="rounded-2xl border border-pink-200 bg-white p-4">
        <h2 class="font-semibold text-slate-700">Adventure Rank &amp; Currency</h2>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <label class="text-sm text-slate-500">Rank</label>
          <input v-model="level" class="px-2 py-1.5 rounded-full bg-pink-50 text-sm text-slate-700 border border-pink-200 w-20 text-center" />
          <button @click="run('set_level', { value: parseInt(level) }, 'Rank set')" class="px-3 py-1.5 rounded-full bg-pink-500 text-white text-sm hover:bg-pink-600">Set</button>
          <button @click="addPrimos()" class="px-3 py-1.5 rounded-full bg-amber-400 text-white text-sm hover:bg-amber-500">+Primogems</button>
        </div>
      </div>

      <div class="rounded-2xl border border-pink-200 bg-white p-4">
        <h2 class="font-semibold text-slate-700">Time of Day</h2>
        <p class="mt-1 text-xs text-slate-400">Use this if the in-game clock will not confirm.</p>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <button
            v-for="p in timePresets"
            :key="p.time"
            @click="setTime(p.time)"
            :disabled="busy"
            class="px-3 py-1.5 rounded-full bg-sky-400 text-white text-sm hover:bg-sky-500"
          >
            {{ p.label }}
          </button>
          <input v-model="timeOfDay" placeholder="18:30" class="px-3 py-1.5 rounded-full bg-pink-50 text-sm text-slate-700 border border-pink-200 w-24 text-center" />
          <label class="text-sm text-slate-500">skip days</label>
          <input v-model="daysSkip" class="px-2 py-1.5 rounded-full bg-pink-50 text-sm text-slate-700 border border-pink-200 w-16 text-center" />
          <button @click="setTime()" :disabled="busy" class="px-3 py-1.5 rounded-full bg-pink-500 text-white text-sm hover:bg-pink-600">Set time</button>
        </div>
      </div>

      <div class="rounded-2xl border border-pink-200 bg-white p-4">
        <h2 class="font-semibold text-slate-700">World &amp; Power</h2>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <button @click="run('unlock_teleports', {}, 'All teleports unlocked')" class="px-3 py-1.5 rounded-full bg-teal-400 text-white text-sm hover:bg-teal-500">Unlock all teleports</button>
          <button @click="run('unlock_outfits', {}, 'All outfits unlocked')" class="px-3 py-1.5 rounded-full bg-indigo-400 text-white text-sm hover:bg-indigo-500">Unlock all outfits</button>
          <select v-model="element" class="px-3 py-1.5 rounded-full bg-white text-sm text-slate-700 border border-pink-200">
            <option v-for="e in elements" :key="e" :value="e">{{ e }}</option>
          </select>
          <button @click="run('set_element', { element }, 'Element set to ' + element)" class="px-3 py-1.5 rounded-full bg-emerald-400 text-white text-sm hover:bg-emerald-500">Set Traveler element</button>
          <button @click="god = !god; run('godmode', { value: god ? 1 : 0 }, god ? 'God mode ON' : 'God mode OFF')" :class="god ? 'bg-rose-500' : 'bg-slate-400'" class="px-3 py-1.5 rounded-full text-white text-sm hover:opacity-90">
            {{ god ? 'God mode: ON' : 'God mode: OFF' }}
          </button>
          <button @click="fly = !fly; run('fly', { value: fly ? 1 : 0 }, fly ? 'Fly ON' : 'Fly OFF')" :class="fly ? 'bg-cyan-500' : 'bg-slate-400'" class="px-3 py-1.5 rounded-full text-white text-sm hover:opacity-90">
            {{ fly ? 'Fly: ON' : 'Fly: OFF' }}
          </button>
        </div>
      </div>

      <p v-if="msg" class="text-sm font-medium text-slate-600">{{ msg }}</p>
    </div>
  </section>
</template>
