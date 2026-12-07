import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankDoc, isDateKey } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Chip, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'

// CAREER-15 Add or edit a recommendation letter or referee. Everything is typed by her and kept on this phone. Nothing is sent, no one is contacted, and no wording is written or rewritten.
type Kind = 'letter' | 'referee'

export default function RecommendationForm() {
  const { id, kind: kindParam } = useLocalSearchParams<{ id?: string; kind?: string }>()
  const { docs, status, save, remove, notify, reload } = useStore()
  const existing = id ? docs.find((d) => d.id === id && d.area === 'recommendation') : undefined
  const [kind, setKind] = useState<Kind>(existing ? (existing.type === 'referee' ? 'referee' : 'letter') : kindParam === 'referee' ? 'referee' : 'letter')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [role, setRole] = useState(existing?.fields.role ?? '')
  const [company, setCompany] = useState(existing?.fields.company ?? '')
  const [relation, setRelation] = useState(existing?.fields.relation ?? '')
  const [issuedOn, setIssuedOn] = useState(existing?.issuedOn ?? '')
  const [photo, setPhoto] = useState(existing?.file ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [phone, setPhone] = useState(existing?.fields.phone ?? '')
  const [email, setEmail] = useState(existing?.fields.email ?? '')
  const [agreed, setAgreed] = useState(existing?.fields.agreed === 'yes')
  const name = existing ? 'Recommendation' : kind === 'referee' ? 'New referee' : 'New letter'

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: name }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: name }} />
        <LoadingState rows={3} />
      </Screen>
    )
  if (id && !existing)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Recommendation' }} />
        <ErrorState message="This recommendation could not be found. It may have been removed." onRetry={() => router.back()} />
      </Screen>
    )

  const isReferee = kind === 'referee'

  return (
    <>
      <Stack.Screen options={{ title: name }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!title.trim()) return 'Enter who it is from.'
          if (issuedOn && !isDateKey(issuedOn)) return 'Check the date received.'
          if (isReferee) {
            if (phone.trim() && !/^\+?[0-9 ()-]{6,20}$/.test(phone.trim())) return 'Check the phone number.'
            if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Check the email address.'
          }
          const oldFile = existing?.file ?? ''
          const nextPhoto = isReferee ? '' : photo
          const file = nextPhoto && nextPhoto !== oldFile ? keepFile(nextPhoto, existing?.id ?? `recommendation-${Date.now()}`, 'docs') : nextPhoto
          const base = existing ? stripMeta(existing) : blankDoc('recommendation')
          await save(
            'doc',
            {
              ...base,
              type: kind,
              title: title.trim(),
              file,
              issuedOn,
              notes: isReferee ? '' : notes.trim(),
              fields: {
                ...base.fields,
                role: role.trim(),
                company: company.trim(),
                relation: relation.trim(),
                phone: isReferee ? phone.trim() : '',
                email: isReferee ? email.trim() : '',
                agreed: isReferee && agreed ? 'yes' : '',
              },
            },
            existing?.id,
          )
          if (oldFile && oldFile !== file) discardPhoto(oldFile)
          goBack()
          notify(isReferee ? 'Referee saved' : 'Letter saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('doc', existing.id)
            discardPhoto(existing.file)
            goBack()
            notify('Recommendation removed')
          })
        }
        deleteLabel="Remove this recommendation?"
      >
        <Small>Kept on this phone only. Nothing is sent and no one is contacted. Keep details to what you need, as they belong to other people.</Small>
        {existing ? null : (
          <Field label="Type">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              <Chip label="Letter" selected={kind === 'letter'} onPress={() => setKind('letter')} />
              <Chip label="Referee" selected={kind === 'referee'} onPress={() => setKind('referee')} />
            </View>
          </Field>
        )}
        <Field label="From">
          <Input value={title} onChangeText={setTitle} maxLength={120} autoCapitalize="words" />
        </Field>
        <Field label="Their role" optional>
          <Input value={role} onChangeText={setRole} maxLength={120} />
        </Field>
        <Field label="Their company" optional>
          <Input value={company} onChangeText={setCompany} maxLength={120} />
        </Field>
        <Field label="How you know them" optional>
          <Input value={relation} onChangeText={setRelation} maxLength={160} />
        </Field>
        <DateField label="Date received" value={issuedOn} onChange={setIssuedOn} optional />
        {isReferee ? (
          <>
            <Field label="Phone" optional>
              <Input value={phone} onChangeText={setPhone} maxLength={24} keyboardType="phone-pad" />
            </Field>
            <Field label="Email" optional>
              <Input value={email} onChangeText={setEmail} maxLength={120} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            </Field>
            <SwitchField label="They agreed to be contacted" value={agreed} onChange={setAgreed} detail="Your own note, nothing is sent" />
          </>
        ) : (
          <>
            <PhotoField label="Photo of the letter" value={photo} onChange={setPhoto} />
            <Field label="Wording to keep" optional>
              <Input value={notes} onChangeText={setNotes} maxLength={2000} multiline />
            </Field>
          </>
        )}
      </FormSheet>
    </>
  )
}
