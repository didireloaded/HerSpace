import { Stack } from 'expo-router'
import { Platform } from 'react-native'
import { usePalette } from '@/theme'

const titles: Record<string, string> = {
  index: 'Profile and settings',
  profile: 'Your profile',
  account: 'Account',
  notifications: 'Notifications',
  personalisation: 'Personalisation',
  security: 'Security',
  devices: 'Devices',
  privacy: 'Privacy and consent',
  sharing: 'Shared access',
  'export/index': 'Export my data',
  'export/[id]': 'Export',
  delete: 'Delete my data',
  deletion: 'Data deleted',
  membership: 'Membership',
  help: 'Help',
  contact: 'Contact support',
}

export default function SettingsLayout() {
  const p = usePalette()
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: p.canvas },
        headerTintColor: p.accent,
        headerTitleStyle: { color: p.ink },
        headerLargeTitleStyle: { color: p.ink },
        contentStyle: { backgroundColor: p.canvas },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      {Object.entries(titles).map(([name, title]) => (
        <Stack.Screen
          key={name}
          name={name}
          options={{ title, headerLargeTitleEnabled: name === 'index' && Platform.OS === 'ios', ...(name === 'deletion' ? { headerBackVisible: false, gestureEnabled: false } : {}) }}
        />
      ))}
    </Stack>
  )
}
