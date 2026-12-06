import { type Href } from 'expo-router'
import { useState } from 'react'
import { leaveSheetFor } from '@/hooks'
import type { IconName } from '@/icons'
import { dateLabel } from '@/model'
import { useStore } from '@/store'
import { ListGroup, Row, Screen, SearchField, Small } from '@/ui'

type Result = { key: string; title: string; detail: string; icon: IconName; href: Href }

// T09 Global search. Searches this phone only. Journal entries and moods are left out on purpose.
export default function Search() {
  const { plans, tasks, garments, outfits, projects, wishes, products, routines, hairStyles, profile } = useStore()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const has = (text: string) => text.toLowerCase().includes(q)
  const s = profile.spaces
  const results: Result[] = q
    ? [
        ...plans
          .filter((p) => (s.routines || p.kind !== 'routine') && has(`${p.title} ${p.location} ${p.notes}`))
          .map((p) => ({ key: p.id, title: p.title, detail: p.date ? dateLabel(p.date) : 'Calendar', icon: 'calendar' as const, href: { pathname: '/plan' as const, params: { id: p.id } } })),
        ...tasks
          .filter((t) => has(`${t.title} ${t.notes}`))
          .map((t) => ({ key: t.id, title: t.title, detail: t.repeat !== 'none' ? 'Habit' : t.done ? 'Task, done' : 'Task', icon: 'tasks' as const, href: { pathname: '/task' as const, params: { id: t.id } } })),
        ...projects
          .filter((p) => (s.goals || p.kind !== 'goal') && has(`${p.title} ${p.place} ${p.target}`))
          .map((p) => ({ key: p.id, title: p.title, detail: p.kind[0]!.toUpperCase() + p.kind.slice(1), icon: 'target' as const, href: { pathname: '/project' as const, params: { id: p.id, kind: p.kind } } })),
        ...(s.wardrobe
          ? [
              ...garments
                .filter((g) => has(`${g.name} ${g.color} ${g.category}`))
                .map((g) => ({ key: g.id, title: g.name, detail: `Wardrobe · ${g.category}`, icon: 'shirt' as const, href: { pathname: '/style/wardrobe/[id]' as const, params: { id: g.id } } })),
              ...outfits
                .filter((o) => has(o.name))
                .map((o) => ({ key: o.id, title: o.name, detail: 'Outfit', icon: 'layers' as const, href: { pathname: '/style/outfits/[id]' as const, params: { id: o.id } } })),
              ...wishes
                .filter((w) => has(`${w.name} ${w.notes}`))
                .map((w) => ({ key: w.id, title: w.name, detail: 'Wishlist', icon: 'bag' as const, href: { pathname: '/wish' as const, params: { id: w.id } } })),
            ]
          : []),
        ...(s.routines
          ? [
              ...products
                .filter((p) => has(`${p.name} ${p.brand} ${p.kind}`))
                .map((p) => ({ key: p.id, title: p.name, detail: 'Product', icon: 'package' as const, href: { pathname: '/style/beauty/products/[id]' as const, params: { id: p.id } } })),
              ...routines
                .filter((r) => has(`${r.name} ${r.steps.map((x) => x.label).join(' ')}`))
                .map((r) => ({ key: r.id, title: r.name, detail: 'Routine', icon: 'sparkle' as const, href: { pathname: '/routine' as const, params: { id: r.id } } })),
            ]
          : []),
        ...(s.hair
          ? hairStyles
              .filter((h) => has(`${h.name} ${h.notes}`))
              .map((h) => ({ key: h.id, title: h.name, detail: 'Hairstyle', icon: 'image' as const, href: { pathname: '/hair-style' as const, params: { id: h.id } } }))
          : []),
      ].slice(0, 60)
    : []
  return (
    <Screen>
      <SearchField value={query} onChangeText={setQuery} placeholder="Search Her Space" autoFocus />
      {results.length ? (
        <ListGroup boxed>
          {results.map((r) => (
            <Row key={r.key} icon={r.icon} title={r.title} subtitle={r.detail} onPress={() => leaveSheetFor(r.href)} />
          ))}
        </ListGroup>
      ) : (
        <Small>{q ? 'No matching results.' : 'Searches events, tasks, goals, wardrobe, beauty and hair on this phone. Journal entries and moods are never included.'}</Small>
      )}
    </Screen>
  )
}
