import type { Item } from '@/model'

export const collection = 'content'

export const statuses = ['planned', 'drafted', 'review', 'approved', 'published', 'archived'] as const
export type ContentStatus = (typeof statuses)[number]

export const statusLabels: Record<ContentStatus, string> = {
  planned: 'Idea',
  drafted: 'Drafted',
  review: 'In review',
  approved: 'Approved',
  published: 'Published',
  archived: 'Archived',
}

export const platformSuggestions = ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'LinkedIn', 'Blog', 'Other'] as const
export const formats = ['Photo', 'Video', 'Carousel', 'Story', 'Article'] as const

export const statusOf = (item: Item): ContentStatus => ((statuses as readonly string[]).includes(item.status) ? (item.status as ContentStatus) : 'planned')

export function parseTags(text: string) {
  return [...new Set(text.split(',').map((t) => t.trim()).filter(Boolean))]
}

export function isHttps(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname.includes('.')
  } catch {
    return false
  }
}
