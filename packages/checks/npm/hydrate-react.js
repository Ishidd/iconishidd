import { createElement } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { ReactPage } from './server.js'

const app = document.getElementById('app')
app.innerHTML = window.drawn
hydrateRoot(app, createElement(ReactPage), { onRecoverableError: error => console.error(error) })
