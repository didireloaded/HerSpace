import type { IconName } from './icons'
import type { Spaces } from './model'
import { ListGroup, ToggleRow } from './ui'

export const spaceOptions: { id: keyof Spaces; title: string; subtitle: string; icon: IconName }[] = [
  { id: 'wardrobe', title: 'Wardrobe', subtitle: 'Clothing, outfits and Today’s look', icon: 'shirt' },
  { id: 'routines', title: 'Beauty', subtitle: 'Routines, products and progress photos', icon: 'sparkle' },
  { id: 'hair', title: 'Hair', subtitle: 'Hair journey and inspiration', icon: 'droplet' },
  { id: 'journal', title: 'Private journal', subtitle: 'Entries, voice notes and moods', icon: 'journal' },
  { id: 'goals', title: 'Goals', subtitle: 'Personal goals and milestones', icon: 'target' },
  { id: 'cycle', title: 'My cycle', subtitle: 'Private period and symptom log. Off unless you turn it on', icon: 'droplet' },
]

export function SpaceToggles({
  spaces,
  onChange,
  disabled,
}: {
  spaces: Spaces
  onChange: (next: Spaces) => void
  disabled?: boolean
}) {
  return (
    <ListGroup boxed>
      {spaceOptions.map((o) => (
        <ToggleRow
          key={o.id}
          icon={o.icon}
          title={o.title}
          subtitle={o.subtitle}
          value={spaces[o.id]}
          disabled={disabled}
          onValueChange={(v) => onChange({ ...spaces, [o.id]: v })}
        />
      ))}
    </ListGroup>
  )
}
