import * as react from 'react';
import { ReactNode, CSSProperties, InputHTMLAttributes, TextareaHTMLAttributes, ReactElement, AnchorHTMLAttributes, ForwardRefExoticComponent, RefAttributes, HTMLAttributes, ComponentPropsWithoutRef, ElementType } from 'react';
import { HTMLMotionProps, MotionProps } from 'motion/react';
import { AsyncStatus, SpringToken } from '@b4/motion';
import { NumberField as NumberField$1 } from '@base-ui/react/number-field';
import { Popover as Popover$1 } from '@base-ui/react/popover';
import * as _base_ui_react from '@base-ui/react';
import { Toast } from '@base-ui/react/toast';
export { ToastManagerAddOptions as ToastAddOptions, ToastObject } from '@base-ui/react/toast';

type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
type ButtonSize = "sm" | "md" | "lg";
type ButtonStatus = AsyncStatus;
interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
    /** Visual treatment. Defaults to "primary". */
    variant?: ButtonVariant;
    /** Size scale, independent of the density token axis. Defaults to "md". */
    size?: ButtonSize;
    /** Shows a spinner in place of the leading icon and disables interaction. Shorthand for status="pending". */
    loading?: boolean;
    /**
     * Explicit asynchronous action state ("idle" | "pending" | "success" | "error").
     * Drives choreographed icon, text, and tone transitions.
     */
    status?: ButtonStatus;
    /**
     * Status-specific label map. When provided and status changes, smoothly
     * transitions the label with soft blur/opacity crossfade and stable baseline.
     * Example: { idle: "Deploy app", pending: "Deploying…", success: "Deployed", error: "Retry" }
     */
    statusLabels?: Partial<Record<ButtonStatus, ReactNode>>;
    /**
     * Status-specific icon map. When provided, replaces the leading icon during the corresponding state.
     */
    statusIcons?: Partial<Record<ButtonStatus, ReactNode>>;
    /**
     * Optional async handler. When provided, Button manages its own status
     * lifecycle (pending -> success / error -> idle) automatically.
     */
    onAction?: () => Promise<unknown>;
    /** Auto-return to "idle" this many ms after success when using `onAction`. Defaults to 2000. */
    successDuration?: number;
    /** Auto-return to "idle" this many ms after error when using `onAction`. Defaults to 3000. */
    errorDuration?: number;
    /** Icon rendered before the label. Hidden while `loading` or when status icon is active. */
    iconStart?: ReactNode;
    /** Icon rendered after the label. Hidden while `loading` or when status is active. */
    iconEnd?: ReactNode;
    /** Button content. Used as the default label when statusLabels is not set or status is idle. */
    children?: ReactNode;
}
/**
 * B4's foundational action control. Every other action component
 * (IconButton, SplitButton, ToggleButton) shares this component's variant/
 * size vocabulary and press-feedback motion so the action family reads as
 * one system.
 *
 * Supports full asynchronous action transformations (idle -> pending -> success / error)
 * with blur/crossfade label transitions, icon replacement, and tone adjustments.
 */
declare const Button: react.ForwardRefExoticComponent<Omit<ButtonProps, "ref"> & react.RefAttributes<HTMLButtonElement>>;

interface SegmentedControlItem<Value extends string> {
    value: Value;
    label: ReactNode;
    disabled?: boolean;
}
interface SegmentedControlProps<Value extends string> {
    items: readonly SegmentedControlItem<Value>[];
    /** Controlled selected value. */
    value?: Value;
    /** Uncontrolled initial selected value. */
    defaultValue?: Value;
    onValueChange?: (value: Value) => void;
    disabled?: boolean;
    size?: "sm" | "md" | "lg";
    /** Whether drag-to-select pointer scrubbing is enabled. Defaults to true. */
    scrub?: boolean;
    /** Required — the control has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * B4's reference motion component: a sculptural capsule that physically
 * travels to the selected segment (the "Changelog/Login" pattern named in
 * the mission brief).
 *
 * Supports fluid pointer scrubbing (drag-to-select) across segments:
 * dragging tracks the indicator across candidate options, with live preview
 * and natural settling on commit via B4's shared motion rules.
 */
declare function SegmentedControl<Value extends string>({ items, value, defaultValue, onValueChange, disabled, size, scrub, className, ...rest }: SegmentedControlProps<Value>): react.JSX.Element;

interface AnimatedIndicatorProps extends Omit<MotionProps, "transition" | "layoutId"> {
    /** Use span inside phrasing containers such as labels/buttons. */
    as?: "div" | "span";
    /**
     * The shared layout id this indicator travels under. Must be unique per
     * indicator instance on the page (e.g. derived from `useId()`) — reusing
     * an id across unrelated indicators causes them to animate toward each
     * other's position instead of their own.
     */
    layoutId: string;
    /** Which spring preset drives the travel. Defaults to "travel" — see MOTION_SPEC.md. */
    spring?: SpringToken;
    className?: string;
}
/**
 * The shared "traveling capsule/indicator" primitive — the reusable version
 * of the pattern `SegmentedControl` introduced. Render it conditionally
 * inside whichever element currently represents the selected/active state
 * (never more than one mounted at a time for a given `layoutId`); Motion's
 * layout-projection system animates it from its last known position to its
 * new one automatically, including across rapid repeated selection changes
 * (each new mount just redirects the in-flight animation).
 *
 * Respects `useReducedMotion()` — under reduced motion the indicator still
 * moves, but instantly (duration 0), never a cut to a different visual
 * treatment.
 */
declare function AnimatedIndicator({ as, layoutId, spring, className, ...rest }: AnimatedIndicatorProps): react.JSX.Element;

type TextTransitionMode = "crossfade" | "vertical" | "horizontal" | "morph";
type TextTransitionDirection = "forward" | "backward";
interface TextTransitionProps {
    /**
     * The value to display. Also the identity the transition keys off —
     * changing it (even to visually similar content) triggers a transition;
     * passing the same value again is a no-op re-render, not a replay.
     */
    value: string | number;
    /** How the old value exits and the new one enters. Defaults to "crossfade". */
    mode?: TextTransitionMode;
    /**
     * For "vertical"/"horizontal" modes: which way the new value enters from.
     * Ignored for "crossfade". Defaults to "forward".
     */
    direction?: TextTransitionDirection;
    className?: string;
    /** Rendered instead of `value` when a transition is in flight, if provided (rarely needed). */
    children?: ReactNode;
}
/**
 * B4's reusable text-change primitive: blur/opacity crossfade, vertical
 * replacement, or horizontal directional replacement — the three required
 * patterns from the mission brief. Used directly for label changes, and as
 * the building block for `NumberTransition`.
 *
 * - **Stable baseline alignment**: the outer wrapper is an inline-grid with
 *   both the entering and exiting nodes sharing the same grid cell
 *   (`grid-area: 1 / 1`), so the text never jumps baseline mid-transition —
 *   see TextTransition.css.
 * - **Smooth width adaptation**: the wrapper has `layout` enabled via
 *   Motion so its own box size animates to the new content's size rather
 *   than snapping.
 * - **Reduced motion**: collapses to an instant swap (`duration: 0`) —
 *   never left half-blurred or half-translated at rest.
 * - **Interruption/rapid changes**: `AnimatePresence mode="popLayout"`
 *   means a new `value` arriving before the previous transition finished
 *   simply redirects — the outgoing node keeps exiting, the new incoming
 *   node starts fresh — rather than snapping or stacking.
 * - **Spatial modes get a spring, crossfade gets a tween**: `vertical`/
 *   `horizontal` are a physical move (the new value travels into the
 *   old one's place), so they use `springs.snap` — the same in-place-
 *   state-change preset `Button`'s press feedback uses — rather than a
 *   linear/eased tween, which read as mechanical for a spatial move.
 *   `crossfade` has no spatial component (opacity/blur/scale only), where
 *   a spring's oscillation would look like an accidental blur pulse
 *   rather than physical motion, so it keeps a plain tween.
 */
declare const TextTransition: react.ForwardRefExoticComponent<TextTransitionProps & react.RefAttributes<HTMLSpanElement>>;

/**
 * B4 First-Party Intelligent Text Morphing Engine
 *
 * Implements locale-aware text tokenization, Unicode grapheme segmentation,
 * digit-place-value parsing, and distance-affinity diffing for seamless
 * spatial text transformations.
 */
type TextMorphMode = "auto" | "words" | "characters" | "numbers";
type TokenType = "word" | "whitespace" | "punctuation" | "digit" | "symbol" | "grapheme";
interface MorphToken {
    /** The text slice represented by this token */
    text: string;
    /** Syntactic or semantic type of token */
    type: TokenType;
    /** Index in original source string */
    index: number;
    /**
     * For numeric digits: the 10^n place value relative to decimal point.
     * e.g. for "123.45":
     * '3' has place 0 (units)
     * '2' has place 1 (tens)
     * '1' has place 2 (hundreds)
     * '4' has place -1 (tenths)
     * '5' has place -2 (hundredths)
     */
    numericPlace?: number;
    /** Unique persistent identity assigned during diffing */
    id: string;
}
interface MatchPair {
    oldId: string;
    oldToken: MorphToken;
    newToken: MorphToken;
}
interface DiffResult {
    /** Tokens present in the new text to be rendered in flow */
    newTokens: MorphToken[];
    /** Map of newToken.id -> MatchPair */
    matches: Map<string, MatchPair>;
    /** Exiting tokens from previous text that are not matched in new text */
    exitingTokens: MorphToken[];
}

interface TextMorphProps {
    /** The text or number to morph between */
    value: string | number;
    /**
     * Segmentation & matching mode:
     * - "auto": Intelligent detection (numbers, words, or character morph for short words)
     * - "words": Word and punctuation level
     * - "characters": Unicode grapheme cluster level
     * - "numbers": Digit place-value aware
     */
    mode?: TextMorphMode;
    /** B4 spring preset: "travel" (default), "snap", "settle", or "gentle" */
    spring?: SpringToken;
    /** Optional locale for Intl.Segmenter / formatting */
    locale?: string;
    /** Root HTML tag (defaults to "span") */
    as?: "span" | "div" | "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
    className?: string;
    style?: CSSProperties;
    /** Accessible label override if different from raw value */
    "aria-label"?: string;
}
declare const TextMorph: react.ForwardRefExoticComponent<TextMorphProps & react.RefAttributes<HTMLElement>>;

interface NumberTransitionProps {
    /** The numeric value to display. */
    value: number;
    /**
     * Formats the number for display. Defaults to the browser's locale
     * grouping (`Intl.NumberFormat`). Pass a custom formatter for currency,
     * percentages, fixed decimals, etc.
     */
    format?: (value: number) => string;
    /**
     * Transition mode:
     * - "vertical" (default): slides digits vertically based on increase/decrease direction
     * - "digits" / "morph": digit-aware text morphing using place-value continuity
     */
    mode?: "vertical" | "digits" | "morph";
    className?: string;
}
/**
 * A `TextTransition` specialized for numbers: the enter/exit direction is
 * derived automatically from whether the value went up or down (increase →
 * new digits enter from below, as if scrolling up past them; decrease →
 * the reverse), rather than being a prop the caller has to track — the
 * mission brief's "numeric changes" requirement. Formatting is pluggable
 * so this works for counts, currency, and percentages alike.
 */
declare const NumberTransition: react.ForwardRefExoticComponent<NumberTransitionProps & react.RefAttributes<HTMLSpanElement>>;

type IconButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
type IconButtonSize = "sm" | "md" | "lg";
interface IconButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
    variant?: IconButtonVariant;
    size?: IconButtonSize;
    loading?: boolean;
    icon: ReactNode;
    /** Required — an icon-only button has no visible text for assistive tech to read. */
    "aria-label": string;
}
/**
 * Button's icon-only sibling: same variant/size vocabulary, same press
 * spring, but a square footprint sized to the control-height token instead
 * of Button's horizontal padding. Never render one without `aria-label` —
 * it's a required prop here, not an optional nicety, because there is no
 * other way for the action to be announced.
 */
declare const IconButton: react.ForwardRefExoticComponent<Omit<IconButtonProps, "ref"> & react.RefAttributes<HTMLButtonElement>>;

type ToggleButtonSize = "sm" | "md" | "lg";
interface ToggleButtonProps {
    pressed?: boolean;
    defaultPressed?: boolean;
    onPressedChange?: (pressed: boolean) => void;
    disabled?: boolean;
    size?: ToggleButtonSize;
    children: ReactNode;
    className?: string;
}
/**
 * A standalone two-state button (bold/italic in a toolbar, "starred",
 * "muted") — the single-button counterpart to `SegmentedControl`'s
 * grouped, exclusive selection. Built directly on Base UI's `Toggle`
 * (no `ToggleGroup` wrapper, since there's nothing to coordinate between
 * multiple items here).
 */
declare const ToggleButton: react.ForwardRefExoticComponent<ToggleButtonProps & react.RefAttributes<HTMLButtonElement>>;

