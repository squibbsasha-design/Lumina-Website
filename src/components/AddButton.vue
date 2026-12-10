<script setup>
import { ref } from 'vue'
import { getUid, grant, control, session, openSignIn } from '../utils/serverApi.js'

const props = defineProps({
  type: { type: String, default: 'item' },
  id: { type: [Number, String], default: 0 },
  count: { type: Number, default: 1 },
  label: { type: String, default: '＋ Add' },
})

const status = ref('')
const busy = ref(false)

async function add() {
  if (busy.value) return
  if (!session.token) {
    openSignIn('login', 'Sign in to add things to your character')
    return
  }
  busy.value = true
  status.value = ''
  try {
    const uid = getUid()
    let res
    if (props.type === 'monster') {
      res = await control(uid, 'spawn_monster', { id: props.id })
    } else if (props.type === 'artifact_set') {
      res = await control(uid, 'artifact_set', { id: props.id })
    } else {
      res = await grant(uid, props.type, props.id, props.count)
    }
    status.value = res?.ok ? '✓ added' : '✗'
    if (!res?.ok && res?.error) status.value = '✗ ' + res.error.slice(0, 40)
  } catch {
    status.value = '✗'
  }
  busy.value = false
  setTimeout(() => (status.value = ''), 2500)
}
</script>

<template>
  <button
    @click.stop="add"
    :disabled="busy"
    class="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold transition-colors"
    :class="
      status === '✓ added'
        ? 'bg-green-100 text-green-700'
        : status === '✗'
          ? 'bg-rose-100 text-rose-600'
          : 'bg-pink-500 text-white hover:bg-pink-600'
    "
    :title="session.token ? `Add to your character (UID ${getUid() || 'not created yet'})` : 'Sign in to add this to your character'"
  >
    {{ status || label }}
  </button>
</template>
