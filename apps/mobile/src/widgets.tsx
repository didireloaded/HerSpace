import { Switch, View } from 'react-native'
import { defaultWidgets, widgetInfo, type Profile, type Widget } from './model'
import { ListGroup, MoveButtons, Row, Small, moveItem } from './ui'
import { usePalette } from './theme'

// Shared by T10 Customise Today and A09 Make it yours. Order and visibility only; contents
// always come from your own records.
export function WidgetEditor({
  widgets,
  spaces,
  onChange,
}: {
  widgets: Widget[]
  spaces: Profile['spaces']
  onChange: (next: Widget[]) => void
}) {
  const p = usePalette()
  return (
    <View style={{ gap: 8 }}>
      <ListGroup boxed>
        {widgets.map((w, index) => {
          const info = widgetInfo[w.id]
          const off = info.space ? !spaces[info.space] : false
          return (
            <Row
              key={w.id}
              title={info.title}
              subtitle={off ? 'Its space is turned off' : info.detail}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MoveButtons label={info.title} index={index} count={widgets.length} onMove={(a, b) => onChange(moveItem(widgets, a, b))} />
                  <Switch
                    accessibilityLabel={`Show ${info.title} on Today`}
                    value={w.visible && !off}
                    disabled={off}
                    onValueChange={(visible) => onChange(widgets.map((x) => (x.id === w.id ? { ...x, visible } : x)))}
                    trackColor={{ true: p.accent, false: p.switchOff }}
                    thumbColor="#FFFFFF"
                    ios_backgroundColor={p.switchOff}
                  />
                </View>
              }
            />
          )
        })}
      </ListGroup>
      <Small>Hidden sections keep their items. Turn a space back on in Manage spaces to show its section.</Small>
    </View>
  )
}

export const sameWidgets = (a: Widget[], b: Widget[] = defaultWidgets) =>
  a.length === b.length && a.every((w, i) => w.id === b[i]?.id && w.visible === b[i]?.visible)
