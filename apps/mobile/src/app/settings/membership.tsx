import { Empty, Screen, Small } from '@/ui'

// Z13 and Z14 Membership. No plans are on sale, so no prices are shown.
export default function Membership() {
  return (
    <Screen>
      <Empty icon="star" title="Membership isn’t available yet" text="Everything in Her Space is free to use while it’s being built. Nothing is charged and no payment details are stored." />
      <Small>Privacy, safety and exporting your data will always stay free.</Small>
    </Screen>
  )
}
