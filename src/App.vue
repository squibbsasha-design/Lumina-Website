<script setup>
import { ref } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import SearchBar from './components/SearchBar.vue'
import AccountPanel from './components/AccountPanel.vue'

const nav = [
  { name: 'characters', label: 'Characters' },
  { name: 'weapons', label: 'Weapons' },
  { name: 'artifacts', label: 'Artifacts' },
  { name: 'materials', label: 'Materials' },
  { name: 'handbook', label: 'Handbook' },
]

const extraNav = [
  { name: 'food', label: 'Food & Dishes' },
  { name: 'ingredients', label: 'Ingredients' },
  { name: 'monsters', label: 'Monsters' },
]

const mobileNav = [...nav, ...extraNav, { name: 'server', label: 'Server Controls' }]

const menuOpen = ref(false)

</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header class="border-b border-pink-200 bg-white/70 sticky top-0 z-10 backdrop-blur">
      <nav class="max-w-6xl mx-auto px-4 h-16 flex items-center gap-3 sm:gap-6">
        <RouterLink to="/" class="shrink-0">
          <span class="font-cute text-3xl text-pink-500 drop-shadow-sm">Lumina</span>
        </RouterLink>

        <div class="hidden lg:flex gap-1 shrink-0">
          <RouterLink
            v-for="item in nav"
            :key="item.name"
            :to="{ name: item.name }"
            class="px-3 py-1.5 rounded-full text-sm text-slate-500 hover:text-pink-500 hover:bg-pink-100 transition-colors"
            active-class="!text-pink-600 bg-pink-100"
          >
            {{ item.label }}
          </RouterLink>
        </div>

        <div class="ml-auto flex-1 max-w-md">
          <SearchBar />
        </div>

        <button
          @click="menuOpen = !menuOpen"
          class="lg:hidden shrink-0 w-10 h-10 grid place-items-center rounded-full border border-pink-200 text-slate-500 hover:bg-pink-100 transition-colors"
          aria-label="Menu"
        >
          <span class="text-lg leading-none">{{ menuOpen ? '✕' : '☰' }}</span>
        </button>

        <AccountPanel />
      </nav>

      <div v-if="menuOpen" class="lg:hidden border-t border-pink-100 bg-white px-4 py-3">
        <div class="grid grid-cols-2 gap-2">
          <RouterLink
            v-for="item in mobileNav"
            :key="item.name"
            :to="{ name: item.name }"
            @click="menuOpen = false"
            class="px-3 py-2.5 rounded-full text-sm text-slate-600 bg-pink-50 border border-pink-100 text-center hover:bg-pink-100 transition-colors"
            active-class="!text-pink-600 bg-pink-100"
          >
            {{ item.label }}
          </RouterLink>
        </div>
      </div>
    </header>

    <main class="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
      <RouterView />
    </main>

    <footer class="border-t border-pink-200 py-4 text-center text-xs text-slate-400">
      Lumina — a Genshin Impact database · data: v6.7 · built with Vue & Tailwind
    </footer>
  </div>
</template>
