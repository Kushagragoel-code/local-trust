'use client'

import {
  createContext,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  type SVGProps,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  animate,
  domMax,
  m,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useTransform
} from 'motion/react'
import { cn } from 'cn'
import {
  ArrowUpRight,
  BatteryFull,
  Check,
  ChevronRight,
  Flag,
  Home,
  IndianRupee,
  LoaderCircle,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  Signal,
  Star,
  Wifi,
  Wrench,
  X,
  Zap
} from 'lucide-react'

// ---------- config.ts ----------
const THEME = {
  // Matches NexDo / LocalTrust warm editorial glassmorphism palette
  page: '#E8E2D8',
  panel: '#F2EEE7',
  card: '#FAF7F2',
  ink: '#252622',
  grey: '#79746B',
  line: 'rgba(37, 38, 34, 0.08)',

  // Primary charcoal accent & muted stone/sage roles
  accent: '#30312B',
  accentSoft: '#EDE7DC',
  verified: '#284734',
  olive: '#55564C',

  // App map inside the phone window
  mapBlock: '#EDE7DC',
  mapRoad: '#FAF7F2',
  mapPark: '#D9E2D8',
  mapWater: '#CEDCE2',

  // Printed paper neighbourhood map on the hero canvas
  paperBlock: '#E8E2D8',
  paperWater: '#DCE5E9',
  paperPark: '#E1E6D3'
}

export interface GorideLink {
  label: string
  href: string
}

export interface GorideCta extends GorideLink {
  hover: string
}

export interface GorideBrand {
  name: string
  href: string
}

export interface GorideNav {
  links: GorideLink[]
  signIn: GorideLink
  cta: GorideCta
}

export interface GorideCopy {
  headline: string
  phrases: string[]
  phraseEvery: number
  lede: string
  primary: GorideCta
  secondary: GorideLink
  stores: { id: string; label: string; href: string }[]
  rating: string
  ratingNote: string
  stat: { value: string; label: string }
  riders: { name: string; src: string }[]
}

export interface GorideLive {
  cities: { name: string; rides: number }[]
  every: number
}

export interface GorideDriver {
  name: string
  initials: string
  rating: string
  trips: string
  plate: string
  pin: string
}

export interface GoridePayment {
  method: string
  note: string
}

export interface GorideLabels {
  liveVerb: string
  liveVerbShort: string
  quickLinksPrefix: string
  pickupLabel: string
  tapHint: string
  chooseTitle: string
  visitToPrefix: string
  prosNearbySuffix: string
  nearestPrefix: string
  minTripSuffix: string
  minLabel: string
  payBadge: string
  holdPrefix: string
  findingText: string
  arrivedText: string
  arrivingPrefix: string
  onJobLabel: string
  minRemainingSuffix: string
  completedPrefix: string
  paidPrefix: string
  paidWith: string
  supportNote: string
  ratePrefix: string
  thanksText: string
  pinLabel: string
  cursorPrefix: string
  hereLabel: string
  serviceLabels?: Record<string, string>
}

export interface GorideProps {
  className?: string
  theme?: Partial<typeof THEME>
  brand?: Partial<GorideBrand>
  nav?: Partial<GorideNav>
  copy?: Partial<GorideCopy>
  live?: Partial<GorideLive>
  driver?: Partial<GorideDriver>
  payment?: Partial<GoridePayment>
  labels?: Partial<GorideLabels>
  tagline?: string
  reducedMotion?: boolean
  /** When true, hides duplicate standalone navbar and full-screen splash for embedding inside AppShell. */
  embedded?: boolean
}

const EMPTY_LINK: GorideLink = { label: '', href: '#' }
const EMPTY_CTA: GorideCta = { label: '', hover: '', href: '#' }

const DEFAULT_LABELS: GorideLabels = {
  liveVerb: 'verified pros active in ',
  liveVerbShort: 'pros active in ',
  quickLinksPrefix: 'Quick access:',
  pickupLabel: 'Service Area',
  tapHint: 'Tap map to pin your home',
  chooseTitle: 'Choose a trade',
  visitToPrefix: 'Visit to ',
  prosNearbySuffix: ' pros nearby',
  nearestPrefix: 'nearest ',
  minTripSuffix: ' min arrival',
  minLabel: 'min',
  payBadge: 'UPI / Cash',
  holdPrefix: 'Hold to request ',
  findingText: 'Scanning nearby pros',
  arrivedText: 'Pro at your door',
  arrivingPrefix: 'Arriving in ',
  onJobLabel: 'Visit in progress',
  minRemainingSuffix: ' min job window in ',
  completedPrefix: 'Completed in ',
  paidPrefix: 'Paid ',
  paidWith: 'with',
  supportNote: '7-day support',
  ratePrefix: 'Rate ',
  thanksText: 'Thanks',
  pinLabel: 'OTP',
  cursorPrefix: 'Pin ',
  hereLabel: 'Here',
  serviceLabels: {
    electrician: 'Electrician',
    plumber: 'Plumber',
    inspection: 'Inspection'
  }
}

const DEFAULT_CONTENT = {
  brand: { name: 'NexDo', href: '/' } as GorideBrand,
  nav: { links: [], signIn: EMPTY_LINK, cta: EMPTY_CTA } as GorideNav,
  copy: {
    headline: 'Verified pros,',
    phrases: ['at your door', 'within 15 min', 'upfront pricing', 'Aadhaar checked'],
    phraseEvery: 2.8,
    lede: 'Pick a local electrician or plumber within 3–5 km, pin your street, and book with transparent Cash or UPI pricing.',
    primary: { label: 'Book a Service', hover: 'Find Nearby Pro', href: '/book' },
    secondary: { label: 'Browse Services', href: '#listed-services' },
    stores: [
      { id: 'electrician', label: 'Electricians', href: '/services/electrician' },
      { id: 'plumber', label: 'Plumbers', href: '/services/plumber' }
    ],
    rating: '4.8 avg rating',
    ratingNote: 'Aadhaar-verified local trades',
    stat: { value: '3–5 km', label: 'Pilot radius' },
    riders: []
  } as GorideCopy,
  live: {
    cities: [
      { name: 'Indiranagar', rides: 12 },
      { name: 'Koramangala', rides: 10 },
      { name: 'Domlur', rides: 8 },
      { name: 'HAL 2nd Stage', rides: 6 }
    ],
    every: 3.2
  } as GorideLive,
  driver: {
    name: 'Rajesh Kumar',
    initials: 'RK',
    rating: '4.8',
    trips: '38 jobs',
    plate: 'Aadhaar verified',
    pin: '4829'
  } as GorideDriver,
  payment: {
    method: 'UPI / Cash',
    note: 'Cash or UPI after job'
  } as GoridePayment,
  labels: DEFAULT_LABELS,
  tagline: 'Aadhaar-verified local trades',
  reducedMotion: undefined as boolean | undefined,
  embedded: false
}

type GorideContent = typeof DEFAULT_CONTENT

const GorideContext = createContext<GorideContent>(DEFAULT_CONTENT)

const useGoride = () => {
  const ctx = useContext(GorideContext)

  return {
    BRAND: ctx.brand,
    NAV: ctx.nav,
    COPY: ctx.copy,
    LIVE: ctx.live,
    DRIVER: ctx.driver,
    PAYMENT: ctx.payment,
    TAGLINE: ctx.tagline,
    labels: ctx.labels,
    reducedMotion: ctx.reducedMotion,
    embedded: ctx.embedded
  }
}

const useReducedMotionPref = () => {
  const { reducedMotion } = useGoride()
  const system = useMediaQuery('(prefers-reduced-motion: reduce)')

  return reducedMotion ?? system
}

const CITY = {
  spacing: 46,
  spacingSmall: 38,
  spacingLarge: 58,
  angle: -12,
  avenueEvery: 4,
  centerY: 0.55,
  roads: ['100 Feet Rd', '12th Main', '80 Feet Rd', 'CMH Road', 'Inner Ring Rd', 'Sarjapur Rd', '20th Main'],
  districts: [
    { name: 'Indiranagar', x: 0.48, y: 0.19 },
    { name: 'Domlur', x: 0.87, y: 0.19 },
    { name: '12th Main', x: 0.56, y: 0.53 },
    { name: 'Koramangala', x: 0.86, y: 0.72 },
    { name: 'HAL 2nd Stage', x: 0.45, y: 0.85 },
    { name: 'Ejipura', x: 0.79, y: 0.91 }
  ],
  parks: [
    { x: 0.6, y: 0.4 },
    { x: 0.84, y: 0.82 },
    { x: 0.44, y: 0.62 },
    { x: 0.74, y: 0.12 }
  ]
}

const LENS = {
  zoom: 1.45,
  pinY: 0.43
}

const PROS = {
  count: 12,
  cruise: 0.85,
  dispatch: 2.3,
  minutesPerBlock: 1.4,
  nearby: 6
}

const SERVICES = [
  { id: 'electrician', label: 'Electrician', price: 1, vehicle: 'Aadhaar Verified · Fan & Wiring' },
  { id: 'plumber', label: 'Plumber', price: 1, vehicle: 'Aadhaar Verified · Tap & Leak' },
  { id: 'inspection', label: 'Inspection', price: 0.75, vehicle: '30-min Diagnostic Visit' }
] as const

const FARE = {
  base: 149,
  perBlock: 12,
  minutesPerBlock: 1.8
}

const CURRENCY = { locale: 'en-IN', code: 'INR' }

const BOOKING = {
  search: 1.2,
  pickup: 1.8,
  hold: 3.5,
  press: 0.65
}

const SPLASH = {
  hold: 1.4,
  shrink: 0.8,
  fade: 0.4,
  skip: '(max-width: 767px)'
}

const INTRO_AT = SPLASH.hold + SPLASH.shrink * 0.6
const EASE_OUT = [0.22, 1, 0.36, 1] as const

// ---------- use-media-query.ts ----------
const useMediaQuery = (query: string) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query]
  )

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  )
}

// ---------- motion-provider.tsx ----------
const MotionProvider = ({ children }: { children: ReactNode }) => {
  const { reducedMotion } = useGoride()

  return (
    <LazyMotion features={domMax}>
      <MotionConfig reducedMotion={reducedMotion === undefined ? 'user' : reducedMotion ? 'always' : 'never'}>
        {children}
      </MotionConfig>
    </LazyMotion>
  )
}

// ---------- nexdo-logo-mark.tsx ----------
const NexdoLogoMark = ({ className }: { className?: string }) => {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid place-items-center rounded-[9px] bg-(--gr-accent) text-(--gr-accentFg)',
        className
      )}
    >
      <ShieldCheck className='size-[62%]' strokeWidth={1.85} />
    </span>
  )
}

// ---------- pro-marker-icon.tsx ----------
const ProMarkerIcon = ({
  kind,
  size,
  active,
  className
}: {
  kind: string
  size: number
  active?: boolean
  className?: string
}) => {
  const Icon = kind === 'plumber' ? Wrench : kind === 'inspection' ? ShieldCheck : Zap

  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        'gr-pro-marker -translate-x-1/2 -translate-y-1/2 inline-grid place-items-center rounded-full border shadow-sm',
        active
          ? 'bg-[var(--lt-verified-solid)] border-(--gr-card) text-[#FAF7F2]'
          : 'bg-(--gr-card) border-[var(--lt-border-strong)] text-(--gr-ink)',
        className
      )}
    >
      <Icon style={{ width: size * 0.52, height: size * 0.52 }} strokeWidth={2} />
    </span>
  )
}

// ---------- goride-city-plan.tsx ----------
type GorideCityPlanProps = SVGProps<SVGSVGElement> & {
  variant: 'ink' | 'app'
  width: number
  height: number
  spacing: number
  angle: number
  center: { x: number; y: number }
  reach: number
  avenueEvery: number
  river: string
  parks: { i: number; j: number }[]
  labels?: { name: string; x: number; y: number }[]
  roads?: string[]
}

const range = (reach: number) => Array.from({ length: reach * 2 + 1 }, (_, k) => k - reach)

const tone = (i: number, j: number) => {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return n - Math.floor(n)
}

