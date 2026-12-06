import { Notice, Screen, Small } from '@/ui'

// Z16 Support request. Sending requests needs an account and a support service, neither of
// which exists yet, so this screen says so instead of offering a form that goes nowhere.
export default function Contact() {
  return (
    <Screen>
      <Notice title="Support requests aren’t connected yet">
        Sending a request needs an account, which Her Space doesn’t have yet. Your records stay private either way: support never reads them.
      </Notice>
      <Small>The help topics cover how Her Space works today.</Small>
    </Screen>
  )
}
