// node packages/checks/native/phone.mjs: shows a QR code that opens all icons in Expo Go on a real phone.
// The phone has to be in the same network. Stop it with Ctrl+C.
import { spawn } from 'node:child_process'
await import('./prepare.mjs')
spawn(process.execPath, ['node_modules/expo/bin/cli', 'start', '--go', '--lan', ...process.argv.slice(2)], {
  // With the probes, so that the app can show when a sound started.
  env: { ...process.env, EXPO_NO_TELEMETRY: '1', CHECK_DEVICE: 'full', EXPO_PUBLIC_PHONE: '1' },
  stdio: 'inherit',
}).on('exit', code => process.exit(code ?? 0))
