import { useState } from 'react'
import { addDays, plural, todayKey } from '@/model'
import { useStore } from '@/store'
import { DateField, FormSheet, Small, TimeField } from '@/ui'
import { goBack } from '@/hooks'

// Creates one task in Tasks for a shopping trip. Tasks and its reminder are handled by the shared task engine.
export default function ShopTask() {
  const { groceryItems, save, notify } = useStore()
  const toBuy = groceryItems.filter((item) => !item.done).length
  const [date, setDate] = useState(addDays(todayKey(), 1))
  const [time, setTime] = useState('10 00')

  return (
    <FormSheet
      submit="Add shopping task"
      onSubmit={async () => {
        if (!toBuy) return 'Your grocery list has nothing left to buy.'
        if (!date) return 'Choose the day you will shop.'
        if (!time) return 'Choose a reminder time.'
        await save('task', {
          title: `Shopping: ${plural(toBuy, 'item')}`,
          done: false,
          doneDates: [],
          due: date,
          time,
          category: 'home',
          repeat: 'none',
          priority: 'normal',
          notes: 'Open Kitchen, then Grocery list, to see what to buy.',
          remind: time,
          archived: false,
        })
        goBack()
        notify('Shopping task added to Tasks')
      }}
    >
      <Small>{toBuy ? `${plural(toBuy, 'item')} on your list. The task appears in Tasks and reminds you at the time you choose.` : 'Your list has nothing left to buy.'}</Small>
      <DateField label="Shopping day" value={date} onChange={setDate} />
      <TimeField label="Reminder time" value={time} onChange={setTime} />
    </FormSheet>
  )
}
