import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Camera,
  ChartColumn,
  CircleQuestionMark,
  Clock,
  CloudOff,
  Crop,
  Download,
  Ellipsis,
  Droplet,
  Eye,
  FingerprintPattern,
  Flag,
  GitMerge,
  Inbox,
  Link,
  Mic,
  Package,
  Palette,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Smartphone,
  Square,
  Star,
  Sun,
  Tag,
  Target,
  Trash,
  Undo2,
  User,
  WashingMachine,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
} from 'lucide-react-native'
import Svg, { Path } from 'react-native-svg'

// Line icons drawn for the Her Space prototype, kept as the app's single icon set.
const symbols = {
  home: 'M3 10.5 12 3l9 7.5M5.5 9v11h13V9M10 20v-6h4v6',
  heart:
    'M20.8 8.4c0 4.2-5.2 8-8.8 11-3.6-3-8.8-6.8-8.8-11A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.8 1.4Z',
  shirt:
    'M8.6 4 4.7 6.2 2.5 11l4 2.2L8 10v10h8V10l1.5 3.2 4-2.2-2.2-4.8L15.4 4a3.5 3.5 0 0 1-6.8 0Z',
  people:
    'M15 20v-1.5a4.5 4.5 0 0 0-4.5-4.5h-3A4.5 4.5 0 0 0 3 18.5V20M21 20v-1.5a4.5 4.5 0 0 0-3.6-4.4M12.3 8.2a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0ZM16 5a3.3 3.3 0 0 1 0 6.5',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16 8l-2 6-6 2 2-6 6-2Z',
  search: 'M16 10.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0ZM15 15l4.5 4.5',
  shield: 'M12 21s7-3 7-9V6l-7-3-7 3v6c0 6 7 9 7 9Z',
  plus: 'M12 5v14M5 12h14',
  calendar:
    'M7 3v4m10-4v4M4 10h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  right: 'm9 6 6 6-6 6',
  left: 'm15 6-6 6 6 6',
  chevronDown: 'm6 9 6 6 6-6',
  chevronUp: 'm6 15 6-6 6 6',
  scissors:
    'M8.9 8.9 20 20M14 14l6-6M8.9 15.1 12 12m-2-5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  coffee: 'M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Zm13 1h2a2 2 0 0 1 0 4h-2M3 22h17M8 3v3m5-3v3',
  moon: 'M20.9 13.1A9 9 0 1 1 10.9 3a7 7 0 0 0 10 10.1Z',
  lock: 'M7.5 10V7a4.5 4.5 0 0 1 9 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm6 5v2',
  journal: 'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm1 0v18m3-13h6m-6 4h6',
  check: 'm5 12 4 4L19 6',
  tasks: 'm3 7 2 2 4-4m2 3h10M3 16l2 2 4-4m2 3h10',
  x: 'm6 6 12 12M18 6 6 18',
  settings: 'M4 7h16M4 17h16M9 4v6m6 4v6',
  layers: 'm12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5',
  sparkle: 'M12 3c0 5-3 8-8 9 5 1 8 4 8 9 0-5 3-8 8-9-5-1-8-4-8-9ZM19 4v4m-2-2h4',
  bag: 'M5 8h14l2 13H3L5 8Zm4 1V6a3 3 0 0 1 6 0v3',
  image:
    'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM4 17l5-5 4 4 3-3 4 4M15 8h.01',
  edit: 'M14 6 18 10M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19l-5 1Z',
  alert: 'M12 9v4m0 4h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
} satisfies Record<string, string>

// Icons the prototype never drew come from Lucide, drawn at the same stroke so they sit together.
const gaps = {
  archive: Archive,
  down: ArrowDown,
  back: ArrowLeft,
  forward: ArrowRight,
  up: ArrowUp,
  bell: Bell,
  camera: Camera,
  chart: ChartColumn,
  help: CircleQuestionMark,
  clock: Clock,
  offline: CloudOff,
  crop: Crop,
  download: Download,
  more: Ellipsis,
  droplet: Droplet,
  eye: Eye,
  fingerprint: FingerprintPattern,
  flag: Flag,
  merge: GitMerge,
  inbox: Inbox,
  link: Link,
  mic: Mic,
  package: Package,
  palette: Palette,
  pause: Pause,
  play: Play,
  repeat: Repeat,
  rotateLeft: RotateCcw,
  rotateRight: RotateCw,
  sliders: SlidersHorizontal,
  phone: Smartphone,
  stop: Square,
  star: Star,
  sun: Sun,
  tag: Tag,
  target: Target,
  trash: Trash,
  undo: Undo2,
  user: User,
  laundry: WashingMachine,
  bigger: ZoomIn,
  smaller: ZoomOut,
} satisfies Record<string, LucideIcon>

export type IconName = keyof typeof symbols | keyof typeof gaps

export function Icon({
  name,
  size = 21,
  color,
  strokeWidth = 1.65,
}: {
  name: IconName
  size?: number
  color: string
  strokeWidth?: number
}) {
  if (name in gaps) {
    const Lucide = gaps[name as keyof typeof gaps]
    return <Lucide size={size} color={color} strokeWidth={strokeWidth} />
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={symbols[name as keyof typeof symbols]}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}
