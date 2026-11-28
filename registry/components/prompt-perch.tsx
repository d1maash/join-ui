"use client"

import * as React from "react"
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react"
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  FileText,
  Lightbulb,
  Paperclip,
  X,
} from "lucide-react"

import { cn } from "@/lib/utils"

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

/** One entry in a picker — a style preset, a model. */
export interface PromptPerchOption {
  value: string
  label: string
  /** A second line under the label, in the muted face. */
  description?: string
  /** Set before the label in the menu, and on the trigger once chosen. */
  icon?: React.ReactNode
}

/** A ready-made prompt in the ideas tray. */
export interface PromptPerchIdea {
  /** What the row says. */
  label: string
  /** What is written into the composer when it is picked. Defaults to the label. */
  prompt?: string
  icon?: React.ReactNode
}

/** A tab in the ideas tray, and the ideas under it. */
export interface PromptPerchIdeaGroup {
  value: string
  label: string
  icon?: React.ReactNode
  ideas: readonly PromptPerchIdea[]
}

/** Everything the composer held when it was sent. */
export interface PromptPerchSubmission {
  /** The prompt, trimmed. */
  text: string
  files: File[]
  preset: string | null
  model: string | null
}

export type PromptPerchHeading = "h1" | "h2" | "h3" | "p"

export interface PromptPerchProps extends Omit<
  React.ComponentPropsWithoutRef<"form">,
  "title" | "onSubmit" | "defaultValue" | "children" | "autoFocus"
> {
  /** The headline set in the lid above the composer. `<strong>` inside it is set heavier. */
  title?: React.ReactNode
  /** The element the headline is set in. */
  titleAs?: PromptPerchHeading
  /** The placeholder. An array turns over one line at a time while the composer is empty and idle. */
  placeholder?: string | readonly string[]
  /** The accessible name of the field, and of the form when there is no headline. */
  label?: string
  /** The field's `name`, for a form `action` that reads `FormData`. */
  name?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Fires on Enter or the send button, with the prompt, the files and the choices. */
  onSubmit?: (submission: PromptPerchSubmission) => void
  /** Empties the field and the attachments once a prompt is sent. */
  clearOnSubmit?: boolean
  /** The prompt is being worked on: the send button becomes stop and the companion thinks. */
  busy?: boolean
  /** Fires from the stop button while `busy`. */
  onStop?: () => void
  /** The style presets. Leave out and the picker is not drawn. */
  presets?: readonly PromptPerchOption[]
  preset?: string | null
  defaultPreset?: string | null
  onPresetChange?: (preset: string | null) => void
  /** The picker's name, and what it says while nothing is chosen. */
  presetLabel?: string
  /** The models. Leave out and the picker is not drawn. */
  models?: readonly PromptPerchOption[]
  model?: string
  defaultModel?: string
  onModelChange?: (model: string) => void
  /** The ideas tray. One group draws no tabs; none draws no tray and no toggle. */
  ideas?: readonly PromptPerchIdeaGroup[]
  ideasOpen?: boolean
  defaultIdeasOpen?: boolean
  onIdeasOpenChange?: (open: boolean) => void
  ideasLabel?: string
  /** Fires when an idea is picked, before it is written into the field. */
  onIdeaSelect?: (idea: PromptPerchIdea, group: PromptPerchIdeaGroup) => void
  /** Files can be attached with the clip, dropped on the composer, or pasted. */
  attachments?: boolean
  /** The file types taken, in the `accept` attribute's syntax. */
  accept?: string
  maxFiles?: number
  files?: File[]
  defaultFiles?: File[]
  onFilesChange?: (files: File[]) => void
  /** Fires with the files that were turned away — the wrong type, or over the limit. */
  onFilesReject?: (files: File[]) => void
  /** Whether voice input is on. The voice button is drawn only when `onListeningChange` is passed. */
  listening?: boolean
  onListeningChange?: (listening: boolean) => void
  /** The robot perched on the composer. */
  companion?: boolean
  /** The companion climbs up from behind the composer the first time it is seen. */
  peek?: boolean
  disabled?: boolean
  autoFocus?: boolean
  /** How tall the field grows, in lines, before it scrolls. */
  maxRows?: number
}

type Mood =
  | "idle"
  | "attentive"
  | "listening"
  | "thinking"
  | "happy"
  /** A pointer resting on its display: it closes its eyes and leans into it. */
  | "content"
  | "startled"
  | "upset"
  | "drowsy"

type Action = "stop" | "listening" | "send" | "voice" | "idle"

interface Point {
  x: number
  y: number
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * The companion's unit. Every measurement on the robot is in ems of this, and
 * it is read off the component's own width, so the robot is the same size
 * relative to the composer in a sidebar as on a landing page.
 */
const PERCH = "clamp(8px, 2.7cqi, 19px)"
/** How far in from the composer's right edge it sits. */
const PERCH_RIGHT = "clamp(0.75rem, 8cqi, 4.5rem)"

/*
 * The robot, in ems. It is one rounded block standing behind the composer,
 * and its origin is the block's top edge. `EDGE` is where the composer's top
 * edge falls across it; below that it carries on out of sight. Its two grips
 * sit on the edge, a little wider than the block, hanging `GRIP` over the
 * front.
 */
const BODY_W = 7.2
const BODY_R = 2.5
const EDGE = 5.9
/** The shell left around the display. */
const BEZEL = 0.52
const FACE_H = 4.15
const GRIP = 0.48
const GRIP_W = 1.6
const GRIP_H = 1.02
/** How far each grip stands out past the block's side. */
const SPREAD = 0.4
/** The whole drawing's width, grips included. */
const W = BODY_W + SPREAD * 2

/**
 * The display's dot pitch, and the radius of one dot. The eyes are drawn as
 * smooth shapes and seen only through this grid, so every movement they make
 * is rendered the way an LED matrix renders it: dots coming up and going down
 * as the shape passes over them, partly lit at its edges.
 */
const PITCH = 0.3
const DOT = 0.1
const dots = (ink: string) =>
  `radial-gradient(circle, ${ink} ${DOT}em, transparent ${DOT + 0.03}em)`

/** How long a glance holds before the gaze drifts back to where it rests. */
const HOLD = 2400
/** How long nothing has to happen before the companion starts to nod off. */
const DROWSE = 32_000

const EASE = [0.32, 0.72, 0, 1] as const
const POP = { type: "spring", visualDuration: 0.32, bounce: 0.18 } as const
const SNAP = { type: "spring", visualDuration: 0.24, bounce: 0.1 } as const
/*
 * The eyes ride a stiff, nearly critical spring: a glance is quick and lands
 * without wobble, the way eyes move — and the head, which follows the same
 * signal through the same spring, turns with them rather than after them.
 */
const GAZE_SPRING = { stiffness: 340, damping: 30, mass: 0.7 }

/**
 * The companion's materials.
 *
 * It is an object, not a surface, so it does not change colour with the
 * theme the way a card does: it is white on a light page and the same white,
 * a few percent dimmer, on a dark one — mixed from white and the page's own
 * background, which is what dims it. It is lit from above and shaded below in
 * white and black, the one lighting that holds on any page. The display is
 * near-black in both themes, because a display is.
 */
const SHELL =
  "var(--prompt-perch-shell, color-mix(in oklab, white, var(--background) 8%))"
const SHADE = `color-mix(in oklab, ${SHELL}, black 10%)`
const SCREEN =
  "var(--prompt-perch-screen, color-mix(in oklab, var(--foreground) 5%, black))"
const LIT =
  "linear-gradient(to bottom, rgb(255 255 255 / 0.6), rgb(255 255 255 / 0) 26%, rgb(0 0 0 / 0) 60%, rgb(0 0 0 / 0.07))"
const RIM = "inset 0 0 0 1px rgb(0 0 0 / 0.07), inset 0 0.06em 0 rgb(255 255 255 / 0.8)"
const DROP = "0 0.4em 1em -0.45em rgb(0 0 0 / 0.34)"
const BLOOM =
  "drop-shadow(0 0 0.09em color-mix(in oklab, currentColor 85%, transparent)) drop-shadow(0 0 0.4em color-mix(in oklab, currentColor 45%, transparent))"

/*
 * The glass.
 *
 * The lid, the composer, the ideas tray and the menus are one material: a
 * pane of frosted glass rather than a card. What is behind a pane is blurred
 * and its colour lifted; on the pane, light is caught hard on the upper-left
 * edge and once more, fainter, on the lower-right where it leaves the glass,
 * and the edge itself is a shade off the tint, which is what gives the pane a
 * thickness. The robot stands behind the composer, so the part of it below the
 * edge is not cut off but seen through the frost.
 *
 * Everything is mixed from the theme's own tokens — milk glass on a light
 * page, smoked glass on a dark one — and `--prompt-perch-glass` sets the
 * colour of the glass itself.
 */
const glass = (share: number) =>
  `color-mix(in oklab, var(--prompt-perch-glass, var(--card)) ${share}%, transparent)`
const FROST = "blur(22px) saturate(1.8)"
/** The light on the glass: white on a light page, a bright grey on a dark one. */
const SHEEN = "color-mix(in oklab, white 72%, var(--card))"
const HAIRLINE = "color-mix(in oklab, var(--foreground) 9%, transparent)"
/** The lit top lip of a raised piece of glass. */
const LIP = "color-mix(in oklab, white 24%, var(--card))"
const fade = (share: number) => `color-mix(in oklab, ${SHEEN} ${share}%, transparent)`
const RING = [
  `radial-gradient(70% 130% at 0% 0%, ${SHEEN}, ${fade(30)} 38%, transparent 72%)`,
  `radial-gradient(55% 110% at 100% 100%, ${fade(70)}, transparent 62%)`,
].join(", ")
/** A ring one pixel wide: the element's border box, less its content box. */
const RING_MASK: React.CSSProperties = {
  padding: 1,
  WebkitMask: "linear-gradient(black 0 0) content-box, linear-gradient(black 0 0)",
  WebkitMaskComposite: "xor",
  mask: "linear-gradient(black 0 0) content-box exclude, linear-gradient(black 0 0)",
}
/** The pane's own thickness: its edge a shade off the tint, darker on milk glass, lighter on smoked. */
const BODY = `inset 0 0 0 1px ${HAIRLINE}, inset 0 0 1.75rem -1rem color-mix(in oklab, var(--foreground) 14%, transparent)`
const FLOAT = [
  "0 1px 1px rgb(0 0 0 / 0.03)",
  "0 6px 16px -6px rgb(0 0 0 / 0.08)",
  "0 26px 52px -20px rgb(0 0 0 / 0.18)",
].join(", ")
const LIFTED = [
  "0 1px 1px rgb(0 0 0 / 0.03)",
  "0 10px 24px -8px rgb(0 0 0 / 0.12)",
  "0 36px 72px -24px rgb(0 0 0 / 0.26)",
].join(", ")
const RESTING = "0 1px 1px rgb(0 0 0 / 0.02), 0 8px 24px -14px rgb(0 0 0 / 0.1)"

/** The bubble that marks the chosen tab: a raised drop of glass with a lit lip. */
const RAISED: React.CSSProperties = {
  backgroundColor: "color-mix(in oklab, var(--card), white 5%)",
  boxShadow: `inset 0 1px 0 ${LIP}, inset 0 0 0 1px ${HAIRLINE}, 0 1px 2px rgb(0 0 0 / 0.06), 0 6px 14px -8px rgb(0 0 0 / 0.22)`,
}
/** The well that follows the pointer and the keyboard through a list. */
const WELL: React.CSSProperties = {
  backgroundColor: "color-mix(in oklab, var(--foreground) 7%, transparent)",
  boxShadow: `inset 0 1px 0 color-mix(in oklab, ${LIP} 60%, transparent), inset 0 0 0 1px color-mix(in oklab, var(--foreground) 4%, transparent)`,
}

/**
 * A spring, sampled into a `linear()` easing, for the presses that are left
 * to CSS: in fast, out with a little give — glass that is pressed and lets
 * go, rather than a button that clicks.
 */
const SPRING_EASE =
  "linear(0,.067,.217,.408,.596,.767,.9,.998,1.06,1.093,1.102,1.096,1.081,1.062,1.043,1.025,1.011,1.001,.994,.991,.99,.99,.992,.993,.995,.997,.999,1,1)"

/** Custom properties set once on the form, so every pill on the glass reads the same recipe. */
const MATERIAL = {
  "--pp-pill": "color-mix(in oklab, var(--foreground) 4.5%, transparent)",
  "--pp-pill-hover": "color-mix(in oklab, var(--foreground) 9%, transparent)",
  "--pp-pill-rim": `inset 0 1px 0 ${LIP}, inset 0 0 0 1px ${HAIRLINE}`,
  "--pp-tint": "color-mix(in oklab, var(--info) 14%, transparent)",
  "--pp-tint-rim": `inset 0 1px 0 color-mix(in oklab, ${LIP} 50%, transparent), inset 0 0 0 1px color-mix(in oklab, var(--info) 22%, transparent)`,
  "--pp-spring": SPRING_EASE,
} as React.CSSProperties

/**
 * The eyes are the one place the robot spends hue, and only when there is
 * something to say. At rest they are white, because at rest there is no
 * state; they turn blue while it listens, green when a prompt goes out or the
 * work comes back, and red for a moment when a file is turned away.
 */
const EYE = "var(--prompt-perch-eye, color-mix(in oklab, white 92%, var(--foreground)))"
const EYE_HUE: Partial<Record<Mood, string>> = {
  listening: "var(--info)",
  happy: "var(--positive)",
  upset: "var(--critical)",
}

/** The shape of the eyes in each mood. `tilt` is the left eye's; the right mirrors it. */
const EYES: Record<
  Mood,
  { scaleX: number; scaleY: number; tilt: number; dim: number }
> = {
  idle: { scaleX: 1, scaleY: 1, tilt: 0, dim: 1 },
  attentive: { scaleX: 1, scaleY: 1, tilt: 0, dim: 1 },
  listening: { scaleX: 1, scaleY: 1, tilt: 0, dim: 1 },
  thinking: { scaleX: 1, scaleY: 0.34, tilt: 0, dim: 1 },
  happy: { scaleX: 1, scaleY: 0.25, tilt: 0, dim: 0 },
  content: { scaleX: 1, scaleY: 0.25, tilt: 0, dim: 0 },
  startled: { scaleX: 1.25, scaleY: 1.17, tilt: 0, dim: 1 },
  upset: { scaleX: 1.04, scaleY: 0.56, tilt: 16, dim: 1 },
  drowsy: { scaleX: 1, scaleY: 0.34, tilt: 0, dim: 0.45 },
}

const TEXT = "px-3 pt-3 pb-1 text-[1.0625rem] leading-[1.625rem] tracking-[-0.014em]"

const CONTROL =
  "inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-[0.9375rem] font-medium tracking-[-0.012em] select-none [transition:background-color_200ms_ease,color_200ms_ease,box-shadow_250ms_ease,scale_520ms_var(--pp-spring)] active:scale-[0.94] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:active:scale-100"

/** A pill of the glass: a faint fill, a hairline, and a lit top lip. */
const PILL =
  "bg-(--pp-pill) text-foreground shadow-(--pp-pill-rim) hover:bg-(--pp-pill-hover)"

const ICON = "size-[1.125rem] shrink-0"

/** The menus grow out of the button that opened them, the way a drop of glass swells. */
const MENU = { type: "spring", visualDuration: 0.36, bounce: 0.24 } as const
/** The chosen tab's bubble slides with a little more give than the rest. */
const LIQUID = { type: "spring", visualDuration: 0.42, bounce: 0.3 } as const

/** Where the glass is pressed it takes the light — brighter on smoked glass, a dimple on milk. */
const PRESS = "color-mix(in oklab, var(--foreground) 8%, transparent)"
/** The light that runs round the rim while the prompt is worked on. */
const COMET = "color-mix(in oklab, var(--foreground) 62%, transparent)"
const COMET_FAINT = "color-mix(in oklab, var(--foreground) 26%, transparent)"
/** How long the sleep light takes to breathe in and out: about twelve breaths a minute. */
const SLEEP_BREATH = 5

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const STILL = "(prefers-reduced-motion: reduce)"

/*
 * Read through a store with a server snapshot of "no", so the server's markup
 * and the client's first render agree and the still version arrives as an
 * ordinary re-render rather than a hydration mismatch.
 */
function subscribeStill(onChange: () => void) {
  const query = window.matchMedia(STILL)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
const readStill = () => window.matchMedia(STILL).matches
const stillOnServer = () => false

/** A value that is either the caller's or the component's own. */
function useControllable<T>(
  controlled: T | undefined,
  initial: T,
  onChange?: (next: T) => void
) {
  const [own, setOwn] = React.useState<T>(initial)
  const isControlled = controlled !== undefined
  const set = React.useCallback(
    (next: T) => {
      if (!isControlled) setOwn(next)
      onChange?.(next)
    },
    [isControlled, onChange]
  )
  return [isControlled ? (controlled as T) : own, set] as const
}

const clamp = (n: number, min = -1, max = 1) => Math.min(max, Math.max(min, n))

/**
 * Where a pointer event fell on an element, in the element's own layout
 * pixels — undoing any transform above it, a scaled thumbnail or a zoom.
 */
function pointIn(element: HTMLElement, event: { clientX: number; clientY: number }) {
  const box = element.getBoundingClientRect()
  const scale = element.offsetWidth > 0 ? box.width / element.offsetWidth : 1
  return { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale }
}

function centreOf(element: Element): Point {
  const box = element.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

/**
 * Where a point is, as seen from the robot's head: -1 to 1 on each axis. The
 * response is soft — linear near the head and saturating far from it — and is
 * scaled to the head's own size, so a robot drawn small glances as far at the
 * same thing as one drawn large.
 */
function toGaze(point: Point, head: DOMRect): Point {
  const reach = Math.max(head.width, 1) * 1.6
  const soft = (d: number, k: number) => clamp((d / (Math.abs(d) + k)) * 1.7)
  return {
    x: soft(point.x - (head.left + head.width / 2), reach),
    y: soft(point.y - (head.top + head.height * 0.55), reach * 0.75),
  }
}

/** The properties that decide where a textarea's text wraps. */
const MIRRORED = [
  "box-sizing",
  "width",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "border-style",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-stretch",
  "font-variant",
  "font-feature-settings",
  "font-variation-settings",
  "letter-spacing",
  "line-height",
  "text-transform",
  "text-indent",
  "word-spacing",
  "tab-size",
] as const

/**
 * Where the caret is on screen.
 *
 * A textarea does not say, so its text up to the caret is set again in a
 * hidden copy that wraps exactly as it does, and a marker at the end of that
 * copy is measured. Offsets are layout pixels; the field's box is the visual
 * one, which includes any transform above it — a scaled thumbnail, a zoomed
 * preview — so the offsets are scaled by the ratio between the two.
 */
function caretPoint(
  field: HTMLTextAreaElement,
  index: number,
  mirror: HTMLDivElement
): Point {
  const style = getComputedStyle(field)
  for (const property of MIRRORED) {
    mirror.style.setProperty(property, style.getPropertyValue(property))
  }
  mirror.style.position = "absolute"
  mirror.style.visibility = "hidden"
  mirror.style.pointerEvents = "none"
  mirror.style.top = "0"
  mirror.style.left = "-9999px"
  mirror.style.whiteSpace = "pre-wrap"
  mirror.style.overflowWrap = "break-word"
  mirror.textContent = field.value.slice(0, index)
  const marker = document.createElement("span")
  marker.textContent = "​"
  mirror.appendChild(marker)

  const box = field.getBoundingClientRect()
  const scale = field.offsetWidth > 0 ? box.width / field.offsetWidth : 1
  const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5
  return {
    x: box.left + (marker.offsetLeft - field.scrollLeft) * scale,
    y: box.top + (marker.offsetTop - field.scrollTop + line / 2) * scale,
  }
}

/** Matches a file against an `accept` string — extensions, `type/*`, or exact types. */
function accepts(file: File, accept?: string) {
  if (!accept) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return accept
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith(".")) return name.endsWith(rule)
      if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1))
      return type === rule
    })
}