type ToggleGroupSize = "sm" | "md" | "lg";
type ToggleGroupOrientation = "horizontal" | "vertical";
interface ToggleGroupItem<Value extends string> {
    value: Value;
    /** Visible content. For an icon-only item, pass the icon and set `label`. */
    children: ReactNode;
    /**
     * Accessible name. Required for icon-only items (where `children` carries
     * no text); optional otherwise, where the visible text already names it.
     */
    label?: string;
    disabled?: boolean;
}
interface ToggleGroupProps<Value extends string> {
    items: readonly ToggleGroupItem<Value>[];
    /**
     * Pressed values. Always an array, in both modes — a single-select group
     * holds at most one entry. Controlled counterpart of `defaultValue`.
     */
    value?: readonly Value[];
    defaultValue?: readonly Value[];
    onValueChange?: (value: Value[]) => void;
    /** Allow more than one item pressed at a time. Defaults to false (single-select). */
    multiple?: boolean;
    disabled?: boolean;
    size?: ToggleGroupSize;
    orientation?: ToggleGroupOrientation;
    /** Wrap arrow-key focus from the last item back to the first. Defaults to true. */
    loop?: boolean;
    /** Required — the group has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * A group of related on/off buttons sharing one pressed state — toolbar
 * formatting (bold/italic/underline), view modes, filter toggles.
 *
 * Deliberately **not** `SegmentedControl`, which is the other grouped
 * control in B4 and is often confused with this one:
 *
 * - `SegmentedControl` is mutually-exclusive selection shown as one
 *   sculptural capsule with a travelling indicator. Exactly one segment
 *   is always chosen; choosing is the whole point. Use it for "which
 *   view am I in".
 * - `ToggleGroup` is a set of independent (or single-select) **buttons**
 *   that happen to be adjacent. Zero pressed items is a legitimate,
 *   common state, and `multiple` lets several be pressed at once. Use it
 *   for "which of these am I turning on".
 *
 * Built on Base UI's `ToggleGroup`, which already provides roving focus,
 * arrow-key navigation with optional looping, orientation and the
 * single/multiple semantics — per `AGENTS.md`'s reuse rule, this
 * component adds B4's geometry and tokens, not a second keyboard-
 * navigation manager. Items reuse `ToggleButton`'s exact visual
 * vocabulary (same control tokens, same pressed/hover/disabled
 * treatment) and `ButtonGroup`'s grouped-border geometry, so a
 * ToggleGroup item and a standalone ToggleButton read as the same
 * control in the same system.
 */
declare function ToggleGroupInner<Value extends string>({ items, value, defaultValue, onValueChange, multiple, disabled, size, orientation, loop, className, ...rest }: ToggleGroupProps<Value>, ref: React.ForwardedRef<HTMLDivElement>): react.JSX.Element;
/**
 * `forwardRef` loses the generic, so it is re-applied here — the same
 * cast `SegmentedControl` would need; it keeps `items`/`value`/
 * `onValueChange` inferring one shared `Value` union at the call site
 * instead of widening to `string`.
 */
declare const ToggleGroup: <Value extends string>(props: ToggleGroupProps<Value> & {
    ref?: React.ForwardedRef<HTMLDivElement>;
}) => ReturnType<typeof ToggleGroupInner>;

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";
interface BadgeProps {
    tone?: BadgeTone;
    children: ReactNode;
    className?: string;
}
/**
 * A static label chip — counts, tags, categories. For a badge that
 * represents a live status (connected/degraded/offline), use
 * `StatusBadge` instead, which pairs the color with an explicit state
 * label rather than color alone (see DESIGN_PRINCIPLES.md's "color never
 * carries meaning alone" rule).
 */
declare const Badge: react.ForwardRefExoticComponent<BadgeProps & react.RefAttributes<HTMLSpanElement>>;

interface CheckboxProps {
    checked?: boolean;
    defaultChecked?: boolean;
    indeterminate?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    required?: boolean;
    name?: string;
    id?: string;
    /** The visible label. For a checkbox with no visible label, pass an `aria-label` instead and omit this. */
    label?: ReactNode;
    className?: string;
}
/**
 * Built on Base UI's `Checkbox.Root`/`Checkbox.Indicator` for real
 * tri-state (checked/unchecked/indeterminate) semantics and keyboard/ARIA
 * behavior. Always renders with a visible label when `label` is passed —
 * a checkbox with only an icon and no text is an accessibility trap, so
 * this component requires either `label` or an explicit `aria-label`
 * (TypeScript doesn't enforce the "or" here; the axe check in
 * Checkbox.test.tsx does).
 */
declare const Checkbox: react.ForwardRefExoticComponent<CheckboxProps & Record<`aria-${string}`, string | undefined> & react.RefAttributes<HTMLButtonElement>>;

interface SwitchProps {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    required?: boolean;
    name?: string;
    id?: string;
    label?: ReactNode;
    className?: string;
}
/**
 * Built on Base UI's `Switch.Root`/`Switch.Thumb`. Use `Switch` for
 * immediate-effect settings (dark mode, notifications on/off); use
 * `Checkbox` for form selections that need an explicit submit step —
 * they look different for a reason, not interchangeably.
 */
declare const Switch: react.ForwardRefExoticComponent<SwitchProps & Record<`aria-${string}`, string | undefined> & react.RefAttributes<HTMLButtonElement>>;

interface RadioGroupItem<Value extends string> {
    value: Value;
    label: ReactNode;
    description?: ReactNode;
    disabled?: boolean;
}
interface RadioGroupProps<Value extends string> {
    items: readonly RadioGroupItem<Value>[];
    value?: Value;
    defaultValue?: Value;
    onValueChange?: (value: Value) => void;
    disabled?: boolean;
    /** Required — the group has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * Built on Base UI's `RadioGroup` + `Radio.Root`/`Radio.Indicator` — real
 * roving-tabindex arrow-key navigation and ARIA radiogroup semantics, the
 * same category of behavior SegmentedControl gets from `ToggleGroup`.
 * Use `RadioGroup` for a vertical list of mutually-exclusive form choices;
 * use `SegmentedControl` when the choices are a compact inline switch
 * (view modes, time ranges) rather than a form field.
 */
declare function RadioGroup<Value extends string>({ items, value, defaultValue, onValueChange, disabled, className, ...rest }: RadioGroupProps<Value>): react.JSX.Element;

interface FieldProps {
    /** The visible field label. Always required — an input with no programmatic label is an accessibility defect, not a style choice. */
    label: ReactNode;
    /** Visually hides `label` while keeping it in the accessibility tree. */
    hideLabel?: boolean;
    hint?: ReactNode;
    /** When set, renders as an error and shows this message instead of `hint`. */
    error?: ReactNode;
    required?: boolean;
    disabled?: boolean;
    className?: string;
    /** The field's control markup — an input, textarea, or any custom control. */
    children: ReactNode;
}
/**
 * The shared label/hint/error wrapper every Family B input composes,
 * built on Base UI's `Field` (`Field.Root`/`Label`/`Description`/`Error`).
 * `TextField`, `Textarea`, `PasswordField`, and `SearchField` all used to
 * inline this exact composition independently — extracted here once a
 * fifth input (`NumberField`) was about to copy it a fifth time. If you're
 * building a new Family B input, use this instead of re-inlining Base
 * UI's `Field` parts (see AGENTS.md's reuse rule).
 *
 * **The label only auto-associates with a Base-UI-aware control** — Base
 * UI's `Input`/`Checkbox`/`Switch`/etc., or your own element rendered via
 * `BaseField.Control`'s `render` prop (see `Textarea`'s source for the
 * pattern with a plain `<textarea>`). Passing a bare native element as
 * `children` directly does **not** get the label/id wiring for free —
 * confirmed by `Field.test.tsx` using `BaseField.Control` with a native
 * select. That adapter supplies semantics, not visual dropdown styling.
 * For a B4 dropdown use `Select`, which already composes this wrapper;
 * see `Field.stories.tsx`. Do not nest another Field around Select.
 *
 * `Field.Error`'s `match` prop is passed literally `true` (not left to
 * native HTML5 validity) so this component's own `error` prop is what
 * decides visibility — the error message is swapped in for the hint
 * rather than both ever being shown at once.
 */
declare function Field({ label, hideLabel, hint, error, required, disabled, className, children, }: FieldProps): react.JSX.Element;

type TextFieldSize = "sm" | "md" | "lg";
interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "value" | "defaultValue"> {
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    error?: ReactNode;
    size?: TextFieldSize;
    startIcon?: ReactNode;
    endIcon?: ReactNode;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
}
/**
 * The base text-entry field every other Family B text input (Textarea,
 * PasswordField, SearchField, NumberField) extends or composes. Built on
 * the shared `Field` wrapper + Base UI's `Input` (which stays in sync
 * with `Field`'s validity state automatically).
 */
declare const TextField: react.ForwardRefExoticComponent<TextFieldProps & react.RefAttributes<HTMLInputElement>>;

interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue"> {
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    error?: ReactNode;
    value?: string;
    defaultValue?: string;
}
/**
 * Multi-line counterpart to `TextField`, sharing its `Field` wrapper.
 * Built with `BaseField.Control`'s `render` prop pointed at a native
 * `<textarea>` — Base UI's documented pattern for using Field with a
 * control other than its default `<input>`.
 */
declare const Textarea: react.ForwardRefExoticComponent<TextareaProps & react.RefAttributes<HTMLTextAreaElement>>;

interface PasswordFieldProps {
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    error?: ReactNode;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    id?: string;
    placeholder?: string;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    autoComplete?: string;
    className?: string;
}
/**
 * `TextField` with a masked value and a visibility toggle. Shares the
 * `Field` wrapper but not `TextField` itself — the toggle must be a real,
 * keyboard-reachable button, and `TextField`'s `endIcon` slot is
 * intentionally `aria-hidden` (decorative-only), so this renders the
 * field control directly inside `Field` instead.
 */
declare const PasswordField: react.ForwardRefExoticComponent<PasswordFieldProps & react.RefAttributes<HTMLInputElement>>;

interface SearchFieldProps {
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    error?: ReactNode;
    disabled?: boolean;
    placeholder?: string;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    className?: string;
}
/**
 * `TextField` specialized for search: a leading magnifier (decorative)
 * and a trailing clear button that only appears once there's a value to
 * clear — same "interactive trailing control needs its own non-aria-hidden
 * slot" reasoning as `PasswordField`.
 *
 * The underlying `Input` is always passed one fully-computed current
 * value (`value ?? internalValue`), never a `value`/`defaultValue` mix —
 * an earlier version did the latter and the clear button silently stopped
 * clearing the real (uncontrolled) input value. See QUALITY_MATRIX.md.
 */
declare const SearchField: react.ForwardRefExoticComponent<SearchFieldProps & react.RefAttributes<HTMLInputElement>>;

interface NumberFieldProps {
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    error?: ReactNode;
    required?: boolean;
    disabled?: boolean;
    min?: number;
    max?: number;
    step?: number;
    value?: number | null;
    defaultValue?: number;
    onValueChange?: (value: number | null, details: NumberField$1.Root.ChangeEventDetails) => void;
    placeholder?: string;
    className?: string;
}
/**
 * Built on Base UI's full `NumberField` (`Root`/`Group`/`Input`/
 * `Increment`/`Decrement`) rather than a plain `TextField` with
 * `type="number"` — gives real value clamping to `min`/`max`, keyboard
 * arrow-key stepping, and press-and-hold stepping on the buttons for
 * free. Shares the `Field` wrapper like the rest of Family B's text
 * inputs. `NumberFieldInput` only gets a programmatic name from the
 * surrounding `Field.Label` (not from an `aria-label` on the input
 * itself) — composing it inside `Field` is what makes that work, same
 * reasoning as `Field.tsx`'s doc comment on bare children.
 */
declare const NumberField: react.ForwardRefExoticComponent<NumberFieldProps & react.RefAttributes<HTMLInputElement>>;

type InputOTPSize = "sm" | "md" | "lg";
/** Which characters a slot accepts. `numeric` also sets a numeric virtual keyboard on mobile. */
type InputOTPValidationType = "numeric" | "alpha" | "alphanumeric" | "none";
interface InputOTPProps {
    /** Visible field label. Required — a code input with no programmatic label is an accessibility defect. */
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    /** When set, renders as an error and replaces the hint. */
    error?: ReactNode;
    /** Number of slots. @default 6 */
    length?: number;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /** Fired once every slot is filled — the usual place to submit the code. */
    onComplete?: (value: string) => void;
    /** Character set accepted. @default "numeric" */
    validationType?: InputOTPValidationType;
    /** Obscure the entered characters, for codes that should not be shoulder-surfed. @default false */
    mask?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    /** Submits the owning form as soon as the code completes. @default false */
    autoSubmit?: boolean;
    /** Name for form submission. */
    name?: string;
    size?: InputOTPSize;
    /** Insert a visual gap after this many slots (e.g. 3 renders "123 456"). */
    groupEvery?: number;
    className?: string;
}
/**
 * A verification-code (one-time passcode) field.
 *
 * Built on Base UI's `OTPField`, deliberately rather than hand-rolling
 * per-slot inputs. The brief's warning about this component is the exact
 * failure mode a naive implementation hits: independent `<input>`s with
 * manual focus juggling break paste, screen readers and password-manager
 * autofill. The primitive instead renders real slot inputs *plus* a
 * hidden validation input carrying `autocomplete="one-time-code"`, and
 * owns the hard parts — contiguous multi-character paste, backspace and
 * delete across slot boundaries, focus movement, clamping to `length`,
 * and rejecting characters outside `validationType`. This component
 * contributes B4's `Field` wrapper, geometry and tokens on top.
 *
 * The entered value is never logged, and `mask` renders the characters
 * obscured without changing the value the form submits.
 */
declare const InputOTP: react.ForwardRefExoticComponent<InputOTPProps & react.RefAttributes<HTMLDivElement>>;

type TagsInputSize = "sm" | "md" | "lg";
interface TagsInputProps {
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    error?: ReactNode;
    size?: TagsInputSize;
    placeholder?: string;
    /** Controlled tag list. */
    value?: string[];
    defaultValue?: string[];
    onValueChange?: (value: string[]) => void;
    /**
     * Also commit the draft when the user types a comma, and split pasted
     * text on commas. Turn this off for tags that legitimately contain
     * commas — pasted text then only splits on newlines and tabs.
     * @default true
     */
    addOnComma?: boolean;
    /**
     * Lowercase every tag as it is added. Duplicate detection compares the
     * *stored* value, so this is also how you make duplicates
     * case-insensitive: with it off, "React" and "react" are two tags.
     * @default false
     */
    lowercase?: boolean;
    /** @default false */
    allowDuplicates?: boolean;
    /** Maximum number of tags. Further additions are ignored. */
    maxTags?: number;
    /** Maximum length of a single tag. Longer entries are rejected, not truncated. */
    maxLength?: number;
    /** Return false to reject a tag. Runs after trimming/lowercasing, before the duplicate check. */
    validate?: (tag: string) => boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    /** Submits one hidden input per tag under this name, so the field works in a plain `<form>`. */
    name?: string;
    className?: string;
}
/**
 * Free-form tag entry — a list of committed tags plus a draft input,
 * sharing the Family B `Field` wrapper and `FieldControl` focus surface
 * so it sits at the same height, radius and focus treatment as
 * `TextField` rather than looking like a second input family.
 *
 * Commits a tag on Enter (and on comma when `addOnComma`), splits pasted
 * text into several tags, and removes the last tag on Backspace from an
 * empty draft. Tag chips are a real roving-focus list: ArrowLeft from the
 * empty draft steps back into them, arrows move between them, and
 * Backspace/Delete removes the focused one.
 *
 * **IME safety:** Enter is ignored while a composition is active
 * (`isComposing` on the native event, plus a composition-tracking ref for
 * engines that fire `keydown` after `compositionend` without the flag) —
 * otherwise committing a Japanese/Chinese/Korean candidate selection
 * would silently turn a half-typed word into a tag.
 */
declare const TagsInput: react.ForwardRefExoticComponent<TagsInputProps & react.RefAttributes<HTMLInputElement>>;

interface SliderProps {
    label: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
    size?: "sm" | "md" | "lg";
    variant?: "primary" | "secondary";
    name?: string;
    form?: string;
    /** Accessible names for individual range thumbs. */
    thumbLabels?: readonly string[];
    onValueCommitted?: (value: number | number[]) => void;
    disabled?: boolean;
    min?: number;
    max?: number;
    step?: number;
    /** A single number for a plain slider, or an array (e.g. `[min, max]`) for a range slider — same component, same Base UI Root, see COMPONENT_INVENTORY.md's scope-changes log on Slider/RangeSlider. */
    value?: number | number[];
    defaultValue?: number | number[];
    onValueChange?: (value: number | number[]) => void;
    /** Formats each displayed value. */
    format?: (value: number) => string;
    className?: string;
}
/**
 * Covers both the mission brief's "Slider" and "RangeSlider" entries —
 * Base UI's own `Slider.Root` already takes either a `number` or a
 * `number[]` value and renders the matching number of thumbs, so a
 * second component would just be this one with an array value. Pass an
 * array to get a range slider; renders one `Slider.Thumb` per array
 * entry.
 */
declare const Slider: react.ForwardRefExoticComponent<SliderProps & react.RefAttributes<HTMLDivElement>>;

interface SelectItem {
    /** Unique, stable form value. */
    value: string;
    /** Plain text also provides reliable keyboard typeahead. */
    label: string;
    description?: string;
    disabled?: boolean;
}
interface SelectProps {
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    error?: ReactNode;
    items: readonly SelectItem[];
    placeholder?: string;
    emptyMessage?: string;
    size?: TextFieldSize;
    value?: string | null;
    defaultValue?: string | null;
    onValueChange?: (value: string | null) => void;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    name?: string;
    id?: string;
    form?: string;
    autoComplete?: string;
    className?: string;
}
/**
 * Single choice with Base UI's keyboard/typeahead, form and positioning behavior.
 * Use Combobox for searchable collections; Select deliberately has no search input.
 * The forwarded ref points at the trigger. `null` clears a controlled selection.
 */
declare const Select: react.ForwardRefExoticComponent<SelectProps & react.RefAttributes<HTMLButtonElement>>;

interface ComboboxProps extends Omit<SelectProps, "emptyMessage"> {
    emptyMessage?: string;
    clearLabel?: string;
    showOptionsLabel?: string;
    inputValue?: string;
    onInputValueChange?: (query: string) => void;
    /** Caller owns loading and request cancellation. Stale options cannot be selected. */
    loading?: boolean;
    loadingMessage?: string;
    /** Set to null when the server has already filtered the supplied items. */
    filter?: ((item: SelectItem, query: string) => boolean) | null;
}
/** Filterable single selection. Values are stable IDs, not item object identities.
 * Composes Field and Select's option-surface recipe; it is not free-form search.
 */
declare const Combobox: react.ForwardRefExoticComponent<ComboboxProps & react.RefAttributes<HTMLInputElement>>;

interface MultiSelectItem {
    value: string;
    label: string;
    description?: string;
    disabled?: boolean;
}
interface MultiSelectProps {
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    error?: ReactNode;
    items: readonly MultiSelectItem[];
    placeholder?: string;
    emptyMessage?: string;
    size?: TextFieldSize;
    value?: readonly string[];
    defaultValue?: readonly string[];
    onValueChange?: (value: string[]) => void;
    disabled?: boolean;
    required?: boolean;
    name?: string;
    id?: string;
    form?: string;
    className?: string;
}
/**
 * `Select` with `multiple` turned on — the same Base UI `Select.Root`
 * (which natively supports an array value and renders a checkmark per
 * selected item rather than one), not a second popup implementation.
 * The trigger shows a comma-joined summary of selected labels, or
 * "{n} selected" once more than two are chosen, to avoid an unbounded
 * one-line trigger — chip-per-item display is a possible follow-up, not
 * shipped here (see HANDOFF.md if you want to add it later).
 */
declare const MultiSelect: react.ForwardRefExoticComponent<MultiSelectProps & react.RefAttributes<HTMLButtonElement>>;

interface InputGroupProps {
    label: ReactNode;
    hideLabel?: boolean;
    hint?: ReactNode;
    error?: ReactNode;
    disabled?: boolean;
    required?: boolean;
    /** Static or interactive content before the input, e.g. `"https://"` or a unit `Select`. */
    startAddon?: ReactNode;
    /** Static or interactive content after the input, e.g. `".com"` or a currency `Select`. */
    endAddon?: ReactNode;
    /** The input itself — a Base UI `Input` (or anything routed through `Field.Control`, see `Field.tsx`'s doc comment) so the label association still works. */
    children: ReactNode;
    className?: string;
}
/**
 * Joins a text/interactive addon with an input inside one visual control
 * box — a domain prefix ("https://"), a currency/unit selector, a fixed
 * suffix. Unlike `TextField`'s `startIcon`/`endIcon` (decorative-only,
 * `aria-hidden`), `InputGroup`'s addons can be interactive (e.g. a
 * `Select` for picking a unit) — they're real DOM siblings of the input,
 * not hidden from assistive tech.
 */
declare function InputGroup({ label, hideLabel, hint, error, disabled, required, startAddon, endAddon, children, className, }: InputGroupProps): react.JSX.Element;

interface TooltipProps {
    content: ReactNode;
    /** The element the tooltip describes. Cloned with the props Base UI's `Tooltip.Trigger` needs. */
    children: ReactElement;
    side?: "top" | "bottom" | "left" | "right";
}
/**
 * A real Base UI `Tooltip` (hover/focus delay, positioning, portal) —
 * `children` becomes the trigger via `Tooltip.Trigger`'s `render` prop,
 * so any existing component (`IconButton`, etc.) works as the described
 * element without duplicating its styling. Wrap a group of triggers in
 * `Tooltip.Provider` yourself (not exported here) if they should share
 * one open delay group; a single `Tooltip` doesn't need it.
 */
declare function Tooltip({ content, children, side }: TooltipProps): react.JSX.Element;

interface PopoverProps {
    title?: ReactNode;
    children: ReactNode;
    /** The trigger element. Cloned with the props Base UI's `Popover.Trigger` needs. */
    trigger: ReactElement;
    side?: "top" | "bottom" | "left" | "right";
    /** Override the first focused element when the popover opens. */
    initialFocus?: Popover$1.Popup.Props["initialFocus"];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}
/**
 * A real Base UI `Popover` — click-triggered, richer than `Tooltip`
 * (can hold interactive content, has a close-on-outside-click/Escape
 * contract, optional `title`). Use `Tooltip` for a one-line hint shown
 * on hover/focus; use `Popover` for anything with its own interactive
 * content or that should stay open until dismissed.
 */
declare function Popover({ title, children, trigger, side, initialFocus, open: controlledOpen, onOpenChange, }: PopoverProps): react.JSX.Element;

interface TabsItem {
    value: string;
    label: ReactNode;
    disabled?: boolean;
    content: ReactNode;
}
interface TabsProps {
    items: readonly TabsItem[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /**
     * When true, swiping horizontally on the tab panel area navigates
     * between enabled tab panels. Respects vertical page scrolling. Defaults to false.
     */
    swipeable?: boolean;
    /** Required — the tab list has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * Built on Base UI's `Tabs` — real roving-tabindex arrow-key navigation,
 * ARIA tablist/tab/tabpanel semantics, and automatic content switching.
 *
 * Supports optional horizontal swipeable navigation between panels:
 * swiping across panels smoothly navigates to adjacent tabs, skips disabled
 * tabs, and distinguishes swipe intent from vertical page scrolling.
 */
declare function Tabs({ items, value, defaultValue, onValueChange, swipeable, className, ...rest }: TabsProps): react.JSX.Element;

interface AccordionItemSpec {
    value: string;
    title: ReactNode;
    content: ReactNode;
    disabled?: boolean;
}
interface AccordionProps {
    items: readonly AccordionItemSpec[];
    /** Allows more than one item open at once. Defaults to false (one open at a time). */
    multiple?: boolean;
    value?: string | string[];
    defaultValue?: string | string[];
    onValueChange?: (value: string | string[]) => void;
    className?: string;
}
declare function Accordion({ items, multiple, value, defaultValue, onValueChange, className }: AccordionProps): react.JSX.Element;

interface DialogProps {
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    /** The trigger element. Omit to drive the dialog fully via `open`/`onOpenChange` instead. */
    trigger?: ReactElement;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
}
/**
 * A real Base UI `Dialog` — modal by default (focus trap, backdrop,
 * Escape/outside-click-to-close contract, scroll lock). Use `AlertDialog`
 * instead for destructive confirmations, which doesn't close on outside
 * click (you have to make an explicit choice).
 */
declare function Dialog({ title, description, children, trigger, open: controlledOpen, defaultOpen, onOpenChange, }: DialogProps): react.JSX.Element;

interface AlertDialogProps {
    title: ReactNode;
    description?: ReactNode;
    /** The trigger element. Omit to drive the dialog fully via `open`/`onOpenChange`. */
    trigger?: ReactElement;
    /** Label for the dismissive action. Defaults to "Cancel". */
    cancelLabel?: string;
    /** Label for the confirming action. */
    confirmLabel: string;
    onConfirm: () => void;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}
/**
 * For destructive/irreversible confirmations — unlike `Dialog`, it does
 * **not** close on outside click (Base UI's `AlertDialog.Root` omits
 * that affordance entirely, not something this component disables), so
 * the user must make an explicit Cancel/Confirm choice. No decorative
 * close (×) button, for the same reason. Pair with `Button
 * variant="destructive"` for the confirming action — see
 * `DESIGN_PRINCIPLES.md`'s rule that destructive actions feel serious,
 * not showy.
 */
declare function AlertDialog({ title, description, trigger, cancelLabel, confirmLabel, onConfirm, open: controlledOpen, onOpenChange, }: AlertDialogProps): react.JSX.Element;

interface DropdownMenuItem {
    value: string;
    label: ReactNode;
    disabled?: boolean;
    /** Renders in the danger tone — for irreversible actions like "Delete". */
    destructive?: boolean;
}
interface DropdownMenuProps {
    items: readonly DropdownMenuItem[];
    onSelect: (value: string) => void;
    /** The trigger element — typically a `Button`/`IconButton`. Cloned with the props Base UI's `Menu.Trigger` needs (ref, aria-*, onClick). */
    trigger: ReactElement;
    className?: string;
}
/**
 * A real Base UI `Menu` (keyboard navigation, typeahead, positioning,
 * focus management), not a styled `<ul>`. `trigger` is rendered through
 * `Menu.Trigger`'s `render` prop so any existing `Button`/`IconButton`
 * becomes the opener without duplicating its styling.
 *
 * `SplitButton`'s secondary chevron button composes this rather than
 * reimplementing menu behavior — see `SplitButton.tsx`.
 */
declare function DropdownMenu({ items, onSelect, trigger, className }: DropdownMenuProps): react.JSX.Element;

interface ContextMenuProps {
    items: readonly DropdownMenuItem[];
    onSelect: (value: string) => void;
    /** The area that opens the menu on right-click or long-press. */
    children: ReactNode;
    className?: string;
}
/**
 * Right-click (or long-press) context menu — a real Base UI
 * `ContextMenu`, reusing `DropdownMenuItem`'s shape and the same
 * `b4-dropdown-menu__*` classes (it's the same visual menu, just opened
 * differently), rather than a parallel implementation. Unlike
 * `DropdownMenu`, `children` isn't cloned via a `render` prop — Base
 * UI's `ContextMenu.Trigger` renders its own wrapping `<div>` around an
 * arbitrary area.
 */
declare function ContextMenu({ items, onSelect, children, className }: ContextMenuProps): react.JSX.Element;

interface HoverCardProps {
    children: ReactNode;
    /** The trigger element. Cloned with the props Base UI's `PreviewCard.Trigger` needs. */
    trigger: ReactElement;
    side?: "top" | "bottom" | "left" | "right";
}
/**
 * A richer, longer-hover-delay preview than `Tooltip` — built on Base
 * UI's `PreviewCard` (named "preview-card" in `@base-ui/react`; this
 * component uses the mission brief's "HoverCard" name since that's the
 * conventional one). Use for a user/link/card preview on hover; use
 * `Tooltip` for a one-line hint, `Popover` for click-triggered content.
 */
declare function HoverCard({ children, trigger, side }: HoverCardProps): react.JSX.Element;

type LinkTone = "accent" | "neutral";
interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
    tone?: LinkTone;
    /** Shows a small external-link glyph and forces target/rel for safety. */
    external?: boolean;
    children?: ReactNode;
}
/**
 * Inline/standalone text link. `tone="neutral"` is for links embedded in
 * body copy where an accent-colored link would compete with surrounding
 * emphasis; `tone="accent"` (default) is for links that are themselves an
 * action, like a "View all" affordance. `external` sets
 * `target="_blank" rel="noopener noreferrer"` for you — never set those
 * manually and also pass `external`, they'd conflict.
 */
declare const Link: react.ForwardRefExoticComponent<LinkProps & react.RefAttributes<HTMLAnchorElement>>;

type StatusBadgeStatus = "online" | "offline" | "degraded" | "idle";
interface StatusBadgeProps {
    status: StatusBadgeStatus;
    /** The visible status label. Required — see DESIGN_PRINCIPLES.md's "color never carries meaning alone" rule; this component pairs a dot with text, never color alone. */
    children: ReactNode;
    className?: string;
}
/**
 * A live-status indicator (connected/degraded/offline), distinct from the
 * static `Badge`. Always pairs a colored dot with an explicit text label —
 * there is no color-only variant, intentionally; a colorblind user or a
 * low-contrast display must still be able to tell the states apart from
 * the word alone.
 */
declare const StatusBadge: react.ForwardRefExoticComponent<StatusBadgeProps & react.RefAttributes<HTMLSpanElement>>;

type AvatarSize = "sm" | "md" | "lg";
interface AvatarProps {
    /** The person/entity's name — used for the accessible label and the initials fallback. */
    name: string;
    src?: string;
    size?: AvatarSize;
    className?: string;
}
/**
 * Shows `src` when it loads successfully; falls back to initials derived
 * from `name` otherwise (including while `src` is loading, briefly, and
 * permanently if it 404s). Always has an accessible name from `name` —
 * never render an Avatar for an unnamed entity without at least a
 * placeholder name like "Unknown user".
 */
declare const Avatar: react.ForwardRefExoticComponent<AvatarProps & react.RefAttributes<HTMLSpanElement>>;

interface AvatarGroupPerson {
    name: string;
    src?: string;
}
interface AvatarGroupProps {
    people: readonly AvatarGroupPerson[];
    /** Show at most this many avatars before collapsing the rest into a "+N" indicator. */
    max?: number;
    size?: AvatarSize;
    className?: string;
}
/**
 * A stack of overlapping avatars with a "+N" overflow indicator —
 * assignees on a ticket, participants in a thread. Overflow is a real
 * count derived from `people.length - max`, not a decorative cutoff.
 */
declare const AvatarGroup: react.ForwardRefExoticComponent<AvatarGroupProps & react.RefAttributes<HTMLDivElement>>;

interface KeyboardShortcutProps {
    /** Keys in press order, e.g. `["⌘", "K"]` or `["Ctrl", "Shift", "P"]`. */
    keys: readonly string[];
    className?: string;
}
/**
 * Renders a keyboard shortcut as a row of `<kbd>` chips — the visible
 * hint shown in menu items, tooltips, and the eventual CommandPalette.
 * Takes the exact keys to render; it does not platform-detect
 * (Mac vs. Windows modifier symbols) — pass the right symbols for the
 * current platform from the call site.
 */
declare const KeyboardShortcut: react.ForwardRefExoticComponent<KeyboardShortcutProps & react.RefAttributes<HTMLSpanElement>>;

interface ButtonGroupProps {
    /** `Button`/`IconButton`/`ToggleButton` elements to join visually. */
    children: ReactNode;
    /** Required — the group has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * Visually joins a row of `Button`/`IconButton` elements (e.g. formatting
 * controls in a toolbar) — flattens the shared edges' radius via CSS so
 * they read as one segmented object, without any of the shared-selection
 * logic `SegmentedControl`/`ToggleGroup` provide. Use `ButtonGroup` when
 * every button is an independent action; use `SegmentedControl` when
 * exactly one of several options should be selected at a time.
 */
declare const ButtonGroup: react.ForwardRefExoticComponent<ButtonGroupProps & react.RefAttributes<HTMLDivElement>>;

interface SplitButtonProps {
    /** The primary action's label. */
    children: string;
    onClick?: () => void;
    /** Secondary actions shown in the attached dropdown. */
    items: readonly DropdownMenuItem[];
    onSelect: (value: string) => void;
    variant?: ButtonVariant;
    size?: ButtonSize;
    disabled?: boolean;
    className?: string;
}
/**
 * A primary `Button` joined with a chevron `IconButton` that opens a real
 * `DropdownMenu` of secondary actions — not a static mockup chevron. Reuses
 * `ButtonGroup`'s CSS for the joined-edge visual treatment rather than
 * duplicating it.
 */
declare function SplitButton({ children, onClick, items, onSelect, variant, size, disabled, className, }: SplitButtonProps): react.JSX.Element;

interface BreadcrumbItem {
    label: ReactNode;
    href?: string;
}
interface BreadcrumbsProps {
    items: readonly BreadcrumbItem[];
    /** Required — the breadcrumb trail has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * `<nav>` + ordered list, not a flat row of spans — real breadcrumb
 * semantics. The last item renders as plain text with
 * `aria-current="page"` (it's where the user already is, not a link to
 * click); earlier items with an `href` render as real `Link`s, items
 * without one render as plain text (e.g. a non-navigable ellipsis-style
 * ancestor).
 */
declare const Breadcrumbs: react.ForwardRefExoticComponent<BreadcrumbsProps & react.RefAttributes<HTMLElement>>;

interface PaginationProps {
    /** 1-indexed current page. */
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    /** Required — the page-number buttons have no visible label of their own. */
    "aria-label": string;
    className?: string;
}
/**
 * Real page navigation with a bounded button count (first/last/current
 * neighbors + ellipsis), not every page number rendered flat. Built on
 * plain buttons with `aria-current="page"` — no Base UI primitive
 * exists for pagination specifically.
 */
declare const Pagination: react.ForwardRefExoticComponent<PaginationProps & react.RefAttributes<HTMLElement>>;

interface StepperStep {
    label: string;
    description?: string;
}
type StepperOrientation = "horizontal" | "vertical";
interface StepperProps {
    steps: readonly StepperStep[];
    /** 0-indexed. Steps before it are complete, this one is active, later ones are upcoming. */
    activeStep: number;
    orientation?: StepperOrientation;
    /** Required — the step list has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * Wizard-style progress indicator: an ordered list of steps, each
 * complete/active/upcoming, read via `aria-current="step"` on the active
 * one rather than color alone. Pure presentational — no Base UI primitive
 * exists for multi-step progress.
 */
declare const Stepper: react.ForwardRefExoticComponent<StepperProps & react.RefAttributes<HTMLOListElement>>;

interface NavigationMenuLinkItem {
    label: string;
    href: string;
    description?: string;
    /** Optional icon rendered to the left of the link item. */
    icon?: ReactNode;
    /** Optional badge rendered next to the link label. */
    badge?: ReactNode;
}
interface NavigationMenuSection {
    label: string;
    items: readonly NavigationMenuLinkItem[];
    /** Optional column layout for this section's items (1 or 2). Defaults to 1. */
    columns?: 1 | 2;
    /** Optional footer link at the bottom of the section popup. */
    footer?: {
        label: string;
        href: string;
    };
}
interface NavigationMenuProps {
    sections: readonly NavigationMenuSection[];
    /** Required — the top-level nav has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * Site-chrome navigation: a row of tactile capsule triggers revealing rich popup
 * link surfaces, sharing one animated viewport that resizes and slides smoothly
 * between sections. Built on Base UI's NavigationMenu primitive with B4's
 * Graphite/Porcelain visual identity and iOS-inspired interaction ergonomics.
 */
declare function NavigationMenu({ sections, className, ...rest }: NavigationMenuProps): react.JSX.Element;

interface DrawerProps {
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    /** The trigger element. Omit to drive the drawer fully via `open`/`onOpenChange` instead. */
    trigger?: ReactElement;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
}
/**
 * A real Base UI `Drawer` — a side panel sliding in from the right edge,
 * modal by default (focus trap, backdrop, Escape/outside-click-to-close),
 * with genuine swipe-to-dismiss built into the primitive (drag the panel
 * toward the right edge to close it) rather than a static mockup of one.
 * CSS-driven transitions (`data-starting-style`/`data-ending-style` +
 * the primitive's own `--drawer-swipe-movement-x` var during a drag), not
 * Motion — a Motion `scale`/`x` transform here would collide with the
 * swipe-driven `transform` the primitive itself writes during a drag, the
 * same transform-collision class documented for Dialog/Slider.
 */
declare function Drawer({ title, description, children, trigger, open: controlledOpen, defaultOpen, onOpenChange, }: DrawerProps): react.JSX.Element;

interface SheetProps {
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    /** The trigger element. Omit to drive the sheet fully via `open`/`onOpenChange` instead. */
    trigger?: ReactElement;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
}
/**
 * `Sheet` is `Drawer`'s bottom-anchored sibling — same Base UI `drawer`
 * primitive, `swipeDirection="down"` instead of `"right"`, and reuses
 * `Drawer`'s backdrop/header/title/description/content CSS classes
 * (`.b4-drawer__*`) rather than duplicating them, the same way
 * `AlertDialog` reuses `Dialog`'s CSS. Only the popup's positioning and
 * swipe-axis rules are Sheet's own (`.b4-sheet__popup`). A real mobile
 * bottom sheet, not a repositioned side panel: drag it toward the bottom
 * edge to dismiss.
 */
declare function Sheet({ title, description, children, trigger, open: controlledOpen, defaultOpen, onOpenChange }: SheetProps): react.JSX.Element;

interface CommandPaletteItem {
    value: string;
    label: string;
    description?: string;
    shortcut?: readonly string[];
    disabled?: boolean;
}
interface CommandPaletteProps {
    items: readonly CommandPaletteItem[];
    onSelect: (value: string) => void;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    placeholder?: string;
    emptyMessage?: string;
    /** Required — the dialog has no visible title, only the search input. */
    "aria-label": string;
}
/**
 * A real Base UI `Dialog` wrapping a real Base UI `Combobox` in its
 * documented `inline` mode (the list renders directly in the dialog,
 * not in its own floating popup — `Combobox.Root`'s own `inline` prop
 * exists for exactly this composition). `Combobox`'s `open`/
 * `onOpenChange` are bound to the same state as the `Dialog`'s, per
 * Base UI's own guidance, so the filter query and highlighted item
 * reset whenever the palette closes. This is fully controlled — a
 * command palette is normally opened by a global shortcut the consumer
 * owns (e.g. Cmd/Ctrl+K), not a visible trigger button.
 */
declare function CommandPalette({ items, onSelect, open, onOpenChange, placeholder, emptyMessage, ...rest }: CommandPaletteProps): react.JSX.Element;

interface TreeNode {
    id: string;
    label: ReactNode;
    children?: readonly TreeNode[];
    disabled?: boolean;
}
interface TreeViewProps {
    data: readonly TreeNode[];
    /** Required — the tree has no visible label of its own. */
    "aria-label": string;
    defaultExpandedIds?: readonly string[];
    selectedId?: string | null;
    defaultSelectedId?: string | null;
    onSelectedIdChange?: (id: string | null) => void;
    className?: string;
}
/**
 * A real ARIA `tree` — `role="tree"`/`"treeitem"`/`"group"` with real
 * nested `<ul role="group">` markup for subtrees (more robust for
 * assistive tech than a flat list with `aria-level` alone), roving
 * `tabindex` (one real focusable item at a time, matching the
 * roving-focus convention every other composite widget in this library
 * uses, not `aria-activedescendant`), and the full ARIA APG tree
 * keyboard pattern: Right expands a collapsed branch or moves into its
 * first child; Left collapses an expanded branch or moves to its
 * parent; Up/Down move between visible rows; Home/End jump to the
 * first/last visible row. No Base UI primitive exists for this — built
 * from scratch, not a flattened list wearing tree-shaped CSS.
 */
declare function TreeView({ data, "aria-label": ariaLabel, defaultExpandedIds, selectedId: controlledSelectedId, defaultSelectedId, onSelectedIdChange, className, }: TreeViewProps): react.JSX.Element;

interface DatePickerProps {
    label: string;
    hideLabel?: boolean;
    hint?: string;
    error?: string;
    disabled?: boolean;
    required?: boolean;
    placeholder?: string;
    value?: Date | null;
    defaultValue?: Date | null;
    onValueChange?: (date: Date | null) => void;
    minDate?: Date;
    maxDate?: Date;
    className?: string;
}
/**
 * A real calendar — the ARIA APG "Date Picker Dialog" grid pattern
 * (`role="grid"`/`"row"`/`"gridcell"`, roving tabindex over day
 * buttons, arrow-key day/week navigation, PageUp/PageDown for month,
 * Home/End for the start/end of the visible week), not a native
 * `<input type="date">` wrapper or a text field with no real picker
 * behind it. The popup chrome is `Popover` — reused, not
 * reimplemented — closing automatically once a date is chosen.
 *
 * Scope note (see `COMPONENT_INVENTORY.md`): weeks start on Sunday and
 * there's no Shift+PageUp/PageDown year jump — a real simplification
 * for v1, not a silently dropped requirement.
 */
declare function DatePicker({ label, hideLabel, hint, error, disabled, required, placeholder, value: controlledValue, defaultValue, onValueChange, minDate, maxDate, className, }: DatePickerProps): react.JSX.Element;

interface TimeValue {
    /** 0-23, always 24-hour internally regardless of the `use24Hour` display prop. */
    hours: number;
    minutes: number;
}
interface TimePickerProps {
    label: string;
    hideLabel?: boolean;
    hint?: string;
    error?: string;
    disabled?: boolean;
    required?: boolean;
    value?: TimeValue | null;
    defaultValue?: TimeValue;
    onValueChange?: (value: TimeValue) => void;
    /** @default false — 12-hour with an AM/PM segmented control. */
    use24Hour?: boolean;
    className?: string;
}
/**
 * Two (or three, with AM/PM) real `NumberField`-style segments — the
 * same `Base UI NumberField` + `FieldControl`/`SteppingInput`/
 * `motionCompatibleProps` recipe `NumberField.tsx` uses, composed
 * directly (not the wrapped `NumberField` component, which brings its
 * own `Field` — nesting two of those inside this component's own
 * `Field` would double up labels/hints). Each segment gets real value
 * clamping and keyboard arrow-key stepping, not a fake increment/
 * decrement pair bolted onto a plain text input. AM/PM reuses
 * `SegmentedControl`, this library's own capsule toggle, rather than a
 * third ad hoc control.
 */
declare function TimePicker({ label, hideLabel, hint, error, disabled, required, value, defaultValue, onValueChange, use24Hour, className, }: TimePickerProps): react.JSX.Element;

interface ColorPickerProps {
    label: string;
    hideLabel?: boolean;
    hint?: string;
    error?: string;
    disabled?: boolean;
    required?: boolean;
    /** A `#rrggbb` hex color. */
    value?: string;
    defaultValue?: string;
    onValueChange?: (hex: string) => void;
    className?: string;
}
/**
 * A real color picker — a draggable, keyboard-operable saturation/
 * brightness area (pointer drag *and* arrow-key nudging, not a static
 * gradient image), a real Base UI `Slider` for hue, and a hex text
 * input that stays in sync both ways — not a swatch that just opens a
 * native `<input type="color">` with no custom UI, and not a picker
 * that only responds to the mouse.
 *
 * HSV is the canonical editing state (it maps directly onto the 2D
 * area and the hue slider); the public API is a plain `#rrggbb` hex
 * string, converted at the edges.
 */
declare function ColorPicker({ label, hideLabel, hint, error, disabled, required, value, defaultValue, onValueChange, className, }: ColorPickerProps): react.JSX.Element;

interface FileUploadProps {
    label: string;
    hideLabel?: boolean;
    hint?: string;
    error?: string;
    disabled?: boolean;
    required?: boolean;
    /** Native `accept` attribute syntax, e.g. `"image/*,.pdf"`. */
    accept?: string;
    maxSizeBytes?: number;
    maxFiles?: number;
    multiple?: boolean;
    value?: readonly File[];
    defaultValue?: readonly File[];
    onValueChange?: (files: File[]) => void;
    className?: string;
}
/**
 * A real file dropzone — the actual native `<input type="file">` is
 * positioned over the whole visible dropzone (not a decorative replica
 * triggered by a `click()` proxy), so click-to-browse and keyboard
 * operability (Tab + Enter opens the native picker) come from genuine
 * browser file-input behavior. Drag-and-drop reads `event.dataTransfer
 * .files` directly in a real `onDrop` handler — a browser will not set
 * a file input's own `.files` from a script-dispatched drop event (only
 * a real, trusted OS-level drag does that reliably), so relying on
 * "drop lands on the input and the browser populates it" was an
 * untested assumption that a Playwright drop-event test caught before
 * this shipped. Client-side validation (`accept`, `maxSizeBytes`,
 * `maxFiles`) runs on the real `FileList` either path produces, since a
 * dropped file bypasses the native picker's own `accept` filtering.
 */
declare function FileUpload({ label, hideLabel, hint, error, disabled, required, accept, maxSizeBytes, maxFiles, multiple, value, defaultValue, onValueChange, className, }: FileUploadProps): react.JSX.Element;

type SpinnerSize = "sm" | "md" | "lg";
interface SpinnerProps {
    size?: SpinnerSize;
    /** Accessible label announced to screen readers. @default "Loading" */
    label?: string;
    className?: string;
}
/**
 * The standalone counterpart to `Button`'s own inline `loading` spinner
 * — same visual design (a `currentColor` border-spin circle), extracted
 * for use anywhere a loading state needs to show *without* being inside
 * a `Button` (a panel, a card, a page section). `role="status"` with an
 * `aria-label` announces the loading state once, the way a live region
 * should — not a wall of repeated "Loading" announcements on every
 * animation frame.
 */
declare const Spinner: react.ForwardRefExoticComponent<SpinnerProps & react.RefAttributes<HTMLSpanElement>>;

interface ToastProviderProps {
    children: ReactNode;
    /** Toasts beyond this count get `data-limited` instead of being removed. @default 3 */
    limit?: number;
    /** Default auto-dismiss time in ms; `0` disables it. Overridable per toast. @default 5000 */
    timeout?: number;
}
declare const toastManager: _base_ui_react.ToastManager<any>;
declare function ToastProvider({ children, limit, timeout }: ToastProviderProps): react.JSX.Element;
declare const useToast: typeof Toast.useToastManager;

type InlineAlertTone = "info" | "success" | "warning" | "danger";
interface InlineAlertProps {
    tone?: InlineAlertTone;
    title?: ReactNode;
    children: ReactNode;
    dismissible?: boolean;
    onDismiss?: () => void;
    className?: string;
}
/**
 * A persistent, page-level message — distinct from `Toast` (which is
 * transient and self-dismisses) and from `Badge`/`StatusBadge` (which
 * are small inline labels, not a full message block). Always pairs its
 * tone color with a distinct icon shape (info/success/warning/danger
 * each a genuinely different glyph, not the same circle recolored) —
 * see `DESIGN_PRINCIPLES.md`'s "color never carries meaning alone"
 * rule, already established by `StatusBadge`.
 */
declare const InlineAlert: react.ForwardRefExoticComponent<InlineAlertProps & react.RefAttributes<HTMLDivElement>>;

interface NotificationItem {
    id: string;
    title: ReactNode;
    description?: ReactNode;
    /** A pre-formatted, display-ready string (e.g. "2h ago") — this component doesn't do relative-time formatting itself. */
    timestamp?: string;
    read?: boolean;
}
interface NotificationPanelProps {
    items: readonly NotificationItem[];
    onItemClick?: (id: string) => void;
    onMarkAllRead?: () => void;
    emptyMessage?: string;
    /** The trigger element, typically a bell `IconButton`. */
    trigger: ReactElement;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}
/**
 * A persistent notification list in a popover — distinct from `Toast`
 * (transient, self-dismissing) and from a single `InlineAlert`
 * (one message, not a list). Built on the existing `Popover` for its
 * chrome (real Escape/outside-click-to-close, positioning), not a
 * second popup implementation. Unread state is never color-only — each
 * unread item gets a visible dot *and* bolder title text, following the
 * same "color never carries meaning alone" rule `StatusBadge` already
 * established.
 */
declare function NotificationPanel({ items, onItemClick, onMarkAllRead, emptyMessage, trigger, open, onOpenChange, }: NotificationPanelProps): react.JSX.Element;

interface MorphingSurfaceProps extends Omit<HTMLMotionProps<"div">, "transition" | "layout" | "layoutId"> {
    /** Use `span` inside phrasing containers (e.g. a label/button), same convention as `AnimatedIndicator`. */
    as?: "div" | "span";
    /**
     * A shared layout id, for morphing *between two different mount
     * points* (e.g. a list item expanding into a detail panel elsewhere
     * in the tree) rather than just resizing in place. Omit it for a
     * surface that only needs to animate its own size/position changes —
     * layout animation still applies without one.
     */
    layoutId?: string;
    spring?: SpringToken;
    className?: string;
}
/**
 * A real FLIP-based morph, not a fade/crossfade standing in for one:
 * Motion's `layout` projection measures this element's size and
 * position before and after a re-render (a size change, a reflow from
 * sibling content, or — with `layoutId` — an entirely different
 * element mounting elsewhere with the same id) and animates the visual
 * difference smoothly. The general-purpose counterpart to
 * `AnimatedIndicator` (that one is specifically a decorative indicator
 * traveling behind other content); this one is the content surface
 * itself morphing.
 */
declare function MorphingSurface({ as, layoutId, spring, className, children, ...rest }: MorphingSurfaceProps): react.JSX.Element;

interface ExpandingActionProps {
    icon: ReactNode;
    /** Always the button's accessible name, and the text shown once it expands. */
    label: string;
    onClick?: () => void;
    disabled?: boolean;
    size?: "sm" | "md" | "lg";
    className?: string;
}
/**
 * A compact 1:1 icon action that expands horizontally to reveal its label
 * on hover or focus — real `layout`-driven FLIP animation, not a tooltip
 * overlapping the button or an instant width jump.
 *
 * When collapsed, it maintains a strict 1:1 aspect ratio matching B4 control
 * dimensions (`--b4-control-height`). When expanded, it fluidly widens into
 * a pill capsule.
 */
declare const ExpandingAction: react.ForwardRefExoticComponent<ExpandingActionProps & react.RefAttributes<HTMLButtonElement>>;

type TransitionGroupDirection = "vertical" | "horizontal";
type TransitionGroupPreset = "slide-fade" | "scale-fade" | "fade";
type TransitionGroupGap = "none" | "sm" | "md" | "lg";
interface TransitionGroupProps {
    /**
     * Keyed items to render. Each child needs a stable, unique `key` prop so
     * AnimatePresence can track item additions, removals, and reordering.
     */
    children: ReactNode;
    /** Pick the container element. Defaults to "div". When "ul" or "ol", items render as "li" without native list bullets. */
    as?: "ul" | "ol" | "div";
    /** Layout direction: "vertical" (column) or "horizontal" (row). Defaults to "vertical". */
    direction?: TransitionGroupDirection;
    /** Animation preset: "slide-fade", "scale-fade", or "fade". Defaults to "slide-fade". */
    preset?: TransitionGroupPreset;
    /** Gap between items using B4 space tokens. Defaults to "md". */
    gap?: TransitionGroupGap;
    /** Optional delay stagger per item in seconds (e.g. 0.04). Defaults to 0. */
    stagger?: number;
    className?: string;
    style?: CSSProperties;
    /** Applied to each wrapping item element. */
    itemClassName?: string;
}
/**
 * B4's animated list container: items animate entering and exiting with
 * AnimatePresence `mode="popLayout"`. When an item leaves, remaining
 * sibling items smoothly glide into place via layout springs rather than
 * snapping or leaving awkward gaps.
 *
 * Automatically normalizes list semantics (strips browser bullet points
 * from ul/ol, wraps children in li) and supports vertical/horizontal directions,
 * scale/slide presets, and reduced-motion fallbacks.
 */
declare const TransitionGroup: ForwardRefExoticComponent<TransitionGroupProps & RefAttributes<HTMLDivElement | HTMLOListElement | HTMLUListElement>>;

interface LoadingOverlayProps {
    visible: boolean;
    /** The spinner's accessible label. @default "Loading" */
    label?: string;
    /** Optional visible text shown under the spinner. */
    message?: ReactNode;
    spinnerSize?: SpinnerSize;
    /** `"absolute"` covers the nearest `position: relative` ancestor; `"fixed"` covers the whole viewport. @default "absolute" */
    variant?: "absolute" | "fixed";
    className?: string;
}
/**
 * A real blocking overlay, not just a visual spinner floating over
 * content that's still clickable underneath — `pointer-events: auto`
 * on the overlay genuinely intercepts clicks on whatever it covers
 * while `visible`. For `variant="absolute"`, the nearest ancestor with
 * `position: relative` (or similar) is what gets covered — the
 * overlay itself doesn't establish one, so the caller's container
 * needs its own positioning context, the same contract as any
 * `position: absolute` overlay.
 */
declare const LoadingOverlay: react.ForwardRefExoticComponent<LoadingOverlayProps & react.RefAttributes<HTMLDivElement>>;

interface ProgressProps {
    label: ReactNode;
    hideLabel?: boolean;
    /** `null` renders an indeterminate (unknown-duration) progress bar. */
    value: number | null;
    min?: number;
    max?: number;
    /** Shows the formatted percentage/value beside the label. @default true, ignored when `value` is `null`. */
    showValue?: boolean;
    className?: string;
}
/**
 * A real Base UI `Progress` — genuine `role="progressbar"` semantics,
 * a formatted value announced to assistive tech, and a real
 * indeterminate state (`value={null}`, a looping animation, not a bar
 * frozen at a fake percentage) — not a styled `<div>` with a width
 * percentage and no ARIA semantics.
 */
declare const Progress: react.ForwardRefExoticComponent<ProgressProps & react.RefAttributes<HTMLDivElement>>;

interface CircularProgressProps {
    label: ReactNode;
    hideLabel?: boolean;
    /** `null` renders an indeterminate (unknown-duration) spinner ring. */
    value: number | null;
    min?: number;
    max?: number;
    /** Diameter in px. @default 48 */
    size?: number;
    strokeWidth?: number;
    showValue?: boolean;
    className?: string;
}
/**
 * The circular counterpart to `Progress` — same real Base UI
 * `Progress.Root` for ARIA semantics (`role="progressbar"`, a real
 * `aria-valuenow`/formatted value, a real indeterminate state), a
 * genuine SVG `stroke-dashoffset` ring rather than a CSS `conic-
 * gradient` approximation or a rotating border trick.
 */
declare const CircularProgress: react.ForwardRefExoticComponent<CircularProgressProps & react.RefAttributes<HTMLDivElement>>;

type SkeletonVariant = "text" | "circle" | "rect";
interface SkeletonProps {
    variant?: SkeletonVariant;
    width?: string | number;
    height?: string | number;
    className?: string;
}
/**
 * A loading placeholder with a real shimmer sweep (a moving gradient,
 * not a flat static block pretending to be "loading"). Purely
 * decorative — `aria-hidden`, since the content it stands in for isn't
 * there yet; pair it with a real `aria-busy`/`role="status"` on the
 * container that's loading (see `LoadingOverlay` for a full blocking
 * version of that pattern) rather than announcing each skeleton shape
 * individually.
 */
declare const Skeleton: react.ForwardRefExoticComponent<SkeletonProps & react.RefAttributes<HTMLSpanElement>>;

type CardVariant = "flat" | "raised" | "outlined";
type CardPadding = "none" | "sm" | "md" | "lg";
interface CardProps extends HTMLAttributes<HTMLDivElement> {
    /** Visual treatment. Defaults to "flat" (a surface step above canvas, no shadow). */
    variant?: CardVariant;
    /** Inner padding scale. Defaults to "md". */
    padding?: CardPadding;
    children?: ReactNode;
}
/**
 * B4's static content surface. Composes with Stat/EmptyState/ErrorState and
 * any other Family D content that needs a bounded, elevated container
 * without the press/hover affordances of InteractiveCard.
 */
declare const Card: react.ForwardRefExoticComponent<CardProps & react.RefAttributes<HTMLDivElement>>;

interface InteractiveCardProps extends Omit<HTMLMotionProps<"button">, "children"> {
    /** Inner padding scale. Defaults to "md". */
    padding?: CardPadding;
    children?: ReactNode;
}
/**
 * B4's clickable content surface — Card's press/hover-affordant sibling.
 * A real `<button>`, not a `<div onClick>`, so it's keyboard-operable and
 * has correct semantics without extra ARIA. Shares Button's press spring
 * so the two "actionable surface" components feel like one system.
 */
declare const InteractiveCard: react.ForwardRefExoticComponent<Omit<InteractiveCardProps, "ref"> & react.RefAttributes<HTMLButtonElement>>;

type StatTrendDirection = "up" | "down" | "neutral";
interface StatTrend {
    /** Formatted delta text, e.g. "+12%" or "-3 today". */
    label: string;
    direction: StatTrendDirection;
}
interface StatProps {
    label: ReactNode;
    value: ReactNode;
    description?: ReactNode;
    trend?: StatTrend;
    className?: string;
}
/**
 * A single labeled metric with an optional trend delta. Composes inside
 * `Card` for a dashboard tile; doesn't render its own surface so it can
 * also sit directly in a denser stat grid.
 */
declare const Stat: react.ForwardRefExoticComponent<StatProps & react.RefAttributes<HTMLDivElement>>;

interface EmptyStateProps {
    /** Illustration or icon. Rendered `aria-hidden` — the title carries the meaning. */
    icon?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    /** Typically a `Button`. */
    action?: ReactNode;
    className?: string;
}
/**
 * A placeholder for a view with no data yet — distinct from `ErrorState`
 * (which signals something went wrong) and from `Skeleton` (which signals
 * data is still loading). Composes inside `Card` or stands alone in a
 * page body.
 */
declare const EmptyState: react.ForwardRefExoticComponent<EmptyStateProps & react.RefAttributes<HTMLDivElement>>;

interface ErrorStateProps {
    /** Illustration or icon. Rendered `aria-hidden` — the title carries the meaning. */
    icon?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    /** Typically a `Button`, e.g. "Try again". */
    action?: ReactNode;
    className?: string;
}
/**
 * A placeholder for a view that failed to load — distinct from
 * `EmptyState` (which signals "no data yet", not a failure). Uses
 * `role="alert"` since, unlike EmptyState, this is something assistive
 * tech should announce proactively. Composes inside `Card` or stands
 * alone in a page body.
 */
declare const ErrorState: react.ForwardRefExoticComponent<ErrorStateProps & react.RefAttributes<HTMLDivElement>>;

type TimelineItemTone = "neutral" | "success" | "warning" | "danger" | "info";
interface TimelineItem {
    id: string;
    title: ReactNode;
    description?: ReactNode;
    /** Formatted timestamp text, e.g. "2 hours ago" or "Mar 4, 2026". */
    timestamp?: ReactNode;
    tone?: TimelineItemTone;
}
interface TimelineProps {
    items: TimelineItem[];
    className?: string;
}
/**
 * A chronological, connected list of events — distinct from `ActivityFeed`
 * (which pairs each entry with an actor/avatar) and from `Stepper` (which
 * tracks progress through a fixed sequence of steps, not an open-ended
 * history). Renders as a real ordered list so screen readers announce
 * position/count per entry.
 */
declare const Timeline: react.ForwardRefExoticComponent<TimelineProps & react.RefAttributes<HTMLOListElement>>;

interface ActivityFeedItem {
    id: string;
    actorName: string;
    actorAvatarSrc?: string;
    /** The action text, e.g. "merged pull request #248". Rendered after the actor's name. */
    action: ReactNode;
    /** Formatted timestamp text, e.g. "2 hours ago". */
    timestamp?: ReactNode;
}
interface ActivityFeedProps {
    items: ActivityFeedItem[];
    className?: string;
}
/**
 * A chronological list of actor-attributed events — distinct from
 * `Timeline` (which has no actor/avatar and can represent system events
 * with no "who"). Reuses `Avatar` rather than reimplementing initials/
 * image-fallback logic.
 */
declare const ActivityFeed: react.ForwardRefExoticComponent<ActivityFeedProps & react.RefAttributes<HTMLOListElement>>;

interface CodeBlockProps {
    code: string;
    /** Label shown in the header, e.g. "tsx" or "bash". Purely informational — this component does not tokenize/highlight syntax. */
    language?: string;
    showLineNumbers?: boolean;
    className?: string;
}
/**
 * A real, copyable code block — not a syntax-highlighted mockup. Doesn't
 * bundle a tokenizer (keeps this package's dependency footprint small);
 * consumers who want highlighting pre-render tokenized markup into
 * `code` themselves or wrap this component. The copy button genuinely
 * writes to the clipboard and confirms it, both visually and to
 * assistive tech via an `aria-live` announcement — and surfaces a
 * distinct failure state (not a silent no-op) when the browser denies
 * clipboard permission, e.g. in a cross-origin iframe or an insecure
 * context.
 */
declare const CodeBlock: react.ForwardRefExoticComponent<CodeBlockProps & react.RefAttributes<HTMLDivElement>>;

interface ChartLegendItem {
    label: string;
    /** Any valid CSS color — typically one of `@b4/tokens`'s chart/accent scale. */
    color: string;
}
interface ChartContainerProps {
    title: ReactNode;
    description?: ReactNode;
    /** Pairs each series' color with its label — see DESIGN_PRINCIPLES.md's "color never carries meaning alone" rule; the chart itself must never be the only place a series is identifiable by color. */
    legend?: ChartLegendItem[];
    /** Controls rendered next to the title, e.g. a period selector. */
    actions?: ReactNode;
    /** The chart itself — an SVG, a `<canvas>`, or another library's chart output. This component deliberately doesn't bundle a charting library (keeps this package's dependency footprint small); it provides the chrome, not the chart. */
    children: ReactNode;
    className?: string;
}
/**
 * The consistent chrome around a chart — title, description, an
 * accessible legend, and an actions slot — not a charting engine.
 * Composes with `Card` for a dashboard tile, or stands alone.
 */
declare const ChartContainer: react.ForwardRefExoticComponent<ChartContainerProps & react.RefAttributes<HTMLDivElement>>;

type SortDirection$1 = "asc" | "desc";
interface DataTableSort {
    columnKey: string;
    direction: SortDirection$1;
}
interface DataTableColumn<Row> {
    key: string;
    header: ReactNode;
    /** Defaults to stringifying `row[key]` when omitted. */
    render?: (row: Row) => ReactNode;
    sortable?: boolean;
    align?: "start" | "end";
}
interface DataTableProps<Row> {
    columns: DataTableColumn<Row>[];
    rows: Row[];
    getRowId: (row: Row) => string;
    /** Used for each row-selection checkbox's accessible label, e.g. "Ada Lovelace". Defaults to the row id. */
    getRowLabel?: (row: Row) => string;
    /** A visible or screen-reader-only summary of the table's purpose — required for real `<table>` semantics, not decorative. */
    caption: ReactNode;
    hideCaption?: boolean;
    /** Fully controlled — DataTable renders `rows` in the order given and reports clicks; it does not sort data itself (see the component doc comment for why). */
    sort?: DataTableSort;
    onSortChange?: (sort: DataTableSort) => void;
    selectedIds?: Set<string>;
    onSelectedIdsChange?: (ids: Set<string>) => void;
    className?: string;
}
/**
 * A real `<table>`-semantics data table with sortable-column affordance
 * and row selection — DataGrid's lighter sibling for data that doesn't
 * need virtualization. Sorting is fully controlled (`sort` +
 * `onSortChange`): DataTable only knows each column's rendered content,
 * not its underlying value type, so it can't sort generically without
 * either requiring a comparator per column or silently stringifying
 * everything (both worse than just letting the consumer, who knows the
 * real types, do it). `DataGrid` is where virtualized, in-component
 * sort/filter belongs.
 */
declare function DataTable<Row>({ columns, rows, getRowId, getRowLabel, caption, hideCaption, sort, onSortChange, selectedIds, onSelectedIdsChange, className, }: DataTableProps<Row>): react.JSX.Element;

type SortDirection = "asc" | "desc";
interface DataGridSort {
    columnKey: string;
    direction: SortDirection;
}
interface DataGridColumn<Row> {
    key: string;
    header: ReactNode;
    /** The real, typed value — used for both sorting and the quick filter. This is what lets DataGrid sort/filter for real, unlike DataTable (which only sees each column's rendered output). */
    getValue: (row: Row) => string | number;
    /** Visual override for the cell. Defaults to `String(getValue(row))`. */
    render?: (row: Row) => ReactNode;
    width?: number;
    align?: "start" | "end";
}
interface DataGridProps<Row> {
    columns: DataGridColumn<Row>[];
    rows: Row[];
    getRowId: (row: Row) => string;
    caption: ReactNode;
    hideCaption?: boolean;
    /** Viewport height in px — rows outside it aren't rendered to the DOM. Defaults to 360. */
    height?: number;
    /** Fixed row height in px, required for windowed virtualization math. Defaults to 40. */
    rowHeight?: number;
    sort?: DataGridSort;
    defaultSort?: DataGridSort;
    onSortChange?: (sort: DataGridSort | undefined) => void;
    filterValue?: string;
    defaultFilterValue?: string;
    onFilterChange?: (value: string) => void;
    filterLabel?: string;
    className?: string;
}
/**
 * A real virtualized, sortable, filterable grid — DataTable's heavier
 * sibling for data too large to render every row of. Uses ARIA
 * `grid`/`row`/`columnheader`/`gridcell` roles with a div-based layout
 * (not a native `<table>`): a real `<table>` requires every `<tr>` to be
 * a contiguous DOM child, which doesn't compose with windowed rendering
 * (only the rows currently scrolled into view, plus a small overscan
 * buffer, actually exist in the DOM — this is real row virtualization,
 * not a styled, fully-rendered `<table>` capped by `overflow`). Sorting
 * and filtering are genuine, driven by each column's `getValue` (not
 * DataTable's controlled-only, render-output-only approach), because a
 * `(row) => string | number` accessor is enough to compare and search
 * safely without knowing anything else about the row's shape.
 */
declare function DataGrid<Row>({ columns, rows, getRowId, caption, hideCaption, height, rowHeight, sort, defaultSort, onSortChange, filterValue, defaultFilterValue, onFilterChange, filterLabel, className, }: DataGridProps<Row>): react.JSX.Element;

type CalendarEventTone = "neutral" | "success" | "warning" | "danger" | "info";
interface CalendarEvent {
    id: string;
    date: Date;
    label: string;
    tone?: CalendarEventTone;
}
interface CalendarProps {
    events?: CalendarEvent[];
    /** The month to display (any date within it). Controlled. */
    month?: Date;
    defaultMonth?: Date;
    onMonthChange?: (month: Date) => void;
    onDateSelect?: (date: Date) => void;
    /** Events per day beyond this many collapse into a "+N more" label. Defaults to 3. */
    maxEventsPerDay?: number;
    className?: string;
}
/**
 * A read/display month calendar — events laid out on a day grid, for
 * browsing a schedule. Distinct from `DatePicker`'s input-picker grid
 * (that one lives in a popover and exists to produce a single chosen
 * date for a form field; this one is the page content itself and shows
 * events, not just numbers). Reuses `DatePicker`'s month-grid date math
 * from `internal/monthGrid.ts` rather than re-deriving it — only the
 * keyboard-handling glue differs (no popover to close, no min/max
 * range), so it stays local, following the same arrow-key/PageUp/
 * PageDown pattern by convention, same ARIA APG grid pattern as
 * DatePicker (`role="grid"`/`"row"`/`"gridcell"`, roving tabindex).
 */
declare const Calendar: react.ForwardRefExoticComponent<CalendarProps & react.RefAttributes<HTMLDivElement>>;

interface AppShellContextValue {
    mobileNavOpen: boolean;
    setMobileNavOpen: (open: boolean) => void;
    toggleMobileNav: () => void;
    sidebarId: string;
}
declare function useAppShell(): AppShellContextValue;
interface AppShellMobileTriggerProps {
    className?: string;
    children?: ReactNode;
    "aria-label"?: string;
}
declare function AppShellMobileTrigger({ className, children, "aria-label": ariaLabel, }: AppShellMobileTriggerProps): react.JSX.Element;
interface AppShellProps {
    header?: ReactNode;
    sidebar?: ReactNode;
    /** Accessible label for the sidebar landmark — required whenever `sidebar` is passed. */
    sidebarLabel?: string;
    sidebarWidth?: number;
    /** Whether the mobile off-canvas sidebar drawer is open. Controlled. */
    mobileNavOpen?: boolean;
    /** Initial open state for uncontrolled mobile navigation. */
    defaultMobileNavOpen?: boolean;
    /** Callback fired when mobile navigation open state changes. */
    onMobileNavOpenChange?: (open: boolean) => void;
    /** Whether to automatically close the mobile nav drawer when a link or item is clicked. Defaults to true. */
    closeOnNavigate?: boolean;
    children: ReactNode;
    className?: string;
}
/**
 * The page-level adaptive layout scaffold — real `<header>`/`<nav>`/`<main>`
 * landmarks with iOS-inspired ergonomics and desktop density.
 *
 * Desktop (>= 769px): static full-height sidebar and independent scroll areas.
 * Mobile (<= 768px): sidebar transforms into an off-canvas drawer with
 * backdrop-blur overlay, safe-area insets, focus isolation (inert when hidden),
 * focus restoration, and Escape/click-outside dismissal.
 */
declare function AppShell({ header, sidebar, sidebarLabel, sidebarWidth, mobileNavOpen: controlledOpen, defaultMobileNavOpen, onMobileNavOpenChange, closeOnNavigate, children, className, }: AppShellProps): react.JSX.Element;

interface SidebarItem {
    id: string;
    label: string;
    icon?: ReactNode;
    href?: string;
    onClick?: () => void;
}
interface SidebarSection {
    id: string;
    label?: string;
    items: SidebarItem[];
}
interface SidebarProps {
    sections: SidebarSection[];
    activeItemId?: string;
    className?: string;
}
/**
 * Persistent app navigation — the content that typically fills
 * `AppShell`'s `sidebar` slot. A real list of links/buttons (not a
 * composite ARIA widget): each item is independently focusable in
 * normal tab order, exactly like ordinary page navigation, because
 * that's what this is. The active item gets a real surface
 * (`--b4-control-bg-selected`), not just a color change — same
 * "selection is a surface, not a checkmark" rule `SegmentedControl`
 * and `DropdownMenu` already follow.
 */
declare const Sidebar: react.ForwardRefExoticComponent<SidebarProps & react.RefAttributes<HTMLDivElement>>;

interface PageHeaderProps {
    title: ReactNode;
    description?: ReactNode;
    /** A `Breadcrumbs` element, typically. Rendered above the title. */
    breadcrumbs?: ReactNode;
    /** Buttons/controls, typically a `Button`/`ButtonGroup`. Rendered at the trailing edge, aligned with the title. */
    actions?: ReactNode;
    /** The real heading level to render `title` as — defaults to `1` (this is usually the page's one true `<h1>`). Override in a nested context (e.g. inside a panel) where an `<h1>` would be wrong. */
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    className?: string;
}
/**
 * The title block at the top of a page's content area — composes
 * `Breadcrumbs` and `Button`/`ButtonGroup` rather than reimplementing
 * either. Distinct from `AppShell`'s `header` slot (that one is
 * persistent app chrome — a top bar — this one is page content, and
 * scrolls with it).
 */
declare const PageHeader: react.ForwardRefExoticComponent<PageHeaderProps & react.RefAttributes<HTMLDivElement>>;

interface ToolbarProps {
    children: ReactNode;
    /** Required — the toolbar has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * A real ARIA toolbar — built on Base UI's `Toolbar.Root`, which
 * implements the APG toolbar keyboard pattern (roving tabindex, arrow
 * keys move focus between items, Home/End jump to the first/last),
 * not a styled flex row of buttons that only happens to Tab through in
 * document order. Items are `ToolbarButton`/`ToolbarIconButton` (wrap
 * Base UI's `Toolbar.Button` for the roving-tabindex registration,
 * delegating all visual rendering to B4's existing `Button`/
 * `IconButton` via the `render` prop — the exact composition pattern
 * `Checkbox` already uses for Base UI primitives with a custom look),
 * not raw `Button`/`IconButton` dropped in directly, which Base UI's
 * toolbar wouldn't know to manage focus for.
 *
 * `ToolbarButton`/`ToolbarIconButton` deliberately take plain native
 * button props (not `Button`/`IconButton`'s own Motion-flavored prop
 * types) — Base UI's `Toolbar.Button` expects a plain `<button>`
 * shape, and Motion's prop surface (`whileTap`, `style` as
 * `MotionStyle`, etc.) isn't assignable to it. The underlying
 * `Button`/`IconButton` still gets its own Motion press feedback
 * internally; only the item's own public prop type here is plain.
 */
declare function Toolbar({ children, className, ...rest }: ToolbarProps): react.JSX.Element;
interface ToolbarGroupProps {
    children: ReactNode;
    className?: string;
}
/** Visually and semantically groups related toolbar items (e.g. a set of formatting toggles) with a divider's worth of extra spacing from neighboring groups. */
declare function ToolbarGroup({ children, className }: ToolbarGroupProps): react.JSX.Element;
declare function ToolbarSeparator({ className }: {
    className?: string;
}): react.JSX.Element;
interface ToolbarButtonOwnProps {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    iconStart?: ReactNode;
    iconEnd?: ReactNode;
    children?: ReactNode;
    className?: string;
}
interface ToolbarButtonProps extends ToolbarButtonOwnProps, Omit<ComponentPropsWithoutRef<"button">, keyof ToolbarButtonOwnProps | "type"> {
}
declare const ToolbarButton: react.ForwardRefExoticComponent<ToolbarButtonProps & react.RefAttributes<HTMLButtonElement>>;
interface ToolbarIconButtonOwnProps {
    variant?: IconButtonVariant;
    size?: IconButtonSize;
    loading?: boolean;
    icon: ReactNode;
    className?: string;
    /** Required — an icon-only button has no visible text for assistive tech to read. */
    "aria-label": string;
}
interface ToolbarIconButtonProps extends ToolbarIconButtonOwnProps, Omit<ComponentPropsWithoutRef<"button">, keyof ToolbarIconButtonOwnProps | "type" | "aria-label"> {
}
declare const ToolbarIconButton: react.ForwardRefExoticComponent<ToolbarIconButtonProps & react.RefAttributes<HTMLButtonElement>>;

interface ActiveFilter {
    id: string;
    label: ReactNode;
}
interface FilterBarProps {
    /** The filter controls themselves — `Select`, `SearchField`, `Combobox`, etc. */
    children: ReactNode;
    /** Currently-applied filters, shown as removable chips below the controls. */
    activeFilters?: ActiveFilter[];
    onRemoveFilter?: (id: string) => void;
    onClearAll?: () => void;
    className?: string;
}
/**
 * A row of filter controls (composes `Select`/`SearchField`/`Combobox`
 * — this component provides the layout and the applied-filter chip
 * trail, not another set of dropdown/input primitives) plus a trail of
 * removable chips showing what's currently applied, reusing `Badge`
 * for the chip itself rather than a new label component.
 */
declare const FilterBar: react.ForwardRefExoticComponent<FilterBarProps & react.RefAttributes<HTMLDivElement>>;

interface InspectorProperty {
    id: string;
    label: string;
    value: ReactNode;
}
interface InspectorSection {
    id: string;
    title?: string;
    properties: InspectorProperty[];
}
interface InspectorPanelProps {
    title: ReactNode;
    sections: InspectorSection[];
    onClose?: () => void;
    className?: string;
}
/**
 * A properties panel for a selected item — real `<dl>`/`<dt>`/`<dd>`
 * markup for each label/value pair, not a two-column `<div>` grid
 * standing in for one. Typically the right-hand pane of
 * `ResizablePanels`, inspecting whatever's selected in the main
 * content area.
 */
declare const InspectorPanel: react.ForwardRefExoticComponent<InspectorPanelProps & react.RefAttributes<HTMLElement>>;

interface ResizablePanelsProps {
    /** Exactly two panels — the first before the divider, the second after. */
    children: [ReactNode, ReactNode];
    orientation?: "horizontal" | "vertical";
    /** The first panel's size as a percentage of the container (0-100). */
    split?: number;
    defaultSplit?: number;
    onSplitChange?: (split: number) => void;
    minSplit?: number;
    maxSplit?: number;
    /** Required — the divider has no visible label of its own. */
    "aria-label": string;
    className?: string;
}
/**
 * A real two-pane split layout — the divider is a genuine ARIA
 * `separator` (`aria-orientation`, `aria-valuenow`/`min`/`max`), drag-
 * resizable with the pointer and keyboard-resizable with arrow keys
 * (Home/End jump to the min/max split), not a fixed-width layout with
 * a decorative line between panels.
 */
declare function ResizablePanels({ children, orientation, split: controlledSplit, defaultSplit, onSplitChange, minSplit, maxSplit, className, ...rest }: ResizablePanelsProps): react.JSX.Element;

type ResourceMeterTone = "neutral" | "warning" | "danger";
interface ResourceMeterProps {
    label: ReactNode;
    value: number;
    max?: number;
    /** Shown after the value, e.g. "GB" or "%". */
    unit?: string;
    /** Overrides the auto-computed tone (>=90% danger, >=75% warning, else neutral). */
    tone?: ResourceMeterTone;
    className?: string;
}
/**
 * A current resource level (storage used, CPU, quota) — distinct from
 * `Progress` (Family D), which represents an in-progress *operation*,
 * not a static level. Uses ARIA's `meter` role on a custom-styled
 * element (not the native `<meter>`, whose cross-browser styling is
 * too inconsistent to theme reliably) for real semantics —
 * `aria-valuenow`/`min`/`max`/`valuetext`, not just a colored bar with
 * no machine-readable value.
 */
declare const ResourceMeter: react.ForwardRefExoticComponent<ResourceMeterProps & react.RefAttributes<HTMLDivElement>>;

interface FileExplorerNode {
    id: string;
    name: string;
    type: "file" | "folder";
    children?: FileExplorerNode[];
}
interface FileExplorerProps {
    data: FileExplorerNode[];
    /** Required — the tree has no visible label of its own. */
    "aria-label": string;
    defaultExpandedIds?: readonly string[];
    selectedId?: string | null;
    defaultSelectedId?: string | null;
    /** Fires for every selection, including folders. */
    onSelectedIdChange?: (id: string | null) => void;
    /** Fires only for file nodes — selecting a folder navigates/highlights it but doesn't "open" anything, same distinction a real file browser makes. */
    onFileSelect?: (node: FileExplorerNode) => void;
    className?: string;
}
/**
 * A real file/folder tree, built on `TreeView` rather than reimplementing
 * tree keyboard navigation and ARIA semantics from scratch — folders
 * expand/collapse, files and folders sort folders-first then
 * alphabetically (the universal file-browser convention), and
 * `onFileSelect` fires only for file nodes, not folders.
 */
declare function FileExplorer({ data, onFileSelect, onSelectedIdChange, className, ...rest }: FileExplorerProps): react.JSX.Element;

interface QueryEditorProps {
    /** Required — the editor has no visible caption of its own. */
    "aria-label": string;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    placeholder?: string;
    readOnly?: boolean;
    disabled?: boolean;
    className?: string;
    /**
     * The only language this editor actually parses. Passing it is optional
     * because there is no second mode hiding behind the prop.
     */
    language?: "sql";
}
/**
 * A SQL editor: a native textarea keeps the caret, selection, IME, and
 * undo behavior, and a parallel token layer paints keywords, strings,
 * numbers, and comments from `tokenizeQuery`. Syntax errors (unclosed
 * string, unclosed comment, unbalanced parentheses) are real diagnostics,
 * announced in a live region. This is not a monospace Textarea.
 */
declare const QueryEditor: react.ForwardRefExoticComponent<QueryEditorProps & react.RefAttributes<HTMLTextAreaElement>>;

interface SeparatorProps {
    orientation?: "horizontal" | "vertical";
    className?: string;
}
/**
 * A visual + semantic divider between content, built on Base UI's
 * `Separator` (real `role="separator"`/`aria-orientation`, not a bare
 * `<hr>` or decorative `<div>`). Horizontal fills its container's width;
 * vertical fills its container's height — the parent controls length.
 */
declare const Separator: react.ForwardRefExoticComponent<SeparatorProps & react.RefAttributes<HTMLDivElement>>;

interface VisuallyHiddenProps {
    children: ReactNode;
    /** Render as a different element than the default `<span>`. */
    as?: ElementType;
    className?: string;
}
/**
 * Hides content visually while keeping it in the accessibility tree —
 * the standard clip-based technique (not `display: none`/`visibility:
 * hidden`, which remove it from assistive tech too). Use for an icon
 * button's accessible name, a skip link, or any text that only screen
 * readers should hear.
 */
declare const VisuallyHidden: react.ForwardRefExoticComponent<VisuallyHiddenProps & react.RefAttributes<HTMLElement>>;

interface AspectRatioProps {
    /** width / height, e.g. 16 / 9. @default 1 */
    ratio?: number;
    children: ReactNode;
    className?: string;
}
/**
 * Constrains its content to a fixed width/height ratio (e.g. a 16:9
 * video or image placeholder) using the native CSS `aspect-ratio`
 * property. The child is absolutely positioned to fill the box — pass a
 * single block-level child (an `<img>`, a `<div>`, etc.) sized to
 * `100%`/`100%`.
 */
declare const AspectRatio: react.ForwardRefExoticComponent<AspectRatioProps & react.RefAttributes<HTMLDivElement>>;

interface CollapsibleProps {
    /** The always-visible trigger content (e.g. a label + chevron). */
    trigger: ReactNode;
    children: ReactNode;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    className?: string;
}
/**
 * A single show/hide panel — the primitive `Accordion` is built from.
 * Use `Collapsible` for one independent expand/collapse (a "show more"
 * section, an inspector's details panel); use `Accordion` for several
 * related panels sharing open/close coordination. Built on Base UI's
 * `Collapsible`, panel height animated from its own measured
 * `--collapsible-panel-height` CSS variable.
 */
declare function Collapsible({ trigger, children, open, defaultOpen, onOpenChange, disabled, className }: CollapsibleProps): react.JSX.Element;

interface ScrollAreaProps {
    children: ReactNode;
    /** CSS max-height for the viewport — the area scrolls once content exceeds it. */
    maxHeight?: CSSProperties["maxHeight"];
    className?: string;
}
/**
 * A scrollable region with B4-styled overlay scrollbars (thin, only
 * visible on hover/scroll, never shifting layout like native OS
 * scrollbars can) — built on Base UI's `ScrollArea` for real keyboard/
 * wheel/touch scrolling, not a custom scroll-jacking implementation.
 */
declare const ScrollArea: react.ForwardRefExoticComponent<ScrollAreaProps & react.RefAttributes<HTMLDivElement>>;

interface UseControllableStateOptions<T> {
    value?: T;
    defaultValue?: T | (() => T);
    onChange?: (value: T) => void;
}
/**
 * Robust controlled/uncontrolled state hook following the React community standard.
 * If `value !== undefined`, it is controlled.
 * Otherwise, internal state is used.
 */
declare function useControllableState<T>({ value: controlledValue, defaultValue, onChange, }: UseControllableStateOptions<T>): [T, (next: T | ((prev: T) => T)) => void];

type GestureAxis = "horizontal" | "vertical" | null;
interface UseGestureIntentOptions {
    /** Touch slop threshold in pixels before determining direction. Defaults to 8px. */
    threshold?: number;
    /** Axis to lock on. Defaults to "horizontal". */
    targetAxis?: "horizontal" | "vertical";
    onGestureStart?: (event: PointerEvent) => void;
    onGestureMove?: (deltaX: number, deltaY: number, event: PointerEvent) => void;
    onGestureEnd?: (deltaX: number, deltaY: number, event: PointerEvent) => void;
    onGestureCancel?: (event: PointerEvent) => void;
}
interface UseGestureIntentResult {
    isTracking: boolean;
    isIntentConfirmed: boolean;
    axis: GestureAxis;
    deltaX: number;
    deltaY: number;
    handlePointerDown: (e: React.PointerEvent) => void;
    handlePointerMove: (e: React.PointerEvent) => void;
    handlePointerUp: (e: React.PointerEvent) => void;
    handlePointerCancel: (e: React.PointerEvent) => void;
    reset: () => void;
}
/**
 * Reusable gesture intent arbiter.
 * Distinguishes horizontal gestures (scrub, swipe) from native vertical scrolling
 * using touch-slop thresholding. Vertical scrolling cancels horizontal intent
 * exactly once and never leaves stale tracking state.
 */
declare function useGestureIntent({ threshold, targetAxis, onGestureStart, onGestureMove, onGestureEnd, onGestureCancel, }?: UseGestureIntentOptions): UseGestureIntentResult;

interface PointerSelectionItem<T extends string> {
    value: T;
    disabled?: boolean;
}
interface UsePointerSelectionOptions<T extends string> {
    items: readonly PointerSelectionItem<T>[];
    value: T;
    onCommit: (value: T) => void;
    disabled?: boolean;
    /** Whether scrubbing is enabled. Defaults to true. */
    enabled?: boolean;
    orientation?: "horizontal" | "vertical";
}
interface UsePointerSelectionResult<T extends string> {
    /** The value to visually display (active scrub preview or committed value). */
    displayValue: T;
    /** Whether user is actively scrubbing across items. */
    isScrubbing: boolean;
    /** Container props to spread onto the interactive container. */
    containerProps: {
        onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
        onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
        onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
        onPointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
        onClickCapture?: (e: React.MouseEvent<HTMLElement>) => void;
        onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void;
        style?: React.CSSProperties;
    };
}
/**
 * Reusable pointer scrubbing and drag-to-select interaction hook.
 * Allows touching/clicking an item and sliding/scrubbing across adjacent items
 * to preview and select options.
 *
 * Guaranteed contract:
 * - Synchronously tracks current and last-valid hovered segment (no stale state).
 * - Commits the actual last-valid segment on pointer release.
 * - Suppresses subsequent synthetic click events after scrubbing to prevent
 *   duplicate callbacks or accidental Base UI click commits.
 */
declare function usePointerSelection<T extends string>({ items, value, onCommit, disabled, enabled, orientation, }: UsePointerSelectionOptions<T>): UsePointerSelectionResult<T>;

interface UsePressFeedbackOptions {
    disabled?: boolean;
    scale?: number;
    /** Optional callback fired when press is released without cancellation. */
    onPress?: () => void;
}
interface UsePressFeedbackResult {
    isPressed: boolean;
    pressProps: {
        onPointerDown: (e: React.PointerEvent) => void;
        onPointerUp: (e: React.PointerEvent) => void;
        onPointerLeave: (e: React.PointerEvent) => void;
        onPointerCancel: (e: React.PointerEvent) => void;
        onKeyDown: (e: React.KeyboardEvent) => void;
        onKeyUp: (e: React.KeyboardEvent) => void;
        style: React.CSSProperties;
    };
}
/**
 * Reusable press feedback hook providing iOS-inspired immediate tactile response.
 * Responds on pointer down and keyboard activation (Space/Enter).
 * Uses real B4 motion tokens (duration-fast: 140ms, ease-standard) rather than
 * mistaking spring damping coefficients for milliseconds.
 * Pure tactile presentation: preserves native click and keyboard behavior without duplicate actions.
 */
declare function usePressFeedback({ disabled, scale, onPress, }?: UsePressFeedbackOptions): UsePressFeedbackResult;

interface SwipeNavigationItem {
    value: string;
    disabled?: boolean;
}
interface UseSwipeNavigationOptions {
    items: readonly SwipeNavigationItem[];
    value: string;
    onNavigate: (value: string) => void;
    disabled?: boolean;
    /** Whether swipe is enabled. Defaults to true. */
    enabled?: boolean;
    /** Distance in pixels to trigger navigation. Defaults to 48px or 25% of width. */
    minDistance?: number;
}
interface UseSwipeNavigationResult {
    /** Real-time drag displacement in pixels for smooth finger-following transforms. */
    dragOffset: number;
    /** Whether swipe gesture is currently active. */
    isSwiping: boolean;
    /** Direction of active swipe attempt. */
    direction: "left" | "right" | null;
    /** Spread onto the swipeable container element. */
    containerProps: {
        onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
        onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
        onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
        onPointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
        style?: React.CSSProperties;
    };
}
/**
 * Reusable swipe navigation hook for horizontal tab panels, pages, or carousels.
 * Distinguishes horizontal swipes from page scrolling using touch-slop thresholds.
 * Handles RTL, pointer capture, interactive nested controls, and rubber-banding.
 */
declare function useSwipeNavigation({ items, value, onNavigate, disabled, enabled, minDistance, }: UseSwipeNavigationOptions): UseSwipeNavigationResult;

export { Accordion, ActivityFeed, AlertDialog, AnimatedIndicator, AppShell, AppShellMobileTrigger, AspectRatio, Avatar, AvatarGroup, Badge, Breadcrumbs, Button, ButtonGroup, Calendar, Card, ChartContainer, Checkbox, CircularProgress, CodeBlock, Collapsible, ColorPicker, Combobox, CommandPalette, ContextMenu, DataGrid, DataTable, DatePicker, Dialog, Drawer, DropdownMenu, EmptyState, ErrorState, ExpandingAction, Field, FileExplorer, FileUpload, FilterBar, HoverCard, IconButton, InlineAlert, InputGroup, InputOTP, InspectorPanel, InteractiveCard, KeyboardShortcut, Link, LoadingOverlay, MorphingSurface, MultiSelect, NavigationMenu, NotificationPanel, NumberField, NumberTransition, PageHeader, Pagination, PasswordField, Popover, Progress, QueryEditor, RadioGroup, ResizablePanels, ResourceMeter, ScrollArea, SearchField, SegmentedControl, Select, Separator, Sheet, Sidebar, Skeleton, Slider, Spinner, SplitButton, Stat, StatusBadge, Stepper, Switch, Tabs, TagsInput, TextField, TextMorph, TextTransition, Textarea, TimePicker, Timeline, ToastProvider, ToggleButton, ToggleGroup, Toolbar, ToolbarButton, ToolbarGroup, ToolbarIconButton, ToolbarSeparator, Tooltip, TransitionGroup, TreeView, VisuallyHidden, toastManager, useAppShell, useControllableState, useGestureIntent, usePointerSelection, usePressFeedback, useSwipeNavigation, useToast };
export type { AccordionItemSpec, AccordionProps, ActiveFilter, ActivityFeedItem, ActivityFeedProps, AlertDialogProps, AnimatedIndicatorProps, AppShellContextValue, AppShellMobileTriggerProps, AppShellProps, AspectRatioProps, AvatarGroupPerson, AvatarGroupProps, AvatarProps, AvatarSize, BadgeProps, BadgeTone, BreadcrumbItem, BreadcrumbsProps, ButtonGroupProps, ButtonProps, ButtonSize, ButtonStatus, ButtonVariant, CalendarEvent, CalendarEventTone, CalendarProps, CardPadding, CardProps, CardVariant, ChartContainerProps, ChartLegendItem, CheckboxProps, CircularProgressProps, CodeBlockProps, CollapsibleProps, ColorPickerProps, ComboboxProps, CommandPaletteItem, CommandPaletteProps, ContextMenuProps, DataGridColumn, DataGridProps, DataGridSort, DataTableColumn, DataTableProps, DataTableSort, DatePickerProps, DialogProps, DiffResult, DrawerProps, DropdownMenuItem, DropdownMenuProps, EmptyStateProps, ErrorStateProps, ExpandingActionProps, FieldProps, FileExplorerNode, FileExplorerProps, FileUploadProps, FilterBarProps, GestureAxis, HoverCardProps, IconButtonProps, IconButtonSize, IconButtonVariant, InlineAlertProps, InlineAlertTone, InputGroupProps, InputOTPProps, InputOTPSize, InputOTPValidationType, InspectorPanelProps, InspectorProperty, InspectorSection, InteractiveCardProps, KeyboardShortcutProps, LinkProps, LinkTone, LoadingOverlayProps, MorphToken, MorphingSurfaceProps, MultiSelectItem, MultiSelectProps, NavigationMenuLinkItem, NavigationMenuProps, NavigationMenuSection, NotificationItem, NotificationPanelProps, NumberFieldProps, NumberTransitionProps, PageHeaderProps, PaginationProps, PasswordFieldProps, PointerSelectionItem, PopoverProps, ProgressProps, QueryEditorProps, RadioGroupItem, RadioGroupProps, ResizablePanelsProps, ResourceMeterProps, ResourceMeterTone, ScrollAreaProps, SearchFieldProps, SegmentedControlItem, SegmentedControlProps, SelectItem, SelectProps, SeparatorProps, SheetProps, SidebarItem, SidebarProps, SidebarSection, SkeletonProps, SkeletonVariant, SliderProps, SortDirection$1 as SortDirection, SpinnerProps, SpinnerSize, SplitButtonProps, StatProps, StatTrend, StatTrendDirection, StatusBadgeProps, StatusBadgeStatus, StepperOrientation, StepperProps, StepperStep, SwipeNavigationItem, SwitchProps, TabsItem, TabsProps, TagsInputProps, TagsInputSize, TextFieldProps, TextFieldSize, TextMorphMode, TextMorphProps, TextTransitionDirection, TextTransitionMode, TextTransitionProps, TextareaProps, TimePickerProps, TimeValue, TimelineItem, TimelineItemTone, TimelineProps, ToastProviderProps, ToggleButtonProps, ToggleButtonSize, ToggleGroupItem, ToggleGroupOrientation, ToggleGroupProps, ToggleGroupSize, ToolbarGroupProps, ToolbarProps, TooltipProps, TransitionGroupDirection, TransitionGroupGap, TransitionGroupPreset, TransitionGroupProps, TreeNode, TreeViewProps, UseControllableStateOptions, UseGestureIntentOptions, UseGestureIntentResult, UsePointerSelectionOptions, UsePointerSelectionResult, UsePressFeedbackOptions, UsePressFeedbackResult, UseSwipeNavigationOptions, UseSwipeNavigationResult, VisuallyHiddenProps };
