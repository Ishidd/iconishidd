<script setup>
import { ref } from 'vue'
import { BellIcon, BellToggleIcon, CameraIcon, HeartToggleIcon, LockToggleIcon, sound } from 'iconishidd/vue'

const on = ref(true)
const ticked = ref(false)
const variant = ref('solid')
const shown = ref(true)
const flip = () => (sound.enabled ? sound.off() : sound.on())
</script>

<template>
  <button id="sound" @click="flip">Sound</button>
  <button id="bell"><BellIcon :size="32" class="mine" /> Bell</button>
  <button id="lock" @click="on = !on"><LockToggleIcon :on="on" :variant="variant" /></button>
  <button id="free"><HeartToggleIcon variant="tonal" /></button>
  <CameraIcon id="bare" variant="outline" aria-label="Camera" />
  <label id="field"><input v-model="ticked" type="checkbox" /><BellToggleIcon :on="ticked" /></label>
  <button id="other" @click="on = !on">Lock from far away</button>
  <button id="variant" @click="variant = 'outline'">Outline</button>
  <button id="hide" @click="shown = false">Hide</button>
  <button v-if="shown" id="gone"><BellIcon variant="outline" /></button>
</template>
