import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BellIcon, BellToggleIcon, CameraIcon, HeartToggleIcon, LockToggleIcon, sound, type Variant } from 'iconishidd/react'

function App() {
  const [on, setOn] = useState(true)
  const [ticked, setTicked] = useState(false)
  const [variant, setVariant] = useState<Variant>('solid')
  const [shown, setShown] = useState(true)
  return (
    <>
      <button id="sound" onClick={() => (sound.enabled ? sound.off() : sound.on())}>Sound</button>
      <button id="bell"><BellIcon size={32} className="mine" /> Bell</button>
      <button id="lock" onClick={() => setOn(!on)}><LockToggleIcon on={on} variant={variant} /></button>
      <button id="free"><HeartToggleIcon variant="tonal" /></button>
      <CameraIcon id="bare" variant="outline" aria-label="Camera" />
      <label id="field"><input type="checkbox" checked={ticked} onChange={event => setTicked(event.target.checked)} /><BellToggleIcon on={ticked} /></label>
      <button id="other" onClick={() => setOn(!on)}>Lock from far away</button>
      <button id="variant" onClick={() => setVariant('outline')}>Outline</button>
      <button id="hide" onClick={() => setShown(false)}>Hide</button>
      {shown && <button id="gone"><BellIcon variant="outline" /></button>}
    </>
  )
}

createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
