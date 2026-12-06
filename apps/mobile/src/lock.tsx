import * as LocalAuthentication from 'expo-local-authentication'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState, Platform, Text, View } from 'react-native'
import { useStore } from './store'
import { space, type, usePalette } from './theme'
import { Action, FormError, IconTile } from './ui'

// A12 Unlock Her Space. When app lock is on, the app covers itself at launch and whenever it
// returns from the background, and opens only after the phone's own Face ID, Touch ID or passcode.

const LockContext = createContext<{ markUnlocked: () => void }>({ markUnlocked: () => undefined })
export const useLock = () => useContext(LockContext)

export type LockSupport = 'ready' | 'no-security' | 'unsupported'

export async function lockSupport(): Promise<LockSupport> {
  if (Platform.OS === 'web') return 'unsupported'
  const level = await LocalAuthentication.getEnrolledLevelAsync()
  return level === LocalAuthentication.SecurityLevel.NONE ? 'no-security' : 'ready'
}

export async function confirmOwner(prompt: string) {
  const result = await LocalAuthentication.authenticateAsync({ promptMessage: prompt })
  return result.success
}

export function LockGate({ children }: { children: ReactNode }) {
  const { profile, status } = useStore()
  const [locked, setLocked] = useState<boolean | null>(null)
  const lockOn = useRef(profile.appLock)
  useEffect(() => {
    lockOn.current = profile.appLock
  }, [profile.appLock])
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' && lockOn.current) setLocked(true)
    })
    return () => sub.remove()
  }, [])
  const markUnlocked = useCallback(() => setLocked(false), [])
  const isLocked = status.state === 'ready' && profile.appLock && (locked ?? true)
  return (
    <LockContext.Provider value={{ markUnlocked }}>
      {isLocked ? <Unlock onUnlock={markUnlocked} /> : children}
    </LockContext.Provider>
  )
}

function Unlock({ onUnlock }: { onUnlock: () => void }) {
  const p = usePalette()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function unlock() {
    setPending(true)
    setError('')
    try {
      if ((await lockSupport()) !== 'ready') {
        // The phone no longer has a passcode, so the lock can't be checked. Let the owner in.
        onUnlock()
        return
      }
      if (await confirmOwner('Unlock Her Space')) onUnlock()
      else setError('Her Space is still locked. Try again.')
    } catch {
      setError('Couldn’t check your Face ID, Touch ID or passcode. Try again.')
    } finally {
      setPending(false)
    }
  }
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: space.xxl, gap: space.l, backgroundColor: p.canvas }}>
      <IconTile icon="lock" size={52} />
      <Text accessibilityRole="header" style={[type.greeting, { color: p.ink }]}>
        Her Space is locked
      </Text>
      <Text style={[type.body, { color: p.muted }]}>
        Use Face ID, Touch ID or your phone’s passcode to open your space.
      </Text>
      <FormError message={error} />
      <Action pending={pending} onPress={() => void unlock()}>
        Unlock
      </Action>
    </View>
  )
}
