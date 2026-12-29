import { createSSRApp } from 'vue'
import { VuePage } from './server.js'

document.getElementById('app').innerHTML = window.drawn
createSSRApp(VuePage).mount('#app')