const fileKey = (file: File) => `${file.name}:${file.size}:${file.lastModified}`

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`
}

function extension(file: File) {
  const dot = file.name.lastIndexOf(".")
  return dot > 0 ? file.name.slice(dot + 1).toUpperCase() : "FILE"
}

/*
 * Image previews are object URLs, shared and counted, so each one is revoked
 * the moment nothing shows it — on removal, on unmount, and correctly under
 * Strict Mode's double mount, which a create-in-render, revoke-in-cleanup pair
 * gets wrong.
 */
const previewUrls = new Map<File, { url: string; users: number }>()

function usePreviewUrl(file: File) {
  const image = file.type.startsWith("image/")
  const subscribe = React.useCallback(
    (notify: () => void) => {
      if (!image) return () => {}
      const entry = previewUrls.get(file)
      if (entry) entry.users += 1
      else previewUrls.set(file, { url: URL.createObjectURL(file), users: 1 })
      notify()
      return () => {
        const held = previewUrls.get(file)
        if (!held) return
        held.users -= 1
        if (held.users > 0) return
        URL.revokeObjectURL(held.url)
        previewUrls.delete(file)
      }
    },
    [file, image]
  )
  return React.useSyncExternalStore(
    subscribe,
    () => (image ? (previewUrls.get(file)?.url ?? null) : null),
    () => null
  )
}

/* -------------------------------------------------------------------------- */
/* Gaze                                                                       */
/* -------------------------------------------------------------------------- */

type GazeMode = "free" | "thinking" | "listening"

interface Gaze {
  /** Where the eyes are pointed, -1 to 1. Raw targets; the robot springs to them. */
  gx: MotionValue<number>
  gy: MotionValue<number>
  /** A small dip of the head, in ems, played on each keystroke. */
  nod: MotionValue<number>
  head: React.RefObject<HTMLDivElement | null>
  drowsy: boolean
  /** Look at something — an element, or a point on screen — for a moment. */
  attend: (target: Element | Point | null | undefined) => void
  attendCaret: () => void
  nodOnce: () => void
  /** Two nods, for a choice made — a style, a model, a file taken. */
  agree: () => void
  /** An idle glance a little way off, and back. */
  glance: () => void
  setMode: (mode: GazeMode, animated: boolean) => void
}

/**
 * Attention.
 *
 * The companion looks at whatever changed most recently — the pointer, the
 * caret, the control that took focus, the option under the keyboard — holds
 * the look for a moment, and then lets its eyes drift back to rest: on the end
 * of the text when there is some, straight out at the reader when there is
 * none. Everything is written into motion values, so following the pointer
 * re-renders nothing.
 */
function useGaze(
  field: React.RefObject<HTMLTextAreaElement | null>,
  enabled: boolean
): Gaze {
  const gx = useMotionValue(0)
  const gy = useMotionValue(0.12)
  const nod = useMotionValue(0)
  const head = React.useRef<HTMLDivElement | null>(null)
  const mirror = React.useRef<HTMLDivElement | null>(null)
  const hold = React.useRef<number | undefined>(undefined)
  const last = React.useRef(0)
  const lastNod = React.useRef(0)
  const locked = React.useRef(false)
  const sweep = React.useRef<ReturnType<typeof animate> | null>(null)
  const sleepy = React.useRef(false)
  const [drowsy, setDrowsy] = React.useState(false)

  const look = React.useCallback(
    (g: Point) => {
      gx.set(g.x)
      gy.set(g.y)
    },
    [gx, gy]
  )

  const gazeAt = React.useCallback((point: Point | null) => {
    const box = head.current?.getBoundingClientRect()
    return box && point ? toGaze(point, box) : null
  }, [])

  const caret = React.useCallback((): Point | null => {
    const element = field.current
    if (!element) return null
    if (!mirror.current) {
      mirror.current = document.createElement("div")
      mirror.current.setAttribute("aria-hidden", "true")
      document.body.appendChild(mirror.current)
    }
    const index =
      document.activeElement === element ? element.selectionEnd : element.value.length
    return caretPoint(element, index, mirror.current)
  }, [field])

  const rest = React.useCallback((): Point => {
    const element = field.current
    if (element && (element.value || document.activeElement === element)) {
      const at = gazeAt(caret())
      if (at) return at
    }
    return { x: 0, y: 0.12 }
  }, [field, caret, gazeAt])

  const toRest = React.useCallback(() => {
    window.clearTimeout(hold.current)
    if (!locked.current) look(rest())
  }, [look, rest])

  const attend = React.useCallback(
    (target: Element | Point | null | undefined) => {
      if (!enabled || !target) return
      last.current = performance.now()
      if (sleepy.current) {
        sleepy.current = false
        setDrowsy(false)
      }
      if (locked.current) return
      const at = gazeAt(target instanceof Element ? centreOf(target) : target)
      if (!at) return
      look(at)
      window.clearTimeout(hold.current)
      hold.current = window.setTimeout(toRest, HOLD)
    },
    [enabled, gazeAt, look, toRest]
  )

  const attendCaret = React.useCallback(() => {
    if (enabled) attend(caret())
  }, [enabled, attend, caret])

  const nodOnce = React.useCallback(() => {
    const now = performance.now()
    if (!enabled || now - lastNod.current < 150) return
    lastNod.current = now
    animate(nod, [0, 0.12, 0], { duration: 0.24, ease: "easeOut" })
  }, [enabled, nod])

  const agree = React.useCallback(() => {
    if (!enabled) return
    /* Keystroke nods hold off until this one is done, so it is not cut short. */
    lastNod.current = performance.now() + 500
    animate(nod, [0, 0.26, 0.02, 0.18, 0], {
      duration: 0.66,
      times: [0, 0.22, 0.5, 0.7, 1],
      ease: "easeInOut",
    })
  }, [enabled, nod])

  const glance = React.useCallback(() => {
    if (!enabled || locked.current || performance.now() - last.current < 1600) return
    const base = rest()
    look({
      x: clamp(base.x + (Math.random() - 0.5) * 0.9),
      y: clamp(base.y + (Math.random() - 0.4) * 0.5),
    })
    window.clearTimeout(hold.current)
    hold.current = window.setTimeout(toRest, 520 + Math.random() * 480)
  }, [enabled, rest, look, toRest])

  /*
   * Thinking and listening own the eyes. Thinking looks up and sweeps from
   * side to side, the way someone looks while working a thing out; listening
   * looks straight back at the person talking. Neither is interrupted by the
   * pointer.
   */
  const setMode = React.useCallback(
    (mode: GazeMode, animated: boolean) => {
      sweep.current?.stop()
      sweep.current = null
      window.clearTimeout(hold.current)
      locked.current = mode !== "free"
      if (mode === "free") {
        look(rest())
        return
      }
      if (mode === "listening") {
        look({ x: 0, y: 0.05 })
        return
      }
      gy.set(-0.5)
      if (!animated) {
        gx.set(0)
        return
      }
      gx.set(-0.55)
      sweep.current = animate(gx, 0.55, {
        duration: 1.25,
        ease: "easeInOut",
        repeat: Infinity,
        repeatType: "mirror",
      })
    },
    [gx, gy, look, rest]
  )

  React.useEffect(() => {
    if (!enabled) return
    last.current = performance.now()
    const id = window.setInterval(() => {
      if (locked.current || sleepy.current) return
      if (performance.now() - last.current < DROWSE) return
      if (document.activeElement === field.current) return
      sleepy.current = true
      setDrowsy(true)
    }, 4000)
    return () => window.clearInterval(id)
  }, [enabled, field])

  const dispose = React.useCallback(() => {
    window.clearTimeout(hold.current)
    sweep.current?.stop()
    mirror.current?.remove()
    mirror.current = null
  }, [])
  React.useEffect(() => dispose, [dispose])

  return React.useMemo(
    () => ({
      gx,
      gy,
      nod,
      head,
      drowsy,
      attend,
      attendCaret,
      nodOnce,
      agree,
      glance,
      setMode,
    }),
    [gx, gy, nod, drowsy, attend, attendCaret, nodOnce, agree, glance, setMode]
  )
}

/* -------------------------------------------------------------------------- */
/* PromptPerch                                                                */
/* -------------------------------------------------------------------------- */

const NO_FILES: File[] = []

/**
 * Prompt Perch.
 *
 * A prompt composer with a companion perched on it: a small robot — one
 * rounded block with an LED display for a face — that stands behind the
 * composer, holds its top edge with two grips and watches whatever you are
 * doing. Its eyes follow the caret as you type and the pointer as you move it, glance
 * at the control that takes focus and the option the keyboard is on, and
 * drift back to rest when nothing is happening — so the one moving thing on
 * the screen is always pointed at the thing you are attending to.
 *
 * Around it is everything a prompt box is usually built out of by hand: a
 * field that grows with its text, attachments by clip, drop or paste, a style
 * picker and a model picker, an ideas tray of ready-made prompts that type
 * themselves in when picked, and one dark button that is voice when the field
 * is empty, send when it is not, and stop while the prompt is being worked on.
 *
 * The eyes are drawn on a dot matrix and step across it a dot at a time. They
 * are white at rest and spend hue only when there is a state to show: blue
 * while the robot listens, its eyes become level meters; green when a prompt
 * goes out or the work comes back, and it hops; red for a moment when a file
 * is turned away, and it shakes. While it thinks its eyes narrow to two bars
 * that sweep from side to side; it widens them at a file dragged over it, and
 * nods off after half a minute of nothing.
 *
 * Under `prefers-reduced-motion` nothing moves on its own: the robot is
 * simply there, looking ahead, and changes expression without animating;
 * ideas are written in at once, and the tray opens without travel.
 */
export function PromptPerch({
  title,
  titleAs: Heading = "h2",
  placeholder = "What do you want to make?",
  label = "Prompt",
  name = "prompt",
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSubmit,
  clearOnSubmit = true,
  busy = false,
  onStop,
  presets,
  preset: presetProp,
  defaultPreset = null,
  onPresetChange,
  presetLabel = "Style",
  models,
  model: modelProp,
  defaultModel,
  onModelChange,
  ideas,
  ideasOpen: ideasOpenProp,
  defaultIdeasOpen = true,
  onIdeasOpenChange,
  ideasLabel = "Ideas",
  onIdeaSelect,
  attachments = true,
  accept,
  maxFiles = 8,
  files: filesProp,
  defaultFiles,
  onFilesChange,
  onFilesReject,
  listening = false,
  onListeningChange,
  companion = true,
  peek = true,
  disabled = false,
  autoFocus = false,
  maxRows = 8,
  className,
  style,
  onFocus,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  ...rest
}: PromptPerchProps) {
  const uid = React.useId()
  const still = React.useSyncExternalStore(subscribeStill, readStill, stillOnServer)

  const rootRef = React.useRef<HTMLFormElement>(null)
  const fieldRef = React.useRef<HTMLTextAreaElement>(null)
  const boxRef = React.useRef<HTMLDivElement>(null)
  const trayRef = React.useRef<HTMLDivElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const dragDepth = React.useRef(0)
  const fillFrame = React.useRef(0)

  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange)
  const [files, setFiles] = useControllable(
    filesProp,
    defaultFiles ?? NO_FILES,
    onFilesChange
  )
  const [preset, setPreset] = useControllable<string | null>(
    presetProp,
    defaultPreset,
    onPresetChange
  )
  const reportModel = React.useCallback(
    (next: string | null) => {
      if (next !== null) onModelChange?.(next)
    },
    [onModelChange]
  )
  const [model, setModel] = useControllable<string | null>(
    modelProp,
    defaultModel ?? models?.[0]?.value ?? null,
    reportModel
  )
  const [trayOpen, setTrayOpen] = useControllable(
    ideasOpenProp,
    defaultIdeasOpen,
    onIdeasOpenChange
  )

  const [focused, setFocused] = React.useState(false)
  const [dragging, setDragging] = React.useState(false)
  const [flash, setFlash] = React.useState<{ mood: "happy" | "upset" } | null>(null)
  const [live, setLive] = React.useState("")
  /** Counts the prompts sent: each one runs a glint of light across the glass. */
  const [glint, setGlint] = React.useState(0)
  /** The prompt just sent, lifting out of the field as the field empties. */
  const [sent, setSent] = React.useState<{
    id: number
    text: string
    height: number
    scroll: number
  } | null>(null)
  /** Where the glass was last pressed, for the light that blooms there. */
  const [press, setPress] = React.useState<{ id: number; x: number; y: number } | null>(
    null
  )
  /** A pointer has rested on the robot's display. */
  const [petted, setPetted] = React.useState(false)
  /** The field's height when a prompt left it, so it can close up rather than jump. */
  const shrinkFrom = React.useRef(0)

  /* Where the pointer is over the composer, for the light it catches on the rim. */
  const lightX = useMotionValue(0)
  const lightY = useMotionValue(0)
  const lightOn = useSpring(0, { stiffness: 220, damping: 32 })
  /* The composer's own shake, for a file turned away — the way a wrong password is. */
  const jolt = useMotionValue(0)

  /* The work finishing is worth a hop: noticed during render, not in an effect. */
  const [wasBusy, setWasBusy] = React.useState(busy)
  if (wasBusy !== busy) {
    setWasBusy(busy)
    if (wasBusy) setFlash({ mood: "happy" })
  }

  React.useEffect(() => {
    if (!flash) return
    const id = window.setTimeout(
      () => setFlash(null),
      flash.mood === "happy" ? 1100 : 900
    )
    return () => window.clearTimeout(id)
  }, [flash])

  const enabled = companion && !still
  const gaze = useGaze(fieldRef, enabled)
  const { attend, attendCaret, nodOnce, agree, glance, setMode, head } = gaze

  const mood: Mood =
    flash?.mood ??
    (dragging
      ? "startled"
      : listening
        ? "listening"
        : busy
          ? "thinking"
          : petted && enabled
            ? "content"
            : gaze.drowsy && !focused
              ? "drowsy"
              : focused
                ? "attentive"
                : "idle")

  const say = React.useCallback(
    (text: string) => setLive((previous) => (previous === text ? `${text} ` : text)),
    []
  )

  /* ---- The companion's attention ---------------------------------------- */

  React.useEffect(() => {
    if (!enabled) return
    setMode(
      mood === "thinking" ? "thinking" : mood === "listening" ? "listening" : "free",
      true
    )
  }, [enabled, mood, setMode])

  /*
   * The pointer, while it is anywhere near the component. A pointer that
   * comes to rest on the robot's display, and stays a moment, is a hand on
   * its head: it closes its eyes and leans into it until the pointer goes.
   */
  React.useEffect(() => {
    if (!enabled) return
    let frame = 0
    let latest: Point | null = null
    let fine = false
    let resting = 0
    let pet = false
    const setPet = (next: boolean) => {
      window.clearTimeout(resting)
      resting = 0
      if (pet === next) return
      pet = next
      setPetted(next)
    }
    const onMove = (event: PointerEvent) => {
      latest = { x: event.clientX, y: event.clientY }
      fine = event.pointerType !== "touch"
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const root = rootRef.current
        if (!root || !latest) return
        const face = head.current?.getBoundingClientRect()
        const over =
          fine &&
          face !== undefined &&
          latest.x > face.left - 6 &&
          latest.x < face.right + 6 &&
          latest.y > face.top - 6 &&
          latest.y < face.bottom + 6
        if (!over) setPet(false)
        else if (!pet && !resting) resting = window.setTimeout(() => setPet(true), 420)
        const box = root.getBoundingClientRect()
        const near = 140
        if (
          latest.x < box.left - near ||
          latest.x > box.right + near ||
          latest.y < box.top - near ||
          latest.y > box.bottom + near
        ) {
          return
        }
        attend(latest)
      })
    }
    const onLeave = () => setPet(false)
    window.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)
    return () => {
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      cancelAnimationFrame(frame)
      window.clearTimeout(resting)
      setPetted(false)
    }
  }, [enabled, attend, head])

  /* Idle glances, every few seconds, while nothing else is going on. */
  React.useEffect(() => {
    if (!enabled || mood !== "idle") return
    let id = 0
    const next = () => {
      id = window.setTimeout(
        () => {
          glance()
          next()
        },
        2400 + Math.random() * 3200
      )
    }
    next()
    return () => window.clearTimeout(id)
  }, [enabled, mood, glance])

  /* Reading along: the caret, whoever moved it — a keystroke, an idea, a voice. */
  const seen = React.useRef(value)
  React.useEffect(() => {
    if (seen.current === value) return
    seen.current = value
    if (!enabled) return
    attendCaret()
    nodOnce()
  }, [value, enabled, attendCaret, nodOnce])

  /* ---- The field -------------------------------------------------------- */

  const fit = React.useCallback(() => {
    const field = fieldRef.current
    if (!field) return
    const computed = getComputedStyle(field)
    const line = parseFloat(computed.lineHeight) || 26
    const padding = parseFloat(computed.paddingTop) + parseFloat(computed.paddingBottom)
    const max = line * maxRows + padding
    field.style.height = "auto"
    field.style.height = `${Math.min(field.scrollHeight, max)}px`
    field.style.overflowY = field.scrollHeight > max ? "auto" : "hidden"
  }, [maxRows])

  /*
   * When a long prompt is sent the field closes up behind it rather than
   * jumping: it is fitted to its new, empty self, and then played down to
   * that from the height it had.
   */
  React.useLayoutEffect(() => {
    fit()
    const from = shrinkFrom.current
    shrinkFrom.current = 0
    const field = fieldRef.current
    if (!from || !field || field.offsetHeight >= from) return
    field.animate([{ height: `${from}px` }, { height: `${field.offsetHeight}px` }], {
      duration: 460,
      easing: "cubic-bezier(0.32, 0.72, 0, 1)",
    })
  }, [value, fit])

  React.useEffect(() => {
    const box = boxRef.current
    if (!box) return
    let width = box.offsetWidth
    const observer = new ResizeObserver(() => {
      if (box.offsetWidth === width) return
      width = box.offsetWidth
      fit()
    })
    observer.observe(box)
    return () => observer.disconnect()
  }, [fit])

  const stopFill = React.useCallback(() => {
    cancelAnimationFrame(fillFrame.current)
    fillFrame.current = 0
  }, [])
  React.useEffect(() => stopFill, [stopFill])

  /**
   * Writes a prompt into the field. With motion it types itself in — quickly,
   * decelerating, in under a second however long it is — so the companion has
   * something to read along with, and the reader sees that it is now theirs
   * to edit. A keystroke during the typing stops it where it is.
   */
  const fill = (text: string) => {
    stopFill()
    const field = fieldRef.current
    field?.focus({ preventScroll: true })
    const placeCaret = () =>
      requestAnimationFrame(() => field?.setSelectionRange(text.length, text.length))
    if (still) {
      setValue(text)
      placeCaret()
      return
    }
    const duration = Math.min(900, 260 + text.length * 11)
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) * (1 - t)
      setValue(text.slice(0, Math.round(eased * text.length)))
      if (t < 1) {
        fillFrame.current = requestAnimationFrame(step)
      } else {
        fillFrame.current = 0
        placeCaret()
      }
    }
    fillFrame.current = requestAnimationFrame(step)
  }

  /* ---- Files ------------------------------------------------------------ */

  const addFiles = (incoming: File[]) => {
    if (!attachments || disabled || incoming.length === 0) return
    const present = new Set(files.map(fileKey))
    const room = Math.max(0, maxFiles - files.length)
    const taken: File[] = []
    const rejected: File[] = []
    for (const file of incoming) {
      if (present.has(fileKey(file))) continue
      if (taken.length < room && accepts(file, accept)) {
        taken.push(file)
        present.add(fileKey(file))
      } else {
        rejected.push(file)
      }
    }
    if (taken.length > 0) {
      setFiles([...files, ...taken])
      if (rejected.length === 0) agree()
      say(
        taken.length === 1
          ? `Attached ${taken[0]!.name}`
          : `Attached ${taken.length} files`
      )
    }
    if (rejected.length > 0) {
      onFilesReject?.(rejected)
      setFlash({ mood: "upset" })
      if (!still) {
        animate(jolt, [0, -9, 8, -5, 3, -1, 0], { duration: 0.5, ease: "easeOut" })
      }
      say(
        rejected.length === 1
          ? `Could not attach ${rejected[0]!.name}`
          : `Could not attach ${rejected.length} files`
      )
    }
  }

  const removeFile = (file: File) => {
    setFiles(files.filter((f) => f !== file))
    say(`Removed ${file.name}`)
    fieldRef.current?.focus({ preventScroll: true })
  }

  const hasFiles = (event: React.DragEvent) =>
    attachments && !disabled && Array.from(event.dataTransfer.types).includes("Files")

  /* ---- Sending ---------------------------------------------------------- */

  const hasContent = value.trim().length > 0 || files.length > 0
  const voice = typeof onListeningChange === "function"
  const action: Action = busy
    ? "stop"
    : listening
      ? "listening"
      : hasContent
        ? "send"
        : voice
          ? "voice"
          : "idle"

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (onSubmit) event.preventDefault()
    if (disabled || busy || !hasContent) {
      event.preventDefault()
      return
    }
    stopFill()
    onSubmit?.({ text: value.trim(), files: [...files], preset, model })
    setFlash({ mood: "happy" })
    setGlint((count) => count + 1)
    say("Sent")
    const field = fieldRef.current
    if (clearOnSubmit && field && value.length > 0 && !still) {
      shrinkFrom.current = field.offsetHeight
      setSent({
        id: glint + 1,
        text: value,
        height: field.offsetHeight,
        scroll: field.scrollTop,
      })
    }
    if (clearOnSubmit) {
      setValue("")
      if (files.length > 0) setFiles([])
    }
    fieldRef.current?.focus({ preventScroll: true })
  }

  const handleAction = () => {
    if (action === "stop") onStop?.()
    else if (action === "voice" || action === "listening") {
      onListeningChange?.(!listening)
      say(listening ? "Stopped listening" : "Listening")
    }
  }

  const choosePreset = (next: string | null) => {
    setPreset(next)
    agree()
  }
  const chooseModel = (next: string | null) => {
    setModel(next)
    agree()
  }

  const toggleTray = () => {
    const next = !trayOpen
    setTrayOpen(next)
    if (next) requestAnimationFrame(() => attend(trayRef.current))
  }

  const hasIdeas = Boolean(ideas && ideas.length > 0)
  const lines = typeof placeholder === "string" ? [placeholder] : placeholder
  const hintId = `${uid}-hint`
  const titleId = `${uid}-title`
  const trayId = `${uid}-tray`

  return (
    <MotionConfig reducedMotion="user">
      <form
        ref={rootRef}
        noValidate
        aria-label={title ? undefined : label}
        aria-labelledby={title ? titleId : undefined}
        className={cn("@container relative w-full text-foreground", className)}
        style={{ ...MATERIAL, ...style }}
        onSubmit={handleSubmit}
        onFocus={(event) => {
          onFocus?.(event)
          const target = event.target as Element
          if (target !== fieldRef.current) attend(target)
        }}
        onDragEnter={(event) => {
          onDragEnter?.(event)
          if (!hasFiles(event)) return
          event.preventDefault()
          dragDepth.current += 1
          setDragging(true)
        }}
        onDragOver={(event) => {
          onDragOver?.(event)
          if (!hasFiles(event)) return
          event.preventDefault()
          event.dataTransfer.dropEffect = "copy"
          attend({ x: event.clientX, y: event.clientY })
        }}
        onDragLeave={(event) => {
          onDragLeave?.(event)
          if (!hasFiles(event)) return
          dragDepth.current = Math.max(0, dragDepth.current - 1)
          if (dragDepth.current === 0) setDragging(false)
        }}
        onDrop={(event) => {
          onDrop?.(event)
          if (!hasFiles(event)) return
          event.preventDefault()
          dragDepth.current = 0
          setDragging(false)
          addFiles(Array.from(event.dataTransfer.files))
        }}
        {...rest}
      >
        <div
          className="relative flex flex-col"
          style={
            {
              "--perch": PERCH,
              paddingTop:
                companion && !title ? `calc(var(--perch) * ${EDGE + 0.25})` : undefined,
            } as React.CSSProperties
          }
        >
          {title ? (
            <div
              className="relative flex items-end rounded-[1.75rem] px-6 pt-10 pb-6 @md:px-8 @md:pb-7"
              style={{
                minHeight: `calc(var(--perch) * ${EDGE} + 6rem)`,
                paddingRight: companion
                  ? `calc(${PERCH_RIGHT} + var(--perch) * ${W} + 1.25rem)`
                  : undefined,
              }}
            >
              <Pane tint={glass(34)} shadow={RESTING} />
              <Heading
                id={titleId}
                className="relative text-[clamp(1.5rem,4.6cqi,2.375rem)] leading-[1.12] font-normal tracking-[-0.035em] text-balance text-foreground [&_b]:font-semibold [&_strong]:font-semibold"
              >
                {title}
              </Heading>
            </div>
          ) : null}

          <motion.div
            ref={boxRef}
            className={cn(
              "relative z-10 rounded-[1.75rem] p-2.5",
              title ? "mt-3" : undefined,
              disabled && "opacity-60"
            )}
            style={{ x: jolt }}
            onMouseDown={(event) => {
              if (event.target !== event.currentTarget || disabled) return
              event.preventDefault()
              fieldRef.current?.focus()
            }}
            onPointerDown={(event) => {
              if (still || disabled || event.target === fieldRef.current) return
              const at = pointIn(event.currentTarget, event)
              setPress({ id: event.timeStamp, ...at })
            }}
            onPointerMove={(event) => {
              if (still || event.pointerType === "touch") return
              const at = pointIn(event.currentTarget, event)
              lightX.set(at.x)
              lightY.set(at.y)
              lightOn.set(1)
            }}
            onPointerLeave={() => lightOn.set(0)}
          >
            {/*
             * The composer's pane is a layer of its own, under the robot's
             * grips and the controls but over the robot's body, so the body
             * is blurred by the frost while everything on the glass is sharp.
             */}
            <Pane
              tint={glass(62)}
              shadow={focused ? LIFTED : FLOAT}
              lit={focused}
              className="z-[1]"
              rim={
                <>
                  <PointerLight x={lightX} y={lightY} on={lightOn} />
                  {glint > 0 && !still ? <Glint key={glint} /> : null}
                  {press ? <Bloom key={press.id} {...press} rim /> : null}
                  <AnimatePresence>{busy && !still ? <Orbit /> : null}</AnimatePresence>
                </>
              }
            >
              {glint > 0 && !still ? <Glint key={glint} soft /> : null}
              {press ? <Bloom key={press.id} {...press} /> : null}
            </Pane>

            {companion ? (
              <Perch
                mood={mood}
                still={still}
                peek={peek}
                gx={gaze.gx}
                gy={gaze.gy}
                nod={gaze.nod}
                head={gaze.head}
              />
            ) : null}

            <AnimatePresence>
              {dragging ? (
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ opacity: { duration: 0.18 }, scale: POP }}
                  className="pointer-events-none absolute inset-1.5 z-20 flex items-center justify-center rounded-[1.4rem] bg-info-soft/90 text-[0.9375rem] font-medium tracking-[-0.012em] text-info"
                >
                  {/* The edge marches, so the drop zone reads as live rather than drawn. */}
                  <svg className="absolute inset-0 size-full overflow-visible text-info/70">
                    <motion.rect
                      width="100%"
                      height="100%"
                      rx="22"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      strokeDasharray="6 6"
                      animate={still ? undefined : { strokeDashoffset: [0, -24] }}
                      transition={{ duration: 1.1, ease: "linear", repeat: Infinity }}
                    />
                  </svg>
                  <span className="relative flex items-center gap-2">
                    <motion.span
                      className="grid"
                      animate={
                        still ? undefined : { y: [0, -3, 0], rotate: [0, -8, 0] }
                      }
                      transition={{
                        duration: 1.1,
                        ease: "easeInOut",
                        repeat: Infinity,
                      }}
                    >
                      <Paperclip className={ICON} strokeWidth={1.9} />
                    </motion.span>
                    Drop to attach
                  </span>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="relative z-[2]">
              <Placeholder
                lines={lines}
                hidden={value.length > 0}
                paused={focused || value.length > 0}
                still={still}
              />
              {/*
               * The prompt that was just sent, lifting up out of the field and
               * out of focus as it goes — the field is already empty under it.
               */}
              {sent ? (
                <motion.span
                  key={sent.id}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden"
                  style={{ height: sent.height, transformOrigin: "0% 0%" }}
                  initial={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  animate={{ opacity: 0, y: -26, scale: 0.97, filter: "blur(7px)" }}
                  transition={{
                    duration: 0.56,
                    ease: EASE,
                    opacity: { duration: 0.5, ease: [0.5, 0, 0.8, 0.6] },
                  }}
                  onAnimationComplete={() => setSent(null)}
                >
                  <span
                    className={cn(
                      "block break-words whitespace-pre-wrap text-foreground",
                      TEXT
                    )}
                    style={{ marginTop: -sent.scroll }}
                  >
                    {sent.text}
                  </span>
                </motion.span>
              ) : null}
              <textarea
                ref={fieldRef}
                name={name}
                rows={2}
                value={value}
                disabled={disabled}
                autoFocus={autoFocus}
                placeholder={lines[0]}
                aria-label={label}
                aria-describedby={hintId}
                spellCheck
                className={cn(
                  "block w-full resize-none bg-transparent text-foreground caret-foreground outline-none placeholder:text-transparent disabled:cursor-not-allowed",
                  TEXT
                )}
                onChange={(event) => {
                  stopFill()
                  setValue(event.target.value)
                }}
                onFocus={() => {
                  setFocused(true)
                  attendCaret()
                }}
                onBlur={() => setFocused(false)}
                onSelect={attendCaret}
                onPaste={(event) => {
                  if (!attachments || disabled) return
                  const pasted = Array.from(event.clipboardData.files)
                  if (pasted.length === 0 || event.clipboardData.getData("text/plain"))
                    return
                  event.preventDefault()
                  addFiles(pasted)
                }}
                onKeyDown={(event) => {
                  const field = event.currentTarget
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing &&
                    event.keyCode !== 229
                  ) {
                    event.preventDefault()
                    rootRef.current?.requestSubmit()
                    return
                  }
                  if (
                    event.key === "ArrowDown" &&
                    hasIdeas &&
                    trayOpen &&
                    field.selectionStart === field.value.length &&
                    field.selectionEnd === field.value.length
                  ) {
                    const first =
                      trayRef.current?.querySelector<HTMLElement>("[data-idea]")
                    if (first) {
                      event.preventDefault()
                      first.focus()
                    }
                  }
                }}
              />
              <span id={hintId} className="sr-only">
                Enter sends, Shift and Enter starts a new line.
              </span>
            </div>

            {/*
             * The row of chips opens and closes rather than appearing, so the
             * controls under it glide; on a send it lifts away with the text.
             */}
            <AnimatePresence initial={false}>
              {files.length > 0 ? (
                <motion.div
                  key="files"
                  className="relative z-[2]"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ height: 0, opacity: 0, y: -18, filter: "blur(6px)" }}
                  transition={{ height: POP, duration: 0.3, ease: EASE }}
                >
                  <FileChips files={files} disabled={disabled} onRemove={removeFile} />
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="relative z-[2] flex items-center justify-between gap-2 pt-1.5">
              <div className="flex min-w-0 items-center gap-1.5 @md:gap-2">
                {attachments ? (
                  <>
                    <button
                      type="button"
                      aria-label="Attach files"
                      disabled={disabled || files.length >= maxFiles}
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(CONTROL, "w-10", PILL)}
                    >
                      <Paperclip className={ICON} strokeWidth={1.75} />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      hidden
                      tabIndex={-1}
                      multiple={maxFiles > 1}
                      accept={accept}
                      onChange={(event) => {
                        addFiles(Array.from(event.target.files ?? []))
                        event.target.value = ""
                      }}
                    />
                  </>
                ) : null}

                {presets && presets.length > 0 ? (
                  <Picker
                    label={presetLabel}
                    options={presets}
                    value={preset}
                    onChange={choosePreset}
                    clearable
                    disabled={disabled}
                    still={still}
                    variant="outline"
                    align="start"
                    attend={attend}
                  />
                ) : null}

                {hasIdeas ? (
                  <button
                    type="button"
                    aria-expanded={trayOpen}
                    aria-controls={trayId}
                    disabled={disabled}
                    onClick={toggleTray}
                    className={cn(
                      CONTROL,
                      "w-10 @md:w-auto @md:px-4",
                      trayOpen
                        ? "bg-(--pp-tint) text-info shadow-(--pp-tint-rim)"
                        : PILL
                    )}
                  >
                    <Lightbulb className={ICON} strokeWidth={1.75} />
                    <span className="@max-md:sr-only">{ideasLabel}</span>
                  </button>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-1 @md:gap-1.5">
                {models && models.length > 0 ? (
                  <Picker
                    label="Model"
                    options={models}
                    value={model}
                    onChange={chooseModel}
                    disabled={disabled}
                    still={still}
                    variant="ghost"
                    align="end"
                    leading={<Spark className="size-4" />}
                    attend={attend}
                  />
                ) : null}
                <ActionButton
                  action={action}
                  disabled={disabled || (action === "stop" && !onStop)}
                  still={still}
                  launch={glint}
                  onClick={handleAction}
                />
              </div>
            </div>
          </motion.div>

          {hasIdeas ? (
            <IdeaTray
              ref={trayRef}
              id={trayId}
              groups={ideas!}
              open={trayOpen}
              label={ideasLabel}
              disabled={disabled}
              onPick={(idea, group) => {
                onIdeaSelect?.(idea, group)
                fill(idea.prompt ?? idea.label)
              }}
              onExitTop={() => fieldRef.current?.focus()}
            />
          ) : null}
        </div>

        <span aria-live="polite" className="sr-only">
          {live}
        </span>
      </form>
    </MotionConfig>
  )
}

/* -------------------------------------------------------------------------- */
/* Glass                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * A pane of the glass, drawn as a layer of its own under whatever sits on it
 * and taking its parent's corners. It is a layer rather than the parent's own
 * background because a backdrop filter blurs only what is painted before it:
 * as a sibling it blurs the page and, on the composer, the robot's body, while
 * everything set on it stays sharp. `rim` is drawn into the lit edge, `children`
 * onto the face, and `lit` brightens the edge — the composer's, while it has
 * focus.
 */
function Pane({
  tint,
  frost = FROST,
  shadow,
  lit,
  className,
  style,
  rim,
  children,
  ...props
}: Omit<React.ComponentProps<typeof motion.div>, "children"> & {
  tint: string
  frost?: string
  shadow: string
  lit?: boolean
  rim?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] transition-[box-shadow] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]",
        className
      )}
      style={{
        backgroundColor: tint,
        backdropFilter: frost,
        WebkitBackdropFilter: frost,
        boxShadow: `${BODY}, ${shadow}`,
        ...style,
      }}
      {...props}
    >
      {children}
      <span
        className="absolute inset-0 rounded-[inherit] transition-opacity duration-500"
        style={{
          backgroundImage: RING,
          ...RING_MASK,
          opacity: lit === false ? 0.7 : 1,
        }}
      />
      {rim ? (
        <span
          className="absolute inset-0 overflow-hidden rounded-[inherit]"
          style={RING_MASK}
        >
          {rim}
        </span>
      ) : null}
    </motion.div>
  )
}

/**
 * The light where the glass was pressed, blooming out from the point and
 * gone: a soft pool on the face, and a bright run on the rim when the press
 * was near enough the edge to reach it.
 */
function Bloom({ x, y, rim = false }: Point & { rim?: boolean }) {
  const size = rim ? 260 : 300
  return (
    <motion.span
      className="absolute rounded-full"
      style={{
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        backgroundImage: `radial-gradient(closest-side, ${rim ? SHEEN : PRESS}, transparent)`,
      }}
      initial={{ opacity: 1, scale: 0.2 }}
      animate={{ opacity: 0, scale: 1 }}
      transition={{
        scale: { duration: 0.8, ease: EASE },
        opacity: { duration: 0.8, ease: [0.4, 0, 0.7, 0.4] },
      }}
    />
  )
}

/**
 * While the prompt is worked on, light runs round the rim — a long bright
 * stroke and a fainter one opposite it, each riding the pane's own outline at
 * an even speed, corners and all, and turning to follow it.
 */
function Orbit() {
  return (
    <motion.span
      className="absolute inset-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {[
        { from: 0, ink: COMET, length: 220 },
        { from: 50, ink: COMET_FAINT, length: 140 },
      ].map(({ from, ink, length }) => (
        <motion.span
          key={from}
          className="absolute top-0 left-0"
          style={{
            width: length,
            height: 36,
            offsetPath: "inset(0 round 1.75rem)",
            backgroundImage: `radial-gradient(closest-side, ${ink}, transparent)`,
          }}
          initial={{ offsetDistance: `${from}%` }}
          animate={{ offsetDistance: `${from + 100}%` }}
          transition={{ duration: 3.4, ease: "linear", repeat: Infinity }}
        />
      ))}
    </motion.span>
  )
}

/**
 * Light from the pointer, caught where the glass is nearest it: a soft pool
 * on the face and a hard bright run along the rim. Drawn into the rim slot of
 * the composer's pane, so the run is masked to the edge.
 */
function PointerLight({
  x,
  y,
  on,
}: {
  x: MotionValue<number>
  y: MotionValue<number>
  on: MotionValue<number>
}) {
  const at = useMotionTemplate`${x}px ${y}px`
  const run = useMotionTemplate`radial-gradient(16rem circle at ${at}, ${SHEEN}, transparent 62%)`
  return (
    <motion.span
      className="absolute inset-0"
      style={{ backgroundImage: run, opacity: on }}
    />
  )
}

/**
 * A glint of light that runs across the glass once, when a prompt is sent. Two
 * of it are drawn: a soft band on the face, and a bright one in the rim, which
 * is the one that shows on milk glass.
 */
function Glint({ soft = false }: { soft?: boolean }) {
  return (
    <motion.span
      className="absolute inset-y-0 left-0 w-[34%]"
      style={{
        backgroundImage: soft
          ? "linear-gradient(100deg, transparent 15%, rgb(255 255 255 / 0.09) 50%, transparent 85%)"
          : `linear-gradient(100deg, transparent 10%, ${SHEEN} 50%, transparent 90%)`,
      }}
      initial={{ x: "-110%" }}
      animate={{ x: "310%" }}
      transition={{ duration: 0.95, ease: [0.45, 0, 0.2, 1] }}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* Placeholder                                                                */
/* -------------------------------------------------------------------------- */

/**
 * The placeholder, set over the field rather than in it so that a list of them
 * can turn over — each line rolls up and out of focus as the next one rises
 * into it. The field keeps the first line as its real placeholder, hidden, so
 * assistive technology still reads one.
 */
function Placeholder({
  lines,
  hidden,
  paused,
  still,
}: {
  lines: readonly string[]
  hidden: boolean
  paused: boolean
  still: boolean
}) {
  const [index, setIndex] = React.useState(0)
  const count = lines.length

  React.useEffect(() => {
    if (count < 2 || paused || still) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), 3200)
    return () => window.clearInterval(id)
  }, [count, paused, still])

  const text = lines[index % Math.max(count, 1)] ?? ""

  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 flex overflow-hidden text-muted-foreground",
        TEXT,
        /* It goes at once, but comes back only once a sent prompt has lifted clear. */
        hidden ? "opacity-0" : "transition-opacity delay-200 duration-300"
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={index}
          className="block min-w-0 truncate"
          initial={{ y: "70%", opacity: 0, filter: "blur(4px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-70%", opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* Files                                                                      */
/* -------------------------------------------------------------------------- */

function FileChips({
  files,
  disabled,
  onRemove,
}: {
  files: File[]
  disabled: boolean
  onRemove: (file: File) => void
}) {
  return (
    <ul
      aria-label="Attachments"
      className="relative z-[2] flex flex-wrap gap-2 px-1.5 pt-1 pb-1.5"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {files.map((file) => (
          <motion.li
            key={fileKey(file)}
            layout
            initial={{ opacity: 0, scale: 0.72, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{
              opacity: 0,
              scale: 0.8,
              filter: "blur(4px)",
              transition: { duration: 0.16, ease: EASE },
            }}
            transition={{
              ...MENU,
              opacity: { duration: 0.2 },
              filter: { duration: 0.24 },
            }}
            className="group/file relative"
          >
            <FileChip file={file} disabled={disabled} onRemove={onRemove} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}

function FileChip({
  file,
  disabled,
  onRemove,
}: {
  file: File
  disabled: boolean
  onRemove: (file: File) => void
}) {
  const url = usePreviewUrl(file)

  return (
    <>
      <div className="flex h-12 max-w-[15rem] items-center gap-2.5 rounded-[1.1rem] bg-(--pp-pill) pr-3.5 pl-1.5 shadow-(--pp-pill-rim)">
        {url ? (
          // A blob URL of the reader's own file: there is nothing for an image optimiser to do.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt=""
            className="size-9 shrink-0 rounded-[0.7rem] object-cover"
          />
        ) : (
          <span className="grid size-9 shrink-0 place-items-center rounded-[0.7rem] bg-(--pp-pill-hover) text-muted-foreground">
            <FileText className="size-4" strokeWidth={1.75} />
          </span>
        )}
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[0.8125rem] leading-tight font-medium tracking-[-0.006em]">
            {file.name}
          </span>
          <span className="text-xs leading-tight text-muted-foreground">
            {extension(file)} · {formatBytes(file.size)}
          </span>
        </span>
      </div>
      <button
        type="button"
        aria-label={`Remove ${file.name}`}
        disabled={disabled}
        onClick={() => onRemove(file)}
        className={cn(
          "absolute -top-1.5 -right-1.5 grid size-5 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground shadow-sm",
          "opacity-0 transition-[opacity,scale] duration-150 group-hover/file:opacity-100 focus-visible:opacity-100 active:scale-90 [@media(pointer:coarse)]:opacity-100",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        )}
      >
        <X className="size-3" strokeWidth={2.6} />
      </button>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* Picker                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * A button that opens a listbox: the style and the model.
 *
 * Built here rather than borrowed, so the component brings no menu library
 * with it. It is the listbox pattern — the trigger says it has one and whether
 * it is open, focus moves into the list, the active option is named through
 * `aria-activedescendant` — with arrows, Home and End, typeahead, Enter or
 * Space to choose, and Escape to close and hand focus back. It opens upward
 * when there is no room below.
 *
 * A new choice rolls into the trigger the way the placeholder turns over,
 * and the pill flows to its new width on the same spring as a press, rather
 * than jumping to it.
 */
function Picker({
  label,
  options,
  value,
  onChange,
  clearable = false,
  disabled,
  still,
  variant,
  align,
  leading,
  attend,
}: {
  label: string
  options: readonly PromptPerchOption[]
  value: string | null
  onChange: (value: string | null) => void
  clearable?: boolean
  disabled: boolean
  still: boolean
  variant: "outline" | "ghost"
  align: "start" | "end"
  leading?: React.ReactNode
  attend: (target: Element | null | undefined) => void
}) {
  const id = React.useId()
  const listId = `${id}-list`
  const optionId = (index: number) => `${id}-option-${index}`
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(0)
  const [above, setAbove] = React.useState(false)
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const typed = React.useRef({ text: "", at: 0 })

  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = options[selectedIndex]

  const show = (index: number) => {
    const trigger = triggerRef.current
    if (trigger) {
      const box = trigger.getBoundingClientRect()
      const height =
        12 + options.reduce((sum, option) => sum + (option.description ? 54 : 40), 0)
      const below = window.innerHeight - box.bottom
      setAbove(below < height + 16 && box.top > below)
    }
    setActive(Math.max(0, index))
    setOpen(true)
  }

  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) triggerRef.current?.focus()
  }

  const choose = (index: number) => {
    const option = options[index]
    if (!option) return
    onChange(clearable && option.value === value ? null : option.value)
    close(true)
  }

  React.useEffect(() => {
    if (!open) return
    listRef.current?.focus({ preventScroll: true })
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

  const activeId = optionId(active)
  React.useEffect(() => {
    if (!open) return
    const element = document.getElementById(activeId)
    element?.scrollIntoView({ block: "nearest" })
    attend(element)
  }, [open, activeId, attend])

  const onListKey = (event: React.KeyboardEvent) => {
    const count = options.length
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault()
        setActive((index) => (index + 1) % count)
        return
      case "ArrowUp":
        event.preventDefault()
        setActive((index) => (index - 1 + count) % count)
        return
      case "Home":
        event.preventDefault()
        setActive(0)
        return
      case "End":
        event.preventDefault()
        setActive(count - 1)
        return
      case "Enter":
      case " ":
        event.preventDefault()
        choose(active)
        return
      case "Escape":
        event.preventDefault()
        event.stopPropagation()
        close(true)
        return
      case "Tab":
        setOpen(false)
        return
    }
    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const now = event.timeStamp
      const text = (now - typed.current.at < 600 ? typed.current.text : "") + event.key
      typed.current = { text: text.toLowerCase(), at: now }
      const match = options.findIndex((option) =>
        option.label.toLowerCase().startsWith(typed.current.text)
      )
      if (match >= 0) setActive(match)
    }
  }

  const shown = selected?.label ?? label
  const icon = selected?.icon ?? leading

  /*
   * The trigger's width is kept, by an observer, as it was last laid out; when
   * the choice changes the new width is measured and the pill is played to it
   * from the old one.
   */
  const width = React.useRef(0)
  const flow = React.useRef<Animation | null>(null)
  React.useEffect(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    const observer = new ResizeObserver(() => {
      width.current = trigger.offsetWidth
    })
    observer.observe(trigger)
    return () => observer.disconnect()
  }, [])
  React.useLayoutEffect(() => {
    const trigger = triggerRef.current
    const from = width.current
    if (!trigger || !from || still) return
    flow.current?.cancel()
    const to = trigger.offsetWidth
    if (Math.abs(to - from) < 1) return
    flow.current = trigger.animate([{ width: `${from}px` }, { width: `${to}px` }], {
      duration: 520,
      easing: SPRING_EASE,
    })
  }, [shown, still])

  return (
    <div ref={wrapRef} className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={selected ? `${label}: ${selected.label}` : label}
        onClick={() => (open ? close(false) : show(selectedIndex))}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault()
            show(event.key === "ArrowUp" ? options.length - 1 : selectedIndex)
          }
        }}
        className={cn(
          CONTROL,
          "relative max-w-full min-w-0 overflow-hidden",
          variant === "outline"
            ? cn(PILL, "px-3.5 @md:px-4")
            : "px-2.5 text-foreground hover:bg-(--pp-pill-hover) @md:px-3",
          open && "bg-(--pp-pill-hover)"
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {icon ? (
            <motion.span
              key={selected?.icon ? selected.value : "leading"}
              className="grid shrink-0 place-items-center [&_svg]:size-4"
              initial={{ opacity: 0, scale: 0.4, rotate: -30, filter: "blur(3px)" }}
              animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.4, rotate: 30, filter: "blur(3px)" }}
              transition={{
                ...MENU,
                opacity: { duration: 0.18 },
                filter: { duration: 0.2 },
              }}
            >
              {icon}
            </motion.span>
          ) : null}
        </AnimatePresence>
        <span
          className={cn(
            "relative flex min-w-0 overflow-hidden",
            variant === "ghost" ? "@max-xl:hidden" : "max-w-[6.5rem] @md:max-w-[10rem]"
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={shown}
              className="block min-w-0 truncate"
              initial={{ y: "85%", opacity: 0, filter: "blur(3px)" }}
              animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
              exit={{ y: "-85%", opacity: 0, filter: "blur(3px)" }}
              transition={{ duration: 0.42, ease: EASE }}
            >
              {shown}
            </motion.span>
          </AnimatePresence>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-muted-foreground [transition:rotate_520ms_var(--pp-spring)]",
            open && "rotate-180"
          )}
          strokeWidth={2}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            aria-activedescendant={activeId}
            initial="closed"
            animate="open"
            exit="closed"
            variants={{
              open: {
                scale: 1,
                y: 0,
                transition: { ...MENU, staggerChildren: 0.028, delayChildren: 0.04 },
              },
              closed: {
                scale: 0.62,
                y: above ? 10 : -10,
                transition: { duration: 0.18, ease: EASE },
              },
            }}
            style={{
              transformOrigin: `${align === "end" ? "right" : "left"} ${above ? "bottom" : "top"}`,
            }}
            onKeyDown={onListKey}
            onBlur={(event) => {
              if (!wrapRef.current?.contains(event.relatedTarget as Node | null))
                setOpen(false)
            }}
            className={cn(
              "absolute z-50 w-max max-w-[18rem] min-w-[14rem] rounded-[1.375rem] text-popover-foreground outline-none",
              above ? "bottom-full mb-2" : "top-full mt-2",
              align === "end" ? "right-0" : "left-0"
            )}
          >
            {/*
             * The pane fades on its own rather than with the menu, so the
             * frost behind it is there from the first frame: a parent with an
             * opacity under one would cut the pane off from the page it blurs.
             */}
            <Pane
              tint={glass(66)}
              frost="blur(26px) saturate(1.9)"
              shadow={LIFTED}
              variants={{
                open: { opacity: 1, transition: { duration: 0.16 } },
                closed: { opacity: 0, transition: { duration: 0.14, delay: 0.04 } },
              }}
            />
            <motion.div
              layoutScroll
              className="relative max-h-80 overflow-y-auto rounded-[inherit] p-1.5"
            >
              {options.map((option, index) => {
                const isSelected = option.value === value
                return (
                  <motion.div
                    key={option.value}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    variants={{
                      open: { opacity: 1, y: 0, filter: "blur(0px)" },
                      closed: { opacity: 0, y: above ? 4 : -4, filter: "blur(3px)" },
                    }}
                    transition={{ duration: 0.26, ease: EASE }}
                    onPointerMove={() => setActive(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(index)}
                    className="relative flex cursor-pointer items-center gap-3 rounded-[0.95rem] px-2.5 py-2 select-none"
                  >
                    {index === active ? (
                      <motion.span
                        layoutId={`${id}-active`}
                        className="absolute inset-0 rounded-[inherit]"
                        style={WELL}
                        transition={SNAP}
                      />
                    ) : null}
                    {option.icon ? (
                      <span className="relative grid size-8 shrink-0 place-items-center rounded-[0.6rem] bg-(--pp-pill-hover) text-foreground [&_svg]:size-4">
                        {option.icon}
                      </span>
                    ) : null}
                    <span className="relative flex min-w-0 flex-1 flex-col">
                      <span className="text-[0.9375rem] leading-snug font-medium tracking-[-0.012em]">
                        {option.label}
                      </span>
                      {option.description ? (
                        <span className="text-[0.8125rem] leading-snug text-muted-foreground">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    <Check
                      aria-hidden="true"
                      className={cn(
                        "relative size-4 shrink-0 [transition:opacity_160ms_ease,scale_520ms_var(--pp-spring)]",
                        isSelected ? "scale-100 opacity-100" : "scale-50 opacity-0"
                      )}
                      strokeWidth={2.2}
                    />
                  </motion.div>
                )
              })}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* The action button                                                          */
/* -------------------------------------------------------------------------- */

const ACTION_LABEL: Record<Action, string> = {
  stop: "Stop",
  listening: "Stop voice input",
  send: "Send",
  voice: "Start voice input",
  idle: "Send",
}

/**
 * The one dark shape on the composer. It is voice while there is nothing to
 * send, send once there is, and stop while the prompt is worked on — one
 * place to look, whatever the next move is. The glyphs cross through a blur
 * rather than sliding, so the change reads as the same button changing its
 * mind, and the capsule under them swells and settles as they do, a drop of
 * tinted glass taking the new shape. It is lit like the rest of the glass: a
 * bright lip along the top, a sheen fading down its face. When a prompt goes,
 * its arrow goes with it — up and out through the top of the capsule.
 */
function ActionButton({
  action,
  disabled,
  still,
  launch,
  onClick,
}: {
  action: Action
  disabled: boolean
  still: boolean
  /** Counts the prompts sent. */
  launch: number
  onClick: () => void
}) {
  const glyph =
    action === "stop"
      ? "stop"
      : action === "voice" || action === "listening"
        ? "voice"
        : "send"

  /* The capsule swells on a change of job or a send, not on the first paint. */
  const [shown, setShown] = React.useState(glyph)
  const [launched, setLaunched] = React.useState(launch)
  const [swell, setSwell] = React.useState(0)
  if (shown !== glyph || launched !== launch) {
    setShown(glyph)
    setLaunched(launch)
    setSwell((count) => count + 1)
  }

  /*
   * Each arrow belongs to one send, so sending replaces it. The arrow leaving
   * knows which send it belonged to; told by the presence that a later one has
   * happened, it flies out rather than fading.
   */
  const key = glyph === "send" ? `send-${launch}` : glyph
  const mine = launch

  return (
    <button
      type={action === "send" ? "submit" : "button"}
      aria-label={ACTION_LABEL[action]}
      disabled={disabled || action === "idle"}
      onClick={action === "send" ? undefined : onClick}
      className={cn(
        CONTROL,
        "group/action relative w-14 text-primary-foreground disabled:opacity-30"
      )}
    >
      <motion.span
        key={swell}
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-primary transition-[background-color] duration-200 group-hover/action:bg-primary-hover"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgb(255 255 255 / 0.2), rgb(255 255 255 / 0.04) 52%, rgb(0 0 0 / 0.06))",
          boxShadow:
            "inset 0 1px 0 rgb(255 255 255 / 0.28), inset 0 -1px 1px rgb(0 0 0 / 0.16), 0 1px 2px rgb(0 0 0 / 0.14), 0 6px 14px -6px rgb(0 0 0 / 0.36)",
        }}
        initial={swell > 0 && !still ? { scaleX: 0.86, scaleY: 0.8 } : false}
        animate={{ scaleX: 1, scaleY: 1 }}
        transition={{ type: "spring", visualDuration: 0.42, bounce: 0.5 }}
      />
      <span className="absolute inset-0 grid place-items-center overflow-hidden rounded-full">
        <AnimatePresence initial={false} mode="popLayout" custom={launch}>
          <motion.span
            key={key}
            className="relative grid place-items-center"
            initial="enter"
            animate="shown"
            exit="leave"
            variants={{
              enter: { opacity: 0, scale: 0.55, y: 0, filter: "blur(4px)" },
              shown: {
                opacity: 1,
                scale: 1,
                y: 0,
                filter: "blur(0px)",
                transition: { duration: 0.22, ease: EASE },
              },
              leave: (latest: number) =>
                latest !== mine && glyph === "send" && !still
                  ? {
                      opacity: [1, 1, 0],
                      y: [0, 3, -30],
                      scale: [1, 0.92, 0.86],
                      filter: ["blur(0px)", "blur(0px)", "blur(2px)"],
                      transition: {
                        duration: 0.42,
                        times: [0, 0.22, 1],
                        ease: ["easeOut", [0.55, 0, 0.9, 0.4]],
                      },
                    }
                  : {
                      opacity: 0,
                      scale: 0.55,
                      filter: "blur(4px)",
                      transition: { duration: 0.22, ease: EASE },
                    },
            }}
          >
            {glyph === "stop" ? (
              <span className="size-3 rounded-[3px] bg-current" />
            ) : glyph === "voice" ? (
              <VoiceBars live={action === "listening"} still={still} />
            ) : (
              <ArrowUp className="size-[1.1875rem]" strokeWidth={2.25} />
            )}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  )
}

const BARS = [0.36, 0.68, 1, 0.6, 0.32]

function VoiceBars({ live, still }: { live: boolean; still: boolean }) {
  const moving = live && !still
  return (
    <span className="flex h-4 items-center gap-[2.5px]">
      {BARS.map((height, index) => (
        <motion.span
          key={index}
          className="w-[2.5px] rounded-full bg-current"
          style={{ height: `${height * 100}%` }}
          animate={
            moving
              ? { scaleY: [1, 0.35 + (index % 2) * 0.25, 1.2, 0.55, 1] }
              : { scaleY: 1 }
          }
          transition={
            moving
              ? {
                  duration: 0.85 + index * 0.12,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: index * 0.06,
                }
              : SNAP
          }
        />
      ))}
    </span>
  )
}

/** A four-pointed spark, filled — the mark a model picker is usually led by. */
function Spark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10Z" />
    </svg>
  )
}

/* -------------------------------------------------------------------------- */
/* Ideas                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * The tray of ready-made prompts, under the composer.
 *
 * Its height follows its contents — measured, and sprung to — so switching to
 * a tab with more ideas grows the tray rather than jumping it, and closing it
 * folds it away; once closed it is inert, so nothing inside it can be tabbed
 * to. Tabs are a real tablist with arrow keys; the ideas are buttons, walked
 * with the arrows too, and the highlight under the pointer or the keyboard
 * slides from row to row.
 */
function IdeaTray({
  ref,
  id,
  groups,
  open,
  label,
  disabled,
  onPick,
  onExitTop,
}: {
  ref: React.Ref<HTMLDivElement>
  id: string
  groups: readonly PromptPerchIdeaGroup[]
  open: boolean
  label: string
  disabled: boolean
  onPick: (idea: PromptPerchIdea, group: PromptPerchIdeaGroup) => void
  onExitTop: () => void
}) {
  const uid = React.useId()
  const [tab, setTab] = React.useState(groups[0]?.value ?? "")
  const [lit, setLit] = React.useState<number | null>(null)
  const [height, setHeight] = React.useState<number | null>(null)
  /** Which way the last change of tab went, so the ideas slide in from that side. */
  const [direction, setDirection] = React.useState(0)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    setDirection(0)
  }
  const innerRef = React.useRef<HTMLDivElement>(null)
  const tabsRef = React.useRef<HTMLDivElement>(null)

  const groupIndex = Math.max(
    0,
    groups.findIndex((group) => group.value === tab)
  )
  const group = groups[groupIndex]!
  const tabbed = groups.length > 1

  React.useEffect(() => {
    const inner = innerRef.current
    if (!inner) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setHeight(entry.borderBoxSize?.[0]?.blockSize ?? inner.offsetHeight)
    })
    observer.observe(inner)
    return () => observer.disconnect()
  }, [])

  const select = (index: number, focus: boolean) => {
    const next = groups[index]
    if (!next) return
    if (index !== groupIndex) setDirection(index > groupIndex ? 1 : -1)
    setTab(next.value)
    setLit(null)
    if (focus)
      tabsRef.current?.querySelectorAll<HTMLElement>("[role=tab]")[index]?.focus()
  }

  const onTabKey = (event: React.KeyboardEvent) => {
    const count = groups.length
    const to =
      event.key === "ArrowRight"
        ? (groupIndex + 1) % count
        : event.key === "ArrowLeft"
          ? (groupIndex - 1 + count) % count
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? count - 1
              : null
    if (to === null) return
    event.preventDefault()
    select(to, true)
  }

  const onRowKey = (event: React.KeyboardEvent<HTMLUListElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    const rows = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>("[data-idea]")
    )
    const index = rows.indexOf(document.activeElement as HTMLElement)
    if (index < 0) return
    event.preventDefault()
    if (event.key === "ArrowUp" && index === 0) {
      onExitTop()
      return
    }
    rows[
      Math.min(
        rows.length - 1,
        Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1))
      )
    ]?.focus()
  }

  const tabId = (index: number) => `${uid}-tab-${index}`

  return (
    /*
     * The clip is deeper than the tray by a little, and pulls the page back up
     * by as much, so the pane's shadow is not cut off at its foot. It is not
     * wider: the shadow barely reaches sideways, and a clip that stood out past
     * the component would scroll a page it sits flush in.
     */
    <motion.div
      id={id}
      inert={!open}
      initial={false}
      animate={{
        height: open ? (height ?? "auto") : 0,
        marginBottom: open ? "-1.25rem" : "0rem",
      }}
      transition={{ height: POP, marginBottom: POP }}
      className="overflow-hidden"
    >
      <div ref={innerRef} className="pt-3 pb-5">
        <LayoutGroup id={uid}>
          {/*
           * The pane slides down out from under the composer and fades up,
           * rather than being uncovered by the clip.
           */}
          <motion.div
            ref={ref}
            className="relative rounded-[1.75rem] p-2.5"
            initial={false}
            animate={
              open
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: -14, scale: 0.97 }
            }
            transition={{ ...POP, opacity: { duration: open ? 0.26 : 0.14 } }}
            style={{ transformOrigin: "50% 0%" }}
            onPointerLeave={() => setLit(null)}
          >
            <Pane tint={glass(46)} shadow={RESTING} />
            {tabbed ? (
              <div
                ref={tabsRef}
                role="tablist"
                aria-label={label}
                onKeyDown={onTabKey}
                className="relative -m-1 flex [scrollbar-width:none] gap-1.5 overflow-x-auto p-1 @md:gap-2 [&::-webkit-scrollbar]:hidden"
              >
                {groups.map((item, index) => {
                  const selected = index === groupIndex
                  return (
                    <button
                      key={item.value}
                      id={tabId(index)}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`${uid}-panel`}
                      tabIndex={selected ? 0 : -1}
                      disabled={disabled}
                      onClick={() => select(index, false)}
                      className={cn(
                        CONTROL,
                        "relative px-3.5 focus-visible:-outline-offset-2 @md:px-4",
                        selected
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {selected ? (
                        <motion.span
                          layoutId="tab"
                          className="absolute inset-0 rounded-full"
                          style={RAISED}
                          transition={LIQUID}
                        />
                      ) : (
                        <span
                          className="absolute inset-0 rounded-full"
                          style={{ boxShadow: `inset 0 0 0 1px ${HAIRLINE}` }}
                        />
                      )}
                      <span className="relative flex items-center gap-2 [&_svg]:size-[1.0625rem] [&_svg]:shrink-0">
                        {item.icon}
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : null}

            <div
              id={`${uid}-panel`}
              role={tabbed ? "tabpanel" : undefined}
              aria-labelledby={tabbed ? tabId(groupIndex) : undefined}
              aria-label={tabbed ? undefined : label}
              className={cn("relative", tabbed && "mt-2")}
            >
              {/*
               * Opening the tray, the ideas rise into place one after another;
               * changing tab, the old list slides off and the new one comes in
               * from the side of the tab that was chosen.
               */}
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <motion.ul
                  key={group.value}
                  custom={direction}
                  initial="hidden"
                  animate={open ? "shown" : "hidden"}
                  exit="gone"
                  variants={{
                    hidden: {
                      transition: { staggerChildren: 0.02, staggerDirection: -1 },
                    },
                    shown: {
                      transition: {
                        staggerChildren: direction ? 0.03 : 0.045,
                        delayChildren: 0.05,
                      },
                    },
                    gone: (way: number) => ({
                      opacity: 0,
                      x: way * -28,
                      filter: "blur(4px)",
                      transition: { duration: 0.2, ease: EASE },
                    }),
                  }}
                  onKeyDown={onRowKey}
                  className="flex flex-col"
                >
                  {group.ideas.map((idea, index) => {
                    const on = lit === index
                    return (
                      <motion.li
                        key={`${idea.label}-${index}`}
                        custom={direction}
                        variants={{
                          hidden: (way: number) => ({
                            opacity: 0,
                            x: way * 32,
                            y: way ? 0 : 8,
                            filter: "blur(4px)",
                          }),
                          shown: { opacity: 1, x: 0, y: 0, filter: "blur(0px)" },
                        }}
                        transition={{ duration: 0.4, ease: EASE }}
                      >
                        <button
                          type="button"
                          data-idea=""
                          disabled={disabled}
                          onClick={() => onPick(idea, group)}
                          onPointerEnter={() => setLit(index)}
                          onFocus={() => setLit(index)}
                          onBlur={() =>
                            setLit((current) => (current === index ? null : current))
                          }
                          className="relative flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left outline-none select-none [transition:scale_520ms_var(--pp-spring)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:scale-[0.985] disabled:pointer-events-none motion-reduce:active:scale-100"
                        >
                          {on ? (
                            <motion.span
                              layoutId="lit"
                              className="absolute inset-0 rounded-2xl"
                              style={WELL}
                              transition={SNAP}
                            />
                          ) : null}
                          <span className="relative grid shrink-0 place-items-center text-muted-foreground [&_svg]:size-[1.125rem]">
                            {idea.icon ?? group.icon ?? (
                              <Lightbulb strokeWidth={1.75} />
                            )}
                          </span>
                          <span
                            className={cn(
                              "relative min-w-0 flex-1 text-[0.9375rem] leading-snug tracking-[-0.012em] transition-colors duration-200",
                              on ? "text-foreground" : "text-foreground/75"
                            )}
                          >
                            {idea.label}
                          </span>
                          <ArrowRight
                            aria-hidden="true"
                            strokeWidth={1.9}
                            className={cn(
                              "relative size-4 shrink-0 [transition:opacity_200ms_ease,translate_520ms_var(--pp-spring)]",
                              on
                                ? "translate-x-0 opacity-100"
                                : "-translate-x-1 opacity-0"
                            )}
                          />
                        </button>
                      </motion.li>
                    )
                  })}
                </motion.ul>
              </AnimatePresence>
            </div>
          </motion.div>
        </LayoutGroup>
      </div>
    </motion.div>
  )
}

/* -------------------------------------------------------------------------- */
/* The companion                                                              */
/* -------------------------------------------------------------------------- */

const shell = (shadow?: string): React.CSSProperties => ({
  backgroundColor: SHELL,
  backgroundImage: LIT,
  boxShadow: shadow ? `${RIM}, ${shadow}` : RIM,
})

/** How far the block carries on below the composer's edge, behind the glass. */
const BELOW = 4.4
/** How far below the edge the block can still be made out through the frost. */
const DEPTH = 2.6
/** Where a grip bends over the edge, as a share of its height. */
const BEND = ((GRIP_H - GRIP) / GRIP_H) * 100
/** The block below the edge, fading into the frost. */
const SINK = `linear-gradient(to bottom, black ${EDGE + 2}em, rgb(0 0 0 / 0.45) ${EDGE + 2}em, transparent ${EDGE + 2 + DEPTH}em)`

/** How brightly the display lights the glass under it, in each mood. */
const GLOW: Record<Mood, number> = {
  idle: 0.3,
  attentive: 0.42,
  listening: 1,
  thinking: 0.6,
  happy: 1,
  content: 0.55,
  startled: 0.8,
  upset: 1,
  drowsy: 0.12,
}

/**
 * The robot.
 *
 * One rounded block with a display set into it, and two grips. It stands
 * behind the composer and looks over it, the way a figure looks over a wall
 * of glass: above the edge it is in the clear, and below it the block carries
 * on behind the pane, seen through the frost and fading the deeper it goes. On
 * its first appearance the grips come over the edge and take hold, and the
 * block rises up through the frost and out over the edge. When it looks at
 * something it leans that way from the edge, a few degrees, rather than
 * turning a head it does not have; its eyes travel further than the block
 * does, which is what gives the face depth.
 *
 * It moves like a thing with weight. It breathes while it waits, a lift of
 * the block too small to name; it crouches before it hops, stretches on the
 * way up and squashes on landing; and the display, being a light, lights the
 * glass under it in whatever colour its eyes are, flickering with a voice.
 * Asleep, its eyes and that light breathe together, slowly, like a sleeping
 * laptop's; woken, it starts and blinks twice. It nods at a choice, and a
 * pointer left resting on its face is a hand on its head: it closes its eyes
 * and leans from side to side into it.
 *
 * The display is a `.dark` theme island, so the hues on it read the dark
 * theme's values on any page — lit colours on black glass. Its eyes are drawn
 * as smooth shapes and seen only through a grid of dots, so they move the way
 * an LED matrix moves: a blink is rows going dark, listening is columns
 * rising and falling, a glance is dots handing the light across.
 */
const Perch = React.memo(function Perch({
  mood,
  still,
  peek,
  gx,
  gy,
  nod,
  head,
}: {
  mood: Mood
  still: boolean
  peek: boolean
  gx: MotionValue<number>
  gy: MotionValue<number>
  nod: MotionValue<number>
  head: React.RefObject<HTMLDivElement | null>
}) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.3 })

  const sx = useSpring(gx, GAZE_SPRING)
  const sy = useSpring(gy, GAZE_SPRING)
  const shake = useMotionValue(0)
  const blink = useMotionValue(1)
  const hop = useMotionValue(0)
  const droop = useMotionValue(0)
  /** Positive squashes the block onto the edge, negative stretches it up. */
  const squash = useMotionValue(0)
  const breath = useMotionValue(0)
  /** The sleep light: how much of the display's light is let through, 0 to 1. */
  const lamp = useMotionValue(1)
  const hidden = peek && !still
  const rise = useMotionValue(hidden ? EDGE + DEPTH : 0)
  const reach = useMotionValue(hidden ? 0 : 1)

  /*
   * The eyes step across the display a whole dot at a time, as a matrix does,
   * and sit half a dot off centre so that at rest each one covers exactly
   * four columns and six rows. The block they are drawn on moves smoothly; the
   * picture on it does not.
   */
  const eyeX = useTransform(sx, (v) => `${Math.round((v * 1.2) / PITCH) * PITCH}em`)
  const eyeY = useTransform(
    sy,
    (v) => `${Math.round((v * 0.62) / PITCH) * PITCH - PITCH / 2}em`
  )
  const bodyX = useTransform(
    [sx, shake],
    (v: number[]) => `${(v[0] ?? 0) * 0.2 + (v[1] ?? 0)}em`
  )
  const bodyY = useTransform(
    [rise, hop, sy, nod, droop, breath],
    (v: number[]) =>
      `${(v[0] ?? 0) + (v[1] ?? 0) + (v[2] ?? 0) * 0.1 + (v[3] ?? 0) + (v[4] ?? 0) * 0.28 - (v[5] ?? 0) * 0.07}em`
  )
  const lean = useTransform(
    [sx, shake, droop],
    (v: number[]) => (v[0] ?? 0) * 3.5 + (v[1] ?? 0) * 12 - (v[2] ?? 0) * 3
  )
  /* Squash and stretch keep the block's volume: what it loses in height it gains in width. */
  const scaleX = useTransform(
    [squash, breath],
    (v: number[]) => 1 + (v[0] ?? 0) * 0.7 - (v[1] ?? 0) * 0.006
  )
  const scaleY = useTransform(
    [squash, breath],
    (v: number[]) => 1 - (v[0] ?? 0) + (v[1] ?? 0) * 0.012
  )
  /* The grips arrive with a little drop onto the edge, and press into it as the block lands. */
  const gripY = useTransform(reach, (k) => `${(1 - k) * -0.8}em`)
  const gripScale = useTransform(
    [reach, squash],
    (v: number[]) => (v[0] ?? 0) * (1 - Math.max(0, v[1] ?? 0) * 1.2)
  )
  /* The light on the glass follows the eyes across the display, and sleeps with them. */
  const glowX = useTransform(sx, (v) => `${v * 1.4}em`)
  const glowOn = useTransform([reach, lamp], (v: number[]) => (v[0] ?? 0) * (v[1] ?? 1))

  /*
   * The climb. The grips come over the edge first and take hold, then the
   * block rises from deep behind the glass — a pale shape coming up through
   * the frost — and out over the edge on a spring with a little overshoot,
   * stretching as it goes and settling as it stops, and the display comes on
   * once it is up.
   */
  React.useEffect(() => {
    if (still) {
      rise.set(0)
      reach.set(1)
      blink.set(1)
      return
    }
    if (!peek || !inView) return
    blink.set(0.1)
    const grab = animate(reach, 1, {
      type: "spring",
      visualDuration: 0.34,
      bounce: 0.3,
      delay: 0.1,
    })
    const climb = animate(rise, 0, {
      type: "spring",
      visualDuration: 0.85,
      bounce: 0.2,
      delay: 0.26,
    })
    const stretch = animate(squash, [0, -0.05, 0.05, 0], {
      duration: 1,
      times: [0, 0.45, 0.72, 1],
      ease: "easeInOut",
      delay: 0.26,
    })
    const wake = animate(blink, 1, { duration: 0.24, delay: 1.05, ease: "easeOut" })
    return () => {
      grab.stop()
      climb.stop()
      stretch.stop()
      wake.stop()
    }
  }, [still, peek, inView, rise, reach, blink, squash])

  /* Nodding off: the block sinks a little and tips to one side. */
  React.useEffect(() => {
    const sleepy = mood === "drowsy" ? 1 : 0
    if (still) {
      droop.set(sleepy)
      return
    }
    const sink = animate(
      droop,
      sleepy,
      sleepy ? { duration: 1.6, ease: "easeInOut" } : SNAP
    )
    return () => sink.stop()
  }, [still, mood, droop])

  /*
   * Breathing, while it waits: the block lifts and settles, slowly. Asleep it
   * breathes slower still, and the display's light breathes with it — dimming
   * on each breath in and coming back on each breath out — once it has nodded
   * all the way off.
   */
  React.useEffect(() => {
    if (still) {
      breath.set(0)
      lamp.set(1)
      return
    }
    const asleep = mood === "drowsy"
    const waiting = mood === "idle" || mood === "attentive" || asleep
    const breathe = waiting
      ? animate(breath, [0, 1, 0], {
          duration: asleep ? SLEEP_BREATH : 4.2,
          ease: "easeInOut",
          repeat: Infinity,
          delay: asleep ? 1.6 : 0,
        })
      : animate(breath, 0, { duration: 0.5, ease: "easeOut" })
    const glow = asleep
      ? animate(lamp, [1, 0.22, 1], {
          duration: SLEEP_BREATH,
          ease: "easeInOut",
          repeat: Infinity,
          delay: 1.6,
        })
      : animate(lamp, 1, { duration: 0.3, ease: "easeOut" })
    return () => {
      breathe.stop()
      glow.stop()
    }
  }, [still, mood, breath, lamp])

  /*
   * Waking. Coming out of sleep into anything but a start or a hop of its own,
   * it jolts up off the edge and blinks twice, the way someone does who was
   * not quite asleep.
   */
  const lastMood = React.useRef(mood)
  React.useEffect(() => {
    const was = lastMood.current
    lastMood.current = mood
    if (still || was !== "drowsy" || mood === "drowsy") return
    /*
     * Left to run out rather than stopped by the next change of mood: cut
     * short, a blink would leave the eyes shut. Whatever comes next and moves
     * the same values takes them over.
     */
    animate(blink, [1, 0.1, 1, 0.1, 1], {
      duration: 0.5,
      times: [0, 0.2, 0.45, 0.65, 1],
      ease: "easeInOut",
    })
    if (mood === "happy" || mood === "startled" || mood === "upset") return
    animate(hop, [0, -0.34, 0], {
      duration: 0.46,
      times: [0, 0.35, 1],
      ease: ["easeOut", "easeIn"],
    })
    animate(squash, [0, -0.05, 0.04, 0], {
      duration: 0.5,
      times: [0, 0.35, 0.8, 1],
      ease: "easeInOut",
    })
  }, [still, mood, blink, hop, squash])

  /* Blinks, now and then — sometimes twice. */
  React.useEffect(() => {
    if (still || (mood !== "idle" && mood !== "attentive")) return
    let id = 0
    const next = () => {
      id = window.setTimeout(
        () => {
          const twice = Math.random() < 0.18
          animate(blink, twice ? [1, 0.1, 1, 0.1, 1] : [1, 0.1, 1], {
            duration: twice ? 0.42 : 0.18,
            ease: "easeInOut",
          })
          next()
        },
        2400 + Math.random() * 3600
      )
    }
    next()
    return () => window.clearTimeout(id)
  }, [still, mood, blink])

  /*
   * A hop for a prompt sent and for work done: a crouch, a stretch on the way
   * up, a squash on landing and a small rebound. A start at a file dragged
   * over it, held until the file is dropped or taken away, and a shake for a
   * file turned away.
   */
  React.useEffect(() => {
    if (still) return
    if (mood === "happy") {
      const times = [0, 0.14, 0.42, 0.64, 0.8, 1]
      const up = animate(hop, [0, 0.1, -0.86, 0, -0.12, 0], {
        duration: 0.84,
        times,
        ease: ["easeOut", "easeOut", "easeIn", "easeOut", "easeIn"],
      })
      const give = animate(squash, [0, 0.08, -0.07, 0.08, -0.02, 0], {
        duration: 0.84,
        times,
        ease: "easeInOut",
      })
      return () => {
        up.stop()
        give.stop()
      }
    }
    if (mood === "startled") {
      const up = animate(hop, [0, -0.3, -0.18], {
        duration: 0.36,
        times: [0, 0.4, 1],
        ease: ["easeOut", "easeInOut"],
      })
      const give = animate(squash, [0, -0.06, -0.02], {
        duration: 0.36,
        times: [0, 0.4, 1],
        ease: "easeInOut",
      })
      return () => {
        up.stop()
        give.stop()
        animate(hop, 0, SNAP)
        animate(squash, 0, SNAP)
      }
    }
    if (mood === "upset") {
      const jolt = animate(shake, [0, -0.22, 0.2, -0.14, 0.08, 0], {
        duration: 0.5,
        ease: "easeInOut",
      })
      return () => jolt.stop()
    }
    if (mood === "content") {
      /* It settles into the hand, then leans one way and the other under it. */
      const settle = animate(squash, [0, 0.06, 0.02], {
        duration: 0.5,
        times: [0, 0.4, 1],
        ease: "easeOut",
      })
      const sway = animate(shake, [0, 0.11, 0, -0.11, 0], {
        duration: 2.2,
        ease: "easeInOut",
        repeat: Infinity,
        delay: 0.2,
      })
      return () => {
        settle.stop()
        sway.stop()
        animate(squash, 0, SNAP)
        animate(shake, 0, SNAP)
      }
    }
  }, [still, mood, hop, shake, squash])

  const grid = `${PITCH}em ${PITCH}em`

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none"
      style={{ fontSize: "var(--perch)" }}
    >
      {/*
       * The block. Under the composer's pane, clipped to the composer below
       * its edge and fading into the frost, so that it can stand behind the
       * glass and rise up through it.
       */}
      <div
        className="absolute overflow-hidden"
        style={{
          left: 0,
          right: 0,
          top: `-${EDGE + 2}em`,
          bottom: 0,
          zIndex: 0,
          borderRadius: "0 0 1.75rem 1.75rem",
          WebkitMaskImage: SINK,
          maskImage: SINK,
        }}
      >
        <motion.div
          className="absolute"
          style={{
            right: `calc(${PERCH_RIGHT} + ${SPREAD}em)`,
            top: "2em",
            width: `${BODY_W}em`,
            height: `${EDGE + BELOW}em`,
            borderRadius: `${BODY_R}em ${BODY_R}em 0 0`,
            ...shell(DROP),
            x: bodyX,
            y: bodyY,
            rotate: lean,
            scaleX,
            scaleY,
            originX: 0.5,
            originY: EDGE / (EDGE + BELOW),
          }}
        >
          {/* The display. */}
          <div
            ref={head}
            className="dark absolute overflow-hidden"
            style={{
              left: `${BEZEL}em`,
              right: `${BEZEL}em`,
              top: `${BEZEL}em`,
              height: `${FACE_H}em`,
              borderRadius: `${BODY_R - BEZEL}em`,
              backgroundColor: SCREEN,
              boxShadow: `0 0 0 0.07em ${SHADE}, inset 0 0.14em 0.36em rgb(0 0 0 / 0.8)`,
            }}
          >
            {/* The dots that are off. */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: dots("rgb(255 255 255 / 0.075)"),
                backgroundSize: grid,
                backgroundPosition: "center",
              }}
            />
            {/* The dots that are on: the eyes, seen through the grid. */}
            <div
              className="absolute inset-0 transition-[color] duration-300"
              style={{ color: EYE_HUE[mood] ?? EYE, filter: BLOOM }}
            >
              <div
                className="absolute inset-0"
                style={{
                  WebkitMaskImage: dots("black"),
                  maskImage: dots("black"),
                  WebkitMaskSize: grid,
                  maskSize: grid,
                  WebkitMaskPosition: "center",
                  maskPosition: "center",
                }}
              >
                <motion.div
                  className="absolute inset-0 flex items-center justify-center gap-[1.5em] blur-[0.04em]"
                  style={{ x: eyeX, y: eyeY, opacity: lamp }}
                >
                  <Eye side="left" mood={mood} blink={blink} still={still} />
                  <Eye side="right" mood={mood} blink={blink} still={still} />
                </motion.div>
              </div>
            </div>
            {/*
             * The cover glass: a curved reflection of the room, cut hard along
             * its lower edge the way a reflection on a domed screen is, and a
             * hairline of light along the top.
             */}
            <div
              className="absolute inset-0 rounded-[inherit]"
              style={{
                backgroundImage:
                  "radial-gradient(140% 95% at 22% -28%, rgb(255 255 255 / 0.15), rgb(255 255 255 / 0.04) 54%, transparent 55%)",
                boxShadow: "inset 0 0.05em 0.03em rgb(255 255 255 / 0.14)",
              }}
            />
          </div>
        </motion.div>
      </div>

      {/* The display's light, falling on the glass under it. */}
      <motion.div
        className="absolute inset-0 overflow-hidden rounded-[1.75rem]"
        style={{ zIndex: 1, opacity: glowOn }}
      >
        <motion.div
          className="absolute transition-[color] duration-500"
          style={{
            right: `calc(${PERCH_RIGHT} + ${W / 2 - 8}em)`,
            top: "-3.4em",
            width: "16em",
            height: "6.8em",
            color: EYE_HUE[mood] ?? EYE,
            backgroundImage:
              "radial-gradient(closest-side, color-mix(in oklab, currentColor 30%, transparent), color-mix(in oklab, currentColor 10%, transparent) 55%, transparent)",
            x: glowX,
          }}
          initial={false}
          animate={{
            opacity:
              mood === "listening" && !still ? [0.62, 1, 0.74, 0.96, 0.62] : GLOW[mood],
          }}
          transition={
            mood === "listening" && !still
              ? { duration: 0.95, ease: "easeInOut", repeat: Infinity }
              : { duration: 0.6, ease: "easeOut" }
          }
        />
      </motion.div>

      {/* The grips, in front of everything, bending over the edge. */}
      <div
        className="absolute"
        style={{
          zIndex: 30,
          right: PERCH_RIGHT,
          bottom: `calc(100% - ${GRIP}em)`,
          width: `${W}em`,
          height: `${EDGE + GRIP}em`,
        }}
      >
        {[0, W - GRIP_W].map((left) => (
          <motion.div
            key={left}
            className="absolute"
            style={{
              left: `${left}em`,
              top: `${EDGE + GRIP - GRIP_H}em`,
              width: `${GRIP_W}em`,
              height: `${GRIP_H}em`,
              y: gripY,
              scaleY: gripScale,
              opacity: reach,
              originY: 1,
            }}
          >
            <div
              className="absolute left-1/2 h-[0.34em] w-[1.7em] -translate-x-1/2 rounded-full bg-black/20 blur-[0.16em]"
              style={{ bottom: "-0.14em" }}
            />
            <div
              className="absolute inset-0"
              style={{
                borderRadius: `${GRIP_H / 2}em`,
                ...shell(DROP),
                backgroundImage: `linear-gradient(to bottom, rgb(0 0 0 / 0) ${BEND}%, rgb(0 0 0 / 0.07) ${BEND}%), ${LIT}`,
              }}
            />
          </motion.div>
        ))}
      </div>
    </div>
  )
})

/**
 * One eye: a pill that changes shape with the mood, blinks on its own clock,
 * and gives way to a closed arc when the robot is pleased. While it listens
 * the two pills rise and fall out of step, like a pair of level meters. It is
 * drawn smooth; the grid it is seen through does the rest.
 */
function Eye({
  side,
  mood,
  blink,
  still,
}: {
  side: "left" | "right"
  mood: Mood
  blink: MotionValue<number>
  still: boolean
}) {
  const shape = EYES[mood]
  const happy = mood === "happy" || mood === "content"
  const metering = mood === "listening" && !still
  const tilt = side === "left" ? shape.tilt : -shape.tilt

  return (
    <motion.div
      className="relative"
      style={{ width: "1.2em", height: "1.8em", scaleY: blink }}
    >
      <motion.div
        className="absolute inset-0 rounded-[0.6em] bg-current"
        initial={false}
        animate={
          metering
            ? {
                scaleX: 1,
                scaleY:
                  side === "left"
                    ? [1, 0.38, 1.1, 0.58, 1]
                    : [0.66, 1.1, 0.46, 1, 0.66],
                rotate: 0,
                opacity: 1,
              }
            : {
                scaleX: shape.scaleX,
                scaleY: shape.scaleY,
                rotate: tilt,
                opacity: shape.dim,
              }
        }
        transition={
          metering
            ? {
                duration: side === "left" ? 0.85 : 1.05,
                repeat: Infinity,
                ease: "easeInOut",
              }
            : POP
        }
      />
      <motion.div
        className="absolute left-1/2 h-[0.82em] w-[1.38em] -translate-x-1/2 rounded-t-full border-[0.36em] border-b-0 border-current"
        style={{ top: "0.3em" }}
        initial={false}
        animate={
          happy
            ? { opacity: 1, y: "0em", scale: 1 }
            : { opacity: 0, y: "0.3em", scale: 0.7 }
        }
        transition={POP}
      />
    </motion.div>
  )
}
