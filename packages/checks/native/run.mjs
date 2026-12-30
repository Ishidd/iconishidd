import { cold, device, presses } from './device.mjs'
import { capture, change, compare, reference } from './pictures.mjs'

const mode = process.argv[2]
if (!mode) await import('./bundle.mjs')
if (!mode || mode === 'cold') for (let i = 0; i < 3; i++) await device(false, cold)
if (!mode || mode === 'press') await device(false, presses)
if (!mode || mode === 'silent') await device(true, app => presses(app, true))
if (!mode || mode === 'change') await device(false, change)
if (!mode || mode === 'reference') await reference()
if (!mode || mode === 'capture') await device(false, capture)
if (!mode || mode === 'compare') compare()