const GorideCityPlan = ({
  variant,
  width,
  height,
  spacing,
  angle,
  center,
  reach,
  avenueEvery,
  river,
  parks,
  labels = [],
  roads = [],
  ...props
}: GorideCityPlanProps) => {
  const id = useId()
  const app = variant === 'app'
  const far = reach * spacing
  const lines = range(reach)
  const rad = (angle * Math.PI) / 180
  const gap = spacing * (app ? 0.1 : 0.09)

  const blocks = app
    ? []
    : lines.flatMap(i =>
        lines
          .map(j => ({ i, j, shade: tone(i, j) }))
          .filter(({ i: bi, j: bj, shade }) => {
            const cx = center.x + (bi + 0.5) * spacing * Math.cos(rad) - (bj + 0.5) * spacing * Math.sin(rad)
            const cy = center.y + (bi + 0.5) * spacing * Math.sin(rad) + (bj + 0.5) * spacing * Math.cos(rad)
            return shade > 0.28 && cx > -spacing && cx < width + spacing && cy > -spacing && cy < height + spacing
          })
      )

  const avenues = lines.filter(k => k % avenueEvery === 0 && Math.abs(k) < reach - 1)

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill='none' aria-hidden {...props}>
      <defs>
        <pattern id={id} width='7' height='7' patternUnits='userSpaceOnUse'>
          <circle cx='3.5' cy='3.5' r='0.9' className='fill-(--gr-ink)' fillOpacity='0.14' />
        </pattern>
      </defs>

      {app && <rect width={width} height={height} className='fill-(--gr-mapBlock)' />}

      <g transform={`translate(${center.x} ${center.y}) rotate(${angle})`}>
        {blocks.map(block => (
          <rect
            key={`${block.i}:${block.j}`}
            x={block.i * spacing + gap}
            y={block.j * spacing + gap}
            width={spacing - gap * 2}
            height={spacing - gap * 2}
            rx='3'
            className='fill-(--gr-paperBlock)'
            fillOpacity={0.45 + block.shade * 0.55}
          />
        ))}

        {parks.map(park => (
          <g key={`${park.i}:${park.j}`}>
            <rect
              x={park.i * spacing + gap}
              y={park.j * spacing + gap}
              width={spacing * 2 - gap * 2}
              height={spacing - gap * 2}
              rx={app ? spacing * 0.12 : 4}
              className={app ? 'fill-(--gr-mapPark)' : 'fill-(--gr-paperPark)'}
            />
            {!app && (
              <rect
                x={park.i * spacing + gap}
                y={park.j * spacing + gap}
                width={spacing * 2 - gap * 2}
                height={spacing - gap * 2}
                rx='4'
                fill={`url(#${id})`}
              />
            )}
          </g>
        ))}
      </g>

      <path
        d={river}
        strokeWidth={spacing * 0.72}
        strokeLinecap='round'
        className={app ? 'stroke-(--gr-mapWater)' : 'stroke-(--gr-paperWater)'}
      />

      <g transform={`translate(${center.x} ${center.y}) rotate(${angle})`}>
        {lines.map(k => {
          const avenue = k % avenueEvery === 0
          const stroke = app ? (avenue ? spacing * 0.32 : spacing * 0.2) : avenue ? spacing * 0.2 : 1
          const paint = app || avenue ? 'stroke-(--gr-mapRoad)' : 'stroke-(--gr-ink)'
          const opacity = app || avenue ? 1 : 0.08

          return (
            <g key={k}>
              <line
                x1={k * spacing}
                x2={k * spacing}
                y1={-far}
                y2={far}
                strokeWidth={stroke}
                className={paint}
                strokeOpacity={opacity}
              />
              <line
                x1={-far}
                x2={far}
                y1={k * spacing}
                y2={k * spacing}
                strokeWidth={stroke}
                className={paint}
                strokeOpacity={opacity}
              />
            </g>
          )
        })}

        {!app &&
          roads.length > 0 &&
          avenues.map((k, index) => (
            <g key={`road-${k}`} className='fill-(--gr-ink)' fillOpacity='0.34'>
              <text
                x={k * spacing}
                y={(index % 2 ? 1.5 : -2.5) * spacing}
                transform={`rotate(-90 ${k * spacing} ${(index % 2 ? 1.5 : -2.5) * spacing})`}
                textAnchor='middle'
                dominantBaseline='central'
                fontSize={spacing * 0.16}
                fontWeight='600'
                letterSpacing='0.14em'
              >
                {roads[index % roads.length]!.toUpperCase()}
              </text>
              <text
                x={(index % 2 ? -1.5 : 2.5) * spacing}
                y={k * spacing}
                textAnchor='middle'
                dominantBaseline='central'
                fontSize={spacing * 0.16}
                fontWeight='600'
                letterSpacing='0.14em'
              >
                {roads[(index + 3) % roads.length]!.toUpperCase()}
              </text>
            </g>
          ))}
      </g>

      {app &&
        labels.map(label => (
          <text
            key={label.name}
            x={label.x}
            y={label.y}
            textAnchor='middle'
            className='fill-(--gr-ink) font-semibold'
            fillOpacity='0.52'
            fontSize={spacing * 0.19}
            letterSpacing='0.04em'
          >
            {label.name.toUpperCase()}
          </text>
        ))}
    </svg>
  )
}

// ---------- goride-route-layer.tsx ----------
type GorideRouteLayerProps = SVGProps<SVGSVGElement> & {
  previewRef: Ref<SVGPathElement>
  routeRef: Ref<SVGPathElement>
  scale?: 'page' | 'lens'
}

const GorideRouteLayer = ({ previewRef, routeRef, scale = 'page', ...props }: GorideRouteLayerProps) => {
  const lens = scale === 'lens'

  return (
    <svg aria-hidden {...props}>
      <path
        ref={previewRef}
        fill='none'
        strokeWidth={lens ? 3.5 : 2.5}
        strokeLinecap='round'
        strokeLinejoin='round'
        strokeDasharray={lens ? '2 7' : '2 8'}
        className='stroke-(--gr-olive)'
        strokeOpacity={lens ? 0.6 : 0.65}
      />
      <path
        ref={routeRef}
        fill='none'
        strokeWidth={lens ? 4.5 : 3.5}
        strokeLinecap='round'
        strokeLinejoin='round'
        className='stroke-(--gr-verified)'
      />
    </svg>
  )
}

// ---------- cta-button.tsx ----------
type CtaButtonProps = {
  href: string
  label: string
  hoverLabel: string
  size?: 'md' | 'sm'
  className?: string
}

const CtaButton = ({ href, label, hoverLabel, size = 'md', className }: CtaButtonProps) => {
  return (
    <a href={href} className={cn('gr-cta gr-focus group', size === 'sm' && 'gr-cta-sm', className)}>
      <span aria-hidden className='gr-cta-fill' />
      <span className='gr-cta-labels relative grid overflow-hidden'>
        <span className='gr-cta-label gr-cta-label-rest'>{label}</span>
        <span aria-hidden className='gr-cta-label gr-cta-label-hover'>
          {hoverLabel}
        </span>
      </span>
      <span aria-hidden className='gr-cta-tile'>
        <ArrowUpRight className='gr-cta-arrow' strokeWidth={2.2} />
      </span>
    </a>
  )
}

// ---------- city-fleet.ts ----------
type NodeType = { i: number; j: number }
type PointType = { x: number; y: number }

type ProUnitType = {
  kind: string
  from: NodeType
  to: NodeType
  t: number
  heading: number
  queue: NodeType[]
}

