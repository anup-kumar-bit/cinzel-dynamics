// Class names are written out in full so Tailwind's scanner can see them.

export const PAD = {
  none: 'py-0',
  s: 'py-8',
  m: 'py-12 @3xl:py-16',
  l: 'py-16 @3xl:py-24',
  xl: 'py-24 @3xl:py-36',
}

export const WIDTH = {
  narrow: 'max-w-3xl',
  normal: 'max-w-5xl',
  wide: 'max-w-7xl',
  full: 'max-w-none',
}

export const BG = {
  none: '',
  base: 'bg-base-100 text-base-content',
  muted: 'bg-base-200 text-base-content',
  dark: 'bg-neutral text-neutral-content',
  primary: 'bg-primary text-primary-content',
  accent: 'bg-accent text-accent-content',
  backdrop: 'text-base-content',
}

export const TEXT = {
  auto: '',
  dark: 'text-zinc-900',
  light: 'text-white',
}

export const ALIGN = {
  left: 'text-left',
  center: 'text-center',
}

export const HIDE = {
  mobile: '@max-3xl:hidden',
  tablet: '@3xl:@max-5xl:hidden',
  desktop: '@5xl:hidden',
}

export const ANIM = {
  none: '',
  fade: 'section-anim-fade',
  up: 'section-anim-up',
}

export const BUTTON = {
  solid: 'btn btn-neutral rounded-full px-6',
  light: 'btn rounded-full border-white bg-white px-6 text-zinc-900 hover:bg-white/90',
  outline: 'btn btn-ghost rounded-full border border-current px-6',
  link: 'font-semibold underline underline-offset-4',
}

export const GRID_COLS = {
  2: '@3xl:grid-cols-2',
  3: '@3xl:grid-cols-2 @5xl:grid-cols-3',
  4: '@3xl:grid-cols-2 @5xl:grid-cols-4',
}

export const RATIO = {
  auto: '',
  '16:9': 'aspect-video',
  '4:3': 'aspect-[4/3]',
  '1:1': 'aspect-square',
  '3:4': 'aspect-[3/4]',
}

export const COLUMN_LAYOUTS = {
  '1-1': { count: 2, cls: '@3xl:grid-cols-2' },
  '1-2': { count: 2, cls: '@3xl:grid-cols-[1fr_2fr]' },
  '2-1': { count: 2, cls: '@3xl:grid-cols-[2fr_1fr]' },
  '1-1-1': { count: 3, cls: '@3xl:grid-cols-3' },
  '1-1-1-1': { count: 4, cls: '@3xl:grid-cols-2 @5xl:grid-cols-4' },
}

export const GAP = { s: 'gap-4', m: 'gap-8', l: 'gap-14' }
export const VALIGN = { top: 'items-start', center: 'items-center', bottom: 'items-end' }

export const ICONS = [
  'icon-[lucide--sparkles]', 'icon-[lucide--rocket]', 'icon-[lucide--shield-check]', 'icon-[lucide--gauge]',
  'icon-[lucide--smartphone]', 'icon-[lucide--monitor]', 'icon-[lucide--server]', 'icon-[lucide--database]',
  'icon-[lucide--cloud]', 'icon-[lucide--code]', 'icon-[lucide--palette]', 'icon-[lucide--pen-tool]',
  'icon-[lucide--search]', 'icon-[lucide--chart-line]', 'icon-[lucide--megaphone]', 'icon-[lucide--globe]',
  'icon-[lucide--lock]', 'icon-[lucide--zap]', 'icon-[lucide--bot]', 'icon-[lucide--workflow]',
  'icon-[lucide--users]', 'icon-[lucide--message-circle]', 'icon-[lucide--calendar]', 'icon-[lucide--clock]',
  'icon-[lucide--wifi-off]', 'icon-[lucide--bell-ring]', 'icon-[lucide--refresh-cw]', 'icon-[lucide--layers]',
  'icon-[lucide--shopping-cart]', 'icon-[lucide--credit-card]', 'icon-[lucide--heart]', 'icon-[lucide--star]',
  'icon-[lucide--check]', 'icon-[lucide--award]', 'icon-[lucide--target]', 'icon-[lucide--lightbulb]',
  'icon-[lucide--mail]', 'icon-[lucide--phone]', 'icon-[lucide--map-pin]', 'icon-[lucide--link]',
  'icon-[lucide--external-link]', 'icon-[lucide--download]', 'icon-[lucide--file-text]', 'icon-[lucide--arrow-right]',
]

// ---------- Element box ----------

export const BOX_BG = {
  none: '',
  base: 'bg-base-100',
  muted: 'bg-base-200',
  dark: 'bg-neutral text-neutral-content',
  primary: 'bg-primary text-primary-content',
  accent: 'bg-accent text-accent-content',
  white: 'bg-white text-zinc-900',
  black: 'bg-black text-white',
}

export const BOX_PAD = { none: 'p-0', s: 'p-3', m: 'p-6', l: 'p-10' }
export const RADIUS = { none: 'rounded-none', s: 'rounded-md', m: 'rounded-xl', l: 'rounded-3xl', full: 'rounded-full' }
export const BORDER = { none: '', thin: 'border border-current/15', strong: 'border-2 border-current/40' }
export const SHADOW = { none: '', s: 'shadow-md', m: 'shadow-xl', l: 'shadow-2xl' }
export const BOX_ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' }
export const VJUSTIFY = { top: 'justify-start', middle: 'justify-center', bottom: 'justify-end' }
export const FONT_SIZE = { s: 'text-sm', base: 'text-base', l: 'text-lg', xl: 'text-xl', '2xl': 'text-2xl' }
export const ICON_SIZE = { s: 'size-5', m: 'size-8', l: 'size-12', xl: 'size-20' }
export const BUTTON_SIZE = { s: 'btn-sm', m: '', l: 'btn-lg' }

export const SOCIAL_ICONS = {
  github: 'icon-[simple-icons--github]',
  linkedin: 'icon-[simple-icons--linkedin]',
  instagram: 'icon-[simple-icons--instagram]',
  facebook: 'icon-[simple-icons--facebook]',
  youtube: 'icon-[simple-icons--youtube]',
  x: 'icon-[simple-icons--x]',
  whatsapp: 'icon-[simple-icons--whatsapp]',
  dribbble: 'icon-[simple-icons--dribbble]',
  behance: 'icon-[simple-icons--behance]',
  tiktok: 'icon-[simple-icons--tiktok]',
}

