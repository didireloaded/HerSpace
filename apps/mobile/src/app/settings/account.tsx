import { useState } from 'react'
import { accountErrorText, useAccount, validEmail } from '@/account'
import { useStore } from '@/store'
import { Action, Body, Field, FormError, Input, ListGroup, LoadingState, PrivacyNote, Row, Screen, Small, StateView, TextAction } from '@/ui'

// A02 to A04 Account. Sign-in by a code sent to her email; no password is made or stored.
// Signing in sends her email address to the account service and nothing else.
export default function AccountSettings() {
  const { account, refresh, sendCode, confirmCode, signOut } = useAccount()
  const { notify } = useStore()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  // Set once a code has been sent; holds the id the code belongs to.
  const [userId, setUserId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = (work: () => Promise<void>) => {
    setBusy(true)
    setError('')
    work()
      .catch((cause) => setError(accountErrorText(cause)))
      .finally(() => setBusy(false))
  }

  const send = () => {
    const address = email.trim().toLowerCase()
    if (!validEmail(address)) {
      setError('Enter a full email address, like name@example.com.')
      return
    }
    run(async () => {
      setUserId(await sendCode(address))
      setCode('')
    })
  }

  if (account.state === 'checking')
    return (
      <Screen>
        <LoadingState rows={2} />
      </Screen>
    )

  if (account.state === 'unreachable')
    return (
      <Screen>
        <StateView
          icon="offline"
          title="Can’t check your account"
          text="You’re still signed in on this phone. Everything saved here keeps working; the account is checked again when you reconnect."
          action="Try again"
          onAction={() => run(refresh)}
          secondary="Sign out on this phone"
          onSecondary={() => run(signOut)}
        />
        <FormError message={error} />
      </Screen>
    )

  if (account.state === 'signedIn')
    return (
      <Screen>
        <ListGroup boxed>
          <Row icon="user" title={account.email} subtitle="Signed in on this phone" first />
        </ListGroup>
        <PrivacyNote>Your records are still stored only on this phone. The account holds your email address and nothing else.</PrivacyNote>
        <FormError message={error} />
        <Action secondary disabled={busy} onPress={() => run(async () => { await signOut(); notify('Signed out') })}>
          {busy ? 'Signing out…' : 'Sign out'}
        </Action>
      </Screen>
    )

  if (userId)
    return (
      <Screen>
        <Body muted>{`Enter the 6-digit code sent to ${email.trim().toLowerCase()}. It can take a minute to arrive.`}</Body>
        <Field label="Code">
          <Input
            value={code}
            onChangeText={(next) => setCode(next.replace(/\D/g, ''))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
          />
        </Field>
        <FormError message={error} />
        <Action
          disabled={busy || code.length !== 6}
          onPress={() => run(async () => { await confirmCode(userId, code); setUserId(''); setCode(''); notify('Signed in') })}
        >
          {busy ? 'Checking…' : 'Sign in'}
        </Action>
        <TextAction icon="repeat" onPress={send}>Send a new code</TextAction>
        <TextAction icon="edit" onPress={() => { setUserId(''); setCode(''); setError('') }}>Use a different email</TextAction>
      </Screen>
    )

  return (
    <Screen>
      <Body muted>An account is optional. Her Space works without one, and your records stay on this phone either way.</Body>
      <Field label="Email">
        <Input
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="name@example.com"
          maxLength={254}
        />
      </Field>
      <Small>We’ll email you a 6-digit code. There’s no password to remember.</Small>
      <FormError message={error} />
      <Action disabled={busy} onPress={send}>
        {busy ? 'Sending…' : 'Send code'}
      </Action>
      <PrivacyNote>Only your email address is sent, to make the account. Nothing else leaves this phone.</PrivacyNote>
    </Screen>
  )
}
