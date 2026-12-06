import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { confirmOwner, lockSupport, useLock, type LockSupport } from '@/lock'
import { errorText, useStore } from '@/store'
import { FormError, ListGroup, Notice, Row, Screen, SectionHead, ToggleRow } from '@/ui'

// Z05 Security
export default function Security() {
  const { profile, updateProfile, notify } = useStore()
  const { markUnlocked } = useLock()
  const [support, setSupport] = useState<LockSupport | 'checking'>('checking')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    void lockSupport().then(setSupport).catch(() => setSupport('unsupported'))
  }, [])

  async function setLock(on: boolean) {
    setPending(true)
    setError('')
    try {
      // Turning the lock on or off needs the phone’s owner to confirm first.
      if (!(await confirmOwner(on ? 'Turn on app lock' : 'Turn off app lock'))) {
        setError('Not confirmed, so nothing changed.')
        return
      }
      markUnlocked()
      await updateProfile((c) => ({ ...c, appLock: on }))
      notify(on ? 'App lock is on' : 'App lock is off')
    } catch (cause) {
      setError(errorText(cause, 'Couldn’t change app lock. Try again.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <Screen>
      <ListGroup boxed>
        <ToggleRow
          icon="fingerprint"
          title="App lock"
          subtitle={
            support === 'ready'
              ? 'Ask for Face ID, Touch ID or passcode when opening Her Space'
              : support === 'no-security'
                ? 'Set a passcode on your phone first'
                : support === 'unsupported'
                  ? 'Available in the phone app'
                  : 'Checking this phone…'
          }
          value={profile.appLock}
          disabled={pending || (support !== 'ready' && !profile.appLock)}
          onValueChange={(v) => void setLock(v)}
        />
      </ListGroup>
      <FormError message={error} />
      <SectionHead title="Account" />
      <Notice title="Two-step verification needs an account">
        Accounts aren’t available yet. When they are, you’ll set up two-step verification here.
      </Notice>
      <ListGroup boxed>
        <Row icon="phone" title="Devices" subtitle="Where Her Space is used" onPress={() => router.push('/settings/devices')} />
      </ListGroup>
    </Screen>
  )
}
