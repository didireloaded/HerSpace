import type { Href } from 'expo-router'
import type { IconName } from './icons'
import type { Library } from './db'
import { addDays, daysBetween, expiryText, relativeDay, taskDoneOn, taskDueOn, type Profile } from './model'

// The inbox (T08) is built from your own records on this phone: overdue and due tasks,
// today's events, products near the date you entered, lent items due back and goal dates.
export type Notice = { key: string; title: string; detail: string; icon: IconName; href: Href; day: string }

export function buildNotices(lib: Library, profile: Profile, today: string): Notice[] {
  const out: Notice[] = []
  for (const t of lib.tasks) {
    if (t.archived) continue
    if (t.repeat === 'none' && !t.done && t.due && t.due < today)
      out.push({ key: `task-overdue:${t.id}:${t.due}`, title: t.title, detail: `Was due ${relativeDay(t.due, today)}`, icon: 'tasks', href: { pathname: '/task', params: { id: t.id } }, day: t.due })
    else if (taskDueOn(t, today) && !taskDoneOn(t, today))
      out.push({ key: `task-due:${t.id}:${today}`, title: t.title, detail: 'Due today', icon: 'tasks', href: { pathname: '/task', params: { id: t.id } }, day: today })
  }
  for (const p of lib.plans) {
    if (p.date !== today || (p.kind === 'routine' && !profile.spaces.routines)) continue
    out.push({ key: `plan:${p.id}:${p.date}`, title: p.title, detail: `Today at ${p.time}`, icon: 'calendar', href: { pathname: '/plan', params: { id: p.id } }, day: today })
  }
  if (profile.spaces.routines)
    for (const pr of lib.products) {
      if (pr.status !== 'active' || !pr.expires || daysBetween(today, pr.expires) > 14) continue
      out.push({ key: `product:${pr.id}:${pr.expires}`, title: pr.name, detail: expiryText(pr, today), icon: 'package', href: { pathname: '/style/beauty/products/[id]', params: { id: pr.id } }, day: pr.expires })
    }
  if (profile.spaces.wardrobe)
    for (const g of lib.garments) {
      if (g.status !== 'lent' || !g.returnBy || g.returnBy > addDays(today, 2)) continue
      out.push({ key: `return:${g.id}:${g.returnBy}`, title: `${g.name} is due back`, detail: `${g.lentTo ? `Lent to ${g.lentTo}. ` : ''}Due ${relativeDay(g.returnBy, today)}`, icon: 'shirt', href: { pathname: '/style/wardrobe/[id]', params: { id: g.id } }, day: g.returnBy })
    }
  if (profile.spaces.goals)
    for (const goal of lib.projects) {
      if (goal.kind !== 'goal' || goal.archived || !goal.date) continue
      const days = daysBetween(today, goal.date)
      if (days < 0 || days > 7) continue
      out.push({ key: `goal:${goal.id}:${goal.date}`, title: goal.title, detail: `Target date ${relativeDay(goal.date, today)}`, icon: 'target', href: { pathname: '/project', params: { id: goal.id, kind: 'goal' } }, day: goal.date })
    }
  return out.sort((a, b) => b.day.localeCompare(a.day))
}
