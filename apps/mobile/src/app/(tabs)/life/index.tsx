import { router, type Href } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { Icon, type IconName } from '@/icons'
import { Bar, Card, LinkRow, LinkText, SectionTitle, TabScreen } from '@/kit'
import { cycleDay, planner, relativeDay, todayKey, type Period } from '@/model'
import { RootHeader } from '@/nav'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { ListGroup, Row } from '@/ui'

// My Life: journal, goals, trips and occasions as tiles with one number each. Journal text never previews here.
export default function Life() {
  const p = usePalette()
  const { entries, projects, profile, periods, items, people } = useStore()
  const today = todayKey()
  const goals = projects.filter((g) => g.kind === 'goal' && !g.archived)
  const trips = projects.filter((x) => x.kind === 'trip' && !x.archived && (!x.date || x.date >= today))
  const occasions = projects.filter((x) => x.kind === 'occasion' && !x.archived && (!x.date || x.date >= today))
  const comingUp = projects
    .filter((x) => x.kind !== 'goal' && !x.archived && !!x.date && x.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3)

  const tiles: { title: string; value: string; icon: IconName; href: Href }[] = [
    ...(profile.spaces.journal
      ? [{ title: 'Journal', value: count(entries.length, 'entry', 'entries'), icon: 'journal' as const, href: '/life/journal' as Href }]
      : []),
    // Always listed so the opt-in is findable; it shows nothing personal until turned on.
    { title: 'My cycle', value: profile.spaces.cycle ? cycleValue(periods, today) : 'Off', icon: 'droplet', href: '/life/cycle' },
    ...(profile.spaces.goals ? [{ title: 'Goals', value: count(goals.length, 'active', 'active'), icon: 'target' as const, href: '/life/goals' as Href }] : []),
    {
      title: 'Trips',
      value: count(trips.length, 'planned', 'planned'),
      icon: planner.trip.icon,
      href: { pathname: '/life/projects/[kind]', params: { kind: 'trip' } },
    },
    {
      title: 'Occasions',
      value: count(occasions.length, 'planned', 'planned'),
      icon: planner.occasion.icon,
      href: { pathname: '/life/projects/[kind]', params: { kind: 'occasion' } },
    },
  ]

  const friends = people.filter((x) => x.kind === 'friend').length
  const upcoming = items.filter((x) => x.collection === 'reservation' && x.date >= today).length
  const reading = items.filter((x) => x.collection === 'book' && x.status === 'reading').length
  const boards = items.filter((x) => x.collection === 'inspiration').length
  const guests = items.filter((x) => x.collection === 'guest').length
  const more: { icon: IconName; title: string; subtitle: string; href: string }[] = [
    { icon: 'people', title: 'People', subtitle: friends ? `${friends} saved` : 'Birthdays, gift ideas and check-ins', href: '/life/people' },
    { icon: 'home', title: 'Home', subtitle: 'Belongings, supplies, meters, plants and contacts', href: '/life/home' },
    { icon: 'flag', title: 'Work', subtitle: 'Applications, achievements, certificates and salary', href: '/life/work' },
    { icon: 'tag', title: 'My business', subtitle: 'Catalogue, customers, money and content', href: '/life/business' },
    { icon: 'journal', title: 'Reading', subtitle: reading ? `${reading} in progress` : 'Your reading list and bookshelf', href: '/life/learn/books' },
    { icon: 'compass', title: 'Travel', subtitle: upcoming ? `${upcoming} reservations coming up` : 'Reservations, documents, expenses and places', href: '/life/travel' },
    { icon: 'user', title: 'Event planning', subtitle: guests ? `${guests} guests listed` : 'Guests, budget, vendors and photos', href: '/life/events' },
    { icon: 'bell', title: 'Health', subtitle: 'Providers and check-up reminders', href: '/life/health' },
    { icon: 'shield', title: 'Safety', subtitle: 'Emergency card and trusted contacts', href: '/life/safety' },
    { icon: 'image', title: 'Inspiration boards', subtitle: boards ? `${boards} images saved` : 'Fashion, home, nails, events and vision', href: '/life/boards' },
  ]

  return (
    <TabScreen header={<RootHeader title="My Life" />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m }}>
        {tiles.map((t) => (
          <Pressable
            key={t.title}
            accessibilityRole="button"
            accessibilityLabel={`${t.title}, ${t.value}`}
            onPress={() => router.push(t.href, { withAnchor: true })}
            style={({ pressed }) => ({
              width: '47%',
              flexGrow: 1,
              minHeight: 132,
              borderRadius: 24,
              padding: space.l,
              justifyContent: 'space-between',
              backgroundColor: pressed ? p.fill : p.surface,
            })}
          >
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={t.icon} size={22} color={p.accent} />
            </View>
            <View style={{ gap: 2 }}>
              <Text style={[type.cardTitle, { color: p.ink, fontWeight: '500' }]}>{t.title}</Text>
              <Text style={[type.small, { color: p.muted }]}>{t.value}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <LinkRow
        icon="sliders"
        title="Life admin"
        subtitle="Renewals, wish lists, belongings and subscriptions"
        onPress={() => router.push('/life/admin' as Href, { withAnchor: true })}
      />

      <LinkRow
        icon="coffee"
        title="Kitchen"
        subtitle="Recipes, meal planner, grocery list, fridge and pantry"
        onPress={() => router.push('/life/kitchen' as Href, { withAnchor: true })}
      />

      {profile.spaces.journal ? (
        <Card
          label="How are you feeling? Log a mood"
          onPress={() => router.push('/mood')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 72 }}
        >
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="sun" size={22} color={p.accent} />
          </View>
          <Text style={[type.rowTitle, { flex: 1, color: p.ink }]}>How are you feeling?</Text>
          <Icon name="plus" size={20} color={p.accent} />
        </Card>
      ) : null}

      {profile.spaces.journal ? (
        <LinkRow icon="heart" title="Wellbeing" subtitle="Letters, achievements and rest days" onPress={() => router.push('/life/wellbeing', { withAnchor: true })} />
      ) : null}

      <LinkRow
        icon="bag"
        title="Money and shopping"
        subtitle="Budget, purchases, returns and warranties"
        onPress={() => router.push('/life/money' as Href, { withAnchor: true })}
      />

      <View>
        <SectionTitle title="More of your life" />
        <ListGroup>
          {more.map((m) => (
            <Row key={m.href} icon={m.icon} title={m.title} subtitle={m.subtitle} onPress={() => router.push(m.href as Href, { withAnchor: true })} />
          ))}
        </ListGroup>
      </View>

      {profile.spaces.goals && goals.length ? (
        <View>
          <SectionTitle title="Goals">
            <LinkText onPress={() => router.push('/life/goals', { withAnchor: true })}>See all</LinkText>
          </SectionTitle>
          <View style={{ gap: space.m }}>
            {goals.slice(0, 3).map((g) => {
              const total = g.checklist.length
              const done = g.checklist.filter((c) => c.done).length
              return (
                <Card
                  key={g.id}
                  label={`${g.title}, ${total ? `${done} of ${total} milestones` : 'no milestones yet'}`}
                  onPress={() => router.push({ pathname: '/project', params: { id: g.id, kind: 'goal' } })}
                  style={{ gap: space.s }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
                    <Text style={[type.rowTitle, { flex: 1, color: p.ink }]}>{g.title}</Text>
                    {total ? <Text style={[type.small, { color: p.muted, fontVariant: ['tabular-nums'] }]}>{`${done}/${total}`}</Text> : null}
                  </View>
                  {total ? <Bar value={done / total} /> : null}
                </Card>
              )
            })}
          </View>
        </View>
      ) : null}

      {comingUp.length ? (
        <View>
          <SectionTitle title="Coming up" />
          <View style={{ gap: space.m }}>
            {comingUp.map((x) => (
              <Card
                key={x.id}
                label={`${x.title}, ${relativeDay(x.date, today)}`}
                onPress={() => router.push({ pathname: '/project', params: { id: x.id, kind: x.kind } })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}
              >
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={planner[x.kind].icon} size={20} color={p.accent} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[type.rowTitle, { color: p.ink }]}>{x.title}</Text>
                  <Text style={[type.small, { color: p.muted }]}>{[relativeDay(x.date, today), x.place].filter(Boolean).join('  •  ')}</Text>
                </View>
                <Icon name="right" size={18} color={p.muted} />
              </Card>
            ))}
          </View>
        </View>
      ) : null}
    </TabScreen>
  )
}

function count(n: number, one: string, many: string) {
  return n ? `${n} ${n === 1 ? one : many}` : 'None yet'
}

// The tile shows only a number derived from the user's own log; never a forecast.
function cycleValue(periods: Period[], today: string) {
  const c = cycleDay(periods, today)
  return c ? `Day ${c.day}` : periods.length ? 'Logged' : 'Nothing logged'
}
