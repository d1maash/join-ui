import { defineComponent, uiFile } from "@/lib/registry/define"
import type { ComponentMetadata } from "@/types/registry"

/**
 * The single source of truth for the whole site.
 *
 * Catalog cards, component pages, docs navigation, the search index, install
 * commands, `/r/*.json` registry items, AI prompts and related-component links
 * are all projected from this array. Add a component here and it appears
 * everywhere; nothing below is repeated anywhere else in the codebase.
 *
 * To add one:
 *   1. Write the component at `registry/components/<slug>.tsx`.
 *   2. Register a demo for `<slug>` in `components/previews/registry.tsx`.
 *   3. Register a catalog thumbnail in `components/previews/thumbnails/registry.tsx`.
 *   4. Append a `defineComponent({ … })` record here.
 *   5. Run `pnpm registry:build` to emit `registry.json` and `public/r/*.json`.
 *
 * `defineComponent` and `uiFile` from `@/lib/registry/define` derive the
 * install command and the file descriptor, so neither is written by hand.
 */
export const components: ComponentMetadata[] = [
  defineComponent({
    name: "StatusTimeline",
    slug: "status-timeline",
    title: "Status Timeline",
    description:
      "A colour-coded step tracker for orders, deployments and onboarding, still at rest and animated only when a step advances.",
    overview:
      "StatusTimeline renders a fixed sequence of steps and marks where the process currently stands. Pass an activeStep index and it derives the rest — earlier steps turn green, the one in flight turns blue, the rest stay on quiet grey discs — or pin a state per step to describe a run that is waiting on someone or has failed outright. At rest it is a still drawing: nothing loops and nothing breathes. The motion is spent on the one moment worth showing, and spent as a sequence rather than as a flash — move activeStep on and the cleared step's marker turns first, a tenth of a second later the connector below it runs down to the next one, and only on arrival does that step announce itself with a pair of rings spreading out of it. It lays out vertically as a tracking card or horizontally as a wizard header, and every hue is backed by a glyph and a text label, so the state never rests on colour alone.",
    category: "Data Display",
    tags: [
      "timeline",
      "stepper",
      "progress",
      "status",
      "order",
      "tracker",
      "steps",
      "delivery",
    ],
    status: "stable",
    featured: true,
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["utils"],
    files: [uiFile("status-timeline")],
    accessibility: [
      "Steps render as an ordered list, so assistive technology reports both position and total.",
      'The step in flight carries `aria-current="step"`.',
      "Colour is never the only signal, which is what satisfies WCAG 1.4.1: every state also has its own glyph — a tick, a pip, a clock, a cross — and appends a visually hidden label reading “Completed”, “In progress”, “Waiting”, “Not started” or “Blocked”.",
      "A blocked step additionally shifts its title to the critical hue, so the failure is findable without reading every marker.",
      "The list is named by the header title through `aria-labelledby`, or by `label` when the header is hidden.",
      "Markers, trails and the arrival ring are `aria-hidden` and non-interactive; only content you pass to `footer` enters the tab order.",
      "Nothing animates on mount or loops at rest, so the component never competes with the page for attention; the advance transition animates `transform` and `opacity` only, and resolves instantly under `prefers-reduced-motion`.",
      "Both themes are covered by the tokens rather than by `dark:` variants, so the component keeps its contrast inside a forced-theme subtree.",
    ],
    keyboard: [],
    props: [
      {
        name: "StatusTimeline",
        props: [
          {
            name: "steps",
            type: "StatusTimelineStep[]",
            required: true,
            description: "The sequence to render, in order.",
          },
          {
            name: "activeStep",
            type: "number",
            defaultValue: "0",
            description:
              "Index of the step in flight. Earlier steps resolve to complete, later ones to pending. Pass steps.length to complete the whole sequence.",
          },
          {
            name: "orientation",
            type: '"vertical" | "horizontal"',
            defaultValue: '"vertical"',
            description:
              "Vertical stacks the steps as a tracking card; horizontal lays them along a rule as a wizard header.",
          },
          {
            name: "size",
            type: '"sm" | "md"',
            defaultValue: '"md"',
            description: "Marker, type and spacing scale.",
          },
          {
            name: "label",
            type: "string",
            defaultValue: '"Timeline"',
            description:
              "Header title, and the accessible name of the list when the header is hidden.",
          },
          {
            name: "status",
            type: "string",
            description:
              "Overrides the header chip copy, which is otherwise rolled up from the resolved steps.",
          },
          {
            name: "variant",
            type: '"card" | "plain"',
            defaultValue: '"card"',
            description:
              "Plain drops the surrounding rule, background and padding so the list can sit inside your own container.",
          },
          {
            name: "showHeader",
            type: "boolean",
            defaultValue: "true",
            description: "Renders the title and status chip above the steps.",
          },
          {
            name: "footer",
            type: "React.ReactNode",
            description:
              "Content placed below a rule — an action, a note, a summary row.",
          },
          {
            name: "className",
            type: "string",
            description: "Merged onto the root element through `cn`.",
          },
        ],
      },
      {
        name: "StatusTimelineStep",
        description: "Shape of a single entry in the `steps` array.",
        props: [
          {
            name: "id",
            type: "string",
            required: true,
            description: "Stable identity for the rendered list item.",
          },
          {
            name: "title",
            type: "string",
            required: true,
            description: "Step heading.",
          },
          {
            name: "description",
            type: "string",
            description: "Supporting line below the title.",
          },
          {
            name: "timestamp",
            type: "string",
            description:
              "Trailing meta, set with tabular figures — a time, a duration, an ETA.",
          },
          {
            name: "state",
            type: '"complete" | "current" | "waiting" | "pending" | "blocked"',
            description:
              "Pins the state instead of deriving it from activeStep, and picks the hue: green for complete, blue for current, orange for waiting, grey for pending, red for blocked.",
          },
          {
            name: "icon",
            type: "React.ReactNode",
            description:
              "Replaces the default state glyph inside the marker. Sized by the component, so pass a bare icon element.",
          },
        ],
      },
    ],
    usage: `import { StatusTimeline } from "@/components/joinui/status-timeline"

export function Example() {
  return (
    <StatusTimeline
      label="Delivery"
      activeStep={2}
      steps={[
        { id: "confirmed", title: "Order confirmed", timestamp: "17 Nov, 13:45" },
        { id: "packed", title: "Packed", timestamp: "17 Nov, 16:02" },
        { id: "transit", title: "In transit", timestamp: "18 Nov, 08:20" },
        { id: "delivered", title: "Delivered" },
      ]}
    />
  )
}`,
    customization: [
      {
        title: "A horizontal wizard header",
        description:
          "Drop the descriptions and switch orientation to get a checkout stepper that spans its container.",
        code: `<StatusTimeline
  label="Checkout"
  orientation="horizontal"
  size="sm"
  activeStep={1}
  steps={[
    { id: "cart", title: "Cart" },
    { id: "address", title: "Address" },
    { id: "payment", title: "Payment" },
    { id: "review", title: "Review" },
  ]}
/>`,
      },
      {
        title: "Pin a step that failed, or one that is waiting",
        description:
          "A state on the step wins over the one derived from activeStep, so a run that stalled can be described exactly. Blocked turns the marker and the title red; waiting turns the marker orange for something that is neither moving nor broken, like an approval sitting in a queue. Either way the header chip picks the state up on its own.",
        code: `<StatusTimeline
  label="Pipeline"
  steps={[
    { id: "install", title: "Install", timestamp: "12s", state: "complete" },
    { id: "typecheck", title: "Typecheck", timestamp: "31s", state: "complete" },
    {
      id: "test",
      title: "Test",
      description: "4 of 212 assertions failed.",
      state: "blocked",
    },
    { id: "deploy", title: "Deploy", state: "pending" },
  ]}
/>

<StatusTimeline
  label="Onboarding"
  steps={[
    { id: "account", title: "Account created", state: "complete" },
    {
      id: "review",
      title: "Identity review",
      description: "Usually clears within an hour.",
      state: "waiting",
    },
    { id: "invite", title: "Invite your team", state: "pending" },
  ]}
/>`,
      },
      {
        title: "Give each step its own glyph",
        description:
          "An icon replaces the default state glyph while the ring and the hidden state label keep carrying the meaning — a quiet grey disc before the step happens, a tinted one after. The component sizes it, so pass the element bare.",
        code: `import { MapPin, Package, ShoppingBag, Truck } from "lucide-react"

<StatusTimeline
  activeStep={2}
  steps={[
    { id: "confirmed", title: "Order confirmed", icon: <ShoppingBag /> },
    { id: "packed", title: "Packed", icon: <Package /> },
    { id: "transit", title: "In transit", icon: <Truck /> },
    { id: "delivered", title: "Delivered", icon: <MapPin /> },
  ]}
/>`,
      },
      {
        title: "Sit inside your own container",
        description:
          "The plain variant removes the rule, background and padding, and the header can go with it — useful inside a drawer or an existing card.",
        code: `<div className="rounded-soft-lg border border-border p-6">
  <h3 className="mb-4 text-sm font-medium">Onboarding</h3>
  <StatusTimeline
    variant="plain"
    showHeader={false}
    label="Onboarding"
    size="sm"
    activeStep={1}
    steps={steps}
  />
</div>`,
      },
      {
        title: "Add an action below the steps",
        description:
          "Anything passed to footer renders below a rule. It is the only part of the component that can take focus, so it is where a call to action belongs.",
        code: `<StatusTimeline
  label="Delivery"
  activeStep={steps.length}
  steps={steps}
  footer={
    <button
      type="button"
      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-positive-soft px-3 py-1.5 text-xs font-medium text-positive"
    >
      <Star aria-hidden="true" className="size-3.5" />
      Rate this delivery
    </button>
  }
/>`,
      },
      {
        title: "Retint the states",
        description:
          "The states read the component palette rather than literal colours, so a brand hue is a token override — no props to thread and no variants to add. Redeclare a family in both themes and every step, chip and trail follows.",
        language: "css",
        code: `/* app/globals.css */
:root,
.light {
  /* A violet in-flight state instead of the default blue. */
  --info: oklch(0.5 0.19 292);
  --info-soft: oklch(0.965 0.025 292);
  --info-foreground: oklch(0.99 0.005 292);
}

.dark {
  --info: oklch(0.76 0.15 292);
  --info-soft: oklch(0.255 0.06 292);
  --info-foreground: oklch(0.16 0.04 292);
}`,
      },
    ],
    /**
     * Shipped with the registry item so `shadcn add` writes the palette into the
     * consumer's `globals.css`. Both themes are declared, which is what lets the
     * component avoid `dark:` variants entirely.
     */
    cssVars: {
      theme: {
        "color-info": "var(--info)",
        "color-info-soft": "var(--info-soft)",
        "color-info-foreground": "var(--info-foreground)",
        "color-positive": "var(--positive)",
        "color-positive-soft": "var(--positive-soft)",
        "color-positive-foreground": "var(--positive-foreground)",
        "color-caution": "var(--caution)",
        "color-caution-soft": "var(--caution-soft)",
        "color-caution-foreground": "var(--caution-foreground)",
        "color-critical": "var(--critical)",
        "color-critical-soft": "var(--critical-soft)",
        "color-critical-foreground": "var(--critical-foreground)",
        "radius-soft-sm": "0.5rem",
        "radius-soft": "0.75rem",
        "radius-soft-lg": "1.125rem",
      },
      light: {
        info: "#0068d1",
        "info-soft": "#e8f1fc",
        "info-foreground": "#ffffff",
        positive: "#1a7f37",
        "positive-soft": "#e6f4ea",
        "positive-foreground": "#ffffff",
        caution: "#b05a00",
        "caution-soft": "#fdf1e1",
        "caution-foreground": "#ffffff",
        critical: "#d70015",
        "critical-soft": "#fdeaea",
        "critical-foreground": "#ffffff",
      },
      dark: {
        info: "#409cff",
        "info-soft": "#0c2541",
        "info-foreground": "#00152e",
        positive: "#30d158",
        "positive-soft": "#0d2b16",
        "positive-foreground": "#002910",
        caution: "#ffb340",
        "caution-soft": "#2f2208",
        "caution-foreground": "#2b1700",
        critical: "#ff6961",
        "critical-soft": "#35100f",
        "critical-foreground": "#330000",
      },
    },
    related: ["tool-trace"],
    since: "2026-08-02",
    updated: "2026-08-24",
  }),

  defineComponent({
    name: "FocusStack",
    slug: "focus-stack",
    title: "Focus Stack",
    description:
      "A coil of pills that keeps one item in focus and lets the rest twist away, turned either by a timer or by the page scroll.",
    overview:
      "FocusStack draws a list as a receding stack: rank by rank the pills shrink, fade, blur and lean away from the middle, and the one in focus straightens out, comes back to full size and lifts off the page. Every one of those properties is a function of a single fractional number — the distance from a pill to the focused position — so nothing snaps between states and two pills can sit half-focused either side of the centre mid-turn. That number has two drivers, and they are the two variants. In auto mode a spring walks it along on a timer, the stack wraps end to end, and a pill can be clicked or arrowed into focus — it lifts under the cursor and gives under the press, and while the coil is genuinely turning every pill stretches a little along its travel and narrows across it, so the stack reads as something with weight being swung rather than a list being re-sorted; the timer stops for a pointer, for a caret, for a stack scrolled out of view and for anyone who has asked for reduced motion. In scroll mode the number is mapped to the stack's own transit through the viewport instead, so the coil turns exactly as far as the reader scrolls it and nothing moves on its own.",
    category: "Data Display",
    tags: [
      "carousel",
      "stack",
      "scroll",
      "showcase",
      "features",
      "list",
      "slider",
      "parallax",
    ],
    status: "stable",
    featured: true,
    dependencies: ["motion"],
    registryDependencies: ["utils"],
    files: [uiFile("focus-stack")],
    accessibility: [
      "The pills render as an ordered list, so assistive technology reports both position and total, and the list is named by `label`.",
      'The pill in focus carries `aria-current="true"` in both modes.',
      "Depth is never the only signal: scale, opacity and blur are decoration over text that stays in the accessibility tree at full strength, so a screen reader gets the whole list rather than the three ranks that happen to be legible.",
      "In auto mode the stack is a single tab stop with a roving tabindex, and the arrow keys move inside it — tabbing past a seven-item carousel does not cost seven stops.",
      "WCAG 2.2.2 wants a mechanism to pause anything that moves by itself for more than five seconds. Autoplay stops on hover and on focus within, stops while the stack is scrolled out of view, and the `paused` prop hands the same switch to a control you own.",
      "`prefers-reduced-motion` disables autoplay outright and drops the springs, so the stack becomes a still drawing that only moves when it is clicked, arrowed or scrolled.",
      "Scroll mode adds no animation of its own: the position is tied to the scrollbar, so nothing plays that the reader did not drive.",
      "A pill faded past the edge of the stack has its pointer events removed, so an invisible target can never take a click.",
      "Badges are `aria-hidden`; the label carries the meaning, which is what keeps a pale accent from becoming an accessibility problem.",
      "Both themes are covered by the tokens rather than by `dark:` variants, so the component keeps its contrast inside a forced-theme subtree.",
    ],
    keyboard: [
      {
        keys: ["↑", "←"],
        description: "Moves the focus one pill up the stack.",
      },
      {
        keys: ["↓", "→"],
        description: "Moves the focus one pill down the stack.",
      },
      { keys: ["Home"], description: "Focuses the first pill." },
      { keys: ["End"], description: "Focuses the last pill." },
      {
        keys: ["Enter", "Space"],
        description: "Brings the pill under the caret into focus.",
      },
    ],
    props: [
      {
        name: "FocusStack",
        props: [
          {
            name: "items",
            type: "FocusStackItem[]",
            required: true,
            description: "The pills to render, in order.",
          },
          {
            name: "mode",
            type: '"auto" | "scroll"',
            defaultValue: '"auto"',
            description:
              "Auto advances on a timer and takes clicks and arrow keys. Scroll hands the focus to the page, so the coil turns as the stack passes through the viewport.",
          },
          {
            name: "index",
            type: "number",
            description:
              "Controlled focus. Leave unset to let the component hold it, and read the position through onIndexChange instead.",
          },
          {
            name: "defaultIndex",
            type: "number",
            defaultValue: "0",
            description: "Where an uncontrolled stack starts.",
          },
          {
            name: "onIndexChange",
            type: "(index: number) => void",
            description:
              "Fires with the focused index in both modes — in scroll mode once per pill rather than once per frame.",
          },
          {
            name: "interval",
            type: "number",
            defaultValue: "2600",
            description: "Milliseconds between advances in auto mode. Floored at 600.",
          },
          {
            name: "loop",
            type: "boolean",
            description:
              "Wrap past the ends. Defaults to true in auto mode and false in scroll mode. Looping puts the tail of the list above the head, so the depth comes down to fit a short list rather than showing a pill twice.",
          },
          {
            name: "paused",
            type: "boolean",
            defaultValue: "false",
            description:
              "Externally held pause, for a play control of your own. Autoplay also pauses on hover, on focus and off screen without it.",
          },
          {
            name: "depth",
            type: "number",
            defaultValue: "3",
            description:
              "Ranks drawn either side of the focused pill. It also sets the height of the frame, which the component reserves up front so nothing below it shifts.",
          },
          {
            name: "size",
            type: '"sm" | "md" | "lg"',
            defaultValue: '"md"',
            description: "Pill, badge, type and lane scale.",
          },
          {
            name: "tilt",
            type: "number",
            defaultValue: "5",
            description:
              "Degrees of lean per rank. Both ends twist the same way, so the focused pill is the only level one. Negative twists the coil the other way; 0 stacks it flat.",
          },
          {
            name: "blur",
            type: "number",
            defaultValue: "0.55",
            description:
              "Pixels of blur per rank. Set 0 to drop the filter — and the per-frame repaint with it — on a long list or a weak device.",
          },
          {
            name: "interactive",
            type: "boolean",
            description:
              "Whether a pill can be clicked or arrowed into focus. Defaults to true in auto mode and false in scroll mode, where a click could not hold against the scrollbar.",
          },
          {
            name: "label",
            type: "string",
            defaultValue: '"Highlights"',
            description: "Accessible name of the list.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Merged onto the root through `cn` — this is where the width goes, since the size only sets a max.",
          },
        ],
      },
      {
        name: "FocusStackItem",
        description: "Shape of a single entry in the `items` array.",
        props: [
          {
            name: "id",
            type: "string",
            required: true,
            description: "Stable identity for the rendered list item.",
          },
          {
            name: "label",
            type: "string",
            required: true,
            description: "The line of type on the pill.",
          },
          {
            name: "description",
            type: "string",
            description:
              "Second line, revealed only while the pill holds focus. Its space is reserved at every rank, so nothing reflows as the stack turns.",
          },
          {
            name: "icon",
            type: "React.ReactNode",
            description:
              "Drawn inside the badge. Sized by the component, so pass a bare icon element.",
          },
          {
            name: "accent",
            type: "string",
            description:
              "Any CSS colour. Fills the badge; the glyph on top stays near-white. Omit both this and icon and the pill drops the badge entirely.",
          },
        ],
      },
    ],
    usage: `import { FocusStack } from "@/components/joinui/focus-stack"
import { Compass, Layers, Shapes, Sparkles } from "lucide-react"

export function Example() {
  return (
    <FocusStack
      label="Design system"
      items={[
        { id: "language", label: "Design Language", icon: <Compass />, accent: "#6366f1" },
        { id: "direction", label: "Art Direction", icon: <Shapes />, accent: "#f97316" },
        { id: "architecture", label: "UI Architecture", icon: <Layers />, accent: "#a855f7" },
        { id: "motion", label: "Motion System", icon: <Sparkles />, accent: "#ef4444" },
      ]}
    />
  )
}`,
    customization: [
      {
        title: "Turned by the page instead of by a timer",
        description:
          "Scroll mode maps the focus to the stack's own transit through the viewport, so it works wherever it is dropped — no sticky wrapper, no scroll container, no height to calculate. Nothing animates on its own in this mode, which makes it the safer default on a page that already moves.",
        code: `<FocusStack
  mode="scroll"
  label="Capabilities"
  items={items}
  onIndexChange={(index) => setHeadline(items[index].label)}
/>`,
      },
      {
        title: "Drive it yourself",
        description:
          "Pass index and the stack becomes controlled — the spring still takes the shortest way round the ring, so stepping from the last item to the first is one step forward rather than a rewind through everything in between.",
        code: `const [index, setIndex] = React.useState(0)

<FocusStack items={items} index={index} onIndexChange={setIndex} />

<button type="button" onClick={() => setIndex((value) => value + 1)}>
  Next
</button>`,
      },
      {
        title: "A pause control of your own",
        description:
          "Autoplay already stops on hover, on focus and off screen, and never starts under prefers-reduced-motion. The paused prop is for the visible switch WCAG asks for on top of that.",
        code: `const [paused, setPaused] = React.useState(false)

<FocusStack items={items} paused={paused} />

<button type="button" onClick={() => setPaused((value) => !value)}>
  {paused ? "Play" : "Pause"}
</button>`,
      },
      {
        title: "Reshape the coil",
        description:
          "Three numbers own the whole drawing. Depth sets how many ranks survive either side of the focus and how tall the frame is, tilt sets the lean per rank, and blur sets the haze — drop it to 0 on a long list to lose the per-frame repaint.",
        code: `{/* A tight, flat stack for a sidebar. */}
<FocusStack items={items} size="sm" depth={2} tilt={0} blur={0} />

{/* A wide, deep one for a hero, twisted the other way. */}
<FocusStack items={items} size="lg" depth={4} tilt={-7} className="max-w-2xl" />`,
      },
      {
        title: "Retint the badge glyph",
        description:
          "Accents are per item and can be any CSS colour, so the palette belongs to your content rather than to the component. The glyph over them is near-white by default; if your accents are pale, redeclare it once instead of threading a second colour through every item.",
        language: "css",
        code: `/* app/globals.css */
:root {
  --focus-stack-glyph: oklch(0.24 0.02 60);
}`,
      },
    ],
    related: ["status-timeline"],
    since: "2026-08-03",
    updated: "2026-08-24",
  }),

  defineComponent({
    name: "AgentHive",
    slug: "agent-hive",
    title: "Agent Hive",
    description:
      "A honeycomb of frosted glass with one tinted tile that travels to whatever you pick, an action, and the queue of runs it dispatches.",
    overview:
      "AgentHive is the console pattern every AI product ends up drawing: choose an engine, send it something, watch the work come back. The comb is glass — frosted hexagons with a soft top light and a bright rim, over a wash of the selected model's own colour that is masked to the cells, so the light lives inside the material rather than behind it. The selection is not a state each cell paints for itself but a single tinted tile that travels: it stretches along its own direction of movement, its reflection slides to the trailing edge, the cells it passes are shoved aside and drawn back a beat later, and a marker smears along a rail above the comb to keep the reading. Everything is driven off one shared spring, so nothing lags the shape making it. The comb assembles from the middle outwards on mount, a cell thickens and lifts under the cursor, and the light swells while work is in flight. Below it the action takes the selected accent and pushes a ring out for as long as something is running. The queue is yours: onGenerate hands you the model that was picked, you push a row, and the component types out any run that arrives after mount while leaving the rows that were already there alone.",
    category: "Data Display",
    tags: [
      "ai",
      "agent",
      "honeycomb",
      "picker",
      "queue",
      "typewriter",
      "console",
      "radio-group",
    ],
    status: "stable",
    featured: true,
    dependencies: ["motion"],
    registryDependencies: ["utils"],
    files: [uiFile("agent-hive")],
    accessibility: [
      'The comb is a real radio group: `role="radiogroup"` on the frame, `role="radio"` with `aria-checked` on every occupied cell, and a roving tabindex — so a nine-model hive costs one tab stop and the arrows move inside it.',
      "Cells are glyph-only, so each carries its model name as `aria-label`, and the name is also printed under the comb where a sighted user can read it. The rail and the fill are decoration on top of that, never the only cue.",
      "Empty comb, the travelling tile and the rail are all `aria-hidden` and non-interactive; they are scenery, and they are not announced or focusable.",
      "The focus ring is drawn as a hexagon rather than left as the default outline, which would trace the cell's bounding box instead of the cell.",
      "The selected cell is the only filled one, so the selection survives a monochrome rendering, a forced-colours mode and any accent a consumer picks — fill and position carry it, not hue and not translucency.",
      "Run states never rest on hue alone — every row prints its status in words next to the pip, and `status` overrides that word rather than removing it.",
      'The queue is an ordered list with `aria-live="polite"`, so a run arriving or landing is announced without stealing focus.',
      "A typing row renders its prompt twice: the full text, invisible but in the accessibility tree, under the prefix typed so far, which is `aria-hidden`. Assistive technology reads the whole line at once instead of a character at a time, and the row reserves its final height so nothing below it reflows while it types.",
      "The only continuous motion is the ring leaving the action, the pip on a working run and the swell in the light behind the comb — all three tied to the queue, and all three stopping when it does.",
      "`prefers-reduced-motion` is honoured structurally rather than by shortening durations: the typewriter, the caret, the smear, the wake and every spring are not started at all, the mount wave and the busy ring resolve at zero duration, and the tile and the marker are positioned rather than animated. What is left is a still component that still works.",
      "Both themes are covered by the tokens rather than by `dark:` variants, so the component keeps its contrast inside a forced-theme subtree.",
    ],
    keyboard: [
      {
        keys: ["→", "↓"],
        description: "Selects the next model in the comb, skipping disabled ones.",
      },
      {
        keys: ["←", "↑"],
        description: "Selects the previous model in the comb.",
      },
      { keys: ["Home"], description: "Selects the first model." },
      { keys: ["End"], description: "Selects the last model." },
      {
        keys: ["Tab"],
        description: "Moves from the comb to the action, and on out of the component.",
      },
      { keys: ["Enter", "Space"], description: "Fires the action." },
    ],
    props: [
      {
        name: "AgentHive",
        props: [
          {
            name: "models",
            type: "AgentHiveModel[]",
            required: true,
            description:
              "The models to lay into the comb. They fill it from the middle outwards, so the order is the order they radiate, not a row-by-row layout.",
          },
          {
            name: "value",
            type: "string",
            description:
              "Controlled selection, by model id. Leave unset to let the component hold it and read the selection through onValueChange.",
          },
          {
            name: "defaultValue",
            type: "string",
            description:
              'Where an uncontrolled comb starts. Defaults to the first enabled model. Pass value="" to start with nothing selected.',
          },
          {
            name: "onValueChange",
            type: "(id: string) => void",
            description: "Fires with the model id when the selection moves.",
          },
          {
            name: "runs",
            type: "AgentHiveRun[]",
            defaultValue: "[]",
            description:
              "The queue below the action, newest first. It is state you own, so it can come from anywhere — a websocket, a poll, a reducer.",
          },
          {
            name: "onGenerate",
            type: "(model: AgentHiveModel) => void",
            description:
              "Fires with the selected model when the action is pressed. Push a run onto runs from here.",
          },
          {
            name: "actionLabel",
            type: "string",
            defaultValue: '"Generate"',
            description: "Copy on the action.",
          },
          {
            name: "busy",
            type: "boolean",
            description:
              "Overrides the busy state, which is otherwise true whenever a run is working. Busy is what sets the rings leaving the action, the swell in the light behind the comb, and aria-busy on the frame — so a dispatch that has not reached the queue yet can still say so.",
          },
          {
            name: "disabled",
            type: "boolean",
            defaultValue: "false",
            description: "Disables the whole comb and the action.",
          },
          {
            name: "comb",
            type: "number[]",
            defaultValue: "[3, 4, 3]",
            description:
              "Widths of the comb's rows, top to bottom. Rows are centred on each other, which is where the half-cell offset comes from. More models than cells and the comb grows by alternating its own widest and narrowest row.",
          },
          {
            name: "size",
            type: '"sm" | "md"',
            defaultValue: '"md"',
            description: "Cell, action, row and type scale.",
          },
          {
            name: "rail",
            type: "boolean",
            defaultValue: "true",
            description:
              "The rail above the comb and the marker riding it. The marker tracks the selected cell's horizontal centre and smears along the rail as it goes, keyed to horizontal velocity alone — so a hop between two cells in the same column moves it nowhere and does not stretch it.",
          },
          {
            name: "maxRuns",
            type: "number",
            defaultValue: "3",
            description:
              "Rows drawn before the queue fades out. The overflow row dissolves into a mask rather than being cut off.",
          },
          {
            name: "typing",
            type: "boolean",
            defaultValue: "true",
            description:
              "Type the newest run out a character at a time. Only ever the newest: one run is being written at a time, so the moment another arrives the row below it is finished text. Runs present at mount are history and never type at all.",
          },
          {
            name: "typeSpeed",
            type: "number",
            defaultValue: "26",
            description: "Milliseconds per character. Floored at 4.",
          },
          {
            name: "emptyLabel",
            type: "string",
            defaultValue: '"Nothing queued."',
            description: "Shown in place of the queue while there is nothing in it.",
          },
          {
            name: "label",
            type: "string",
            defaultValue: '"Model"',
            description: "Accessible name of the comb.",
          },
          {
            name: "variant",
            type: '"card" | "plain"',
            defaultValue: '"card"',
            description:
              "Plain drops the surrounding rule, background and padding so the hive can sit inside your own container.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Merged onto the root through `cn` — this is where the width goes, since the size only sets a max.",
          },
        ],
      },
      {
        name: "AgentHiveModel",
        description: "Shape of a single entry in the `models` array.",
        props: [
          {
            name: "id",
            type: "string",
            required: true,
            description: "Stable identity, and the value reported by onValueChange.",
          },
          {
            name: "label",
            type: "string",
            required: true,
            description:
              "The model's name. Printed under the comb, and the accessible name of its cell.",
          },
          {
            name: "description",
            type: "string",
            description:
              "Second line under the comb while the model holds the selection.",
          },
          {
            name: "icon",
            type: "React.ReactNode",
            description:
              "Drawn inside the cell. Sized by the component, so pass a bare icon element — or a brand mark as inline SVG.",
          },
          {
            name: "accent",
            type: "string",
            description:
              "Any CSS colour. Tints the glass tile while the model holds the selection, lights the wash behind the comb, colours its glyph while it does not, carries into the action, and marks every run the model produced. Omit it and the component falls back to its ink tokens.",
          },
          {
            name: "disabled",
            type: "boolean",
            description:
              "Draws the cell at half strength and takes it out of both the tab order and the arrow-key walk.",
          },
        ],
      },
      {
        name: "AgentHiveRun",
        description: "Shape of a single entry in the `runs` array.",
        props: [
          {
            name: "id",
            type: "string",
            required: true,
            description:
              "Stable identity for the rendered row, and what the component keys typing off — reuse an id and the row is treated as the same run.",
          },
          {
            name: "prompt",
            type: "string",
            required: true,
            description:
              "The line of work. Typed out when the run arrives after mount.",
          },
          {
            name: "state",
            type: '"queued" | "working" | "done" | "failed"',
            defaultValue: '"queued"',
            description:
              "Picks the pip and the word beside it: grey for queued, amber and pulsing for working, green for done, red for failed.",
          },
          {
            name: "status",
            type: "string",
            description:
              "Overrides the status word — “Retrying”, “Queued · 3rd”, an elapsed time — without changing the hue.",
          },
          {
            name: "modelId",
            type: "string",
            description:
              "Ties the run to a model, which marks the row with that model's cell in miniature. Leave it out and the marker stays neutral.",
          },
        ],
      },
    ],
    usage: `import { AgentHive, type AgentHiveRun } from "@/components/joinui/agent-hive"
import { Asterisk, Atom, Gem, Sparkles } from "lucide-react"

const models = [
  { id: "aster", label: "Aster 3", icon: <Asterisk />, accent: "#c2410c" },
  { id: "prism", label: "Prism Flash", icon: <Sparkles />, accent: "#4338ca" },
  { id: "nimbus", label: "Nimbus 2", icon: <Atom />, accent: "#0f766e" },
  { id: "quartz", label: "Quartz Mini", icon: <Gem />, accent: "#15803d" },
]

export function Example() {
  const [runs, setRuns] = React.useState<AgentHiveRun[]>([])

  return (
    <AgentHive
      models={models}
      runs={runs}
      onGenerate={(model) =>
        setRuns((current) => [
          {
            id: crypto.randomUUID(),
            prompt: "Identify code optimizations and performance improvements",
            modelId: model.id,
            state: "working",
          },
          ...current,
        ])
      }
    />
  )
}`,
    customization: [
      {
        title: "Reshape the comb",
        description:
          "The comb prop is the row widths, top to bottom, and rows centre on each other — so [3, 4, 3] is a hexagon of hexagons, [1, 2, 1] is a diamond, and a single-element array is a straight row. Models always fill from the middle outwards, so the shape stays balanced whatever the count.",
        code: `{/* The default: ten cells, four of them models. */}
<AgentHive models={models} comb={[3, 4, 3]} />

{/* A diamond for four. */}
<AgentHive models={models} comb={[1, 2, 1]} size="sm" />

{/* One row, no scenery. */}
<AgentHive models={models} comb={[4]} />`,
      },
      {
        title: "Wire it to a real backend",
        description:
          "onGenerate hands you the model and gets out of the way. Push a working row, resolve it, and let the states carry the rest — the halo, the pulsing pip and aria-busy all follow from the run's state without a second prop.",
        code: `async function generate(model: AgentHiveModel) {
  const id = crypto.randomUUID()
  const prompt = draft.trim()

  setRuns((current) => [{ id, prompt, modelId: model.id, state: "working" }, ...current])

  try {
    await dispatch({ model: model.id, prompt })
    setRuns((current) =>
      current.map((run) => (run.id === id ? { ...run, state: "done" } : run))
    )
  } catch (error) {
    setRuns((current) =>
      current.map((run) =>
        run.id === id ? { ...run, state: "failed", status: "Retrying" } : run
      )
    )
  }
}`,
      },
      {
        title: "Bring your own marks",
        description:
          "An icon is any node, so the cells can carry real brand marks as inline SVG rather than an icon-set approximation. The component sizes them and leaves the fill alone unless an accent is set, in which case the glyph takes the accent and the action does too.",
        code: `const models = [
  {
    id: "orbit",
    label: "Orbit",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
        <circle cx="12" cy="12" r="4" />
        <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-28 12 12)" />
      </svg>
    ),
    accent: "#7c3aed",
  },
]`,
      },
      {
        title: "Give the glass something to refract",
        description:
          "Frosting only has something to say when there is something behind it. On a flat panel the hive supplies its own light — the wash of the selected accent — but dropped onto a photograph, a gradient or a mesh, the cells sample it: the blur and the saturation boost are real, so the picture moves under the comb rather than beside it. Plain removes the frame so the surface can be yours.",
        code: `<div className="relative overflow-hidden rounded-3xl p-6">
  <img src="/aurora.jpg" alt="" className="absolute inset-0 size-full object-cover" />
  <AgentHive variant="plain" models={models} runs={runs} className="relative" />
</div>`,
      },
      {
        title: "Just the picker, or just the queue",
        description:
          "The three bands are independent. Drop runs and the queue collapses to its empty line; set maxRuns to keep a long queue from taking the page over. Plain removes the frame so the hive can sit inside a card of your own.",
        code: `{/* A picker in a settings panel. */}
<div className="rounded-xl border border-border p-6">
  <AgentHive
    variant="plain"
    models={models}
    comb={[2, 3, 2]}
    size="sm"
    actionLabel="Set default"
    emptyLabel="No recent runs."
  />
</div>

{/* A busy console: six rows in flight, three of them on screen. */}
<AgentHive models={models} runs={runs} maxRuns={3} />`,
      },
      {
        title: "Slow the typewriter down, or turn it off",
        description:
          "Typing is per run and happens once: a row that was on screen at mount is history and renders whole, and a row that arrives afterwards types itself out. Reduced motion turns it off on its own, so typing={false} is for when a queue is filling faster than anything can be read.",
        code: `{/* Deliberate, terminal-paced. */}
<AgentHive models={models} runs={runs} typeSpeed={45} />

{/* Straight to the text. */}
<AgentHive models={models} runs={runs} typing={false} />`,
      },
      {
        title: "Slow the whole thing down, or take the motion out",
        description:
          "The comb answers a pointer, a press and the tile going past it, and all three are gestures rather than decorations — so the component never moves on its own except while the queue is working. If a hive sits somewhere the motion would compete with the page, `rail={false}` drops the index above the comb and the busy states carry on regardless; anyone who has asked their system for reduced motion already gets a still drawing without you doing anything.",
        code: `{/* No rail, and a comb that only moves when it is touched. */}
<AgentHive models={models} rail={false} runs={runs} />

{/* The busy signal, driven by you rather than read off the queue. */}
<AgentHive models={models} busy={isDispatching} runs={runs} />`,
      },
      {
        title: "Tune the material",
        description:
          "The glass is four numbers, and all four are custom properties rather than props, because they are a decision about the surface the component was installed onto rather than about any one hive. The frosting is a wash of the theme's own ink, which is what lets a single value serve both themes; the glow is the one exception, since the same 45% that reads as light on paper reads as a whisper on charcoal, so a product that lives in one theme should say so. The glyph on the tinted tile is near-white by default — if your accents are pale, redeclare it once instead of threading a second colour through every model.",
        language: "css",
        code: `/* app/globals.css */
:root {
  /* The frosting: at rest, empty, and under the cursor. */
  --agent-hive-glass: color-mix(in oklab, var(--foreground) 7%, transparent);
  --agent-hive-glass-empty: color-mix(in oklab, var(--foreground) 4%, transparent);
  --agent-hive-glass-lit: color-mix(in oklab, var(--foreground) 11%, transparent);
  /* How brightly the selected accent lights the comb from behind. */
  --agent-hive-glow: 0.45;
  /* The glyph on the tinted tile. */
  --agent-hive-glyph: oklch(0.985 0.002 90);
}

.dark {
  --agent-hive-glow: 0.55;
}`,
      },
    ],
    /**
     * Shipped with the registry item so `shadcn add` writes the run palette
     * into the consumer's `globals.css`. Both themes are declared, which is
     * what lets the component avoid `dark:` variants entirely.
     */
    cssVars: {
      theme: {
        "color-positive": "var(--positive)",
        "color-positive-soft": "var(--positive-soft)",
        "color-positive-foreground": "var(--positive-foreground)",
        "color-caution": "var(--caution)",
        "color-caution-soft": "var(--caution-soft)",
        "color-caution-foreground": "var(--caution-foreground)",
        "color-critical": "var(--critical)",
        "color-critical-soft": "var(--critical-soft)",
        "color-critical-foreground": "var(--critical-foreground)",
        "radius-soft-sm": "0.5rem",
        "radius-soft": "0.75rem",
        "radius-soft-lg": "1.125rem",
      },
      light: {
        positive: "#1a7f37",
        "positive-soft": "#e6f4ea",
        "positive-foreground": "#ffffff",
        caution: "#b05a00",
        "caution-soft": "#fdf1e1",
        "caution-foreground": "#ffffff",
        critical: "#d70015",
        "critical-soft": "#fdeaea",
        "critical-foreground": "#ffffff",
      },
      dark: {
        positive: "#30d158",
        "positive-soft": "#0d2b16",
        "positive-foreground": "#002910",
        caution: "#ffb340",
        "caution-soft": "#2f2208",
        "caution-foreground": "#2b1700",
        critical: "#ff6961",
        "critical-soft": "#35100f",
        "critical-foreground": "#330000",
      },
    },
    related: ["status-timeline", "focus-stack", "tool-trace", "approval-gate"],
    since: "2026-08-04",
  }),

  defineComponent({
    name: "ToolTrace",
    slug: "tool-trace",
    title: "Tool Trace",
    description:
      "A run log for agent tool calls: the step in flight opens itself, writes its output a line at a time, then folds away and goes still.",
    overview:
      "ToolTrace is what one run looks like from the inside — every tool the agent reached for, in order, and what came back. Pass the steps with a state on each and it draws a rail through them: quiet grey tiles for what has not happened yet, tinted ones for what has, a hairline filling behind each step as it resolves. The motion is spent on the step in flight and nowhere else. It opens as it starts, its console fills a line at a time, and the moment it lands the panel folds away and hands the rail to the next tool — so an unattended trace always shows the work that is actually happening without the reader touching anything. Every other step is a still drawing. Open one yourself and follow yields for good, because a reader who went looking should not have the page close under them. States carry a glyph and a spoken label as well as a hue, transitions are announced through a single polite live region rather than by streaming the console at a screen reader, and the whole thing resolves instantly under prefers-reduced-motion.",
    category: "Feedback",
    tags: [
      "ai",
      "agent",
      "log",
      "console",
      "accordion",
      "disclosure",
      "stream",
      "run",
      "steps",
    ],
    status: "new",
    featured: true,
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["utils"],
    files: [uiFile("tool-trace")],
    accessibility: [
      "Steps render as an ordered list, so assistive technology reports both position and total.",
      'The step in flight carries `aria-current="step"`.',
      "Only a step with a `detail` or an `output` becomes a button; one with nothing to show stays a plain row, which keeps the tab order down to the steps worth opening.",
      'Each toggle carries `aria-expanded` and `aria-controls`, and the panel it opens is a `region` named by it — the WAI accordion pattern, including the optional arrow-key navigation between headers.',
      "Colour is never the only signal, which is what satisfies WCAG 1.4.1: every state also has its own glyph — a spinner, a tick, a cross, a dash, a pip — and appends a visually hidden label reading “Running”, “Done”, “Failed”, “Skipped” or “Queued”.",
      "A failed step additionally shifts its name to the critical hue and tints its console, so the failure is findable without opening every panel.",
      "State changes are announced once each through a single polite live region (`announce`), and the console itself is not live — a log writing itself line by line is unreadable through a screen reader, but “run_tests, Failed” is exactly what someone following the run needs.",
      "The console scrolls to its newest line only while the reader is already at the bottom, so reading back through output is never yanked forward.",
      "Nothing animates on mount: a trace rendered with a step already running shows that step open and its output whole, rather than replaying a run that happened before the page loaded.",
      "The one loop in the component — the marker's pulse and the caret — runs only while a tool is genuinely in flight, and stops when it resolves.",
      "Under `prefers-reduced-motion` every transition resolves at zero duration: panels open instantly, output arrives whole, and neither the pulse nor the caret runs.",
      "Both themes are covered by the tokens rather than by `dark:` variants, so the component keeps its contrast inside a forced-theme subtree.",
    ],
    keyboard: [
      {
        keys: ["Enter", "Space"],
        description: "Opens or closes the focused step, and pins it against `follow`.",
      },
      {
        keys: ["↓"],
        description: "Moves the focus to the next step that can be opened.",
      },
      {
        keys: ["↑"],
        description: "Moves the focus to the previous step that can be opened.",
      },
      {
        keys: ["Home", "End"],
        description: "Jumps to the first or last step that can be opened.",
      },
      {
        keys: ["Tab"],
        description:
          "Leaves the trace. Steps with nothing to show are skipped entirely, and an open panel adds nothing of its own unless you put a control in `detail`.",
      },
    ],
    props: [
      {
        name: "ToolTrace",
        props: [
          {
            name: "steps",
            type: "ToolTraceStep[]",
            required: true,
            description: "The tool calls to render, in order.",
          },
          {
            name: "label",
            type: "string",
            defaultValue: '"Run"',
            description:
              "Header title, and the accessible name of the list when the header is hidden.",
          },
          {
            name: "status",
            type: "string",
            description:
              "Overrides the header chip copy, which is otherwise rolled up from the steps.",
          },
          {
            name: "variant",
            type: '"card" | "plain"',
            defaultValue: '"card"',
            description:
              "Plain drops the surrounding rule, background and padding so the trace can sit inside your own container.",
          },
          {
            name: "showHeader",
            type: "boolean",
            defaultValue: "true",
            description: "Renders the title and status chip above the steps.",
          },
          {
            name: "size",
            type: '"sm" | "md"',
            defaultValue: '"md"',
            description: "Marker, type and spacing scale.",
          },
          {
            name: "expanded",
            type: "string[]",
            description:
              "Controlled disclosure — the ids of the open steps. Passing it hands the whole disclosure over to you, and turns follow off.",
          },
          {
            name: "defaultExpanded",
            type: "string[]",
            description:
              "Where an uncontrolled trace starts. Falls back to the steps that set defaultOpen.",
          },
          {
            name: "onExpandedChange",
            type: "(expanded: string[]) => void",
            description:
              "Fires with the new set when the reader opens or closes a step. Follow does not fire it — what it opens is derived from the steps you already own.",
          },
          {
            name: "multiple",
            type: "boolean",
            defaultValue: "true",
            description:
              "Allows more than one step to be open at a time. Off, the trace behaves like an accordion.",
          },
          {
            name: "follow",
            type: "boolean",
            defaultValue: "true",
            description:
              "Opens the step that starts running and closes it again when it resolves. Yields permanently on any step the reader opens or closes themselves, and is ignored while expanded is controlled.",
          },
          {
            name: "stream",
            type: "boolean",
            defaultValue: "true",
            description:
              "Reveals a running step's output a line at a time. Only a step that starts running after mount streams; one that was already running when the page loaded renders whole.",
          },
          {
            name: "lineSpeed",
            type: "number",
            defaultValue: "90",
            description: "Milliseconds per revealed line.",
          },
          {
            name: "maxConsoleHeight",
            type: "string",
            defaultValue: '"11rem"',
            description:
              "Height the console scrolls within. Any CSS length.",
          },
          {
            name: "announce",
            type: "boolean",
            defaultValue: "true",
            description:
              "Announces each step's state change through a polite live region. Turn it off when several traces share a page.",
          },
          {
            name: "footer",
            type: "React.ReactNode",
            description:
              "Content placed below a rule — an action, a note, a summary row.",
          },
          {
            name: "className",
            type: "string",
            description: "Merged onto the root element through `cn`.",
          },
        ],
      },
      {
        name: "ToolTraceStep",
        description: "Shape of a single entry in the `steps` array.",
        props: [
          {
            name: "id",
            type: "string",
            required: true,
            description:
              "Stable identity for the rendered list item, and the value reported by onExpandedChange.",
          },
          {
            name: "name",
            type: "string",
            required: true,
            description: "The tool that ran. Set in mono, because it is an identifier.",
          },
          {
            name: "summary",
            type: "string",
            description:
              "Its arguments in one line, set beside the name in the interface face.",
          },
          {
            name: "state",
            type: '"pending" | "running" | "done" | "failed" | "skipped"',
            defaultValue: '"pending"',
            description:
              "Picks the hue and the glyph: blue while running, green when it lands, red when it does not, grey for a step that is queued or was skipped.",
          },
          {
            name: "meta",
            type: "string",
            description:
              "Trailing meta, set with tabular figures — a duration, a token count.",
          },
          {
            name: "detail",
            type: "React.ReactNode",
            description:
              "Markup revealed under the row, above the console. A step with a detail or an output is the only kind that can be opened.",
          },
          {
            name: "output",
            type: "string[]",
            description:
              "The console body, one entry per line. Revealed a line at a time while the step is running.",
          },
          {
            name: "icon",
            type: "React.ReactNode",
            description:
              "Replaces the state glyph inside the marker. The ring, the rail and the hidden label keep carrying the state. Sized by the component, so pass a bare icon element.",
          },
          {
            name: "defaultOpen",
            type: "boolean",
            description: "Opens the step on first render.",
          },
        ],
      },
    ],
    usage: `import { ToolTrace } from "@/components/joinui/tool-trace"

export function Example() {
  return (
    <ToolTrace
      label="Agent run"
      steps={[
        {
          id: "read",
          name: "read_file",
          summary: "lib/registry/components.ts",
          state: "done",
          meta: "0.3s",
          output: ["→ 1096 lines, 38.2 kB"],
        },
        {
          id: "test",
          name: "run_tests",
          summary: "pnpm check",
          state: "running",
          output: ["✓ typecheck", "✓ lint"],
        },
        { id: "pr", name: "open_pull_request" },
      ]}
    />
  )
}`,
    customization: [
      {
        title: "Drive it from a real run",
        description:
          "The trace is stateless — it draws whatever the steps say — so streaming one is a matter of mapping your events onto states. Everything past a failure reads better as skipped than as queued, because those tools are never going to run.",
        code: `const steps = plan.map((tool, index) => ({
  id: tool.id,
  name: tool.name,
  summary: tool.args,
  meta: tool.duration,
  output: tool.stdout,
  state:
    index < cursor
      ? tool.error
        ? "failed"
        : "done"
      : failed
        ? "skipped"
        : index === cursor
          ? "running"
          : "pending",
}))

<ToolTrace label="Agent run" steps={steps} />`,
      },
      {
        title: "One panel at a time",
        description:
          "Off, multiple turns the trace into an accordion: opening a step folds the last one shut, which keeps a long chain of retrieval calls to a single screen.",
        code: `<ToolTrace
  label="Retrieval"
  size="sm"
  multiple={false}
  defaultExpanded={["search"]}
  steps={steps}
/>`,
      },
      {
        title: "Hold the panels open yourself",
        description:
          "Pass expanded and the disclosure is entirely yours — follow steps aside, and nothing opens or closes unless you say so. Useful when the open step has to survive a re-mount, or when it belongs in the URL.",
        code: `const [open, setOpen] = React.useState<string[]>(["test"])

<ToolTrace
  label="Agent run"
  steps={steps}
  expanded={open}
  onExpandedChange={setOpen}
/>`,
      },
      {
        title: "Let it sit still",
        description:
          "A finished run is a document, not a performance. Turn follow and stream off and every step renders exactly as its state says, which is what you want for a trace loaded from history.",
        code: `<ToolTrace
  label="Run 4812"
  steps={steps}
  follow={false}
  stream={false}
  defaultExpanded={steps.filter((step) => step.state === "failed").map((s) => s.id)}
/>`,
      },
      {
        title: "Give each tool its own glyph",
        description:
          "An icon replaces the state glyph while the ring, the rail and the hidden state label keep carrying the meaning. The component sizes it, so pass the element bare.",
        code: `import { FileText, PenLine, Search, TestTube } from "lucide-react"

<ToolTrace
  label="Run 4812"
  steps={[
    { id: "read", name: "read_file", state: "done", icon: <FileText /> },
    { id: "grep", name: "grep_search", state: "done", icon: <Search /> },
    { id: "edit", name: "edit_file", state: "done", icon: <PenLine /> },
    { id: "test", name: "run_tests", state: "failed", icon: <TestTube /> },
  ]}
/>`,
      },
      {
        title: "Retint the states, and the console",
        description:
          "The states read the component palette rather than literal colours, so a brand hue is a token override — no props to thread and no variants to add. The console surface is a wash of the theme's own ink over the card, which is what lets one declaration cover both themes; redeclare it only if you want a console that is a surface in its own right.",
        language: "css",
        code: `/* app/globals.css */
:root,
.light {
  /* A violet running state instead of the default blue. */
  --info: oklch(0.5 0.19 292);
  --info-soft: oklch(0.965 0.025 292);
  --info-foreground: oklch(0.99 0.005 292);

  /* Any CSS colour. The default is 4% of the foreground over whatever is behind it. */
  --tool-trace-console: oklch(0.21 0.011 48 / 0.04);
}

.dark {
  --info: oklch(0.76 0.15 292);
  --info-soft: oklch(0.255 0.06 292);
  --info-foreground: oklch(0.16 0.04 292);
  --tool-trace-console: oklch(0 0 0 / 0.25);
}`,
      },
    ],
    /**
     * Shipped with the registry item so `shadcn add` writes the palette into the
     * consumer's `globals.css`. Both themes are declared, which is what lets the
     * component avoid `dark:` variants entirely.
     */
    cssVars: {
      theme: {
        "color-info": "var(--info)",
        "color-info-soft": "var(--info-soft)",
        "color-info-foreground": "var(--info-foreground)",
        "color-positive": "var(--positive)",
        "color-positive-soft": "var(--positive-soft)",
        "color-positive-foreground": "var(--positive-foreground)",
        "color-critical": "var(--critical)",
        "color-critical-soft": "var(--critical-soft)",
        "color-critical-foreground": "var(--critical-foreground)",
        "radius-soft-sm": "0.5rem",
        "radius-soft": "0.75rem",
        "radius-soft-lg": "1.125rem",
      },
      light: {
        info: "#0068d1",
        "info-soft": "#e8f1fc",
        "info-foreground": "#ffffff",
        positive: "#1a7f37",
        "positive-soft": "#e6f4ea",
        "positive-foreground": "#ffffff",
        critical: "#d70015",
        "critical-soft": "#fdeaea",
        "critical-foreground": "#ffffff",
      },
      dark: {
        info: "#409cff",
        "info-soft": "#0c2541",
        "info-foreground": "#00152e",
        positive: "#30d158",
        "positive-soft": "#0d2b16",
        "positive-foreground": "#002910",
        critical: "#ff6961",
        "critical-soft": "#35100f",
        "critical-foreground": "#330000",
      },
    },
    related: ["agent-hive", "approval-gate", "status-timeline"],
    since: "2026-08-11",
    updated: "2026-08-24",
  }),

  defineComponent({
    name: "GlassCrest",
    slug: "glass-crest",
    title: "Glass Crest",
    description:
      "A hero section led by an arc of tinted glass discs, solved from a count and a spread, that assembles on mount and then answers only the pointer.",
    overview:
      "GlassCrest is the section a product opens with: a crescent of glass marks over the sentence that explains them. The crest is drawn rather than photographed — each disc is tinted glass with a soft top light, a shaded belly and a thin bright rim in its own accent, and the glyph stands on it as a relief, printed twice so the blurred copy underneath gives the extrusion its thickness. Nothing is an image, so a mark is any icon you pass and any colour you name, and the whole crest recolours with the page instead of being lit for one theme. The arc is geometry rather than layout: give it a count and a spread and it solves for the radius that fits the marks across their own box, the diameter that laps them by overlap, and the aspect ratio that leaves room for the bow — so three marks on a phone and eleven on a monitor are the same calculation, expressed entirely in percentages and needing no measurement at all. It moves only when something moves it. It assembles apex-first on mount — sprung, so each disc rises, goes a hair past its place on the arc and settles onto it, because a hero arriving is the one moment a page may perform — and after that it answers the pointer: the arc swings from a pivot below itself while the outer marks travel further than the inner ones, the disc under the cursor lifts on a spring of its own, and a mark that is pulled comes out of the pack on a leash while its neighbours part along the arc, then springs home on release. Pass onMarkSelect and every disc becomes a real button behind a single tab stop, pressing into the page under the hand, with the arrow keys walking the arc; a pull that never crossed the threshold is still a press.",
    category: "Marketing",
    tags: [
      "hero",
      "section",
      "landing",
      "glass",
      "arc",
      "crypto",
      "logos",
      "parallax",
      "marquee",
    ],
    status: "new",
    featured: true,
    dependencies: ["motion"],
    registryDependencies: ["utils"],
    files: [uiFile("glass-crest")],
    accessibility: [
      "The section is a landmark named by its own headline through `aria-labelledby`, so it is reachable by region rather than only by scrolling.",
      "The headline renders at the level you ask for — `headingLevel` — so a crest used twice on a page does not put two `h1`s on it.",
      "The arc is a list named by `crestLabel`, and every mark carries its `label` in the accessibility tree: as the button's `aria-label` when the crest is interactive, and as visually hidden text when it is not. A screen reader gets the names of all the assets, not a row of unlabelled decoration.",
      "Every layer of the glass — the wash, the tint, the specular, the cast shadow and both copies of the glyph — is `aria-hidden`. They are the drawing, and none of them is announced.",
      "With `onMarkSelect` the arc is a roving tabindex: an eleven-mark crest is one tab stop and the arrows move inside it, rather than eleven stops between the headline and the call to action.",
      "The hover caption under the arc is `aria-hidden`, because it repeats a name the marks already carry; it reserves its line at all times, so the headline never jumps when the cursor crosses the crest.",
      "The focus ring is drawn on the button rather than on the glass, so it traces the disc it belongs to and survives a forced-colours mode where the tint does not.",
      "Nothing loops. The crest performs once on mount and is otherwise still — every other movement is a response to the pointer or the caret, which is what keeps a hero from competing with the page it is heading.",
      "`prefers-reduced-motion` is honoured structurally rather than by shortening durations: the mount is not started at all, the parallax is never wired up and a disc cannot be pulled, leaving a still section that still works.",
      "Both themes are covered by the tokens rather than by `dark:` variants, so the component keeps its contrast inside a forced-theme subtree.",
    ],
    keyboard: [
      {
        keys: ["Tab"],
        description:
          "Enters the arc at the marked disc and leaves it again — the whole crest is one stop. Without onMarkSelect the arc is skipped entirely.",
      },
      {
        keys: ["→", "↓"],
        description: "Moves along the arc to the next mark.",
      },
      {
        keys: ["←", "↑"],
        description: "Moves along the arc to the previous mark.",
      },
      { keys: ["Home", "End"], description: "Jumps to the first or last mark." },
      {
        keys: ["Enter", "Space"],
        description: "Fires onMarkSelect with the focused mark.",
      },
    ],
    props: [
      {
        name: "GlassCrest",
        props: [
          {
            name: "marks",
            type: "GlassCrestMark[]",
            required: true,
            description: "The discs laid along the arc, left to right.",
          },
          {
            name: "headline",
            type: "React.ReactNode",
            required: true,
            description:
              "The display type. Wrap phrases in CrestQuiet to set them in the second voice.",
          },
          {
            name: "eyebrow",
            type: "React.ReactNode",
            description: "Short line above the headline, in the secondary colour.",
          },
          {
            name: "eyebrowIcon",
            type: "React.ReactNode",
            description:
              "Glyph before the eyebrow. Sized by the component, so pass a bare icon element.",
          },
          {
            name: "description",
            type: "React.ReactNode",
            description: "Supporting paragraph under the headline, held to 46 characters a line.",
          },
          {
            name: "actions",
            type: "React.ReactNode",
            description:
              "The call to action. CrestAction is the pill this section was drawn with, but anything goes here.",
          },
          {
            name: "spread",
            type: "number",
            defaultValue: "150",
            description:
              "Degrees the marks are laid across. It sets the bow and the span together — wider is a deeper arc — and is clamped to 1–340.",
          },
          {
            name: "overlap",
            type: "number",
            defaultValue: "0.3",
            description:
              "How far each disc laps the one beside it, as a fraction of its own diameter. It is what sets the disc size, since the gap between two centres is fixed by the arc. Clamped to 0–0.75.",
          },
          {
            name: "size",
            type: '"sm" | "md" | "lg"',
            defaultValue: '"md"',
            description:
              "Crest width and type ramp. The discs size themselves off the arc's box, so this is a max-width rather than a pixel budget.",
          },
          {
            name: "tilt",
            type: "boolean",
            defaultValue: "true",
            description:
              "Leans each disc to its own angle on the circle, so the crest reads as one curve rather than as a row of coins on a bend.",
          },
          {
            name: "parallax",
            type: "boolean",
            defaultValue: "true",
            description:
              "The crest answers the pointer: the arc swings from a pivot below itself and the outer marks travel furthest. Off, it never moves once it has assembled.",
          },
          {
            name: "drag",
            type: "boolean",
            defaultValue: "true",
            description:
              "A disc can be pulled out of the pack — neighbours part along the arc, and the same spring brings it home on release. Off, the marks only lift under the cursor.",
          },
          {
            name: "glow",
            type: "boolean",
            defaultValue: "true",
            description:
              "The wash of accent behind the arc — one soft radial per mark, placed at that mark's own position, so the colour behind the crest is the crest's colour.",
          },
          {
            name: "labels",
            type: '"hover" | "none"',
            defaultValue: '"hover"',
            description:
              "Prints the name of the disc under the cursor or the caret beneath the arc. The line is reserved either way, so nothing reflows.",
          },
          {
            name: "onMarkSelect",
            type: "(mark: GlassCrestMark) => void",
            description:
              "Passing it makes every disc a button behind one tab stop, and fires with the mark that was pressed.",
          },
          {
            name: "headingLevel",
            type: "1 | 2 | 3",
            defaultValue: "1",
            description: "Heading level of the display type, and of the section's label.",
          },
          {
            name: "crestLabel",
            type: "string",
            defaultValue: '"Featured"',
            description: "Accessible name of the arc.",
          },
          {
            name: "className",
            type: "string",
            description: "Merged onto the section through `cn`.",
          },
        ],
      },
      {
        name: "GlassCrestMark",
        description: "Shape of a single entry in the `marks` array.",
        props: [
          {
            name: "id",
            type: "string",
            required: true,
            description: "Stable identity for the rendered list item.",
          },
          {
            name: "label",
            type: "string",
            required: true,
            description:
              "What the mark is. Printed under the arc on hover, and the name assistive technology reads.",
          },
          {
            name: "icon",
            type: "React.ReactNode",
            description:
              "Drawn inside the disc, and printed twice so the blurred copy underneath gives it thickness. Solid shapes read best; the component sizes it, so pass the element bare.",
          },
          {
            name: "accent",
            type: "string",
            description:
              "Any CSS colour. Tints the glass, its rim, the shade under its belly, the shadow it casts and the wash behind it. Omit it and the disc falls back to the surrounding ink.",
          },
        ],
      },
      {
        name: "CrestQuiet",
        description:
          "The second voice inside a headline — lighter in weight and in ink. A registry component cannot ship a typeface, so the family is left as a custom property for a project that has a second face to give it.",
        props: [
          {
            name: "children",
            type: "React.ReactNode",
            required: true,
            description: "The phrase to set quietly.",
          },
          {
            name: "className",
            type: "string",
            description: "Merged onto the span through `cn`.",
          },
        ],
      },
      {
        name: "CrestAction",
        description:
          "The capsule the section was drawn with: a 44px solid-ink pill with a chevron.",
        props: [
          {
            name: "children",
            type: "React.ReactNode",
            required: true,
            description: "Copy on the pill.",
          },
          {
            name: "href",
            type: "string",
            description: "Renders an anchor instead of a button, so the action is a real link.",
          },
          {
            name: "onClick",
            type: "() => void",
            description: "Fires when the pill is pressed, in its button form.",
          },
        ],
      },
    ],
    usage: `import {
  CrestAction,
  CrestQuiet,
  GlassCrest,
} from "@/components/joinui/glass-crest"
import { Sparkle } from "lucide-react"

const marks = [
  { id: "prism", label: "Prism", accent: "#2f7a63", icon: <PrismMark /> },
  { id: "obol", label: "Obol", accent: "#dda15e", icon: <ObolMark /> },
  { id: "helix", label: "Helix", accent: "#5cc396", icon: <HelixMark /> },
  { id: "azimuth", label: "Azimuth", accent: "#8fa2ee", icon: <AzimuthMark /> },
]

export function Example() {
  return (
    <GlassCrest
      marks={marks}
      crestLabel="Supported assets"
      eyebrow="Easy to explore"
      eyebrowIcon={<Sparkle />}
      headline={
        <>
          A simple <CrestQuiet>approach to the complex</CrestQuiet> world of{" "}
          <CrestQuiet>digital assets</CrestQuiet>
        </>
      }
      description="No special knowledge required. It is easy to use and open to anyone who wants to put their savings to work."
      actions={<CrestAction href="/docs">Learn more</CrestAction>}
    />
  )
}`,
    customization: [
      {
        title: "Bring your own marks",
        description:
          "An icon is any node, so the crest carries real brand marks as inline SVG rather than an icon-set approximation. Draw them as solid shapes: the disc prints each glyph twice — once blurred and offset underneath — and a hairline stroke has nothing to cast, so it reads as a sticker instead of an extrusion.",
        code: `const marks = [
  {
    id: "prism",
    label: "Prism",
    accent: "#2f7a63",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 1.5 19.2 12 12 16.2 4.8 12z" />
        <path d="M12 17.7 19.2 13.5 12 22.5 4.8 13.5z" opacity={0.72} />
      </svg>
    ),
  },
]`,
      },
      {
        title: "Reshape the arc",
        description:
          "Two numbers own the whole drawing, and they are solved rather than guessed. spread is the angle the marks are laid across, so it sets the span and the bow together; overlap is how far a disc laps its neighbour, which is what fixes the disc size once the arc has fixed the spacing. A wide spread and a heavy overlap give the deep shingled crescent; a shallow spread and a light overlap give a near-flat row.",
        code: `{/* The default: a deep crescent of overlapping coins. */}
<GlassCrest marks={marks} spread={150} overlap={0.3} headline={headline} />

{/* A shallow bow, discs barely touching. */}
<GlassCrest marks={marks} spread={72} overlap={0.12} headline={headline} />

{/* A tight ring of small marks. */}
<GlassCrest marks={marks} spread={260} overlap={0.42} size="sm" headline={headline} />`,
      },
      {
        title: "Make it a picker",
        description:
          "onMarkSelect turns the scenery into a control: every disc becomes a real button, the arc becomes a single tab stop with the arrows walking it, and the label of whatever is focused prints under the crest. Nothing else about the section changes.",
        code: `const [asset, setAsset] = React.useState(marks[0])

<GlassCrest
  marks={marks}
  crestLabel="Pick an asset"
  headline={<>Start with <CrestQuiet>{asset.label}</CrestQuiet></>}
  onMarkSelect={setAsset}
  actions={<CrestAction onClick={() => open(asset.id)}>Continue</CrestAction>}
/>`,
      },
      {
        title: "Let it sit still",
        description:
          "The crest performs once on mount and then answers only the pointer, which is already quiet — but a hero above a page that moves on its own should not move at all. Turning parallax and drag off leaves the arc fixed after it assembles; dropping the glow and the lean leaves the discs upright on bare paper.",
        code: `<GlassCrest
  marks={marks}
  headline={headline}
  parallax={false}
  drag={false}
  tilt={false}
  glow={false}
  labels="none"
/>`,
      },
      {
        title: "Give the headline a second face",
        description:
          "CrestQuiet is the other half of the sentence. A registry component has no business shipping a typeface, so out of the box the difference is weight and ink — which works in any project. Point the custom property at a face you already load and the same markup gets the serif the design was drawn with.",
        language: "css",
        code: `/* app/globals.css */
:root {
  --glass-crest-quiet-font: var(--font-instrument-serif), Georgia, serif;
}`,
      },
      {
        title: "Tune the material",
        description:
          "The glass is three custom properties rather than three props, because they are a decision about the surface the component was installed onto rather than about any one crest. The frost is a wash of the theme's own ink, which is what lets a single value serve both themes; the sheen and the glyph are near-white in both, because glass is lit from above whatever colour the room is. If your accents are pale, bring the glyph down rather than threading a second colour through every mark.",
        language: "css",
        code: `/* app/globals.css */
:root {
  /* The frosting behind the tint. */
  --glass-crest-frost: color-mix(in oklab, var(--foreground) 5%, transparent);
  /* The light on the top edge and the specular. */
  --glass-crest-sheen: oklch(1 0 0 / 0.55);
  /* The face of the extruded glyph. */
  --glass-crest-glyph: oklch(0.985 0.002 90);
}

.dark {
  --glass-crest-sheen: oklch(1 0 0 / 0.4);
}`,
      },
    ],
    related: ["focus-stack", "agent-hive"],
    since: "2026-08-16",
    updated: "2026-08-24",
  }),
  defineComponent({
    name: "CarbonCopy",
    slug: "carbon-copy",
    title: "Carbon Copy",
    description:
      "A headline that is set, then copied: the first line inks up, and each line after it peels off the last with the changed words turning over.",
    overview:
      "CarbonCopy is the sentence a product opens with, made with the type itself. The first line is set as a hairline and inked — the weight of the letters rises from the thinnest cut of the face to the one the line rests at, so the words are seen to fill rather than to appear. Then a copy is taken: the next line starts exactly on top of the first, identical to it, and travels down one line to its place, lifting a little on the way and seating with a spring. While it travels, the words that differ turn over in windows — the old word rolls down and out, the new one drops in from above, the way a counter turns — so the copy lands already reading as the next line, and a third line is a copy of the second. It is built for the headline whose second line is a revision of its first: copy, keep; build fast, build right. The movement is the meaning, which is what keeps it from being an effect. Every window is measured from the rendered glyphs, so the copy lies on the original to the pixel in any face at any size, and the finished line is set the way it would have been set on its own. It plays once, when it is scrolled into view or when it mounts, and hands you a callback on its last seat so the rest of the section can be cued from it rather than from a timer.",
    category: "Text Effects",
    tags: [
      "headline",
      "hero",
      "typography",
      "variable-font",
      "counter",
      "roll",
      "reveal",
      "animated",
    ],
    status: "new",
    featured: true,
    dependencies: ["motion"],
    registryDependencies: ["utils"],
    files: [uiFile("carbon-copy")],
    accessibility: [
      "The lines are rendered as plain text inside the element you ask for — `as` — so the headline is a real heading at the level the page needs, and a second instance on the same page can be an `h2`.",
      "What is read is what is finally seen. The outgoing word in each window is `aria-hidden`, so assistive technology gets the finished line and never the one it was copied from.",
      "Nothing is hidden from the accessibility tree while it moves: a copy waiting for its turn is transparent, not `display: none`, so a reader who arrives mid-animation still finds every line.",
      "The window's edges are a mask, not an overflow clip, and they come off once the word has turned, so a finished line is unmasked text that reflows, selects and zooms like any other.",
      "It plays once and stops. Nothing loops, nothing responds to the pointer, and there is no timer left running after the last copy has seated.",
      "`prefers-reduced-motion` is honoured structurally: no line moves, nothing is measured, the outgoing words are not rendered at all, and `onComplete` fires at once so whatever is cued from it still appears.",
      "The ink is a weight, not a colour, so the contrast of the finished line is the contrast of your text and is never reduced by the entrance.",
      "Both themes are covered by the page's own text colour rather than by anything the component sets, so it keeps its contrast inside a forced-theme subtree.",
    ],
    keyboard: [],
    props: [
      {
        name: "CarbonCopy",
        props: [
          {
            name: "lines",
            type: "readonly string[]",
            required: true,
            description:
              "The lines, in the order they are made. The first is set; each one after it is a copy of the one before, with the words that differ turned over. Lines with the same number of words turn over word by word; lines with different counts turn over as a whole.",
          },
          {
            name: "as",
            type: '"h1" | "h2" | "h3" | "h4" | "p" | "div"',
            defaultValue: '"h1"',
            description: "The element the lines are set in.",
          },
          {
            name: "align",
            type: '"start" | "center" | "end"',
            defaultValue: '"center"',
            description:
              "Which edge the lines hang from. A copy lies on its original whichever it is.",
          },
          {
            name: "ink",
            type: "boolean",
            defaultValue: "true",
            description:
              "Whether the first line inks up from a hairline. Off, the first line is simply there and the copy is the whole event — the right choice on a static face, which can only step between the weights it has.",
          },
          {
            name: "inkFrom",
            type: "number",
            defaultValue: "100",
            description: "The weight the ink starts from.",
          },
          {
            name: "weight",
            type: "number",
            defaultValue: "600",
            description:
              "The weight the lines rest at, and the ink ends at. Set as the element's font-weight, so a className need not repeat it.",
          },
          {
            name: "trigger",
            type: '"view" | "mount"',
            defaultValue: '"view"',
            description:
              "Play when three fifths of the element has been scrolled into view, or as soon as it mounts. Either way it plays once.",
          },
          {
            name: "timing",
            type: "Partial<CarbonCopyTiming>",
            description:
              "Overrides for the tempo, in milliseconds. Anything you leave out keeps its default.",
          },
          {
            name: "onComplete",
            type: "() => void",
            description:
              "Fires once the last copy has seated — or at once, under reduced motion — so what follows the headline can be cued from it.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Merged onto the element through `cn`. Size, leading and tracking are yours to set; the component sets only the weight.",
          },
        ],
      },
      {
        name: "CarbonCopyTiming",
        description: "Shape of the `timing` prop. All values are milliseconds.",
        props: [
          {
            name: "delay",
            type: "number",
            defaultValue: "0",
            description: "Before anything starts.",
          },
          {
            name: "ink",
            type: "number",
            defaultValue: "1100",
            description: "How long the first line takes to ink up from a hairline.",
          },
          {
            name: "copy",
            type: "number",
            defaultValue: "800",
            description: "How long a copy takes to travel down one line and seat.",
          },
          {
            name: "roll",
            type: "number",
            defaultValue: "550",
            description: "How long a word takes to turn over in its window.",
          },
          {
            name: "pause",
            type: "number",
            defaultValue: "150",
            description: "The beat between one movement ending and the next beginning.",
          },
        ],
      },
    ],
    usage: `import { CarbonCopy } from "@/components/joinui/carbon-copy"

export function Example() {
  return (
    <CarbonCopy
      lines={["Copy the code.", "Keep the code."]}
      className="text-[clamp(2.5rem,6vw,5rem)] leading-none tracking-[-0.042em]"
    />
  )
}`,
    customization: [
      {
        title: "Take more than one copy",
        description:
          "Every line after the first is a copy of the one before it, taken a beat after that one has seated. Only the words that differ turn over, so keep the lines the same shape and let one word carry the change — three revisions of a sentence read as one thought sharpening, where three different sentences read as a slideshow.",
        code: `<CarbonCopy
  as="h2"
  lines={["Build it fast.", "Build it right.", "Build it once."]}
  className="text-5xl leading-none tracking-tight"
/>`,
      },
      {
        title: "Skip the ink",
        description:
          "The ink is drawn from the weights between the ones a face ships, which only a variable font has. On a static face the browser steps between the cuts it does have, and a headline that snaps from thin to bold is not what the ink means. Turn it off and the first line is simply there; the copy is the whole event, which at body size is often the better proportion anyway.",
        code: `<CarbonCopy
  as="p"
  align="start"
  ink={false}
  weight={500}
  lines={["Deploys in seconds.", "Rolls back in one click."]}
  className="text-xl leading-tight text-muted-foreground"
/>`,
      },
      {
        title: "Set the tempo",
        description:
          "Five numbers own the clock, and the movement is written against them rather than in fixed durations, so a slower copy is still the same copy. A hero can afford a longer ink and a heavier seat; a line inside a card wants the defaults or quicker.",
        code: `<CarbonCopy
  lines={["Ship on Friday.", "Sleep on Friday."]}
  timing={{ delay: 400, ink: 1400, copy: 950, roll: 650, pause: 240 }}
/>`,
      },
      {
        title: "Cue the rest of the section from it",
        description:
          "A headline that performs should be the one thing performing. onComplete fires on the last seat — at once under reduced motion — so the sentence and the call to action under it can be set down after the copy has landed instead of racing it on a timer that has to be kept in step by hand.",
        code: `const [settled, setSettled] = React.useState(false)

<CarbonCopy
  trigger="mount"
  lines={["Copy the code.", "Keep the code."]}
  onComplete={() => setSettled(true)}
/>
<p
  className={cn(
    "transition-[opacity,translate] duration-700",
    settled ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
  )}
>
  Animated React components that install into your repo and stay there.
</p>`,
      },
      {
        title: "Play it again",
        description:
          "It has no notion of playing twice, and it should not — a headline is set once. When a demo or a route change needs it to run again, remount it: a new key is a fresh instance, measured and timed from nothing.",
        code: `const [take, setTake] = React.useState(0)

<CarbonCopy key={take} lines={lines} />
<button onClick={() => setTake((n) => n + 1)}>Replay</button>`,
      },
    ],
    related: ["glass-crest", "focus-stack"],
    since: "2026-09-07",
  }),
  defineComponent({
    name: "ApprovalGate",
    slug: "approval-gate",
    title: "Approval Gate",
    description:
      "An inline request from an agent to run a command: the tool, the command, a clock that holds while you read, and two keys to answer with.",
    overview:
      "ApprovalGate is the moment an agent stops and asks. Where ToolTrace is what a run looks like from the inside, this is the one step in it that cannot happen without a person: the tool it wants, the command it would give, and two ways to answer. At rest it is a still card, and a quiet one — a title, a word beside it, the command on a wash of the page's own ink, and the two answers. The one thing that moves while it waits is the clock, a ring around the marker draining clockwise from twelve with the seconds left set inside it, and it holds whenever the reader is plainly reading: pointer over the card, focus inside it, or the card scrolled out of view, because a timeout is a safety net for a gate nobody is looking at rather than a race against the person in front of it. Hue is spent only where there is risk. A request that cannot break anything waits in the page's own ink with the word “Awaiting” beside it; one that might waits in caution and says so; one that will waits in critical and says “Destructive”. A decision is one move each way: allowing lets the buttons go and sets a tick in the ring; denying draws a strike through the command, left to right, and takes the ink out of it as it goes; letting the clock run out does neither — the ring goes quiet, the command dims, and the word says so. The keys are declared on the buttons through aria-keyshortcuts and shown beside the labels only while they would actually work, every outcome carries a glyph and a spoken word as well as a hue, and the whole thing resolves instantly under prefers-reduced-motion.",
    category: "Feedback",
    tags: [
      "ai",
      "agent",
      "permission",
      "confirm",
      "consent",
      "countdown",
      "timer",
      "command",
      "shortcut",
      "prompt",
    ],
    status: "new",
    featured: true,
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["utils"],
    files: [uiFile("approval-gate")],
    accessibility: [
      "The gate is a `group` named by its title, with the `label` — “Approval” by default — spoken first, so a screen reader hears “Approval: Reinstall the dependencies” before anything else.",
      "Its arrival is announced. A live region reports changes rather than content that was there on load, so the request is written into it a frame after the gate renders — which is what gets a gate that appears mid-conversation announced at all — and the outcome replaces it once there is one.",
      "Both answers are real `button` elements, and each declares its keys through `aria-keyshortcuts`, which is the attribute assistive technology reads shortcuts from. The hint set after each label is decoration and hidden; it is shown only while the keys would work — always for global keys, otherwise once focus is inside the gate — so it never promises a key that does nothing.",
      "The keys never fight the buttons: a key that would activate the focused button anyway — Enter, Space — is left to it, so an answer is never given twice, and a shortcut typed into a field is left alone entirely.",
      "The countdown is a `timer` whose visible number is followed by a hidden “of 30 seconds left”, and it is not live: a clock announcing every second is noise, and the time allowed is already in the announcement.",
      "A time limit on a decision is only acceptable if the person can defeat it, which is WCAG 2.2.1. The clock holds while focus is inside the gate, so a keyboard user who has reached the buttons is never timed out of them, and it holds under the pointer for the same reason. Leave `timeout` unset and there is no limit at all.",
      "Colour is never the only signal, which satisfies WCAG 1.4.1: the risk is a word in a capsule beside the title as well as a hue, and every outcome is a glyph in the ring and a word beside the title — a tick, a cross, an hourglass; “Allowed”, “Denied”, “Expired”.",
      "A denied command is struck through, not merely dimmed, so the refusal survives a monochrome print. The struck copy is a second rendering laid over the first and hidden from assistive technology; the plain text underneath is what gets read, and it is the text you can select.",
      "Focus is kept. When a decision removes the buttons, focus that was on one of them is handed to the gate itself rather than dropped to the document — the gate is focusable for that reason, and so that the keys work after a click on it.",
      "The card does not change height under a decision: the row the answers sat in stays, with the tool and its meta still in it, so nothing below the gate jumps as it resolves.",
      "The clock runs on the frame loop, so it stops in a background tab and picks up where it left off, and each step is capped so that one long frame on return cannot expire a gate the reader never saw.",
      "Nothing animates on mount: a gate rendered with its outcome already known is a still drawing, and a struck command does not strike itself again on load.",
      "Under `prefers-reduced-motion` every transition resolves at zero duration — the ring steps once a second instead of sweeping, the strike appears whole, and the answers simply go.",
      "Both themes are covered by the tokens rather than by `dark:` variants, so the component keeps its contrast inside a forced-theme subtree.",
    ],
    keyboard: [
      {
        keys: ["Y"],
        description: "Allows. The default; set your own through `shortcuts`.",
      },
      {
        keys: ["N", "Esc"],
        description: "Denies.",
      },
      {
        keys: ["Tab"],
        description:
          "Moves between Deny and Allow. The gate itself is never a tab stop — it takes focus only from a click, from `autoFocus`, or when a decision removes the button that had it — so it adds nothing to the page's tab order.",
      },
      {
        keys: ["Enter", "Space"],
        description:
          "Activates the focused button, as a button does. Never read as a shortcut while a button has focus, so nothing is answered twice.",
      },
    ],
    props: [
      {
        name: "ApprovalGate",
        props: [
          {
            name: "title",
            type: "string",
            required: true,
            description: "What the agent wants to do, in a few words. Names the group.",
          },
          {
            name: "reason",
            type: "React.ReactNode",
            description: "Why it wants to. One line under the title, in the muted face.",
          },
          {
            name: "tool",
            type: "string",
            description:
              "The tool the agent would call — bash, git, fetch. Set in mono under the command.",
          },
          {
            name: "command",
            type: "string | string[]",
            description:
              "The command itself. An array is one entry per line; a long entry wraps. Leave it out for a request that is not a command.",
          },
          {
            name: "meta",
            type: "string",
            description:
              "Set beside the tool under the command — a working directory, a branch, a host.",
          },
          {
            name: "prefix",
            type: "string",
            description:
              "A prompt glyph set before each line — `$`, `›`. Kept out of the selection, so a copied command does not arrive with it, and out of the strike.",
          },
          {
            name: "risk",
            type: '"low" | "medium" | "high"',
            defaultValue: '"low"',
            description:
              "Picks the hue and the word in the capsule beside the title: the page's own ink and “Awaiting”, caution and “Caution”, critical and “Destructive”.",
          },
          {
            name: "riskLabel",
            type: "string",
            description: "Overrides the word in the capsule beside the title while the gate waits.",
          },
          {
            name: "icon",
            type: "React.ReactNode",
            description:
              "Replaces the marker's pip while the gate waits without a clock. Sized by the component, so pass a bare icon element.",
          },
          {
            name: "timeout",
            type: "number",
            description:
              "Milliseconds the reader has before the gate expires on its own. Unset, it waits for as long as it takes.",
          },
          {
            name: "pauseWhileReading",
            type: "boolean",
            defaultValue: "true",
            description:
              "Holds the clock while the pointer is over the gate or focus is inside it. The clock always holds while the gate is off screen.",
          },
          {
            name: "decision",
            type: '"allow" | "deny" | "expire" | null',
            description:
              "Controlled outcome. `null` is a gate still waiting; setting it back to `null` asks again, with the clock re-armed.",
          },
          {
            name: "defaultDecision",
            type: '"allow" | "deny" | "expire" | null',
            defaultValue: "null",
            description: "Where an uncontrolled gate starts.",
          },
          {
            name: "onDecision",
            type: '(decision: "allow" | "deny" | "expire") => void',
            description:
              "Fires with what was decided — by hand, by key, or by the clock, which reports `expire`.",
          },
          {
            name: "allowLabel",
            type: "string",
            defaultValue: '"Allow"',
            description: "The label of the button that says yes.",
          },
          {
            name: "denyLabel",
            type: "string",
            defaultValue: '"Deny"',
            description: "The label of the button that says no.",
          },
          {
            name: "shortcuts",
            type: "{ allow?: string[]; deny?: string[] }",
            defaultValue: '{ allow: ["y"], deny: ["n", "Escape"] }',
            description:
              "The keys. A single character matches in either case; anything else is compared to `event.key` exactly. The first of each list is the hint shown after the button's label.",
          },
          {
            name: "hotkeys",
            type: '"focus" | "global" | "off"',
            defaultValue: '"focus"',
            description:
              "Where the keys are listened for: inside the gate, anywhere on the page, or nowhere. Global leaves fields alone and stops listening once the gate has resolved.",
          },
          {
            name: "autoFocus",
            type: "boolean",
            defaultValue: "false",
            description:
              "Focuses the gate on mount so the keys work at once. Off by default, because a gate that arrives mid-conversation should not pull focus from what the reader was doing.",
          },
          {
            name: "label",
            type: "string",
            defaultValue: '"Approval"',
            description: "The first word of the accessible name, and of the announcement.",
          },
          {
            name: "announce",
            type: "boolean",
            defaultValue: "true",
            description:
              "Announces the request and its outcome through a polite live region. Turn it off for a gate rendered at rest, or when several share a page.",
          },
          {
            name: "footer",
            type: "React.ReactNode",
            description: "Content placed below a rule — a note, a link to the run.",
          },
          {
            name: "variant",
            type: '"card" | "plain"',
            defaultValue: '"card"',
            description:
              "Plain drops the surrounding rule, background and padding so the gate can sit inside your own container.",
          },
          {
            name: "size",
            type: '"sm" | "md"',
            defaultValue: '"md"',
            description: "Marker, type, button and spacing scale.",
          },
          {
            name: "className",
            type: "string",
            description: "Merged onto the root element through `cn`.",
          },
        ],
      },
    ],
    usage: `import { ApprovalGate } from "@/components/joinui/approval-gate"

export function Example() {
  return (
    <ApprovalGate
      title="Reinstall the dependencies"
      reason="The lockfile no longer matches node_modules."
      tool="bash"
      meta="~/join-ui"
      prefix="$"
      command="rm -rf node_modules .next && pnpm install"
      risk="high"
      timeout={30_000}
      onDecision={(decision) => {
        if (decision === "allow") run()
      }}
    />
  )
}`,
    customization: [
      {
        title: "Wire it into a run",
        description:
          "The gate knows nothing about the run — it reports what was decided and draws what you tell it — so wiring it into an agent loop is a matter of resolving the pending tool call from onDecision. Expire is the third answer and it is a no: treat it as a deny unless your policy says otherwise. Keep decision controlled, so a gate that survives a re-render still shows what was chosen, and so asking again is a matter of clearing it.",
        code: `const [decision, setDecision] = React.useState<ApprovalGateDecision | null>(null)

<ApprovalGate
  title={request.title}
  reason={request.reason}
  tool={request.tool}
  command={request.command}
  risk={request.risk}
  timeout={60_000}
  decision={decision}
  onDecision={(next) => {
    setDecision(next)
    resume(request.id, next === "allow")
  }}
/>`,
      },
      {
        title: "Answer from anywhere",
        description:
          "In a console-shaped app the reader expects Enter to say yes without first finding the card. Global keys listen on the document while the gate waits and leave anything typed into a field alone, and the hints stay on because the keys are always live. Pair them with the keys your shell would use, and let the gate take focus on arrival so the outline shows where an answer is going.",
        code: `<ApprovalGate
  title="Run the test suite"
  tool="bash"
  command="pnpm test"
  hotkeys="global"
  autoFocus
  shortcuts={{ allow: ["Enter", "y"], deny: ["Escape", "n"] }}
/>`,
      },
      {
        title: "No clock, no hurry",
        description:
          "A request that cannot break anything has no business expiring. Leave timeout unset and the gate waits in the page's own ink for as long as it takes, with an icon of your own in the marker instead of the pip. Small and plain, it sits inside a message bubble or a sidebar without bringing a card of its own.",
        code: `import { Globe } from "lucide-react"

<ApprovalGate
  size="sm"
  variant="plain"
  title="Read the open pull requests"
  tool="fetch"
  meta="read-only"
  command="GET https://api.github.com/repos/d1maash/join-ui/pulls?state=open"
  icon={<Globe />}
  risk="low"
/>`,
      },
      {
        title: "Say what the answer does",
        description:
          "“Allow” and “Deny” are the honest defaults, but for a request with consequences the buttons read better when they name them, and the word beside the title can be the consequence too. The hue and the ring stay with the risk; only the words change.",
        code: `<ApprovalGate
  title="Rewrite the remote history"
  tool="git"
  meta="main"
  prefix="$"
  command="git push --force origin main"
  risk="high"
  riskLabel="Irreversible"
  allowLabel="Push anyway"
  denyLabel="Keep history"
/>`,
      },
      {
        title: "Render the receipt",
        description:
          "A gate loaded from history is a document, not a question. Pass the decision it ended with and it renders at rest — struck through if it was denied, quietened if it lapsed — with no buttons, no clock and, with announce off, nothing said. Nothing replays on mount.",
        code: `<ApprovalGate
  size="sm"
  variant="plain"
  title="Publish the package"
  tool="bash"
  command={["pnpm build", "pnpm publish --access public"]}
  risk="medium"
  timeout={20_000}
  decision="expire"
  announce={false}
/>`,
      },
      {
        title: "Retint the risks, and the surface",
        description:
          "The hues read the component palette rather than literal colours, so a brand's warning colour is a token override — no props to thread and no variants to add. The command's surface is a wash of the theme's own ink over the card, which is what lets one declaration cover both themes; redeclare it only if you want a console that is a surface in its own right.",
        language: "css",
        code: `/* app/globals.css */
:root,
.light {
  /* An amber caution instead of the default ochre. */
  --caution: oklch(0.6 0.15 60);
  --caution-soft: oklch(0.965 0.04 70);
  --caution-foreground: oklch(0.99 0.008 60);

  /* Any CSS colour. The default is 4% of the foreground over whatever is behind it. */
  --approval-gate-command: oklch(0.21 0.011 48 / 0.04);
}

.dark {
  --caution: oklch(0.84 0.14 70);
  --caution-soft: oklch(0.27 0.05 60);
  --caution-foreground: oklch(0.18 0.035 60);
  --approval-gate-command: oklch(0 0 0 / 0.25);
}`,
      },
    ],
    /**
     * Shipped with the registry item so `shadcn add` writes the palette into the
     * consumer's `globals.css`. Both themes are declared, which is what lets the
     * component avoid `dark:` variants entirely.
     */
    cssVars: {
      theme: {
        "color-positive": "var(--positive)",
        "color-positive-soft": "var(--positive-soft)",
        "color-positive-foreground": "var(--positive-foreground)",
        "color-caution": "var(--caution)",
        "color-caution-soft": "var(--caution-soft)",
        "color-caution-foreground": "var(--caution-foreground)",
        "color-critical": "var(--critical)",
        "color-critical-soft": "var(--critical-soft)",
        "color-critical-foreground": "var(--critical-foreground)",
        "radius-soft-sm": "0.5rem",
        "radius-soft": "0.75rem",
        "radius-soft-lg": "1.125rem",
      },
      light: {
        positive: "#1a7f37",
        "positive-soft": "#e6f4ea",
        "positive-foreground": "#ffffff",
        caution: "#b05a00",
        "caution-soft": "#fdf1e1",
        "caution-foreground": "#ffffff",
        critical: "#d70015",
        "critical-soft": "#fdeaea",
        "critical-foreground": "#ffffff",
      },
      dark: {
        positive: "#30d158",
        "positive-soft": "#0d2b16",
        "positive-foreground": "#002910",
        caution: "#ffb340",
        "caution-soft": "#2f2208",
        "caution-foreground": "#2b1700",
        critical: "#ff6961",
        "critical-soft": "#35100f",
        "critical-foreground": "#330000",
      },
    },
    related: ["tool-trace", "agent-hive"],
    since: "2026-09-10",
  }),
  defineComponent({
    name: "ProofOfWork",
    slug: "proof-of-work",
    title: "Proof of Work",
    description:
      "Thinking indicators that do real work: six animated marks, each running an actual algorithm and settling on its answer when the thinking stops.",
    overview:
      "ProofOfWork is a family of marks for the time a model spends thinking, and instead of acting busy each of them is. One sorts five bars with a shaker sort. One solves the Tower of Hanoi, seven moves a crossing. One flies a glider through Conway's Game of Life on a board whose edges meet, one runs a three-state busy-beaver Turing machine until it halts, one searches a tree depth-first and backs out of the dead ends, and one rolls down a loss curve by gradient descent, overshooting the floor a little less each step. None of the frames are drawn by hand: when the file loads it runs each algorithm and keeps what happened, and the mark plays that back, so what you watch is a recording of work rather than a loop made to look like it. Because the work is real, it has an end. Turn active off and the mark does not vanish or freeze mid-stride — it settles on the answer its algorithm was heading for and holds it: the bars in order, the tower rebuilt, the machine halted, the path to the leaf lit. The element that said “thinking” becomes the one that says “thought”, which is what lets it stay in the transcript as the record of the step. All six are drawn on one 24-unit grid in currentColor, with one weight and two opacities, so they sit beside each other and beside a line of text as a set, and they change nothing but transform and opacity. There is no dependency beyond React: one timer per mark, waiting only on the current beat.",
    category: "Feedback",
    tags: [
      "ai",
      "agent",
      "thinking",
      "loader",
      "spinner",
      "indicator",
      "icon",
      "algorithm",
      "streaming",
      "animated",
    ],
    status: "new",
    featured: true,
    dependencies: [],
    registryDependencies: ["utils"],
    files: [uiFile("proof-of-work")],
    accessibility: [
      "Decorative by default. Without a `label` the mark is `aria-hidden`, which is right wherever a visible line such as “Thinking…” sits beside it — the words are read once, not twice.",
      'Pass `label` when the mark stands alone and it becomes an image with that name: `role="img"` and `aria-label`. Change the label along with `active` so the name follows the state.',
      "State is never carried by colour. Working and finished are different drawings — bars out of order and in it, a tower in pieces and rebuilt — in the same ink.",
      "`prefers-reduced-motion` is honoured structurally: no timer is started and nothing moves. A working mark holds one frame from the middle of its problem and a finished one holds its answer, so the two states stay distinguishable with motion off.",
      "Nothing flashes. The quickest beat is longer than a tenth of a second and changes a few percent of a 20-pixel square, well clear of the three-flashes threshold.",
      "The mark is drawn in `currentColor`, so its contrast is the contrast of the text it sits in, in either theme and inside a forced-theme subtree. The dimmed parts are furniture — a peg, a wire, a cell not yet reached — and nothing a reader needs is drawn only in them.",
      "It takes no focus and answers no pointer, so it adds nothing to the tab order of the message it sits in.",
      "The preference is read through a store with a server snapshot, so the server's markup and the client's first render agree and the still frame arrives without a hydration mismatch.",
    ],
    keyboard: [],
    props: [
      {
        name: "ProofOfWork",
        props: [
          {
            name: "mark",
            type: '"sort" | "hanoi" | "life" | "tape" | "branch" | "descent"',
            defaultValue: '"sort"',
            description:
              "Which piece of work the mark does. A shaker sort, the Tower of Hanoi, a Game of Life glider, a busy-beaver Turing machine, a depth-first search, or gradient descent. Changing it starts the new mark from its first beat.",
          },
          {
            name: "active",
            type: "boolean",
            defaultValue: "true",
            description:
              "Whether the work is still going. Turned off, the mark settles on its answer and holds it; turned back on, it starts again from the top.",
          },
          {
            name: "size",
            type: "number | string",
            description:
              'The edge of the square the mark fills. A number is pixels, a string is any CSS length — `"1em"` ties it to the text. Left out, the mark is 1.25rem and a `size-*` class can resize it.',
          },
          {
            name: "speed",
            type: "number",
            defaultValue: "1",
            description:
              "Tempo. Every hold and every transition is divided by it, so the motion keeps its shape at any pace.",
          },
          {
            name: "label",
            type: "string",
            description:
              "The accessible name. Left out, the mark is decorative and hidden from assistive technology.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Merged onto the wrapping span through `cn`. Size and colour are yours: the mark is drawn in `currentColor`.",
          },
        ],
      },
      {
        name: "PROOF_OF_WORK_MARKS",
        description:
          "The six mark names as a readonly tuple, for a picker, a rotation, or a type guard. `ProofOfWorkMark` is its element type.",
        props: [
          {
            name: "[index]",
            type: "ProofOfWorkMark",
            description:
              '`"sort"`, `"hanoi"`, `"life"`, `"tape"`, `"branch"`, `"descent"` — in the order the docs show them.',
          },
        ],
      },
    ],
    usage: `import { ProofOfWork } from "@/components/joinui/proof-of-work"

export function Example({ thinking }: { thinking: boolean }) {
  return (
    <p className="flex items-center gap-2 text-sm">
      <ProofOfWork mark="hanoi" active={thinking} />
      {thinking ? "Thinking…" : "Thought it through"}
    </p>
  )
}`,
    customization: [
      {
        title: "Finish, do not unmount",
        description:
          "The usual indicator is removed the moment the answer starts, which throws away the one honest thing it could say. Keep the mark mounted and turn active off: it settles on its answer and becomes the still glyph beside “Thought for 12s”, so the transcript keeps a record of the step in the same place the reader was already looking.",
        code: `<div className="flex items-center gap-2 text-sm text-muted-foreground">
  <ProofOfWork mark="tape" active={status === "thinking"} />
  {status === "thinking" ? "Thinking…" : \`Thought for \${seconds}s\`}
</div>`,
      },
      {
        title: "Give each kind of work its own mark",
        description:
          "Six marks are six verbs. A search is a tree being walked, a read is a tape going past a head, a comparison is a sort, a plan is a tower moved one disc at a time. Map your agent's steps onto them once and the reader learns to tell what is happening from the shape of the motion, before reading the label.",
        code: `const MARK: Record<Step["kind"], ProofOfWorkMark> = {
  search: "branch",
  read: "tape",
  compare: "sort",
  plan: "hanoi",
  simulate: "life",
  refine: "descent",
}

<ProofOfWork mark={MARK[step.kind]} active={step.running} />`,
      },
      {
        title: "Name it when it stands alone",
        description:
          "Beside a visible label the mark should stay silent, and it is by default. On its own — in a tab, a collapsed sidebar row, a send button — it is the only thing saying that work is going on, so give it the words, and change them when the state does.",
        code: `<ProofOfWork
  mark="life"
  active={busy}
  label={busy ? "Thinking" : "Finished thinking"}
/>`,
      },
      {
        title: "Size, colour and tempo",
        description:
          "The drawing is 24 units of currentColor, so size and colour come from wherever you already set them: a size utility or the size prop, and the text colour. speed divides every hold and every transition together — slower for a hero, quicker for a status bar — and the motion keeps its proportions either way.",
        code: `<ProofOfWork mark="descent" className="size-4 text-muted-foreground" />
<ProofOfWork mark="sort" size="1em" />
<ProofOfWork mark="hanoi" size={64} speed={0.75} className="text-info" />`,
      },
      {
        title: "Let the reader pick",
        description:
          "PROOF_OF_WORK_MARKS is the list of names, so a settings row that offers all six is a map over it. Changing mark starts the new one from its first beat.",
        code: `{PROOF_OF_WORK_MARKS.map((mark) => (
  <button
    key={mark}
    type="button"
    aria-pressed={mark === chosen}
    onClick={() => setChosen(mark)}
  >
    <ProofOfWork mark={mark} label={mark} />
  </button>
))}`,
      },
    ],
    related: ["tool-trace", "agent-hive", "approval-gate"],
    since: "2026-11-10",
  }),
  defineComponent({
    name: "PromptPerch",
    slug: "prompt-perch",
    title: "Prompt Perch",
    description:
      "A prompt composer with a small robot perched on its edge, watching what you do. Attachments, style and model pickers, an ideas tray, and voice.",
    overview:
      "PromptPerch is the box a product's first prompt is typed into, with a companion sitting on it: a small robot, one rounded block with an LED display for a face, that stands behind the composer, holds its top edge with two grips and watches what you do. Its eyes follow the caret as you type and the pointer as you move it. They glance at the control that takes focus and at the option the keyboard is on, and drift back to rest when nothing is happening, so the one moving thing on the screen always points at what you are attending to. Around it is everything a prompt box usually gets built out of by hand. The field grows with its text. Files attach by the clip, by dropping them on the composer, or by pasting. There is a style picker and a model picker, both real listboxes. The ideas tray holds ready-made prompts in tabs, and a picked prompt types itself into the field so the robot can read along. One dark button is voice while the field is empty, send once it is not, and stop while the prompt is being worked on. All of it is set in frosted glass, in the manner of Apple's Liquid Glass. The lid, the composer, the ideas tray and the menus are panes that blur and lift whatever passes behind them. Each catches light hard on its upper-left rim and again, fainter, on its lower-right, and picks up a run of light along the edge nearest the pointer. The robot stands behind the composer's pane, so below the edge its body is seen through the frost rather than cut off, and the light of its display falls on the glass in whatever colour its eyes are. Menus swell out of the button that opened them, the chosen tab and the highlighted option are bubbles that slide, presses give and spring back, and a sent prompt runs a glint across the glass while the robot crouches, hops, stretches and lands. The eyes are drawn smooth and seen only through a grid of dots, so they move the way an LED matrix moves: a dot at a time across the display, a blink as rows going dark. They are white at rest and take a hue only when there is a state to show. They turn blue and become level meters while the robot listens, close green when a prompt goes out or the work comes back, and flash red when a file is turned away. While it thinks they narrow to two bars that sweep the display. When it looks at something the block leans that way from the edge, it widens its eyes at a file dragged over it, and it nods off after half a minute of nothing. Everything it follows is written into motion values, so tracking the pointer re-renders nothing, and under prefers-reduced-motion it is simply there, looking ahead.",
    category: "Forms",
    tags: [
      "ai",
      "prompt",
      "composer",
      "chat",
      "input",
      "textarea",
      "mascot",
      "attachments",
      "voice",
      "suggestions",
    ],
    status: "new",
    featured: true,
    dependencies: ["motion", "lucide-react"],
    registryDependencies: ["utils"],
    files: [uiFile("prompt-perch")],
    accessibility: [
      "The composer is a `form`. With a `title` it is named by the headline, which makes it a form landmark a screen reader can jump to; without one it is named by `label`.",
      "The field is a real `textarea` named by `label` and described by a hidden hint: “Enter sends, Shift and Enter starts a new line.” Its placeholder is still set on the element, so it is read, even though the one you see is drawn over it so that a list of them can turn over.",
      "The robot is decoration. It is `aria-hidden`, takes no pointer events and no focus, and nothing it shows is only shown by it: every state it acts out — listening, thinking, a refused file — is also on a control or in an announcement.",
      "Both pickers are the listbox pattern. The trigger declares `aria-haspopup` and `aria-expanded`, and its name is the picker and the choice — “Model: Auto” — so the visible label is always part of it. Focus moves into the list, and the active option is named through `aria-activedescendant`.",
      "The ideas toggle is a disclosure: `aria-expanded`, pointing at the tray through `aria-controls`. A closed tray is `inert`, so nothing inside it can be reached with Tab.",
      "The tray's tabs are a real `tablist` with automatic activation. The ideas are buttons, and picking one moves focus into the field with the prompt written in, so the next key edits it.",
      "The action button's name follows its job: “Start voice input”, “Stop voice input”, “Send”, “Stop”. With nothing to send and no voice it is disabled rather than silently doing nothing.",
      "Attaching, removing, refusing and sending are announced through a polite live region — “Attached sketch.png”, “Could not attach 2 files”. Each attachment has its own remove button, named for the file, which is always visible on touch screens.",
      "Hue never carries a state alone, which satisfies WCAG 1.4.1. The robot's eye colour is matched by its expression and by the controls, and the ideas toggle shows it is on by its fill as well as by its hue.",
      "Typing Enter during IME composition does not send, so a sentence composed in Japanese or Chinese is not cut off at its first candidate.",
      "Under `prefers-reduced-motion` nothing moves on its own: no climb, no breathing, no blinking, no glances, no tracking, no light following the pointer and no glint across the glass. The robot looks straight ahead and still changes expression, ideas are written in at once, and the tray and the menus open without travel.",
      "Both themes are covered by the tokens rather than by `dark:` variants. The robot's display is a `.dark` island, so its eyes read the dark theme's lit hues on any page.",
      "Nothing is set straight onto what is behind the glass. Every pane is tinted as well as blurred — the composer at 62%, the menus at 66% — so a busy page behind it reads as soft tone rather than as text competing with the prompt.",
    ],
    keyboard: [
      {
        keys: ["Enter"],
        description: "Sends the prompt, from the field.",
      },
      {
        keys: ["Shift", "Enter"],
        description: "Starts a new line.",
      },
      {
        keys: ["↓"],
        description:
          "From the end of the field, moves into the ideas tray. Up from the first idea comes back.",
      },
      {
        keys: ["↑", "↓"],
        description:
          "Moves between ideas in the tray, and between options in an open picker. Home and End jump to the first and last option.",
      },
      {
        keys: ["←", "→"],
        description: "Moves between the tray's tabs and shows each one.",
      },
      {
        keys: ["Enter", "Space"],
        description: "Chooses the active option in a picker and closes it.",
      },
      {
        keys: ["Esc"],
        description: "Closes an open picker and gives focus back to its trigger.",
      },
    ],
    props: [
      {
        name: "PromptPerch",
        props: [
          {
            name: "title",
            type: "React.ReactNode",
            description:
              "The headline set in the lid above the composer. `<strong>` inside it is set heavier — “Turn your <strong>ideas</strong> into <strong>interfaces</strong>”. Without it there is no lid, and the robot sits on the composer with room left above it.",
          },
          {
            name: "titleAs",
            type: '"h1" | "h2" | "h3" | "p"',
            defaultValue: '"h2"',
            description: "The element the headline is set in.",
          },
          {
            name: "placeholder",
            type: "string | string[]",
            defaultValue: '"What do you want to make?"',
            description:
              "An array turns over one line at a time while the field is empty and nobody is in it.",
          },
          {
            name: "label",
            type: "string",
            defaultValue: '"Prompt"',
            description: "The field's accessible name, and the form's when there is no title.",
          },
          {
            name: "name",
            type: "string",
            defaultValue: '"prompt"',
            description:
              "The field's name, so a form `action` that reads `FormData` gets the prompt. Leave out `onSubmit` and the form submits natively.",
          },
          {
            name: "value",
            type: "string",
            description: "Controlled text. Pair it with `onValueChange`.",
          },
          {
            name: "defaultValue",
            type: "string",
            defaultValue: '""',
            description: "Where an uncontrolled field starts.",
          },
          {
            name: "onValueChange",
            type: "(value: string) => void",
            description:
              "Fires on every change, including each frame of an idea typing itself in.",
          },
          {
            name: "onSubmit",
            type: "(submission: PromptPerchSubmission) => void",
            description:
              "Fires on Enter or the send button with `{ text, files, preset, model }`. The text is trimmed, and nothing fires while the field is empty and nothing is attached.",
          },
          {
            name: "clearOnSubmit",
            type: "boolean",
            defaultValue: "true",
            description: "Empties the field and the attachments once a prompt is sent.",
          },
          {
            name: "busy",
            type: "boolean",
            defaultValue: "false",
            description:
              "The prompt is being worked on. The send button becomes stop and the robot thinks; when it goes back to false the robot hops.",
          },
          {
            name: "onStop",
            type: "() => void",
            description: "Fires from the stop button. Without it, stop is drawn but disabled.",
          },
          {
            name: "presets",
            type: "PromptPerchOption[]",
            description:
              "The style presets, each `{ value, label, description?, icon? }`. Leave it out and the picker is not drawn.",
          },
          {
            name: "preset",
            type: "string | null",
            description:
              "Controlled preset. `null` is nothing chosen; choosing the chosen one again clears it.",
          },
          {
            name: "defaultPreset",
            type: "string | null",
            defaultValue: "null",
            description: "Where an uncontrolled preset starts.",
          },
          {
            name: "onPresetChange",
            type: "(preset: string | null) => void",
            description: "Fires when a preset is chosen or cleared.",
          },
          {
            name: "presetLabel",
            type: "string",
            defaultValue: '"Style"',
            description: "The picker's name, and what its trigger says while nothing is chosen.",
          },
          {
            name: "models",
            type: "PromptPerchOption[]",
            description: "The models. Leave it out and the picker is not drawn.",
          },
          {
            name: "model",
            type: "string",
            description: "Controlled model.",
          },
          {
            name: "defaultModel",
            type: "string",
            description: "Where an uncontrolled model starts. The first model when left out.",
          },
          {
            name: "onModelChange",
            type: "(model: string) => void",
            description: "Fires when a model is chosen.",
          },
          {
            name: "ideas",
            type: "PromptPerchIdeaGroup[]",
            description:
              "The ideas tray, as groups of `{ value, label, icon?, ideas: { label, prompt?, icon? }[] }`. One group draws no tabs; none draws no tray and no toggle.",
          },
          {
            name: "ideasOpen",
            type: "boolean",
            description: "Controlled tray.",
          },
          {
            name: "defaultIdeasOpen",
            type: "boolean",
            defaultValue: "true",
            description: "Whether an uncontrolled tray starts open.",
          },
          {
            name: "onIdeasOpenChange",
            type: "(open: boolean) => void",
            description: "Fires when the ideas toggle opens or closes the tray.",
          },
          {
            name: "ideasLabel",
            type: "string",
            defaultValue: '"Ideas"',
            description: "The toggle's label, and the tray's accessible name.",
          },
          {
            name: "onIdeaSelect",
            type: "(idea: PromptPerchIdea, group: PromptPerchIdeaGroup) => void",
            description:
              "Fires when an idea is picked, before its `prompt` — or its label — is written into the field.",
          },
          {
            name: "attachments",
            type: "boolean",
            defaultValue: "true",
            description:
              "Whether files can be attached — by the clip, by dropping them on the composer, or by pasting.",
          },
          {
            name: "accept",
            type: "string",
            description:
              "The types taken, in the `accept` attribute's syntax: `image/*,.pdf`. Dropped and pasted files are held to it too.",
          },
          {
            name: "maxFiles",
            type: "number",
            defaultValue: "8",
            description: "How many files can be attached at once. Extra ones are refused.",
          },
          {
            name: "files",
            type: "File[]",
            description: "Controlled attachments.",
          },
          {
            name: "defaultFiles",
            type: "File[]",
            description: "Where uncontrolled attachments start.",
          },
          {
            name: "onFilesChange",
            type: "(files: File[]) => void",
            description: "Fires when a file is added or removed.",
          },
          {
            name: "onFilesReject",
            type: "(files: File[]) => void",
            description:
              "Fires with the files that were turned away, for the wrong type or for being over the limit. The robot shakes its head.",
          },
          {
            name: "listening",
            type: "boolean",
            defaultValue: "false",
            description:
              "Whether voice input is on. The robot listens, and the button's bars move.",
          },
          {
            name: "onListeningChange",
            type: "(listening: boolean) => void",
            description:
              "Fires from the voice button. The voice button is drawn only when this is passed; what listening does is yours.",
          },
          {
            name: "companion",
            type: "boolean",
            defaultValue: "true",
            description: "The robot. Turn it off for a plain composer.",
          },
          {
            name: "peek",
            type: "boolean",
            defaultValue: "true",
            description:
              "The robot climbs up from behind the composer the first time it scrolls into view. Off, it is simply there.",
          },
          {
            name: "disabled",
            type: "boolean",
            defaultValue: "false",
            description: "Disables the field and every control.",
          },
          {
            name: "autoFocus",
            type: "boolean",
            defaultValue: "false",
            description: "Focuses the field on mount.",
          },
          {
            name: "maxRows",
            type: "number",
            defaultValue: "8",
            description: "How many lines the field grows to before it scrolls.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Merged onto the form through `cn`. Give it a width; the robot sizes itself from it.",
          },
        ],
      },
      {
        name: "PromptPerchSubmission",
        description: "What `onSubmit` receives.",
        props: [
          { name: "text", type: "string", description: "The prompt, trimmed." },
          { name: "files", type: "File[]", description: "The attachments, in order." },
          {
            name: "preset",
            type: "string | null",
            description: "The chosen preset's value, or `null`.",
          },
          {
            name: "model",
            type: "string | null",
            description: "The chosen model's value, or `null` when there are no models.",
          },
        ],
      },
    ],
    usage: `import { PromptPerch } from "@/components/joinui/prompt-perch"

export function Example() {
  return (
    <PromptPerch
      className="max-w-3xl"
      title={
        <>
          Turn your <strong>ideas</strong> into <strong>interfaces</strong>
        </>
      }
      placeholder="What do you want to design?"
      models={[
        { value: "auto", label: "Auto" },
        { value: "fast", label: "Fast" },
      ]}
      onSubmit={({ text, files, model }) => generate({ text, files, model })}
    />
  )
}`,
    customization: [
      {
        title: "Wire it to a request",
        description:
          "The composer knows nothing about your backend. onSubmit hands over the prompt, the files and the choices; busy says the work has started, and turning it off says it is done, which is when the robot hops. Give it onStop and the stop button aborts the request.",
        code: `const [busy, setBusy] = React.useState(false)
const controller = React.useRef<AbortController | null>(null)

<PromptPerch
  busy={busy}
  onStop={() => controller.current?.abort()}
  onSubmit={async ({ text, files, model }) => {
    controller.current = new AbortController()
    setBusy(true)
    try {
      await generate({ text, files, model, signal: controller.current.signal })
    } finally {
      setBusy(false)
    }
  }}
/>`,
      },
      {
        title: "Give it ideas",
        description:
          "Ideas are grouped into tabs, each with an icon. An idea's label is what the row says; its prompt, if you give one, is what gets written into the field — so the row can stay short while the prompt is detailed. With one group the tabs disappear.",
        code: `import { Hourglass, Lightbulb, Smartphone } from "lucide-react"

const ideas = [
  {
    value: "suggested",
    label: "Suggested",
    icon: <Lightbulb />,
    ideas: [
      {
        label: "A landing page for a time-tracking app",
        prompt:
          "A landing page for a time-tracking app. A live timer in the hero, three pricing tiers and a FAQ.",
        icon: <Hourglass />,
      },
    ],
  },
  { value: "apps", label: "Apps", icon: <Smartphone />, ideas: [/* … */] },
]

<PromptPerch ideas={ideas} defaultIdeasOpen={false} />`,
      },
      {
        title: "Wire up voice",
        description:
          "The voice button appears only when onListeningChange is passed, and listening is yours to drive: start a recogniser, stream a transcript into a controlled value, and turn listening off when it ends. The robot listens with blue eyes while it is on.",
        code: `const [value, setValue] = React.useState("")
const [listening, setListening] = React.useState(false)

useSpeechRecognition({
  enabled: listening,
  onTranscript: setValue,
  onEnd: () => setListening(false),
})

<PromptPerch
  value={value}
  onValueChange={setValue}
  listening={listening}
  onListeningChange={setListening}
/>`,
      },
      {
        title: "Submit natively",
        description:
          "Leave out onSubmit and the composer submits as a plain form, so a server action gets the prompt in FormData under the field's name. Attachments, presets and models stay client-side; reach for onSubmit when you need them.",
        code: `<PromptPerch
  name="prompt"
  attachments={false}
  action={async (formData) => {
    "use server"
    await createDraft(String(formData.get("prompt")))
  }}
/>`,
      },
      {
        title: "Retint the glass and the robot",
        description:
          "The component reads four custom properties with sensible defaults: the glass, and the robot's shell, display and resting eye. The glass is the colour of every pane before it is tinted down and frosted, so a brand surface makes tinted glass. The robot is an object rather than a surface, so by default it stays white on any page, a few percent dimmer on a dark one. Point the shell at a surface token and it follows the theme instead, or give the resting eyes your brand's colour. Listening, done and refused keep the info, positive and critical hues, because those are states.",
        language: "css",
        code: `/* app/globals.css */
:root {
  --prompt-perch-glass: oklch(0.97 0.02 250);  /* cool blue glass */
  --prompt-perch-shell: oklch(0.975 0.006 85); /* warm ivory */
  --prompt-perch-eye: oklch(0.86 0.12 190);    /* cyan LEDs at rest */
}

.dark {
  --prompt-perch-shell: var(--popover);        /* graphite, following the theme */
  --prompt-perch-screen: oklch(0.1 0 0);
}`,
      },
    ],
    /**
     * Shipped with the registry item so `shadcn add` writes the palette into the
     * consumer's `globals.css`. Both themes are declared: the robot's display is
     * a `.dark` island and reads the dark values on any page.
     */
    cssVars: {
      theme: {
        "color-info": "var(--info)",
        "color-info-soft": "var(--info-soft)",
        "color-info-foreground": "var(--info-foreground)",
        "color-positive": "var(--positive)",
        "color-positive-soft": "var(--positive-soft)",
        "color-positive-foreground": "var(--positive-foreground)",
        "color-critical": "var(--critical)",
        "color-critical-soft": "var(--critical-soft)",
        "color-critical-foreground": "var(--critical-foreground)",
      },
      light: {
        info: "#0068d1",
        "info-soft": "#e8f1fc",
        "info-foreground": "#ffffff",
        positive: "#1a7f37",
        "positive-soft": "#e6f4ea",
        "positive-foreground": "#ffffff",
        critical: "#d70015",
        "critical-soft": "#fdeaea",
        "critical-foreground": "#ffffff",
      },
      dark: {
        info: "#409cff",
        "info-soft": "#0c2541",
        "info-foreground": "#00152e",
        positive: "#30d158",
        "positive-soft": "#0d2b16",
        "positive-foreground": "#002910",
        critical: "#ff6961",
        "critical-soft": "#35100f",
        "critical-foreground": "#330000",
      },
    },
    related: ["approval-gate", "proof-of-work", "tool-trace"],
    since: "2026-11-23",
  }),
]
