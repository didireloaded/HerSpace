import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { Text, View } from 'react-native'
import { space, type, usePalette } from './theme'
import { IconButton } from './ui'

export function formatDuration(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function AudioClip({ uri, label = 'Voice note' }: { uri: string; label?: string }) {
  const p = usePalette()
  const player = useAudioPlayer(uri)
  const status = useAudioPlayerStatus(player)
  const playing = status.playing
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
      <IconButton
        icon={playing ? 'pause' : 'play'}
        label={playing ? `Pause ${label}` : `Play ${label}`}
        onPress={() => {
          if (playing) player.pause()
          else {
            if (status.didJustFinish || status.currentTime >= status.duration) void player.seekTo(0)
            player.play()
          }
        }}
      />
      <Text style={[type.body, { color: p.ink }]}>{label}</Text>
      <Text style={[type.small, { color: p.muted, fontVariant: ['tabular-nums'] }]}>
        {formatDuration(status.currentTime * 1000)} / {formatDuration(status.duration * 1000)}
      </Text>
    </View>
  )
}
