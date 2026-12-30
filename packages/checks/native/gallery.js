import { registerRootComponent } from 'expo'
import { memo, useEffect, useState } from 'react'
import { FlatList, Platform, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native'
import { IconPressable, sound } from 'iconishidd/native'
import { BellIcon } from 'iconishidd/native/bell'
import { counts } from './clock'
import icons from './icons.generated'

const ink = '#1c274c'
const styles = ['outline', 'solid', 'tonal']
const names = icons.map(([Icon]) => Icon.displayName.replace(/Icon$/, '').replace(/(?<=[a-z0-9])(?=[A-Z])/g, ' '))
sound.on()

const Cell = memo(function Cell({ index, variant }) {
  const [Icon] = icons[index]
  return <View style={css.cell}>
    <Icon size={44} variant={variant} color={ink} />
    <Text style={css.name} numberOfLines={1}>{names[index]}</Text>
  </View>
})

function Choice({ label, chosen, onPress }) {
  return <Pressable style={[css.choice, chosen && css.chosen]} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: chosen }}>
    <Text style={[css.label, chosen && css.light]}>{label}</Text>
  </Pressable>
}

// counts is written by clock.js and listen.js while the icons play.
function Times() {
  const [text, set] = useState('No sound has started yet')
  useEffect(() => {
    const timer = setInterval(() => {
      const [first] = counts.playMs
      const last = counts.playMs.at(-1)
      if (first !== undefined) set(`${counts.playing} sounds started\nFirst after ${first} ms, last after ${last} ms`)
    }, 200)
    return () => clearInterval(timer)
  }, [])
  return <Text style={css.times}>{text}</Text>
}

function App() {
  const [variant, choose] = useState('solid')
  const [loud, set] = useState(true)
  function turn() {
    sound[loud ? 'off' : 'on']()
    set(!loud)
  }
  return <View style={css.page}>
    <StatusBar barStyle="dark-content" />
    <View style={css.top}>
      <Times />
      <View style={css.row}>
        {styles.map(style => <Choice key={style} label={style} chosen={style === variant} onPress={() => choose(style)} />)}
      </View>
      <View style={css.row}>
        <IconPressable style={css.button} accessibilityRole="button">
          <BellIcon size={24} variant={variant} color="white" />
          <Text style={[css.label, css.light]}>Button with an icon</Text>
        </IconPressable>
        <Choice label={loud ? 'sound on' : 'sound off'} chosen={loud} onPress={turn} />
      </View>
    </View>
    <FlatList data={icons} numColumns={4} windowSize={3} keyExtractor={(_, index) => String(index)} extraData={variant}
      contentContainerStyle={css.list} renderItem={({ index }) => <Cell index={index} variant={variant} />} />
  </View>
}

const css = StyleSheet.create({
  page: { flex: 1, backgroundColor: 'white', paddingTop: Platform.OS === 'ios' ? 56 : StatusBar.currentHeight },
  top: { padding: 16, gap: 12, borderBottomWidth: 1, borderColor: '#e4e6ee' },
  row: { flexDirection: 'row', gap: 6 },
  choice: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center', backgroundColor: '#eef0f6' },
  chosen: { backgroundColor: ink },
  label: { fontSize: 15, fontWeight: '600', color: ink },
  light: { color: 'white' },
  button: { flex: 1, minHeight: 44, borderRadius: 12, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: ink },
  // The button of Expo Go lies over the right end of this line.
  times: { minHeight: 44, marginRight: 72, fontSize: 14, lineHeight: 20, color: '#565e78', fontVariant: ['tabular-nums'] },
  list: { paddingVertical: 12, paddingHorizontal: 8, paddingBottom: 48 },
  cell: { width: '25%', alignItems: 'center', paddingVertical: 14, gap: 10 },
  name: { fontSize: 12, color: '#565e78', maxWidth: '92%' },
})

registerRootComponent(App)