const createCity = (width: number, height: number, spacing: number) => {
  const angle = (CITY.angle * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const center = { x: width / 2, y: height * CITY.centerY }
  const reach = Math.ceil(Math.hypot(width, height) / spacing / 2) + 2

  const toWorld = (i: number, j: number): PointType => ({
    x: center.x + i * spacing * cos - j * spacing * sin,
    y: center.y + i * spacing * sin + j * spacing * cos
  })

  const nearestNode = (x: number, y: number): NodeType => {
    const dx = x - center.x
    const dy = y - center.y

    return { i: Math.round((dx * cos + dy * sin) / spacing), j: Math.round((-dx * sin + dy * cos) / spacing) }
  }

  const inside = (node: NodeType, margin = spacing) => {
    const p = toWorld(node.i, node.j)
    return p.x > -margin && p.x < width + margin && p.y > -margin && p.y < height + margin
  }

  const districtAt = (x: number, y: number) =>
    CITY.districts.reduce((best, item) =>
      Math.hypot(item.x * width - x, item.y * height - y) < Math.hypot(best.x * width - x, best.y * height - y)
        ? item
        : best
    ).name

  return { width, height, spacing, angle, center, reach, toWorld, nearestNode, inside, districtAt }
}

type CityType = ReturnType<typeof createCity>

const STEPS = [
  { i: 1, j: 0 },
  { i: -1, j: 0 },
  { i: 0, j: 1 },
  { i: 0, j: -1 }
]

const same = (a: NodeType, b: NodeType) => a.i === b.i && a.j === b.j

const walk = (a: NodeType, b: NodeType) => {
  const steps: NodeType[] = []
  const cursor = { ...a }

  while (cursor.i !== b.i) {
    cursor.i += Math.sign(b.i - cursor.i)
    steps.push({ ...cursor })
  }

  while (cursor.j !== b.j) {
    cursor.j += Math.sign(b.j - cursor.j)
    steps.push({ ...cursor })
  }

  return steps
}

const createFleet = (city: CityType) => {
  const units: ProUnitType[] = []

  const state = {
    assigned: -1,
    target: null as NodeType | null,
    left: 0,
    total: 0,
    arrived: false
  }

  const randomNode = (): NodeType => {
    for (let k = 0; k < 80; k++) {
      const node = {
        i: Math.floor(Math.random() * city.reach * 2) - city.reach,
        j: Math.floor(Math.random() * city.reach * 2) - city.reach
      }

      if (city.inside(node, -city.spacing)) return node
    }

    return { i: 0, j: 0 }
  }

  const roam = (unit: ProUnitType) => {
    const back = { i: unit.from.i - unit.to.i, j: unit.from.j - unit.to.j }

    const options = STEPS.filter(step => !(step.i === back.i && step.j === back.j))
      .map(step => ({ i: unit.to.i + step.i, j: unit.to.j + step.j }))
      .filter(node => city.inside(node, -city.spacing * 0.5))

    return options.length ? options[Math.floor(Math.random() * options.length)]! : { ...unit.from }
  }

  for (let k = 0; k < PROS.count; k++) {
    const from = randomNode()
    const step = STEPS[Math.floor(Math.random() * 4)]!
    const to = { i: from.i + step.i, j: from.j + step.j }

    units.push({ kind: SERVICES[k % SERVICES.length]!.id, from, to, t: Math.random(), heading: 0, queue: [] })
  }

  const position = (unit: ProUnitType): PointType => {
    const a = city.toWorld(unit.from.i, unit.from.j)
    const b = city.toWorld(unit.to.i, unit.to.j)

    return { x: a.x + (b.x - a.x) * unit.t, y: a.y + (b.y - a.y) * unit.t }
  }

  const distance = (unit: ProUnitType, node: NodeType) =>
    1 - unit.t + Math.abs(node.i - unit.to.i) + Math.abs(node.j - unit.to.j)

  const nearest = (node: NodeType, kind?: string) => {
    let best = { index: -1, blocks: Infinity }

    units.forEach((unit, index) => {
      if (kind && unit.kind !== kind) return
      const blocks = distance(unit, node)
      if (blocks < best.blocks) best = { index, blocks }
    })

    return best
  }

  const countNear = (node: NodeType, blocks: number) => units.filter(unit => distance(unit, node) <= blocks).length

  const dispatch = (node: NodeType, kind?: string) => {
    const { index } = nearest(node, kind)
    if (index < 0) return

    const unit = units[index]!
    unit.queue = walk(unit.to, node)
    state.assigned = index
    state.target = node
    state.left = distance(unit, node)
    state.total = state.left
    state.arrived = false
  }

  const driveTo = (node: NodeType) => {
    if (state.assigned < 0) return

    const unit = units[state.assigned]!
    unit.queue = walk(unit.from, node)
    unit.to = unit.queue.shift() ?? { ...unit.from }
    unit.t = 0
    state.target = node
    state.arrived = same(unit.from, node)
    state.left = distance(unit, node)
    state.total = state.left
  }

  const finish = () => {
    if (state.assigned < 0 || !state.target) return
    const unit = units[state.assigned]!
    unit.from = { ...state.target }
    unit.to = { ...state.target }
    unit.t = 0
    unit.queue = []
    state.left = 0
    state.arrived = true
  }

  const release = () => {
    if (state.assigned >= 0) units[state.assigned]!.queue = []
    state.assigned = -1
    state.target = null
    state.left = 0
    state.total = 0
    state.arrived = false
  }

  const route = (): PointType[] => {
    if (state.assigned < 0 || !state.target) return []
    const unit = units[state.assigned]!
    return [position(unit), ...[unit.to, ...unit.queue].map(node => city.toWorld(node.i, node.j))]
  }

  const step = (dt: number) => {
    units.forEach((unit, index) => {
      const assigned = index === state.assigned
      if (assigned && state.arrived) return

      let move = (assigned ? PROS.dispatch : PROS.cruise) * dt

      while (move > 0) {
        const remaining = 1 - unit.t

        if (move < remaining) {
          unit.t += move
          move = 0
        } else {
          move -= remaining
          unit.from = unit.to
          unit.t = 0

          const next = unit.queue.shift()

          if (next) {
            unit.to = next
          } else if (assigned) {
            unit.to = { ...unit.from }
            state.arrived = true
            move = 0
          } else {
            unit.to = roam(unit)
          }
        }
      }
    })

    if (state.assigned >= 0 && state.target) {
      state.left = state.arrived ? 0 : distance(units[state.assigned]!, state.target)
    }
  }

  return { cars: units, state, position, nearest, countNear, dispatch, driveTo, finish, release, route, step }
}

type FleetType = ReturnType<typeof createFleet>

// ---------- phone-lens.tsx ----------
type Status = 'idle' | 'finding' | 'coming' | 'arrived' | 'trip' | 'dropped'
type TripType = { name: string; fare: number; minutes: number }

type PhoneLensProps = {
  city: CityType
  river: string
  parks: { i: number; j: number }[]
  screenRef: RefObject<HTMLDivElement | null>
  mapRef: RefObject<HTMLDivElement | null>
  routeRef: RefObject<SVGPathElement | null>
  previewRef: RefObject<SVGPathElement | null>
  carRefs: RefObject<(HTMLDivElement | null)[]>
  district: string
  etas: number[]
  nearby: number
  minutes: number
  trip: TripType | null
  progress: MotionValue<number>
  status: Status
  ride: number
  onRide: (index: number) => void
  onBook: () => void
}

const TRADE_ICONS = {
  electrician: Zap,
  plumber: Wrench,
  inspection: ShieldCheck
} as const

const money = new Intl.NumberFormat(CURRENCY.locale, {
  style: 'currency',
  currency: CURRENCY.code,
  maximumFractionDigits: 0
})

const sheet = {
  initial: { opacity: 0, transform: 'translateY(10px)' },
  animate: { opacity: 1, transform: 'translateY(0px)' },
  exit: { opacity: 0, transform: 'translateY(-8px)' },
  transition: { duration: 0.3, ease: EASE_OUT }
}

const ACTIONS = [
  { label: 'Call', Icon: Phone },
  { label: 'Chat', Icon: MessageCircle },
  { label: 'Share', Icon: Share2 },
  { label: 'Safety', Icon: ShieldCheck }
]

const TripBar = ({ progress, kind, flag }: { progress: MotionValue<number>; kind: string; flag?: boolean }) => {
  const width = useTransform(progress, value => `${Math.min(Math.max(value, 0), 1) * 100}%`)

  return (
    <span aria-hidden className='relative mt-3 flex items-center'>
      <span className='bg-gr-verified size-2 shrink-0 rounded-full' />
      <span className='bg-gr-ink/10 relative mx-1 h-1 flex-1 rounded-full'>
        <m.span style={{ width }} className='bg-gr-verified absolute inset-y-0 left-0 rounded-full' />
        <m.span style={{ left: width }} className='absolute top-1/2'>
          <ProMarkerIcon kind={kind} size={20} active />
        </m.span>
      </span>
      {flag ? <Home className='size-3.5 shrink-0' /> : <MapPin className='size-3.5 shrink-0' />}
    </span>
  )
}

const RateDriver = ({ name }: { name: string }) => {
  const { labels } = useGoride()
  const [rating, setRating] = useState(0)

  return (
    <div className='gr-rate mt-auto flex w-full items-center justify-between rounded-[11px] px-3 py-2'>
      <span className='text-[11px] font-semibold'>{rating ? labels.thanksText : `${labels.ratePrefix}${name}`}</span>
      <span className='flex gap-0.5'>
        {Array.from({ length: 5 }, (_, index) => (
          <button
            key={index}
            type='button'
            aria-label={`${index + 1} star${index ? 's' : ''}`}
            onClick={() => setRating(index + 1)}
            className='gr-focus cursor-pointer rounded-[4px] p-0.5'
          >
            <Star
              aria-hidden
              className={cn(
                'size-3.5 transition-colors',
                index < rating ? 'fill-gr-accent text-gr-accent' : 'text-gr-ink/25'
              )}
            />
          </button>
        ))}
      </span>
    </div>
  )
}

const holdStill = (event: ReactPointerEvent) => event.stopPropagation()

type HoldProps = { label: string; kind: string; busy: boolean; onBook: () => void }

const HoldToBook = ({ label, kind, busy, onBook }: HoldProps) => {
  const runRef = useRef<{ stop: () => void } | null>(null)
  const fill = useMotionValue(0)
  const width = useTransform(fill, value => `${value * 100}%`)
  const reveal = useTransform(fill, value => `inset(0 ${100 - value * 100}% 0 0)`)
  const shown = useTransform(fill, [0, 0.06], [0, 1])

  const handleStart = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (busy || event.button !== 0) return

    runRef.current?.stop()
    runRef.current = animate(fill, 1, {
      duration: BOOKING.press * (1 - fill.get()),
      ease: 'linear',
      onComplete: () => {
        onBook()
        fill.set(0)
      }
    })
  }

  const handleStop = () => {
    if (fill.get() >= 1) return

    runRef.current?.stop()
    runRef.current = animate(fill, 0, { duration: 0.25, ease: EASE_OUT })
  }

  const handleKey = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (busy || (event.key !== 'Enter' && event.key !== ' ')) return

    event.preventDefault()
    onBook()
  }

  return (
    <button
      type='button'
      disabled={busy}
      onPointerDown={handleStart}
      onPointerUp={handleStop}
      onPointerLeave={handleStop}
      onPointerCancel={handleStop}
      onKeyDown={handleKey}
      aria-label={busy ? label : `${label}. Press and hold, or press Enter`}
      className='gr-hold gr-focus relative mt-3 flex h-10 w-full cursor-pointer items-center justify-center overflow-hidden rounded-[999px] text-[12.5px] font-semibold select-none disabled:cursor-progress'
    >
      <m.span aria-hidden style={{ scaleX: fill }} className='bg-[var(--lt-verified-solid)] absolute inset-0 origin-left' />
      <span className='relative flex items-center gap-2 text-[var(--gr-accentFg)]'>
        {busy && <LoaderCircle aria-hidden className='size-3.5 animate-spin' />}
        {label}
      </span>
      <m.span
        aria-hidden
        style={{ clipPath: reveal }}
        className='absolute inset-0 flex items-center justify-center gap-2 text-[#FAF7F2]'
      >
        {busy && <LoaderCircle className='size-3.5 animate-spin' />}
        {label}
      </m.span>
      <m.span aria-hidden style={{ left: width, opacity: shown }} className='absolute top-1/2'>
        <ProMarkerIcon kind={kind} size={22} active />
      </m.span>
    </button>
  )
}

