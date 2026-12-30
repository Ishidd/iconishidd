const { getDefaultConfig } = require('expo/metro-config')
const path = require('node:path')
const config = getDefaultConfig(__dirname)

// Only the Android picture and press checks need probes. Leave the one-icon bundle alone.
if (process.env.CHECK_DEVICE) {
  const silent = process.env.CHECK_DEVICE === 'silent'
  if (silent) config.resolver.blockList = /[/\\]expo-audio[/\\]/
  config.resolver.resolveRequest = (context, name, platform) => {
    if (context.originModulePath.replaceAll('\\', '/').includes('/iconishidd/dist/native/')) {
      if (name === 'react-native-reanimated') name = path.resolve(__dirname, 'clock.js')
      if (!silent && name === 'expo-audio') name = path.resolve(__dirname, 'listen.js')
    }
    return context.resolveRequest(context, name, platform)
  }
}
module.exports = config
