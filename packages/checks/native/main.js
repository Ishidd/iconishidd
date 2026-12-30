// The checks on the emulator, or the app that phone.mjs opens on a real phone.
if (process.env.EXPO_PUBLIC_PHONE) require('./gallery')
else require('./index')