const PhoneLens = ({
  city,
  river,
  parks,
  screenRef,
  mapRef,
  routeRef,
  previewRef,
  carRefs,
  district,
  etas,
  nearby,
  minutes,
  trip,
  progress,
  status,
  ride,
  onRide,
  onBook
}: PhoneLensProps) => {
  const { BRAND, DRIVER, PAYMENT, labels } = useGoride()

  const plan = useMemo(
    () => (
      <GorideCityPlan
        variant='app'
        width={city.width}
        height={city.height}
        spacing={city.spacing}
        angle={CITY.angle}
        center={city.center}
        reach={city.reach}
        avenueEvery={CITY.avenueEvery}
        river={river}
        parks={parks}
        labels={CITY.districts.map(item => ({ name: item.name, x: item.x * city.width, y: item.y * city.height }))}
      />
    ),
    [city, river, parks]
  )

  const planning = status === 'idle' || status === 'finding'
  const riding = status === 'trip' || status === 'dropped'
  const firstName = DRIVER.name.split(' ')[0] ?? ''
  const activeService = SERVICES[ride] ?? SERVICES[0]
  const serviceLabel = (id: string, fallback: string) => labels.serviceLabels?.[id] ?? fallback
  const activeServiceLabel = serviceLabel(activeService.id, activeService.label)

  const fareFor = (index: number) => {
    const svc = SERVICES[index] ?? SERVICES[0]
    const baseAmount = trip ? trip.fare : FARE.base
    return money.format(Math.round(baseAmount * svc.price))
  }

  const eta = etas[ride] ?? 4
  const pinChip = planning
    ? `${eta} ${labels.minLabel}`
    : status === 'arrived'
      ? labels.hereLabel
      : `${minutes} ${labels.minLabel}`

  return (
    <div className='gr-phone relative'>
      <div className='gr-bezel'>
        <div ref={screenRef} className='gr-screen relative overflow-hidden'>
          <div className='absolute inset-0'>
            <div ref={mapRef} className='absolute top-0 left-0 origin-top-left will-change-transform'>
              {plan}
            </div>

            <GorideRouteLayer
              previewRef={previewRef}
              routeRef={routeRef}
              scale='lens'
              className='absolute inset-0 size-full overflow-visible'
            />

            {Array.from({ length: PROS.count }, (_, index) => (
              <div
                key={index}
                ref={el => {
                  carRefs.current[index] = el
                }}
                className='absolute top-0 left-0 will-change-transform'
              >
                <ProMarkerIcon kind={SERVICES[index % SERVICES.length]!.id} size={24} />
              </div>
            ))}

            {!riding && (
              <div className='absolute left-1/2' style={{ top: `${LENS.pinY * 100}%` }}>
                <span className='gr-pin-shadow absolute top-0 left-0 h-[6px] w-[16px] -translate-x-1/2 -translate-y-1/2 rounded-full' />
                <div className='absolute bottom-0 left-0 flex -translate-x-1/2 flex-col items-center'>
                  <span className='bg-gr-accent mb-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap text-[var(--gr-accentFg)]'>
                    {pinChip}
                  </span>
                  <span className='bg-gr-verified border-gr-card grid size-[18px] place-items-center rounded-full border-[2.5px] shadow-sm'>
                    <span className='size-[5px] rounded-full bg-[#FAF7F2]' />
                  </span>
                  <span className='bg-gr-ink h-[10px] w-[2px] rounded-full' />
                </div>
              </div>
            )}
          </div>

          <span aria-hidden className='gr-screen-top pointer-events-none absolute inset-x-0 top-0 z-10 h-[150px]' />

          <div className='text-gr-ink pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 pt-[11px] text-[11px] font-semibold'>
            <span>9:41</span>
            <span className='flex items-center gap-1'>
              <Signal aria-hidden className='size-3' />
              <Wifi aria-hidden className='size-3' />
              <BatteryFull aria-hidden className='size-3.5' />
            </span>
          </div>
          <span className='absolute top-[8px] left-1/2 z-10 h-[20px] w-[72px] -translate-x-1/2 rounded-full bg-[#1C1D1A]' />

          <div className='absolute inset-x-3 top-[38px] z-10'>
            <div className='flex items-center justify-between px-1'>
              <span className='flex items-center gap-1.5 text-[13px] font-semibold tracking-[-0.02em]'>
                <NexdoLogoMark className='size-[19px]' />
                {BRAND.name}
              </span>
              <span className='gr-verified-pill rounded-full px-2 py-0.5 text-[9.5px] font-medium'>
                {DRIVER.plate}
              </span>
            </div>
            <div className='gr-search mt-2 rounded-[14px] px-3 py-2'>
              <span className='flex items-center gap-2'>
                <MapPin aria-hidden className='size-3.5 shrink-0 text-(--gr-olive)' />
                <span className='min-w-0'>
                  <span className='text-gr-grey block text-[9.5px] leading-tight'>{labels.pickupLabel}</span>
                  <AnimatePresence mode='popLayout' initial={false}>
                    <m.span
                      key={district}
                      initial={{ opacity: 0, transform: 'translateY(6px)' }}
                      animate={{ opacity: 1, transform: 'translateY(0px)' }}
                      exit={{ opacity: 0, transform: 'translateY(-6px)' }}
                      transition={{ duration: 0.25, ease: EASE_OUT }}
                      className='block truncate text-[12px] leading-tight font-semibold'
                    >
                      {district}
                    </m.span>
                  </AnimatePresence>
                </span>
              </span>
              <span className='border-gr-line mt-1.5 flex items-center gap-2 border-t pt-1.5'>
                <Home aria-hidden className='size-3.5 shrink-0 text-(--gr-olive)' />
                <span className={cn('truncate text-[11px]', trip ? 'font-semibold' : 'text-gr-grey')}>
                  {trip ? trip.name : labels.tapHint}
                </span>
              </span>
            </div>
          </div>

          <div
            onPointerDown={holdStill}
            className='gr-sheet absolute inset-x-0 bottom-0 z-10 flex min-h-[34%] flex-col rounded-t-[22px] px-3.5 pt-2 pb-3'
          >
            <span className='bg-gr-ink/15 mx-auto mb-2 block h-1 w-8 shrink-0 rounded-full' />

            <AnimatePresence mode='wait' initial={false}>
              {planning && (
                <m.div key='plan' {...sheet} className='flex min-h-0 flex-1 flex-col'>
                  <div className='flex items-baseline justify-between gap-2'>
                    <p className='truncate text-[12.5px] leading-tight font-semibold'>
                      {trip ? `${labels.visitToPrefix}${trip.name}` : labels.chooseTitle}
                    </p>
                    <span className='text-gr-grey shrink-0 text-[10px]'>
                      {trip
                        ? `${trip.minutes}${labels.minTripSuffix}`
                        : nearby > 0
                          ? `${nearby}${nearby === 1 ? labels.prosNearbySuffix.replace('pros', 'pro') : labels.prosNearbySuffix}`
                          : `${labels.nearestPrefix}${eta} ${labels.minLabel}`}
                    </span>
                  </div>
                  <div role='radiogroup' aria-label='Service trade' className='mt-2 grid grid-cols-3 gap-1.5'>
                    {SERVICES.map((item, index) => {
                      const Icon = TRADE_ICONS[item.id]

                      return (
                        <button
                          key={item.id}
                          type='button'
                          role='radio'
                          aria-checked={index === ride}
                          disabled={status === 'finding'}
                          onClick={() => onRide(index)}
                          className={cn(
                            'gr-focus flex cursor-pointer flex-col items-center rounded-[14px] border py-1.5 transition-colors duration-200',
                            index === ride
                              ? 'border-gr-ink bg-(--gr-accentSoft)'
                              : 'border-gr-line hover:border-gr-ink/30'
                          )}
                        >
                          <Icon aria-hidden className='size-3.5' />
                          <span className='mt-0.5 text-[10.5px] font-semibold'>{serviceLabel(item.id, item.label)}</span>
                          <span className='text-gr-grey text-[9.5px]'>
                            {fareFor(index)} · {etas[index] ?? 4}m
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <div className='border-gr-line mt-2 flex items-center gap-2 border-t pt-2 text-[10.5px]'>
                    <span className='gr-pay-mark flex h-5 shrink-0 items-center gap-1 rounded-[6px] px-1.5 text-[9px] font-semibold'>
                      <IndianRupee className='size-2.5' />
                      {labels.payBadge}
                    </span>
                    <span className='text-gr-grey min-w-0 flex-1 truncate'>{PAYMENT.note}</span>
                    <ChevronRight aria-hidden className='text-gr-grey size-3.5' />
                  </div>
                  <HoldToBook
                    label={status === 'finding' ? labels.findingText : `${labels.holdPrefix}${activeServiceLabel}`}
                    kind={activeService.id}
                    busy={status === 'finding'}
                    onBook={onBook}
                  />
                </m.div>
              )}

              {(status === 'coming' || status === 'arrived') && (
                <m.div key='driver' {...sheet} className='flex min-h-0 flex-1 flex-col'>
                  <div className='flex items-center gap-2.5'>
                    <span className='gr-avatar grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-bold'>
                      {DRIVER.initials}
                    </span>
                    <span className='min-w-0 flex-1'>
                      <span className='block truncate text-[12.5px] font-semibold'>{DRIVER.name}</span>
                      <span className='text-gr-grey flex items-center gap-1 text-[10px] whitespace-nowrap'>
                        <Star aria-hidden className='fill-gr-accent text-gr-accent size-3' />
                        {DRIVER.rating} · {DRIVER.trips}
                      </span>
                    </span>
                    <span className='text-right leading-tight'>
                      <span className='gr-verified-pill inline-block rounded-full px-2 py-0.5 text-[9px] font-medium'>
                        {DRIVER.plate}
                      </span>
                      <span className='text-gr-grey mt-0.5 block text-[9px]'>{activeServiceLabel}</span>
                    </span>
                  </div>

                  <div className='mt-2.5 flex items-end justify-between'>
                    <p className='text-[16px] leading-none font-semibold tracking-[-0.02em]'>
                      {status === 'arrived' ? labels.arrivedText : `${labels.arrivingPrefix}${minutes} ${labels.minLabel}`}
                    </p>
                    <span className='gr-pin-code rounded-[7px] px-2 py-1 text-[10px] font-semibold'>
                      {labels.pinLabel} <b className='tracking-[0.12em]'>{DRIVER.pin}</b>
                    </span>
                  </div>

                  <TripBar progress={progress} kind={activeService.id} />

                  <div className='mt-auto grid grid-cols-4 gap-1.5'>
                    {ACTIONS.map(action => (
                      <span
                        key={action.label}
                        className='gr-action flex flex-col items-center gap-0.5 rounded-[10px] py-1.5'
                      >
                        <action.Icon
                          aria-hidden
                          className={cn('size-3.5', action.label === 'Safety' && 'text-(--gr-verified)')}
                        />
                        <span className='text-[9.5px] font-medium'>{action.label}</span>
                      </span>
                    ))}
                  </div>
                </m.div>
              )}

              {status === 'trip' && (
                <m.div key='trip' {...sheet} className='flex min-h-0 flex-1 flex-col'>
                  <span className='text-gr-grey flex items-center gap-1.5 text-[10.5px] font-medium'>
                    <Wrench aria-hidden className='text-gr-ink size-3' />
                    {labels.onJobLabel}
                  </span>
                  <p className='mt-1.5 text-[15.5px] leading-tight font-semibold tracking-[-0.02em]'>
                    {minutes}
                    {labels.minRemainingSuffix}
                    {trip?.name ?? district}
                  </p>

                  <TripBar progress={progress} kind={activeService.id} flag />
                  <div className='text-gr-grey mt-1 flex justify-between text-[9.5px]'>
                    <span>{district}</span>
                    <span>{trip?.name ?? district}</span>
                  </div>

                  <div className='border-gr-line mt-2 flex items-center gap-2 border-t pt-2 text-[10.5px]'>
                    <span className='gr-pay-mark flex h-5 shrink-0 items-center gap-1 rounded-[6px] px-1.5 text-[9px] font-semibold'>
                      <IndianRupee className='size-2.5' />
                      {labels.payBadge}
                    </span>
                    <span className='min-w-0 flex-1 truncate font-semibold'>{fareFor(ride)}</span>
                    <span className='text-gr-grey'>
                      {firstName} · {activeServiceLabel}
                    </span>
                  </div>

                  <div className='mt-auto grid grid-cols-2 gap-1.5'>
                    {ACTIONS.slice(2).map(action => (
                      <span
                        key={action.label}
                        className='gr-action flex items-center justify-center gap-1.5 rounded-[10px] py-2'
                      >
                        <action.Icon
                          aria-hidden
                          className={cn('size-3.5', action.label === 'Safety' && 'text-(--gr-verified)')}
                        />
                        <span className='text-[10.5px] font-semibold'>
                          {action.label === 'Share' ? 'Share visit' : '7-day support'}
                        </span>
                      </span>
                    ))}
                  </div>
                </m.div>
              )}

              {status === 'dropped' && (
                <m.div key='dropped' {...sheet} className='flex min-h-0 flex-1 flex-col items-center text-center'>
                  <m.span
                    initial={{ transform: 'scale(0.5)' }}
                    animate={{ transform: 'scale(1)' }}
                    transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                    className='bg-[var(--lt-verified-solid)] grid size-9 place-items-center rounded-full text-[#FAF7F2]'
                  >
                    <Check aria-hidden className='size-4.5' strokeWidth={3} />
                  </m.span>
                  <p className='mt-2 text-[15px] leading-tight font-semibold tracking-[-0.02em]'>
                    {labels.completedPrefix}
                    {trip?.name ?? district}
                  </p>
                  <p className='text-gr-grey mt-0.5 text-[10px]'>
                    {labels.paidPrefix}
                    {fareFor(ride)} {labels.paidWith} {PAYMENT.method} · {labels.supportNote}
                  </p>
                  <RateDriver name={firstName} />
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- city-stage.tsx ----------
type CityStageProps = {
  reduceMotion: boolean
  start: number
}

type ReadingType = { district: string; etas: number[]; nearby: number; minutes: number; blocks: number }

const riverPath = (width: number, height: number) =>
  `M ${width * 0.36} ${height * 1.04} C ${width * 0.5} ${height * 0.74}, ${width * 0.6} ${height * 0.66}, ${width * 0.74} ${height * 0.5} S ${width * 0.93} ${height * 0.12}, ${width * 1.04} ${height * 0.02}`

const pathFrom = (points: PointType[]) =>
  points.map((point, index) => `${index ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')

const CityStage = ({ reduceMotion, start }: CityStageProps) => {
  const { labels } = useGoride()

  const [city, setCity] = useState<CityType | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [ride, setRide] = useState(0)
  const [dropoff, setDropoff] = useState<NodeType | null>(null)
  const [hover, setHover] = useState<string | null>(null)

  const [reading, setReading] = useState<ReadingType>({
    district: CITY.districts[2]!.name,
    etas: SERVICES.map(() => 6),
    nearby: 4,
    minutes: 0,
    blocks: 0
  })

  const stageRef = useRef<HTMLDivElement>(null)
  const phoneRef = useRef<HTMLDivElement>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const routeRef = useRef<SVGPathElement>(null)
  const previewRef = useRef<SVGPathElement>(null)
  const pageRouteRef = useRef<SVGPathElement>(null)
  const pagePreviewRef = useRef<SVGPathElement>(null)
  const pageCarRef = useRef<HTMLDivElement>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const carRefs = useRef<(HTMLDivElement | null)[]>([])
  const fleetRef = useRef<FleetType | null>(null)
  const statusRef = useRef<Status>('idle')
  const dropoffRef = useRef<NodeType | null>(null)
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const progress = useMotionValue(0)

  const river = useMemo(() => (city ? riverPath(city.width, city.height) : ''), [city])

  const parks = useMemo(
    () => (city ? CITY.parks.map(park => city.nearestNode(park.x * city.width, park.y * city.height)) : []),
    [city]
  )

  const plan = useMemo(
    () =>
      city ? (
        <GorideCityPlan
          variant='ink'
          width={city.width}
          height={city.height}
          spacing={city.spacing}
          angle={CITY.angle}
          center={city.center}
          reach={city.reach}
          avenueEvery={CITY.avenueEvery}
          river={river}
          parks={parks}
          roads={CITY.roads}
          className='absolute inset-0'
        />
      ) : null,
    [city, river, parks]
  )

  const dropPoint = city && dropoff ? city.toWorld(dropoff.i, dropoff.j) : null
  const dropName = city && dropPoint ? city.districtAt(dropPoint.x, dropPoint.y) : ''
  const showCar = status === 'coming' || status === 'arrived' || status === 'trip' || status === 'dropped'
  const activeService = SERVICES[ride] ?? SERVICES[0]
  const serviceLabel = (id: string, fallback: string) => labels.serviceLabels?.[id] ?? fallback
  const activeServiceLabel = serviceLabel(activeService.id, activeService.label)

  const trip: TripType | null = dropoff
    ? {
        name: dropName,
        fare: FARE.base + reading.blocks * FARE.perBlock,
        minutes: Math.max(4, Math.ceil(reading.blocks * FARE.minutesPerBlock))
      }
    : null

  useEffect(() => {
    statusRef.current = status
  }, [status])

  useEffect(() => {
    dropoffRef.current = dropoff
  }, [dropoff])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    let size = { width: 0, height: 0 }

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const { width, height } = entry.contentRect

      if (width === size.width && Math.abs(height - size.height) < 140 && statusRef.current !== 'idle') return

      size = { width, height }

      const spacing = width >= 1800 ? CITY.spacingLarge : width >= 1024 ? CITY.spacing : CITY.spacingSmall
      const next = createCity(width, height, spacing)

      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
      fleetRef.current = createFleet(next)
      setCity(next)
      setStatus('idle')
      setDropoff(null)
    })

    observer.observe(stage)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const timers = timersRef.current
    return () => timers.forEach(clearTimeout)
  }, [])

  useEffect(() => {
    const stage = stageRef.current
    if (!city || !stage) return

    let frame = 0
    let onScreen = true
    let last = performance.now()
    let lastReading = ''

    const box = { width: 0, height: 0, left: 0, top: 0 }

    const measure = () => {
      const phone = phoneRef.current
      const screen = screenRef.current
      if (!phone || !screen) return

      box.width = screen.offsetWidth
      box.height = screen.offsetHeight
      box.left = phone.offsetLeft + screen.offsetLeft
      box.top = phone.offsetTop + screen.offsetTop
    }

    measure()

    const section = stage.parentElement
    const layoutObserver = new ResizeObserver(measure)
    const styleObserver = new MutationObserver(measure)

    layoutObserver.observe(stage)
    if (phoneRef.current) layoutObserver.observe(phoneRef.current)
    if (screenRef.current) layoutObserver.observe(screenRef.current)
    if (section) styleObserver.observe(section, { attributes: true, attributeFilter: ['style'] })
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      const fleet = fleetRef.current
      last = now

      if (fleet && box.width) {
        if (!reduceMotion) fleet.step(dt)
        else if (fleet.state.assigned >= 0 && !fleet.state.arrived) fleet.finish()

        const pin = { x: box.width / 2, y: box.height * LENS.pinY }
        const assignedUnit = fleet.state.assigned >= 0 ? fleet.cars[fleet.state.assigned] : undefined
        const assigned = assignedUnit ? fleet.position(assignedUnit) : null

        const focus = {
          x: box.left + pin.x,
          y: box.top + pin.y
        }

        const toScreen = (point: PointType) => ({
          x: (point.x - focus.x) * LENS.zoom + pin.x,
          y: (point.y - focus.y) * LENS.zoom + pin.y
        })

        if (mapRef.current) {
          mapRef.current.style.transform = `translate(${pin.x - focus.x * LENS.zoom}px, ${pin.y - focus.y * LENS.zoom}px) scale(${LENS.zoom})`
        }

        fleet.cars.forEach((car, index) => {
          const seen = toScreen(fleet.position(car))
          const icon = carRefs.current[index]
          if (icon) icon.style.transform = `translate(${seen.x}px, ${seen.y}px)`
        })

        if (pageCarRef.current && assigned) {
          pageCarRef.current.style.transform = `translate(${assigned.x}px, ${assigned.y}px)`
        }

        const route = fleet.route()
        progress.set(fleet.state.total > 0 ? 1 - fleet.state.left / fleet.state.total : 0)

        routeRef.current?.setAttribute('d', route.length > 1 ? pathFrom(route.map(toScreen)) : '')
        pageRouteRef.current?.setAttribute('d', route.length > 1 ? pathFrom(route) : '')

        const node = city.nearestNode(focus.x, focus.y)
        const drop = dropoffRef.current
        const planning = statusRef.current === 'idle' || statusRef.current === 'finding'

        const preview = drop && planning ? [node, ...walk(node, drop)].map(step => city.toWorld(step.i, step.j)) : []

        previewRef.current?.setAttribute('d', preview.length > 1 ? pathFrom(preview.map(toScreen)) : '')
        pagePreviewRef.current?.setAttribute('d', preview.length > 1 ? pathFrom(preview) : '')

        const next: ReadingType = {
          district: city.districtAt(focus.x, focus.y),
          etas: SERVICES.map(item => Math.max(3, Math.ceil(fleet.nearest(node, item.id).blocks * PROS.minutesPerBlock))),
          nearby: fleet.countNear(node, PROS.nearby),
          minutes: Math.max(1, Math.ceil(fleet.state.left * PROS.minutesPerBlock)),
          blocks: drop ? Math.abs(drop.i - node.i) + Math.abs(drop.j - node.j) : 0
        }

        const key = `${next.district}|${next.etas.join(',')}|${next.nearby}|${next.minutes}|${next.blocks}`

        if (key !== lastReading) {
          lastReading = key
          setReading(previous => (planning ? next : { ...next, blocks: previous.blocks }))
        }

        if (fleet.state.arrived && statusRef.current === 'coming') {
          statusRef.current = 'arrived'
          setStatus('arrived')
        }

        if (fleet.state.arrived && statusRef.current === 'trip') {
          statusRef.current = 'dropped'
          setStatus('dropped')
        }
      }

      frame = requestAnimationFrame(loop)
    }

    const sync = () => {
      const run = onScreen && !document.hidden

      if (run && !frame) {
        last = performance.now()
        frame = requestAnimationFrame(loop)
      } else if (!run && frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return
      onScreen = entry.isIntersecting
      sync()
    })

    frame = requestAnimationFrame(loop)
    observer.observe(stage)
    document.addEventListener('visibilitychange', sync)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      layoutObserver.disconnect()
      styleObserver.disconnect()
      window.removeEventListener('resize', measure)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [city, progress, reduceMotion])

  useEffect(() => {
    if (status !== 'arrived' && status !== 'dropped') return

    const timer = setTimeout(
      () => {
        const fleet = fleetRef.current

        if (status === 'arrived' && dropoffRef.current && fleet) {
          fleet.driveTo(dropoffRef.current)
          setStatus('trip')
          return
        }

        fleet?.release()
        setStatus('idle')
        setDropoff(null)
      },
      (status === 'arrived' ? BOOKING.pickup : BOOKING.hold) * 1000
    )

    return () => clearTimeout(timer)
  }, [status])

  const handleBook = () => {
    const fleet = fleetRef.current
    const phone = phoneRef.current
    const screen = screenRef.current
    if (!fleet || !phone || !screen || !city) return

    setStatus('finding')

    const focusX = phone.offsetLeft + screen.offsetLeft + screen.offsetWidth / 2
    const focusY = phone.offsetTop + screen.offsetTop + screen.offsetHeight * LENS.pinY
    const pickup = city.nearestNode(focusX, focusY)

    timersRef.current.push(
      setTimeout(() => {
        if (fleetRef.current !== fleet) return
        fleet.dispatch(pickup, activeService.id)
        setStatus('coming')
      }, BOOKING.search * 1000)
    )
  }

  const onPhone = (target: EventTarget | null) => target instanceof Element && !!target.closest('.gr-phone-spot')

  const onCopy = (stage: HTMLElement, clientX: number, clientY: number) => {
    const copy = stage.parentElement?.querySelector('.gr-copy')?.getBoundingClientRect()
    const margin = 32

    return (
      !!copy &&
      clientX > copy.left - margin &&
      clientX < copy.right + margin &&
      clientY > copy.top - margin &&
      clientY < copy.bottom + margin
    )
  }

  const handleTap = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!city || onPhone(event.target) || status !== 'idle') return
    if (onCopy(event.currentTarget, event.clientX, event.clientY)) return

    const box = event.currentTarget.getBoundingClientRect()
    setDropoff(city.nearestNode(event.clientX - box.left, event.clientY - box.top))
  }

  const handlePointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const tag = cursorRef.current
    if (!city || !tag) return

    const free =
      event.pointerType === 'mouse' &&
      !onPhone(event.target) &&
      status === 'idle' &&
      !onCopy(event.currentTarget, event.clientX, event.clientY)

    const box = event.currentTarget.getBoundingClientRect()
    const px = event.clientX - box.left
    const py = event.clientY - box.top

    tag.style.transform = `translate(${px}px, ${py}px)`
    tag.style.opacity = free ? '1' : '0'
    event.currentTarget.style.cursor = free ? 'crosshair' : ''

    const name = free ? city.districtAt(px, py) : null
    if (name !== hover) setHover(name)
  }

  const handleLeave = () => {
    if (cursorRef.current) cursorRef.current.style.opacity = '0'
    setHover(null)
  }

  return (
    <div
      ref={stageRef}
      onClick={handleTap}
      onPointerMove={handlePointer}
      onPointerLeave={handleLeave}
      className='absolute inset-0'
    >
      {city && (
        <>
          <m.div
            key={start}
            aria-hidden
            initial={{ '--gr-reveal': reduceMotion ? '170%' : '0%' }}
            animate={{ '--gr-reveal': '170%' }}
            transition={{ duration: reduceMotion ? 0 : 1.5, delay: reduceMotion ? 0 : start, ease: EASE_OUT }}
            className='gr-reveal pointer-events-none absolute inset-0'
          >
            <div className='gr-plan absolute inset-0'>
              {plan}

              {CITY.districts.map(item => (
                <span
                  key={item.name}
                  style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}
                  className={cn(
                    'gr-district font-gr-display absolute -translate-x-1/2 -translate-y-1/2 font-semibold whitespace-nowrap',
                    item.name === reading.district && 'gr-district-on',
                    item.name === hover && item.name !== reading.district && 'gr-district-hover'
                  )}
                >
                  {item.name}
                </span>
              ))}

              <GorideRouteLayer
                previewRef={pagePreviewRef}
                routeRef={pageRouteRef}
                className='absolute inset-0 size-full overflow-visible'
              />
            </div>
          </m.div>

          <AnimatePresence>
            {dropPoint && trip && (
              <m.div
                key={`${dropoff?.i}:${dropoff?.j}`}
                initial={{ opacity: 0, transform: 'translateY(-16px) scale(0.8)' }}
                animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
                exit={{ opacity: 0, transform: 'translateY(0px) scale(0.8)' }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                style={{ left: dropPoint.x, top: dropPoint.y }}
                className='pointer-events-none absolute z-10'
              >
                <span className='gr-flag absolute bottom-[18px] left-0 flex -translate-x-1/2 items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-[12px] font-semibold whitespace-nowrap'>
                  <span className='bg-gr-accent grid size-6 place-items-center rounded-full text-[var(--gr-accentFg)]'>
                    <Home aria-hidden className='size-3' />
                  </span>
                  {trip.name}
                  <span className='text-gr-grey font-medium'>
                    {money.format(Math.round(trip.fare * activeService.price))} · ~{trip.minutes}m
                  </span>
                </span>
                <span className='gr-flag-stem absolute bottom-0 left-0 h-[18px] w-[2px] -translate-x-1/2' />
                <span className='bg-gr-accent absolute top-0 left-0 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full' />
              </m.div>
            )}
          </AnimatePresence>

          <div
            ref={pageCarRef}
            aria-hidden
            className={cn(
              'pointer-events-none absolute top-0 left-0 z-10 transition-opacity duration-300 will-change-transform',
              showCar ? 'opacity-100' : 'opacity-0'
            )}
          >
            <ProMarkerIcon kind={activeService.id} size={28} active />
          </div>

          <div
            ref={cursorRef}
            aria-hidden
            className={cn(
              'pointer-events-none absolute top-0 left-0 z-10 opacity-0 transition-opacity duration-200',
              status !== 'idle' && 'invisible'
            )}
          >
            <span className='gr-cursor-ring absolute top-0 left-0 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full' />
            <span className='gr-cursor-tag absolute top-4 left-4 rounded-full px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap'>
              {labels.cursorPrefix}
              {hover}
            </span>
          </div>

          <div ref={phoneRef} className='gr-phone-spot absolute z-20'>
            <m.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(-36px) rotate(-3deg)' }}
              animate={{ opacity: 1, transform: 'translateY(0px) rotate(0deg)' }}
              transition={{ type: 'spring', stiffness: 130, damping: 18, delay: 0.1 }}
              className='relative'
            >
              <PhoneLens
                city={city}
                river={river}
                parks={parks}
                screenRef={screenRef}
                mapRef={mapRef}
                routeRef={routeRef}
                previewRef={previewRef}
                carRefs={carRefs}
                district={reading.district}
                etas={reading.etas}
                nearby={reading.nearby}
                minutes={reading.minutes}
                trip={trip}
                progress={progress}
                status={status}
                ride={ride}
                onRide={setRide}
                onBook={handleBook}
              />
            </m.div>
          </div>
        </>
      )}
    </div>
  )
}

// ---------- hero-copy.tsx ----------
const HIDDEN = { opacity: 0.01, transform: 'translateY(16px)' }

const rise = (delay: number, ready: boolean) => ({
  initial: HIDDEN,
  animate: ready ? { opacity: 1, transform: 'translateY(0px)' } : HIDDEN,
  transition: { duration: 0.7, delay, ease: EASE_OUT }
})

const count = new Intl.NumberFormat('en-IN')
const subscribeNever = () => () => {}

const repeatWhileShown = (target: Element, every: number, first: number, run: () => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  let onScreen = true
  let due = first
  let since = 0

  const schedule = () => {
    since = performance.now()
    timer = setTimeout(() => {
      run()
      due = every
      schedule()
    }, due)
  }

  const sync = () => {
    const go = onScreen && !document.hidden

    if (go && timer === undefined) {
      schedule()
    } else if (!go && timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
      due = Math.max(0, due - (performance.now() - since))
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry) return
    onScreen = entry.isIntersecting
    sync()
  })

  schedule()
  observer.observe(target)
  document.addEventListener('visibilitychange', sync)

  return () => {
    clearTimeout(timer)
    observer.disconnect()
    document.removeEventListener('visibilitychange', sync)
  }
}

const Phrase = ({ text }: { text: string }) => {
  return (
    <span className='gr-phrase inline-flex flex-wrap gap-x-[0.26em]'>
      {text.split(' ').map((word, index) => (
        <m.span
          key={`${word}-${index}`}
          initial={{ opacity: 0, transform: 'translateY(0.35em)', filter: 'blur(8px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)', filter: 'blur(0px)' }}
          exit={{
            opacity: 0,
            transform: 'translateY(-0.3em)',
            filter: 'blur(8px)',
            transition: { duration: 0.35, delay: index * 0.04, ease: [0.4, 0, 1, 1] }
          }}
          transition={{ duration: 0.65, delay: 0.12 + index * 0.08, ease: EASE_OUT }}
          className='inline-block'
        >
          {word}
        </m.span>
      ))}
    </span>
  )
}

const Ticker = ({ value }: { value: number }) => {
  const textRef = useRef<HTMLSpanElement>(null)
  const shown = useMotionValue(value)

  useMotionValueEvent(shown, 'change', latest => {
    if (textRef.current) textRef.current.textContent = count.format(Math.round(latest))
  })

  useEffect(() => {
    const run = animate(shown, value, { duration: 0.9, ease: EASE_OUT })
    return () => run.stop()
  }, [shown, value])

  return (
    <span ref={textRef} className='tabular-nums'>
      {count.format(value)}
    </span>
  )
}

type HeroCopyProps = {
  reduceMotion: boolean
  start: number
}

const HeroCopy = ({ reduceMotion, start }: HeroCopyProps) => {
  const { BRAND, COPY, LIVE, labels } = useGoride()

  const [phrase, setPhrase] = useState(0)
  const [city, setCity] = useState(0)
  const [rides, setRides] = useState(LIVE.cities[0]?.rides ?? 0)

  const rootRef = useRef<HTMLDivElement>(null)

  const ready = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false
  )

  const at = (delay: number) => (reduceMotion ? 0 : start + delay)

  useEffect(() => {
    const root = rootRef.current
    if (reduceMotion || !root || COPY.phrases.length < 2) return

    return repeatWhileShown(root, COPY.phraseEvery * 1000, (start + 1.4 + COPY.phraseEvery) * 1000, () =>
      setPhrase(value => (value + 1) % COPY.phrases.length)
    )
  }, [reduceMotion, start, COPY.phrases.length, COPY.phraseEvery])

  useEffect(() => {
    const root = rootRef.current
    if (reduceMotion || !root || LIVE.cities.length < 2) return

    let tick = 0

    return repeatWhileShown(root, (LIVE.every / 3) * 1000, (LIVE.every / 3) * 1000, () => {
      tick++

      if (tick % 3 === 0) {
        const next = Math.floor(tick / 3) % LIVE.cities.length
        const nextCity = LIVE.cities[next]

        if (nextCity) {
          setCity(next)
          setRides(nextCity.rides)
        }
      } else {
        setRides(value => Math.max(8, value + Math.round(Math.random() * 6) - 2))
      }
    })
  }, [reduceMotion, LIVE.cities, LIVE.every])

  return (
    <div ref={rootRef} className='gr-copy pointer-events-auto relative z-10 flex flex-col items-start'>
      <m.div
        {...rise(at(0), ready)}
        className='gr-ticker flex flex-wrap items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-[12.5px]'
      >
        <span className='gr-ticker-tag flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium'>
          <span aria-hidden className='gr-live-dot' />
          {BRAND.name}
        </span>
        <span className='text-gr-ink/75'>
          <span className='text-gr-ink font-semibold'>
            <Ticker value={rides} />
          </span>{' '}
          <span className='hidden sm:inline'>{labels.liveVerb}</span>
          <span className='sm:hidden'>{labels.liveVerbShort}</span>
          <span className='relative inline-grid overflow-hidden align-bottom'>
            {LIVE.cities.map(item => (
              <span key={item.name} aria-hidden className='invisible col-start-1 row-start-1 font-semibold'>
                {item.name}
              </span>
            ))}
            <AnimatePresence mode='popLayout' initial={false}>
              <m.span
                key={LIVE.cities[city]?.name}
                initial={{ transform: 'translateY(100%)', opacity: 0 }}
                animate={{ transform: 'translateY(0%)', opacity: 1 }}
                exit={{ transform: 'translateY(-100%)', opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
                className='text-gr-ink col-start-1 row-start-1 inline-block font-semibold'
              >
                {LIVE.cities[city]?.name}
              </m.span>
            </AnimatePresence>
          </span>
        </span>
      </m.div>

      <h1 id='gr-title' className='gr-title font-gr-display mt-5 font-normal'>
        <span className='block overflow-hidden pb-[0.06em]'>
          <m.span
            initial={{ transform: 'translateY(105%)' }}
            animate={{ transform: ready ? 'translateY(0%)' : 'translateY(105%)' }}
            transition={{ duration: 0.8, delay: at(0.08), ease: EASE_OUT }}
            className='block'
          >
            {COPY.headline}
          </m.span>
        </span>
        <span className='sr-only'>{COPY.phrases[0]}</span>
        <span aria-hidden className='gr-title-line text-(--gr-olive) block min-h-[1em] pb-[0.08em]'>
          <m.span
            initial={{ transform: 'translateY(105%)' }}
            animate={{ transform: ready ? 'translateY(0%)' : 'translateY(105%)' }}
            transition={{ duration: 0.8, delay: at(0.18), ease: EASE_OUT }}
            className='block'
          >
            <AnimatePresence mode='wait' initial={false}>
              <Phrase key={COPY.phrases[phrase]} text={COPY.phrases[phrase] ?? ''} />
            </AnimatePresence>
          </m.span>
        </span>
      </h1>

      <m.p
        {...rise(at(0.28), ready)}
        className='gr-lede text-gr-ink/70 mt-4 max-w-[27rem] text-[15px] leading-[1.6] sm:text-[16px]'
      >
        {COPY.lede}
      </m.p>

      <m.div
        {...rise(at(0.38), ready)}
        className='mt-7 grid w-full gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3'
      >
        <CtaButton href={COPY.primary.href} label={COPY.primary.label} hoverLabel={COPY.primary.hover} />
        <a href={COPY.secondary.href} className='gr-ghost gr-focus group'>
          <Wrench aria-hidden className='size-[17px]' />
          {COPY.secondary.label}
        </a>
      </m.div>

      {COPY.stores.length > 0 && (
        <m.p {...rise(at(0.45), ready)} className='text-gr-ink/60 mt-3.5 flex flex-wrap items-center gap-1 pl-0.5 text-[13px]'>
          {labels.quickLinksPrefix}
          {COPY.stores.map((store, index) => {
            const Icon = store.id === 'plumber' ? Wrench : store.id === 'electrician' ? Zap : ShieldCheck

            return (
              <span key={store.id} className='flex items-center gap-1'>
                {index > 0 && <span aria-hidden>·</span>}
                <a
                  href={store.href}
                  className='gr-focus text-gr-ink hover:bg-gr-ink/5 flex items-center gap-1.5 rounded-full px-2 py-1 font-medium transition-colors'
                >
                  <Icon className='text-(--gr-olive) size-[14px]' />
                  {store.label}
                </a>
              </span>
            )
          })}
        </m.p>
      )}

      <m.div {...rise(at(0.52), ready)} className='mt-6 flex items-center gap-4'>
        {COPY.riders.length > 0 && (
          <span className='flex'>
            {COPY.riders.map((rider, index) => (
              <img
                key={rider.name}
                src={rider.src}
                alt={rider.name}
                width={112}
                height={112}
                loading='lazy'
                decoding='async'
                style={{ zIndex: COPY.riders.length - index }}
                className='gr-rider relative -ml-2.5 size-9 rounded-full object-cover first:ml-0'
              />
            ))}
          </span>
        )}
        <span className='leading-tight'>
          <span className='flex items-center gap-1.5'>
            <ShieldCheck aria-hidden className='text-[var(--gr-verified)] size-4 shrink-0' strokeWidth={1.75} />
            <span className='text-gr-ink text-[14px] font-semibold tabular-nums'>{COPY.rating}</span>
          </span>
          <span className='text-[var(--lt-ink-muted)] text-[12.5px] whitespace-nowrap'>{COPY.ratingNote}</span>
        </span>
        <span aria-hidden className='bg-[var(--lt-border-strong)] hidden h-8 w-px sm:block' />
        <span className='hidden leading-tight whitespace-nowrap sm:block'>
          <span className='text-gr-ink block text-[14px] font-semibold tabular-nums'>{COPY.stat.value}</span>
          <span className='text-[var(--lt-ink-muted)] text-[12.5px]'>{COPY.stat.label}</span>
        </span>
      </m.div>
    </div>
  )
}

// ---------- hero-section.tsx ----------
const HeroSection = () => {
  const { embedded } = useGoride()
  const sectionRef = useRef<HTMLElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)

  const reduceMotion = useReducedMotionPref()
  const small = useMediaQuery(SPLASH.skip)
  const start = embedded || reduceMotion || small ? 0 : INTRO_AT

  useEffect(() => {
    const section = sectionRef.current
    const copy = copyRef.current
    if (!section || !copy) return

    const measure = () => {
      const bottom = copy.getBoundingClientRect().bottom - section.getBoundingClientRect().top
      section.style.setProperty('--gr-copy-bottom', `${Math.round(bottom)}px`)
    }

    const observer = new ResizeObserver(measure)
    observer.observe(copy)
    observer.observe(section)
    measure()
    document.fonts?.ready.then(measure)

    return () => observer.disconnect()
  }, [])

  return (
    <section
      ref={sectionRef}
      aria-labelledby='gr-title'
      className='gr-panel bg-gr-panel relative isolate overflow-hidden'
    >
      <CityStage reduceMotion={reduceMotion} start={start} />

      <div className='gr-frame gr-layout pointer-events-none relative'>
        <div className='gr-inset w-full'>
          <div ref={copyRef} className='gr-container'>
            <HeroCopy reduceMotion={reduceMotion} start={start} />
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------- intro-splash.tsx ----------
const IntroSplash = () => {
  const { BRAND, TAGLINE, embedded } = useGoride()
  const [done, setDone] = useState(false)
  const layerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const reduceMotion = useReducedMotionPref()
  const small = useMediaQuery(SPLASH.skip)
  const skip = embedded || reduceMotion || small

  useEffect(() => {
    const layer = layerRef.current
    const content = contentRef.current
    if (!layer || !content || skip) return

    let cancelled = false
    let current: { stop: () => void } | null = null

    const play = async () => {
      await new Promise(resolve => setTimeout(resolve, SPLASH.hold * 1000))
      if (cancelled) return

      const screen = layer.parentElement?.querySelector('.gr-screen')?.getBoundingClientRect()
      const width = window.innerWidth
      const height = window.innerHeight

      if (screen && screen.bottom < height + 20) {
        const inset = [screen.top, width - screen.right, height - screen.bottom, screen.left]
        const target = `inset(${inset.map(value => `${Math.round(value)}px`).join(' ')} round ${Math.round(screen.width * 0.13)}px)`

        animate(
          content,
          { transform: ['scale(1)', 'scale(0.42)'], opacity: 0 },
          { duration: SPLASH.shrink * 0.7, ease: EASE_OUT }
        )
        current = animate(
          layer,
          { clipPath: ['inset(0px 0px 0px 0px round 0px)', target] },
          { duration: SPLASH.shrink, ease: [0.76, 0, 0.24, 1] }
        )
        await current
      }

      if (cancelled) return

      current = animate(layer, { opacity: 0 }, { duration: SPLASH.fade, ease: 'easeOut' })
      await current

      if (!cancelled) setDone(true)
    }

    play()

    return () => {
      cancelled = true
      current?.stop()
    }
  }, [skip])

  if (done || skip) return null

  return (
    <div ref={layerRef} aria-hidden className='gr-splash fixed inset-0 z-[70] grid place-items-center'>
      <div ref={contentRef} className='flex flex-col items-center'>
        <m.span
          initial={{ opacity: 0, transform: 'scale(0.6) rotate(-12deg)' }}
          animate={{ opacity: 1, transform: 'scale(1) rotate(0deg)' }}
          transition={{ type: 'spring', stiffness: 240, damping: 16, delay: 0.1 }}
          className='gr-splash-mark grid size-24 place-items-center rounded-[28px]'
        >
          <NexdoLogoMark className='size-[72px]' />
        </m.span>
        <m.span
          initial={{ opacity: 0, transform: 'translateY(14px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.6, delay: 0.3, ease: EASE_OUT }}
          className='font-gr-display mt-6 text-[44px] leading-none font-bold tracking-[-0.05em]'
        >
          {BRAND.name}
        </m.span>
        <m.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className='mt-2 text-[15px] font-medium'
        >
          {TAGLINE}
        </m.span>
        <span className='gr-splash-road relative mt-12 h-0 w-48'>
          <span className='gr-splash-car absolute top-0 left-0'>
            <ProMarkerIcon kind='electrician' size={30} active />
          </span>
        </span>
      </div>
    </div>
  )
}

// ---------- navbar.tsx ----------
const Navbar = () => {
  const { BRAND, NAV, embedded } = useGoride()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hovered, setHovered] = useState<number | null>(null)
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (embedded) return
    const header = headerRef.current
    const root = header?.closest<HTMLElement>('.gr-root')
    if (!header || !root) return

    const measure = () => {
      root.style.setProperty('--gr-nav', `${header.getBoundingClientRect().height}px`)
    }

    const handleScroll = () => setScrolled(window.scrollY > 12)
    const observer = new ResizeObserver(measure)

    observer.observe(header)
    measure()
    handleScroll()
    document.fonts?.ready.then(measure)
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', handleScroll)
    }
  }, [embedded])

  useEffect(() => {
    if (!menuOpen) return

    const desktop = window.matchMedia('(min-width: 1024px)')
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    const handleResize = () => {
      if (desktop.matches) setMenuOpen(false)
    }

    window.addEventListener('keydown', handleKey)
    desktop.addEventListener('change', handleResize)

    return () => {
      window.removeEventListener('keydown', handleKey)
      desktop.removeEventListener('change', handleResize)
    }
  }, [menuOpen])

  if (embedded) return null

  return (
    <header ref={headerRef} data-scrolled={scrolled || menuOpen} className='gr-nav gr-frame sticky top-0 z-50'>
      <div className='gr-nav-shell'>
        <nav aria-label='Main' className='gr-nav-bar relative flex h-[60px] items-center gap-6 lg:h-[64px]'>
          <a href={BRAND.href} className='gr-focus flex items-center gap-2.5 rounded-md'>
            <NexdoLogoMark className='size-[30px]' />
            <span className='font-gr-display text-[19px] font-semibold tracking-[-0.03em]'>{BRAND.name}</span>
          </a>

          <ul
            onPointerLeave={() => setHovered(null)}
            className='absolute left-1/2 hidden -translate-x-1/2 items-center gap-0.5 lg:flex'
          >
            {NAV.links.map((link, index) => (
              <li key={link.label} className='relative'>
                {hovered === index && (
                  <m.span
                    layoutId='gr-nav-hover'
                    aria-hidden
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className='gr-nav-hover absolute inset-0 rounded-full'
                  />
                )}
                <a
                  href={link.href}
                  aria-current={index === 0 ? 'page' : undefined}
                  onPointerEnter={() => setHovered(index)}
                  onFocus={() => setHovered(index)}
                  onBlur={() => setHovered(null)}
                  className={cn(
                    'gr-focus relative flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors duration-200',
                    index === 0 || hovered === index ? 'text-gr-ink' : 'text-gr-ink/60'
                  )}
                >
                  {index === 0 && <span aria-hidden className='bg-gr-verified size-1.5 rounded-full' />}
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className='ml-auto flex items-center gap-2'>
            {NAV.signIn.label && (
              <a
                href={NAV.signIn.href}
                className='gr-focus text-gr-ink/75 hover:text-gr-ink hidden h-11 items-center rounded-full px-4 text-[14px] font-medium transition-colors sm:flex'
              >
                {NAV.signIn.label}
              </a>
            )}
            {NAV.cta.label && (
              <CtaButton
                href={NAV.cta.href}
                label={NAV.cta.label}
                hoverLabel={NAV.cta.hover}
                size='sm'
                className='hidden sm:inline-flex'
              />
            )}
            <button
              type='button'
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? 'gr-menu' : undefined}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen(value => !value)}
              className='gr-focus border-gr-line text-gr-ink grid size-11 cursor-pointer place-items-center rounded-[12px] border lg:hidden'
            >
              {menuOpen ? <X aria-hidden className='size-5' /> : <Menu aria-hidden className='size-5' />}
            </button>
          </div>
        </nav>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <m.div
            id='gr-menu'
            initial={{ opacity: 0, transform: 'translateY(-8px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={{ opacity: 0, transform: 'translateY(-6px)' }}
            transition={{ duration: 0.24, ease: EASE_OUT }}
            className='gr-menu bg-gr-card absolute inset-x-3 top-[calc(100%_+_8px)] rounded-[18px] p-2 sm:inset-x-4 lg:hidden'
          >
            <ul className='grid'>
              {NAV.links.map(link => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className='gr-focus text-gr-ink hover:bg-gr-panel flex min-h-12 items-center rounded-[12px] px-3 text-[16px] font-medium'
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  )
}

// ---------- index.tsx ----------
const BLOCK_CSS = `@layer theme, base, components, utilities;

.gr-root {
  --gr-max: 1280px;
  --gr-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --gr-nav: 68px;
}

.gr-root[data-embedded='true'] {
  --gr-nav: 0px;
}

.gr-frame {
  padding-inline: 12px;
}

.gr-inset {
  padding-inline: 16px;
}

@media (min-width: 640px) {
  .gr-frame {
    padding-inline: 16px;
  }

  .gr-inset {
    padding-inline: 28px;
  }
}

@media (min-width: 1024px) {
  .gr-frame {
    padding-inline: 20px;
  }

  .gr-inset {
    padding-inline: 44px;
  }
}

.gr-root ::selection {
  background: var(--gr-accent);
  color: var(--gr-accentFg);
}

.gr-focus:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--gr-ink) 45%, transparent);
  outline-offset: 2px;
}

/* Override global 44px button min-height inside the compact phone screen */
.gr-phone button {
  min-height: 0;
}

/* ---------- Navigation ---------- */
.gr-nav {
  margin-bottom: calc(-1 * var(--gr-nav));
  padding-top: 12px;
}

.gr-nav-shell {
  margin-inline: 8px;
}

.gr-nav-bar {
  border: 1px solid rgba(255, 255, 255, 0.55);
  border-radius: 999px;
  padding-inline: 12px 8px;
  background-color: color-mix(in srgb, var(--gr-card) 72%, transparent);
  box-shadow: 0 8px 32px rgba(37, 38, 34, 0.06);
  -webkit-backdrop-filter: blur(24px);
  backdrop-filter: blur(24px);
  transition: background-color 0.3s, box-shadow 0.3s;
}

.gr-nav[data-scrolled='true'] .gr-nav-bar {
  background-color: color-mix(in srgb, var(--gr-card) 92%, transparent);
  box-shadow: 0 12px 36px rgba(37, 38, 34, 0.1);
}

@media (min-width: 640px) {
  .gr-nav-shell {
    margin-inline: 16px;
  }
}

@media (min-width: 1024px) {
  .gr-nav-shell {
    max-width: calc(var(--gr-max) + 40px);
    margin-inline: max(36px, (100% - var(--gr-max) - 40px) / 2);
  }

  .gr-nav-bar {
    padding-inline: 18px 10px;
  }
}

.gr-nav-hover {
  background-color: color-mix(in srgb, var(--gr-ink) 6%, transparent);
}

.gr-menu {
  border: 1px solid var(--gr-line);
  box-shadow: 0 24px 60px -30px rgba(37, 38, 34, 0.35);
}

/* ---------- Hero panel ---------- */
.gr-panel {
  min-height: calc(var(--gr-copy-bottom, 540px) + 32px + var(--gr-phone) * 2.07 + 32px);
  border-radius: 0 0 28px 28px;
}

.gr-root[data-embedded='true'] .gr-panel {
  border-radius: 24px;
  border: 1px solid var(--lt-border);
  box-shadow: var(--lt-shadow-card);
}

@media (min-width: 640px) {
  .gr-root[data-embedded='true'] .gr-panel {
    border-radius: 26px;
  }
}

.gr-layout {
  padding-top: calc(var(--gr-nav) + 28px);
}

@media (min-width: 768px) {
  .gr-panel {
    height: 100dvh;
    min-height: 680px;
  }

  .gr-root[data-embedded='true'] .gr-panel {
    height: auto;
    min-height: 640px;
  }

  .gr-layout {
    display: flex;
    height: 100%;
    align-items: center;
    padding-top: calc(var(--gr-nav) * 0.6);
  }

  .gr-root[data-embedded='true'] .gr-layout {
    min-height: 640px;
    padding-block: 44px;
  }
}

@media (min-width: 1024px) {
  .gr-panel {
    min-height: 640px;
    border-radius: 0 0 36px 36px;
  }
}

.gr-title {
  font-size: min(clamp(2.1rem, 1.1rem + 5.8vw, 3.6rem), calc(100cqi / 9.2));
  line-height: 1.04;
  letter-spacing: -0.035em;
}

.gr-title-line {
  white-space: nowrap;
}

.gr-title-line .gr-phrase {
  flex-wrap: nowrap;
}

@media (min-width: 768px) {
  .gr-title {
    font-size: min(2.75rem, calc(100cqi / 9.2));
  }
}

@media (min-width: 1024px) {
  .gr-title {
    font-size: min(clamp(2.7rem, 1.5rem + 2.8vw, 3.5rem), calc(100cqi / 9.2));
  }
}

.gr-container {
  width: 100%;
  max-width: var(--gr-max);
  margin-inline: auto;
}

.gr-copy {
  container-type: inline-size;
  max-width: 520px;
  text-shadow: 0 0 18px var(--gr-panel);
}

@media (min-width: 768px) {
  .gr-copy {
    max-width: calc(100% - var(--gr-phone) - 44px);
  }
}

@media (min-width: 1024px) {
  .gr-copy {
    max-width: min(560px, 100% - var(--gr-phone) - 72px);
  }
}

/* ---------- The city plan ---------- */
@property --gr-reveal {
  syntax: '<percentage>';
  inherits: false;
  initial-value: 0%;
}

.gr-reveal {
  --gr-origin: 50% 74%;
  -webkit-mask-image: radial-gradient(
    circle at var(--gr-origin),
    #000 calc(var(--gr-reveal) - 16%),
    transparent var(--gr-reveal)
  );
  mask-image: radial-gradient(
    circle at var(--gr-origin),
    #000 calc(var(--gr-reveal) - 16%),
    transparent var(--gr-reveal)
  );
}

.gr-plan {
  -webkit-mask-image: linear-gradient(to bottom, transparent 18%, #000 46%);
  mask-image: linear-gradient(to bottom, transparent 18%, #000 46%);
}

@media (min-width: 768px) {
  .gr-reveal {
    --gr-origin: 76% 50%;
  }

  .gr-plan {
    -webkit-mask-image: linear-gradient(100deg, rgba(0, 0, 0, 0.12) 18%, rgba(0, 0, 0, 0.35) 36%, #000 58%);
    mask-image: linear-gradient(100deg, rgba(0, 0, 0, 0.12) 18%, rgba(0, 0, 0, 0.35) 36%, #000 58%);
  }
}

.gr-district {
  color: color-mix(in srgb, var(--gr-ink) 9%, transparent);
  font-size: clamp(20px, 2.7vw, 42px);
  letter-spacing: -0.03em;
  transition: color 0.4s var(--gr-ease);
}

.gr-district-on {
  color: color-mix(in srgb, var(--gr-verified) 55%, transparent);
}

.gr-district-hover {
  color: color-mix(in srgb, var(--gr-ink) 22%, transparent);
}

/* ---------- Map overlays ---------- */
.gr-flag {
  background-color: var(--gr-card);
  color: var(--gr-ink);
  box-shadow:
    0 0 0 1px var(--gr-line),
    0 12px 28px -14px rgba(37, 38, 34, 0.35);
}

.gr-flag-stem {
  background-color: var(--gr-accent);
}

.gr-cursor-ring {
  border: 1.5px solid color-mix(in srgb, var(--gr-ink) 40%, transparent);
  background-color: color-mix(in srgb, var(--gr-accent) 10%, transparent);
}

.gr-cursor-tag {
  background-color: var(--gr-accent);
  color: var(--gr-accentFg);
}

/* ---------- Phone ---------- */
.gr-phone-spot {
  top: calc(var(--gr-copy-bottom, 540px) + 32px);
  left: calc(50% - var(--gr-phone) / 2);
  border-radius: calc(var(--gr-phone) * 0.165);
}

@media (min-width: 768px) {
  .gr-phone-spot {
    top: calc(50% + var(--gr-nav) / 2 - var(--gr-phone) * 1.03);
    left: auto;
    right: 32px;
  }

  .gr-root[data-embedded='true'] .gr-phone-spot {
    top: calc(50% - var(--gr-phone) * 1.03);
    right: 36px;
  }
}

@media (min-width: 1024px) {
  .gr-phone-spot {
    right: calc((100% - min(100% - 152px, var(--gr-max))) / 2 - 10px);
  }

  .gr-root[data-embedded='true'] .gr-phone-spot {
    right: 44px;
  }
}

.gr-root {
  --gr-phone: min(252px, calc(100vw - 88px));
}

@media (min-width: 768px) {
  .gr-root {
    --gr-phone: clamp(232px, calc((100dvh - var(--gr-nav) - 140px) * 0.47), 260px);
  }

  .gr-root[data-embedded='true'] {
    --gr-phone: 248px;
  }
}

@media (min-width: 1024px) {
  .gr-root {
    --gr-phone: clamp(236px, calc((100dvh - var(--gr-nav) - 110px) * 0.47), 286px);
  }

  .gr-root[data-embedded='true'] {
    --gr-phone: 272px;
  }
}

.gr-phone {
  width: var(--gr-phone);
  padding: calc(var(--gr-phone) * 0.026);
  border-radius: calc(var(--gr-phone) * 0.165);
  background: linear-gradient(150deg, var(--lt-stone) 0%, var(--lt-ink-muted) 100%);
  box-shadow:
    0 24px 48px -28px rgba(0, 0, 0, 0.36),
    0 10px 24px -16px rgba(0, 0, 0, 0.24);
}

.dark .gr-phone {
  background: linear-gradient(150deg, #33302B 0%, #24221E 60%, #2C2924 100%);
  box-shadow:
    0 0 0 1px rgba(242, 236, 225, 0.12),
    0 24px 48px -20px rgba(0, 0, 0, 0.65);
}

.gr-bezel {
  padding: calc(var(--gr-phone) * 0.022);
  border-radius: calc(var(--gr-phone) * 0.142);
  background-color: #131210;
}

.gr-screen {
  container-type: inline-size;
  aspect-ratio: 0.46;
  border-radius: calc(var(--gr-phone) * 0.12);
  background-color: var(--gr-mapBlock);
  color: var(--gr-ink);
  isolation: isolate;
}

.gr-screen-top {
  background: linear-gradient(
    to bottom,
    var(--gr-card) 34%,
    color-mix(in srgb, var(--gr-card) 72%, transparent) 72%,
    transparent
  );
}

.gr-pro-marker {
  transition: transform 150ms ease;
}

.gr-pin-shadow {
  background: radial-gradient(closest-side, rgba(37, 38, 34, 0.3), transparent);
}

.gr-search {
  background-color: color-mix(in srgb, var(--gr-card) 92%, transparent);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  box-shadow:
    0 0 0 1px var(--gr-line),
    0 10px 20px -14px rgba(37, 38, 34, 0.35);
}

.gr-sheet {
  background-color: var(--gr-card);
  box-shadow: 0 -12px 24px -18px rgba(37, 38, 34, 0.3);
}

.gr-hold {
  background-color: var(--gr-accent);
  touch-action: none;
}

.gr-avatar {
  border: 1.5px solid var(--gr-verified);
  background-color: var(--gr-accentSoft);
  color: var(--gr-ink);
}

.gr-verified-pill {
  background-color: var(--lt-verified-bg);
  color: var(--lt-verified-fg);
  border: 1px solid var(--lt-verified-border);
}

/* ---------- Splash ---------- */
.gr-splash {
  background: radial-gradient(70% 45% at 50% 42%, rgba(250, 247, 242, 0.4), transparent 70%), var(--gr-panel);
  color: var(--gr-ink);
}

@media (max-width: 767px) {
  .gr-splash {
    display: none;
  }
}

.gr-splash-mark {
  background-color: var(--gr-card);
  box-shadow: 0 18px 30px -14px rgba(37, 38, 34, 0.25);
}

.gr-splash-road {
  border-top: 2px dashed color-mix(in srgb, var(--gr-ink) 30%, transparent);
}

.gr-splash-car {
  animation: gr-drive 1.4s cubic-bezier(0.65, 0, 0.35, 1) 0.15s both;
}

@keyframes gr-drive {
  from {
    left: 0;
  }
  to {
    left: 100%;
  }
}

/* ---------- Live ticker ---------- */
.gr-ticker {
  background-color: var(--lt-glass-bg);
  border: 1px solid var(--lt-glass-border);
  box-shadow: var(--lt-shadow-glass);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
}

.gr-ticker-tag {
  background-color: var(--lt-verified-bg);
  color: var(--lt-verified-fg);
  border: 1px solid var(--lt-verified-border);
}

.gr-rider {
  border: 2.5px solid var(--gr-panel);
  background-color: var(--gr-accentSoft);
}

/* ---------- Phone sheet details ---------- */
.gr-pay-mark {
  background-color: var(--gr-accent);
  color: var(--gr-accentFg);
}

.gr-pin-code {
  background-color: var(--gr-accentSoft);
  color: var(--gr-ink);
  border: 1px solid var(--gr-line);
}

.gr-action {
  background-color: var(--gr-panel);
  color: var(--gr-ink);
  border: 1px solid var(--gr-line);
}

.gr-rate {
  background-color: var(--gr-panel);
  border: 1px solid var(--gr-line);
}

/* ---------- NexDo Pill CTA Buttons ---------- */
@layer components {
  .gr-cta {
    position: relative;
    isolation: isolate;
    display: inline-flex;
    height: 52px;
    flex-shrink: 0;
    align-items: center;
    gap: 12px;
    overflow: hidden;
    border-radius: 999px;
    padding: 0 6px 0 22px;
    background-color: var(--gr-accent);
    color: var(--gr-accentFg);
    font-size: 15px;
    font-weight: 500;
    white-space: nowrap;
    text-shadow: none;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 4px 16px rgba(0, 0, 0, 0.12);
    transition:
      color 0.4s var(--gr-ease),
      box-shadow 0.3s var(--gr-ease),
      transform 0.15s var(--gr-ease);
  }

  .gr-cta:hover {
    color: var(--gr-ink);
    box-shadow: 0 12px 28px rgba(37, 38, 34, 0.16);
  }

  .gr-cta:active {
    transform: scale(0.97);
  }

  .gr-cta-fill {
    position: absolute;
    inset: 0;
    z-index: -1;
    background-color: var(--gr-card);
    clip-path: inset(6px 6px 6px calc(100% - 46px) round 999px);
    transition: clip-path 0.5s var(--gr-ease);
  }

  .gr-cta:hover .gr-cta-fill {
    clip-path: inset(0 0 0 0 round 999px);
  }

  .gr-cta-tile {
    display: grid;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    place-items: center;
    color: var(--gr-ink);
  }

  .gr-cta-arrow {
    width: 17px;
    height: 17px;
    transition: transform 0.4s var(--gr-ease);
  }

  .gr-cta:hover .gr-cta-arrow {
    transform: translate(2px, -2px) rotate(45deg);
  }

  .gr-cta-label {
    grid-area: 1 / 1;
    transition: transform 0.4s var(--gr-ease);
  }

  .gr-cta-label-hover {
    transform: translateY(110%);
  }

  .gr-cta:hover .gr-cta-label-rest {
    transform: translateY(-110%);
  }

  .gr-cta:hover .gr-cta-label-hover {
    transform: translateY(0);
  }

  @media (max-width: 639px) {
    .gr-copy .gr-cta {
      justify-content: space-between;
    }

    .gr-copy .gr-ghost {
      justify-content: center;
    }
  }

  .gr-cta-sm {
    height: 44px;
    gap: 8px;
    padding: 0 5px 0 16px;
    font-size: 14px;
  }

  .gr-cta-sm .gr-cta-fill {
    clip-path: inset(5px 5px 5px calc(100% - 39px) round 999px);
  }

  .gr-cta-sm .gr-cta-tile {
    width: 34px;
    height: 34px;
  }

  .gr-cta-sm .gr-cta-arrow {
    width: 15px;
    height: 15px;
  }

  .gr-ghost {
    display: inline-flex;
    height: 52px;
    align-items: center;
    gap: 8px;
    border-radius: 999px;
    padding: 0 20px;
    background-color: var(--lt-surface-raised);
    color: var(--gr-ink);
    font-size: 14.5px;
    font-weight: 500;
    white-space: nowrap;
    border: 1px solid var(--lt-border-strong);
    transition:
      border-color 0.2s var(--gr-ease),
      background-color 0.2s var(--gr-ease),
      transform 0.15s var(--gr-ease);
  }

  .gr-ghost:hover {
    background-color: var(--lt-surface-muted);
    border-color: var(--lt-ink-muted);
  }

  .gr-ghost svg {
    transition: transform 0.35s var(--gr-ease);
  }

  .gr-ghost:hover svg {
    transform: translateX(2px);
  }

  .gr-ghost:active {
    transform: scale(0.97);
  }
}

.gr-live-dot {
  position: relative;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background-color: var(--gr-verified);
}

@media (prefers-reduced-motion: reduce) {
  .gr-cta-fill,
  .gr-cta-label,
  .gr-cta-arrow {
    transition: none;
  }

  .gr-splash-car {
    animation: none;
  }
}

@layer utilities {
  .bg-gr-accent\/10 {
    background-color: color-mix(in oklab, var(--gr-accent) 10%, transparent);
  }
  .bg-gr-accent {
    background-color: var(--gr-accent);
  }
  .bg-gr-verified {
    background-color: var(--gr-verified);
  }
  .bg-gr-card {
    background-color: var(--gr-card);
  }
  .bg-gr-ink\/10 {
    background-color: color-mix(in oklab, var(--gr-ink) 10%, transparent);
  }
  .bg-gr-ink\/15 {
    background-color: color-mix(in oklab, var(--gr-ink) 15%, transparent);
  }
  .bg-gr-ink {
    background-color: var(--gr-ink);
  }
  .bg-gr-page {
    background-color: var(--gr-page);
  }
  .bg-gr-panel {
    background-color: var(--gr-panel);
  }
  .border-gr-ink {
    border-color: var(--gr-ink);
  }
  .border-gr-card {
    border-color: var(--gr-card);
  }
  .border-gr-line {
    border-color: var(--gr-line);
  }
  .fill-gr-accent {
    fill: var(--gr-accent);
  }
  .font-gr-display {
    font-family: var(--font-manrope), -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  }
  .font-gr-sans {
    font-family: var(--font-manrope), -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  }
  .hover\:bg-gr-ink\/5:hover {
    background-color: color-mix(in oklab, var(--gr-ink) 5%, transparent);
  }
  .hover\:bg-gr-panel:hover {
    background-color: var(--gr-panel);
  }
  .hover\:border-gr-ink\/30:hover {
    border-color: color-mix(in oklab, var(--gr-ink) 30%, transparent);
  }
  .hover\:text-gr-ink:hover {
    color: var(--gr-ink);
  }
  .text-gr-accent {
    color: var(--gr-accent);
  }
  .text-gr-grey {
    color: var(--gr-grey);
  }
  .text-gr-ink\/25 {
    color: color-mix(in oklab, var(--gr-ink) 25%, transparent);
  }
  .text-gr-ink\/55 {
    color: color-mix(in oklab, var(--gr-ink) 55%, transparent);
  }
  .text-gr-ink\/60 {
    color: color-mix(in oklab, var(--gr-ink) 60%, transparent);
  }
  .text-gr-ink\/65 {
    color: color-mix(in oklab, var(--gr-ink) 65%, transparent);
  }
  .text-gr-ink\/70 {
    color: color-mix(in oklab, var(--gr-ink) 70%, transparent);
  }
  .text-gr-ink\/75 {
    color: color-mix(in oklab, var(--gr-ink) 75%, transparent);
  }
  .text-gr-ink {
    color: var(--gr-ink);
  }
}
`

/**
 * NexDo hyperlocal home-services hero: warm neighbourhood street grid with live Aadhaar-verified
 * electricians & plumbers, and an interactive phone window to pin your street and request a visit.
 */
const GoRide = ({
  className,
  theme,
  brand,
  nav,
  copy,
  live,
  driver,
  payment,
  labels,
  tagline = DEFAULT_CONTENT.tagline,
  reducedMotion,
  embedded = false
}: GorideProps) => {
  const content = useMemo<GorideContent>(
    () => ({
      brand: { ...DEFAULT_CONTENT.brand, ...brand },
      nav: { ...DEFAULT_CONTENT.nav, ...nav },
      copy: { ...DEFAULT_CONTENT.copy, ...copy },
      live: { ...DEFAULT_CONTENT.live, ...live },
      driver: { ...DEFAULT_CONTENT.driver, ...driver },
      payment: { ...DEFAULT_CONTENT.payment, ...payment },
      labels: { ...DEFAULT_CONTENT.labels, ...labels },
      tagline,
      reducedMotion,
      embedded
    }),
    [brand, nav, copy, live, driver, payment, labels, tagline, reducedMotion, embedded]
  )

  const themeCss = theme
    ? `.gr-root{${Object.entries(theme)
        .map(([role, value]) => `--gr-${role}:${value};`)
        .join('')}}`
    : ''

  return (
    <GorideContext.Provider value={content}>
      <style>{BLOCK_CSS}</style>
      {themeCss && <style>{themeCss}</style>}
      <MotionProvider>
        <div
          data-slot='nexdo-hero'
          data-embedded={embedded ? 'true' : 'false'}
          className={cn(
            'gr-root font-gr-sans text-gr-ink w-full antialiased',
            !embedded && 'bg-gr-page min-h-dvh',
            className
          )}
        >
          <IntroSplash />
          <Navbar />
          <HeroSection />
        </div>
      </MotionProvider>
    </GorideContext.Provider>
  )
}

export { GoRide, GoRide as NexDo }
export default GoRide
