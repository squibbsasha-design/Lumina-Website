<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  icon: { type: String, default: '' },
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
})

// Try local file first (/images/<icon>.png), then the enka CDN, then letter tile.
const stage = ref(props.icon ? 'local' : props.src ? 'cdn' : 'none')

const url = computed(() => {
  if (props.icon) {
    if (stage.value === 'local') return `/images/${props.icon}.png`
    if (stage.value === 'cdn') return `https://enka.network/ui/${props.icon}.png`
    return ''
  }
  if (stage.value === 'cdn') return props.src
  return ''
})

function onError() {
  if (props.icon) {
    if (stage.value === 'local') stage.value = 'cdn'
    else if (stage.value === 'cdn') stage.value = 'none'
  } else if (stage.value === 'cdn') {
    stage.value = 'none'
  }
}
</script>

<template>
  <div class="relative w-full h-full overflow-hidden bg-pink-100">
    <div class="absolute inset-0 grid place-items-center font-black text-pink-500 text-2xl select-none">
      {{ (alt || '?')[0].toUpperCase() }}
    </div>
    <img
      v-if="url"
      :src="url"
      :alt="alt"
      loading="lazy"
      class="relative w-full h-full object-cover"
      @error="onError"
    />
  </div>
</template>
