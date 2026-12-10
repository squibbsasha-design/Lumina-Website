<script setup>
import { ref, watch, onMounted } from 'vue'
import { session, authUi, openSignIn, signIn, signUp, signOut, refreshMe } from '../utils/serverApi.js'

const username = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

watch(
  () => authUi.open,
  (open) => {
    if (open) {
      error.value = ''
      password.value = ''
    }
  },
)

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const fn = authUi.mode === 'signup' ? signUp : signIn
    const res = await fn(username.value.trim(), password.value)
    if (res.ok) {
      authUi.open = false
      password.value = ''
    } else {
      error.value = res.error || 'Something went wrong'
    }
  } catch {
    error.value = 'Could not reach the game server - is it running?'
  }
  busy.value = false
}

onMounted(refreshMe)
</script>

<template>
  <div class="shrink-0 text-xs">
    <div v-if="session.token" class="flex items-center gap-2">
      <span class="hidden sm:inline text-slate-500">
        <span class="font-semibold text-pink-600">{{ session.username }}</span>
        <span v-if="session.uid"> · UID {{ session.uid }}</span>
        <span v-else class="text-amber-600" title="Log into the game once with this account to create your character">
          · no character yet</span>
        <span v-if="session.admin" class="ml-1 px-1.5 py-0.5 rounded-full bg-pink-100 text-pink-600">admin</span>
      </span>
      <button @click="signOut" class="px-3 py-1 rounded-full border border-pink-200 text-slate-500 hover:bg-pink-100">
        Sign out
      </button>
    </div>
    <button v-else @click="openSignIn('login')"
      class="px-3 py-1.5 rounded-full bg-pink-500 text-white font-semibold hover:bg-pink-600">
      Sign in
    </button>

    <div v-if="authUi.open" class="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4" @click.self="authUi.open = false">
      <form @submit.prevent="submit" class="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl border border-pink-200 text-sm">
        <div class="flex gap-2 mb-4">
          <button type="button" @click="authUi.mode = 'login'"
            :class="authUi.mode === 'login' ? 'bg-pink-500 text-white' : 'bg-pink-50 text-pink-500'"
            class="flex-1 py-1.5 rounded-full font-semibold">Sign in</button>
          <button type="button" @click="authUi.mode = 'signup'"
            :class="authUi.mode === 'signup' ? 'bg-pink-500 text-white' : 'bg-pink-50 text-pink-500'"
            class="flex-1 py-1.5 rounded-full font-semibold">Create account</button>
        </div>
        <p v-if="authUi.reason" class="mb-3 text-amber-600">{{ authUi.reason }}</p>
        <p class="mb-3 text-slate-500">
          <template v-if="authUi.mode === 'signup'">
            This is also your <b>game account</b>: log into the game with the same username and password to
            create your character, then everything you add here goes to it.
          </template>
          <template v-else>Use your <b>game account</b> username and password.</template>
        </p>
        <label class="block text-slate-500 mb-1">Username</label>
        <input v-model="username" autocomplete="username" required
          class="w-full mb-3 px-3 py-2 rounded-full border border-pink-200 focus:outline-none focus:border-pink-400" />
        <label class="block text-slate-500 mb-1">Password</label>
        <input v-model="password" type="password" required
          :autocomplete="authUi.mode === 'signup' ? 'new-password' : 'current-password'"
          class="w-full mb-3 px-3 py-2 rounded-full border border-pink-200 focus:outline-none focus:border-pink-400" />
        <p v-if="error" class="mb-3 text-rose-600">{{ error }}</p>
        <button type="submit" :disabled="busy"
          class="w-full py-2 rounded-full bg-pink-500 text-white font-semibold hover:bg-pink-600 disabled:opacity-60">
          {{ busy ? 'Please wait…' : authUi.mode === 'signup' ? 'Create account' : 'Sign in' }}
        </button>
      </form>
    </div>
  </div>
</template>
