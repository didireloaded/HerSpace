import { randomUUID } from 'expo-crypto'
import { router } from 'expo-router'
import { useState } from 'react'
import { emptyLibrary, type Library } from '@/db'
import { exportData } from '@/exporter'
import { errorText, useStore } from '@/store'
import { Action, Body, FormError, ListGroup, Notice, Row, Screen, SectionHead } from '@/ui'

// Z09 Export my data
export default function Export() {
  const store = useStore()
  const { profile, updateProfile } = store
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function run() {
    setPending(true)
    setError('')
    try {
      const lib = Object.fromEntries(Object.keys(emptyLibrary()).map((k) => [k, store[k as keyof Library]])) as Library
      const result = await exportData(lib, profile)
      const id = randomUUID()
      await updateProfile((c) => ({ ...c, exports: [{ id, ...result }, ...c.exports].slice(0, 10) }))
      router.push({ pathname: '/settings/export/[id]', params: { id } })
    } catch (cause) {
      setError(errorText(cause, 'The export couldn’t be created. Nothing was changed. Try again.'))
    } finally {
      setPending(false)
    }
  }
  return (
    <Screen>
      <Body muted>Create a file with everything you’ve saved in Her Space, then choose where to keep it, like Files or iCloud Drive.</Body>
      <Notice icon="phone" title="Phone backups don’t include Her Space">
        Your records are locked to this phone, so restoring a backup on a new phone won’t bring them back. Before you switch phones, export and keep the file somewhere you can reach.
      </Notice>
      <Notice title="Photos and voice notes aren’t inside the file">
        The file lists them by name. They stay in Her Space on this phone.
      </Notice>
      <FormError message={error} />
      <Action icon="download" pending={pending} onPress={() => void run()}>
        Create export
      </Action>
      {profile.exports.length > 0 && (
        <>
          <SectionHead title="Earlier exports" />
          <ListGroup>
            {profile.exports.map((e) => (
              <Row
                key={e.id}
                icon="download"
                tone="stone"
                title={e.file}
                subtitle={new Date(e.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                onPress={() => router.push({ pathname: '/settings/export/[id]', params: { id: e.id } })}
              />
            ))}
          </ListGroup>
        </>
      )}
    </Screen>
  )
}
