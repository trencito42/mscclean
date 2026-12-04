/**
 * Motion tokens — the JS-side mirror of the duration/easing custom
 * properties in @b4/tokens' base.css. Kept as plain numbers/arrays (not CSS
 * var() reads) because Motion-for-React spring/tween configs need real
 * values at animation-start time, not strings resolved per-frame.
 *
 * If you change a duration or easing curve here, change the matching
 * `--b4-duration-*` / `--b4-ease-*` custom property in
 * packages/tokens/src/base.css too — see MOTION_SPEC.md "Keeping CSS and JS
 * motion tokens in sync".
 */
declare const durations: {
    readonly instant: 0.08;
    readonly fast: 0.14;
    readonly base: 0.22;
    readonly slow: 0.36;
    readonly slower: 0.52;
};
type DurationToken = keyof typeof durations;
/** CSS cubic-bezier easing curves, for non-spring (tween) transitions. */
declare const easings: {
    standard: readonly [0.4, 0, 0.2, 1];
    enter: readonly [0.16, 1, 0.3, 1];
    exit: readonly [0.4, 0, 1, 1];
    emphasized: readonly [0.2, 0, 0, 1];
};
type EasingToken = keyof typeof easings;
/**
 * Spring presets for Motion's `type: "spring"` transitions, tuned by feel
 * for the sculptural-but-precise B4 motion language — nothing bouncy,
 * nothing slow. `snap` is the default for in-place state changes (hover,
 * pressed, selection). `travel` is for things that move across the layout
 * (the segmented-control indicator, drag handles). `settle` is for
 * entry/exit of whole surfaces (dialogs, drawers, popovers).
 */
declare const springs: {
    snap: {
        readonly type: "spring";
        readonly stiffness: 500;
        readonly damping: 40;
        readonly mass: 1;
    };
    travel: {
        readonly type: "spring";
        readonly stiffness: 420;
        readonly damping: 38;
        readonly mass: 1;
    };
    settle: {
        readonly type: "spring";
        readonly stiffness: 300;
        readonly damping: 32;
        readonly mass: 1;
    };
    gentle: {
        readonly type: "spring";
        readonly stiffness: 220;
        readonly damping: 26;
        readonly mass: 1;
    };
};
type SpringToken = keyof typeof springs;
/** Standard tween transition built from a duration + easing token pair. */
declare function tween(duration: DurationToken, easing: EasingToken): {
    type: "tween";
    duration: 0.08 | 0.14 | 0.22 | 0.36 | 0.52;
    ease: readonly [0.4, 0, 0.2, 1] | readonly [0.16, 1, 0.3, 1] | readonly [0.4, 0, 1, 1] | readonly [0.2, 0, 0, 1];
};

/**
 * Reads both the OS `prefers-reduced-motion` setting and B4's explicit
 * `data-b4-motion` override on the nearest themed root, matching the CSS
 * contract in @b4/tokens' base.css: `data-b4-motion="full"` forces motion on
 * even under OS reduced-motion, and `data-b4-motion="reduced"` forces it off
 * regardless of OS setting. This is the single source of truth every B4
 * motion primitive (TextTransition, AnimatedIndicator, etc.) must call
 * before choosing a spring/tween vs. an instant state change.
 */
declare function useReducedMotion(): boolean;

type AsyncStatus = "idle" | "pending" | "success" | "error";
interface UseAsyncStatusOptions {
    /** Auto-return to "idle" this many ms after success. 0/undefined = stay on "success". */
    successDuration?: number;
    /** Auto-return to "idle" this many ms after error. 0/undefined = stay on "error". */
    errorDuration?: number;
}
interface UseAsyncStatusResult {
    status: AsyncStatus;
    /** Runs `action`, driving status pending → success/error (→ idle, if a duration is set). */
    run: (action: () => Promise<unknown>) => Promise<void>;
    reset: () => void;
}
/**
 * The "async state transition" utility named in the mission brief: models
 * the label→spinner→success(/error/retry) lifecycle so a component (a
 * Button's `loading` prop, a form's submit state, a Toast) doesn't have to
 * hand-roll it with ad-hoc booleans.
 *
 * **Race safety**: if `run` is called again (e.g. the user re-submits)
 * before a previous call's auto-idle timeout has fired, a generation
 * counter invalidates that stale timeout — it is guaranteed to never stomp
 * a newer, in-flight call's status back to "idle".
 */
declare function useAsyncStatus(options?: UseAsyncStatusOptions): UseAsyncStatusResult;

export { durations, easings, springs, tween, useAsyncStatus, useReducedMotion };
export type { AsyncStatus, DurationToken, EasingToken, SpringToken, UseAsyncStatusOptions, UseAsyncStatusResult };
