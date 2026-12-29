// The same small page, drawn by the server and taken over by the browser.
import { createElement as r } from 'react'
import { h } from 'vue'
import * as react from 'iconishidd/react'
import * as vue from 'iconishidd/vue'

const list = ({ BellIcon, LockToggleIcon, UsersIcon }) => [[BellIcon, {}], [LockToggleIcon, { on: true, variant: 'outline' }], [LockToggleIcon, {}], [UsersIcon, { variant: 'tonal', 'aria-label': 'Users' }], [UsersIcon, { variant: 'tonal' }]]
export const ReactPage = () => r('main', null, list(react).map(([icon, props], key) => r('button', { key }, r(icon, props))))
export const VuePage = { render: () => h('main', list(vue).map(([icon, props]) => h('button', h(icon, props)))) }
