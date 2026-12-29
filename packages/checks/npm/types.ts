// Only read by TypeScript: what must be allowed, and what must be refused.
import { createElement, createRef } from 'react'
import { h } from 'vue'
import { bellIcon, icon } from 'iconishidd'
import { BellIcon, LockToggleIcon } from 'iconishidd/react'
import * as vue from 'iconishidd/vue'

createElement(LockToggleIcon, { on: true, size: '1em', variant: 'tonal', className: 'a', ref: createRef<SVGSVGElement>() })
// @ts-expect-error a bell has one state
createElement(BellIcon, { on: true })
// @ts-expect-error there is no such variant
createElement(BellIcon, { variant: 'round' })

h(vue.LockToggleIcon, { on: true, size: 20, variant: 'outline' })
type Props<T extends abstract new (...args: any) => any> = InstanceType<T>['$props']
const fine: Props<typeof vue.LockToggleIcon> = { on: true, size: '1em' }
// @ts-expect-error there is no such variant
const wrong: Props<typeof vue.BellIcon> = { variant: 'round' }

icon(document.body, bellIcon).svg.getBBox()
// @ts-expect-error there is no such variant
icon(document.body, bellIcon, { variant: 'round' })
export { fine, wrong }
