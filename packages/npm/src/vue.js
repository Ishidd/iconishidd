import { computed, defineComponent, h, onBeforeUnmount, onMounted, shallowRef, useId, watch } from 'vue'
import { bind, markup } from '../core.js'

export const create = (name, data) =>
  defineComponent({
    name,
    props: { variant: { type: String, default: 'solid' }, size: { type: [Number, String], default: 24 }, on: { type: Boolean, default: undefined } },
    setup(props, { attrs }) {
      const id = useId()
      const svg = shallowRef(null)
      const state = { on: Boolean(props.on) }
      // Only a new variant draws the icon again. A new state moves the parts that are there.
      const html = computed(() => markup(data, props.variant, state.on, id))
      let link
      onMounted(() => (link = bind(svg.value, data, state, props.on)))
      onBeforeUnmount(() => link?.remove())
      watch(() => props.on, on => link?.set(on))
      return () => {
        const named = attrs['aria-label'] || attrs['aria-labelledby']
        return h('svg', { width: props.size, height: props.size, viewBox: '0 0 24 24', fill: 'none', overflow: 'visible', ...(named ? { role: 'img' } : { 'aria-hidden': 'true' }), ref: svg, innerHTML: html.value })
      }
    },
  })
