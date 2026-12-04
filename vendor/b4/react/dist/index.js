// src/components/Button/Button.tsx
import { forwardRef as forwardRef3 } from "react";
import { motion as motion2 } from "motion/react";
import { springs as springs3, useReducedMotion as useReducedMotion3, useAsyncStatus } from "@b4/motion";

// src/components/TextTransition/TextTransition.tsx
import { AnimatePresence, motion } from "motion/react";
import { forwardRef as forwardRef2 } from "react";
import { springs as springs2, tween, useReducedMotion as useReducedMotion2 } from "@b4/motion";

// src/components/TextMorph/TextMorph.tsx
import {
  forwardRef,
  useCallback,
  useRef,
  useState,
  useEffect,
  useLayoutEffect
} from "react";
import { animate } from "motion/react";
import {
  springs,
  durations,
  easings,
  useReducedMotion
} from "@b4/motion";

// src/components/TextMorph/engine.ts
var idCounter = 0;
function generateTokenId(prefix = "token") {
  return `${prefix}-${++idCounter}`;
}
function isNumericString(str) {
  const trimmed = str.trim();
  if (!trimmed) return false;
  return /\d/.test(trimmed) && /^[\s$€£¥₹₽₩+\-−~≈]*\d[\d\s,.'’_]*(\.\d+)?[\s%€$A-Za-z/]*$/.test(trimmed);
}
function segmentGraphemes(text, locale) {
  if (!text) return [];
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const segmenter = new Intl.Segmenter(locale, { granularity: "grapheme" });
      const results = [];
      for (const seg of segmenter.segment(text)) {
        results.push(seg.segment);
      }
      return results;
    } catch {
    }
  }
  const graphemeRegex = /\P{M}\p{M}*/gu;
  const matches = text.match(graphemeRegex);
  return matches && matches.length > 0 ? matches : Array.from(text);
}
function segmentWords(text, locale) {
  if (!text) return [];
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const segmenter = new Intl.Segmenter(locale, { granularity: "word" });
      const results2 = [];
      for (const seg of segmenter.segment(text)) {
        let type = "word";
        if (seg.isWordLike) {
          type = "word";
        } else if (/^\s+$/.test(seg.segment)) {
          type = "whitespace";
        } else {
          type = "punctuation";
        }
        results2.push({ text: seg.segment, type });
      }
      return results2;
    } catch {
    }
  }
  const regex = /([^\s\p{P}]+|\s+|[\p{P}])/gu;
  const results = [];
  let match;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    let type = "word";
    if (/^\s+$/.test(raw)) {
      type = "whitespace";
    } else if (/^[\p{P}]$/u.test(raw)) {
      type = "punctuation";
    }
    results.push({ text: raw, type });
  }
  return results;
}
function segmentNumeric(text) {
  if (!text) return [];
  const tokens = [];
  const numMatch = text.match(/^([^\d]*)([\d,.'’_\s]+?)(?:([.,])(\d+))?([^\d]*)$/);
  if (!numMatch) {
    return segmentWords(text).map((item, idx) => ({
      text: item.text,
      type: item.type,
      index: idx,
      id: generateTokenId("num")
    }));
  }
  const prefix = numMatch[1] ?? "";
  const integerPart = numMatch[2] ?? "";
  const decimalSep = numMatch[3];
  const fractionPart = numMatch[4];
  const suffix = numMatch[5] ?? "";
  let currentIndex = 0;
  if (prefix) {
    tokens.push({
      text: prefix,
      type: "symbol",
      index: currentIndex,
      id: generateTokenId("pre")
    });
    currentIndex += prefix.length;
  }
  const intChars = Array.from(integerPart);
  const intDigitsOnly = intChars.filter((c) => /\d/.test(c));
  let digitRank = intDigitsOnly.length - 1;
  for (const char of intChars) {
    if (/\d/.test(char)) {
      tokens.push({
        text: char,
        type: "digit",
        index: currentIndex,
        numericPlace: digitRank--,
        id: generateTokenId("digit")
      });
    } else {
      tokens.push({
        text: char,
        type: /^\s+$/.test(char) ? "whitespace" : "punctuation",
        index: currentIndex,
        id: generateTokenId("sep")
      });
    }
    currentIndex += char.length;
  }
  if (decimalSep) {
    tokens.push({
      text: decimalSep,
      type: "punctuation",
      index: currentIndex,
      id: generateTokenId("dec")
    });
    currentIndex += decimalSep.length;
  }
  if (fractionPart) {
    const fracChars = Array.from(fractionPart);
    let fracRank = -1;
    for (const char of fracChars) {
      if (/\d/.test(char)) {
        tokens.push({
          text: char,
          type: "digit",
          index: currentIndex,
          numericPlace: fracRank--,
          id: generateTokenId("frac")
        });
      } else {
        tokens.push({
          text: char,
          type: "punctuation",
          index: currentIndex,
          id: generateTokenId("sep")
        });
      }
      currentIndex += char.length;
    }
  }
  if (suffix) {
    tokens.push({
      text: suffix,
      type: "symbol",
      index: currentIndex,
      id: generateTokenId("suf")
    });
  }
  return tokens;
}
function resolveEffectiveMode(value, mode) {
  if (mode !== "auto") return mode;
  if (isNumericString(value)) return "numbers";
  if (value.length <= 8 && !/\s/.test(value)) return "characters";
  return "words";
}
function tokenizeText(value, mode = "auto", locale) {
  const str = String(value ?? "");
  if (!str) return [];
  const effectiveMode = resolveEffectiveMode(str, mode);
  if (effectiveMode === "numbers") {
    return segmentNumeric(str);
  }
  if (effectiveMode === "characters") {
    const graphemes = segmentGraphemes(str, locale);
    let currentIndex2 = 0;
    return graphemes.map((g) => {
      let type = "grapheme";
      if (/^\s+$/.test(g)) type = "whitespace";
      else if (/^[\p{P}]$/u.test(g)) type = "punctuation";
      else if (/^\d$/.test(g)) type = "digit";
      const tok = {
        text: g,
        type,
        index: currentIndex2,
        id: generateTokenId("char")
      };
      currentIndex2 += g.length;
      return tok;
    });
  }
  const words = segmentWords(str, locale);
  let currentIndex = 0;
  return words.map((w) => {
    const tok = {
      text: w.text,
      type: w.type,
      index: currentIndex,
      id: generateTokenId("word")
    };
    currentIndex += w.text.length;
    return tok;
  });
}
function diffTokens(oldTokens, newTokens) {
  const matches = /* @__PURE__ */ new Map();
  const matchedOldIndices = /* @__PURE__ */ new Set();
  const matchedNewIndices = /* @__PURE__ */ new Set();
  const oldTotal = Math.max(oldTokens.length, 1);
  const newTotal = Math.max(newTokens.length, 1);
  const candidates = [];
  for (let n = 0; n < newTokens.length; n++) {
    const nTok = newTokens[n];
    if (!nTok) continue;
    const nRel = n / newTotal;
    for (let o = 0; o < oldTokens.length; o++) {
      const oTok = oldTokens[o];
      if (!oTok) continue;
      const oRel = o / oldTotal;
      const distPenalty = Math.abs(nRel - oRel) * 30;
      if (nTok.text === oTok.text) {
        let score = 100 - distPenalty;
        if (nTok.type === oTok.type) score += 20;
        if (nTok.numericPlace !== void 0 && nTok.numericPlace === oTok.numericPlace) {
          score += 50;
        }
        candidates.push({ oldIndex: o, newIndex: n, score });
      } else if (nTok.type === "digit" && oTok.type === "digit" && nTok.numericPlace !== void 0 && nTok.numericPlace === oTok.numericPlace) {
        const score = 60 - distPenalty;
        candidates.push({ oldIndex: o, newIndex: n, score });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  for (const cand of candidates) {
    if (matchedOldIndices.has(cand.oldIndex) || matchedNewIndices.has(cand.newIndex)) {
      continue;
    }
    const oldTok = oldTokens[cand.oldIndex];
    const newTok = newTokens[cand.newIndex];
    if (!oldTok || !newTok) continue;
    matchedOldIndices.add(cand.oldIndex);
    matchedNewIndices.add(cand.newIndex);
    newTok.id = oldTok.id;
    matches.set(newTok.id, {
      oldId: oldTok.id,
      oldToken: oldTok,
      newToken: newTok
    });
  }
  for (let n = 0; n < newTokens.length; n++) {
    if (!matchedNewIndices.has(n)) {
      const newTok = newTokens[n];
      if (newTok) {
        newTok.id = generateTokenId("enter");
      }
    }
  }
  const exitingTokens = [];
  for (let o = 0; o < oldTokens.length; o++) {
    if (!matchedOldIndices.has(o)) {
      const oTok = oldTokens[o];
      if (oTok) {
        exitingTokens.push(oTok);
      }
    }
  }
  return {
    newTokens,
    matches,
    exitingTokens
  };
}

// src/components/TextMorph/TextMorph.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
var mix = (from, to, progress) => from + (to - from) * progress;
function measure(sizer, elements, readOpacity = false) {
  const origin = sizer.getBoundingClientRect();
  const positions = /* @__PURE__ */ new Map();
  for (const [id, element] of elements) {
    const rect = element.getBoundingClientRect();
    positions.set(id, {
      left: rect.left - origin.left,
      top: rect.top - origin.top,
      width: rect.width,
      height: rect.height,
      opacity: readOpacity ? Number(getComputedStyle(element).opacity) : 1
    });
  }
  return { width: origin.width, height: origin.height, positions };
}
var centerX = (position) => position.left + position.width / 2;
var sameLine = (a, b) => Math.abs(a.top - b.top) < Math.min(a.height, b.height) / 2;
var TextMorph = forwardRef(function TextMorph2({
  value,
  mode = "auto",
  spring = "travel",
  locale,
  as = "span",
  className,
  style,
  "aria-label": ariaLabel
}, forwardedRef) {
  const reducedMotion = useReducedMotion();
  const Component = as;
  const setRootRef = useCallback(
    (node) => {
      if (typeof forwardedRef === "function") return forwardedRef(node);
      if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef]
  );
  const sizerRef = useRef(null);
  const flowRef = useRef(null);
  const tokenEls = useRef(/* @__PURE__ */ new Map());
  const exitEls = useRef(/* @__PURE__ */ new Map());
  const playedFrame = useRef(null);
  const [frame, setFrame] = useState(() => ({
    value,
    mode,
    locale,
    tokens: tokenizeText(value, mode, locale)
  }));
  const [exits, setExits] = useState([]);
  useIsomorphicLayoutEffect(() => {
    if (Object.is(value, frame.value) && mode === frame.mode && locale === frame.locale)
      return;
    const previous = !reducedMotion && sizerRef.current ? measure(sizerRef.current, tokenEls.current, true) : void 0;
    const diff = diffTokens(frame.tokens, tokenizeText(value, mode, locale));
    const replacements = [...diff.matches.values()].filter(
      ({ oldToken, newToken }) => oldToken.text !== newToken.text
    );
    setExits(
      [...diff.exitingTokens, ...replacements.map(({ oldToken }) => oldToken)].flatMap(
        (token) => {
          const position = previous?.positions.get(token.id);
          return position && token.type !== "whitespace" ? [{ token, ...position }] : [];
        }
      )
    );
    setFrame({
      value,
      mode,
      locale,
      tokens: diff.newTokens,
      previous,
      replacedDigits: new Set(replacements.map(({ newToken }) => newToken.id))
    });
  }, [value, mode, locale, frame, reducedMotion]);
  useIsomorphicLayoutEffect(() => {
    const sizer = sizerRef.current;
    const flow = flowRef.current;
    if (reducedMotion) {
      setExits((items) => items.length ? [] : items);
      return;
    }
    if (!sizer || !flow || !frame.previous || playedFrame.current === frame) return;
    playedFrame.current = frame;
    const previous = frame.previous;
    const next = measure(sizer, tokenEls.current);
    const flowWidth = flow.getBoundingClientRect().width;
    const travel = [];
    const fades = [];
    const cleanups = [];
    let cancelled = false;
    function play(updates, transition, onComplete) {
      if (!updates.length) return;
      const draw = (progress) => {
        for (const update of updates) update.draw(progress);
      };
      const clear = () => {
        for (const update of updates) update.clear?.();
      };
      draw(0);
      const animation = animate(0, 1, { ...transition, onUpdate: draw });
      animation.then(() => {
        if (cancelled) return;
        clear();
        onComplete?.();
      });
      cleanups.push(() => {
        animation.stop();
        clear();
      });
    }
    if (Math.abs(previous.width - next.width) > 1 || Math.abs(previous.height - next.height) > 1) {
      flow.style.inlineSize = flowWidth + "px";
      travel.push({
        draw(progress) {
          sizer.style.width = Math.max(0, mix(previous.width, next.width, progress)) + "px";
          sizer.style.height = Math.max(0, mix(previous.height, next.height, progress)) + "px";
        },
        clear() {
          sizer.style.width = "";
          sizer.style.height = "";
          flow.style.inlineSize = "";
        }
      });
    }
    const moves = frame.tokens.flatMap((token) => {
      const from = previous.positions.get(token.id);
      const to = next.positions.get(token.id);
      return token.type === "word" && from && to ? [{ id: token.id, from, to }] : [];
    });
    for (const token of frame.tokens) {
      const element = tokenEls.current.get(token.id);
      const target = next.positions.get(token.id);
      if (!element || !target || token.type === "whitespace") continue;
      const from = previous.positions.get(token.id);
      const replaced = frame.replacedDigits?.has(token.id);
      if (!from || replaced) {
        const offset = replaced ? 0.45 : 0.15;
        fades.push({
          draw(progress) {
            element.style.opacity = String(progress);
            element.style.translate = "0 " + offset * (1 - progress) + "em";
          },
          clear() {
            element.style.opacity = "";
            element.style.translate = "";
          }
        });
      }
      if (!from) continue;
      const dx = from.left - target.left;
      const dy = from.top - target.top;
      const moved = Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5;
      if (!replaced && from.opacity < 1) {
        fades.push({
          draw(progress) {
            element.style.opacity = String(mix(from.opacity, 1, progress));
          },
          clear() {
            element.style.opacity = "";
          }
        });
      }
      if (!moved) continue;
      const crosses = token.type === "word" && sameLine(from, target) && moves.some(
        (other) => other.id !== token.id && sameLine(from, other.from) && sameLine(target, other.to) && (centerX(from) - centerX(other.from)) * (centerX(target) - centerX(other.to)) < 0
      );
      const arc = crosses ? target.height * 0.65 * Math.sign(dx) : 0;
      travel.push({
        draw(progress) {
          const lift = arc * Math.sin(Math.PI * Math.max(0, Math.min(1, progress)));
          const x = dx * (1 - progress);
          const y = dy * (1 - progress) + lift;
          element.style.transform = "translate3d(" + x + "px, " + y + "px, 0)";
        },
        clear() {
          element.style.transform = "";
        }
      });
    }
    const outgoing = Array.from(exitEls.current.entries());
    for (const [id, element] of outgoing) {
      const opacity = Number(element.style.opacity);
      const offset = frame.replacedDigits?.has(id) ? 0.45 : 0.15;
      fades.push({
        draw(progress) {
          element.style.opacity = String(opacity * (1 - progress));
          element.style.transform = "translateY(" + -offset * progress + "em)";
        }
      });
    }
    play(travel, springs[spring]);
    const fadeDuration = frame.replacedDigits?.size ? durations.base : durations.fast;
    play(fades, { duration: fadeDuration, ease: easings.standard }, () => {
      if (outgoing.length) setExits([]);
    });
    return () => {
      cancelled = true;
      for (const cleanup of cleanups) cleanup();
    };
  }, [frame, reducedMotion, spring]);
  const displayString = String(value ?? "");
  return /* @__PURE__ */ jsxs(
    Component,
    {
      ref: setRootRef,
      className: ["b4-text-morph", className ?? ""].filter(Boolean).join(" "),
      style,
      "aria-label": ariaLabel ?? displayString,
      children: [
        /* @__PURE__ */ jsx("span", { className: "b4-text-morph__sr-only", children: displayString }),
        /* @__PURE__ */ jsxs("span", { className: "b4-text-morph__sizer", ref: sizerRef, "aria-hidden": "true", children: [
          /* @__PURE__ */ jsx("span", { className: "b4-text-morph__flow", ref: flowRef, children: frame.tokens.map((token) => /* @__PURE__ */ jsx(
            "span",
            {
              ref: (node) => {
                if (node) tokenEls.current.set(token.id, node);
                else tokenEls.current.delete(token.id);
              },
              className: token.type === "whitespace" ? "b4-text-morph__token b4-text-morph__token--space" : "b4-text-morph__token",
              "aria-hidden": "true",
              children: token.text
            },
            token.id
          )) }),
          exits.length > 0 && /* @__PURE__ */ jsx("span", { className: "b4-text-morph__exiting-overlay", "aria-hidden": "true", children: exits.map(({ token, left, top, width, height, opacity }) => /* @__PURE__ */ jsx(
            "span",
            {
              ref: (node) => {
                if (node) exitEls.current.set(token.id, node);
                else exitEls.current.delete(token.id);
              },
              className: "b4-text-morph__exiting-token",
              style: { left, top, width, height, opacity },
              "aria-hidden": "true",
              children: token.text
            },
            token.id
          )) })
        ] })
      ]
    }
  );
});

// src/components/TextTransition/TextTransition.tsx
import { jsx as jsx2 } from "react/jsx-runtime";
var DISTANCE_PX = 10;
function getVariants(mode, direction) {
  if (mode === "crossfade") {
    return {
      initial: { opacity: 0, scale: 0.97, filter: "blur(4px)" },
      animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
      exit: { opacity: 0, scale: 0.97, filter: "blur(4px)" }
    };
  }
  const sign = direction === "forward" ? 1 : -1;
  const axis = mode === "vertical" ? "y" : "x";
  return {
    initial: { opacity: 0, [axis]: DISTANCE_PX * sign },
    animate: { opacity: 1, [axis]: 0 },
    exit: { opacity: 0, [axis]: -DISTANCE_PX * sign }
  };
}
var TextTransition = forwardRef2(function TextTransition2({
  value,
  mode = "crossfade",
  direction = "forward",
  className,
  children
}, ref) {
  if (mode === "morph") {
    return /* @__PURE__ */ jsx2(
      TextMorph,
      {
        ref,
        value,
        className: ["b4-text-transition", className ?? ""].filter(Boolean).join(" ")
      }
    );
  }
  const reducedMotion = useReducedMotion2();
  const variants = getVariants(mode, direction);
  const transition = reducedMotion ? { duration: 0 } : mode === "crossfade" ? tween("base", "standard") : springs2.snap;
  return /* @__PURE__ */ jsx2(
    motion.span,
    {
      ref,
      layout: true,
      transition: reducedMotion ? { duration: 0 } : tween("base", "standard"),
      className: ["b4-text-transition", className ?? ""].filter(Boolean).join(" "),
      children: /* @__PURE__ */ jsx2(AnimatePresence, { mode: "popLayout", initial: false, children: /* @__PURE__ */ jsx2(
        motion.span,
        {
          initial: reducedMotion ? false : variants.initial,
          animate: variants.animate,
          exit: reducedMotion ? void 0 : variants.exit,
          transition,
          className: "b4-text-transition__item",
          children: children ?? value
        },
        value
      ) })
    }
  );
});

// src/components/Button/Button.tsx
import { jsx as jsx3, jsxs as jsxs2 } from "react/jsx-runtime";
var SuccessCheckIcon = /* @__PURE__ */ jsx3(
  "svg",
  {
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    children: /* @__PURE__ */ jsx3("polyline", { points: "3.5 8.5 6.5 11.5 12.5 5" })
  }
);
var ErrorAlertIcon = /* @__PURE__ */ jsxs2(
  "svg",
  {
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    children: [
      /* @__PURE__ */ jsx3("circle", { cx: "8", cy: "8", r: "6" }),
      /* @__PURE__ */ jsx3("line", { x1: "8", y1: "5", x2: "8", y2: "8" }),
      /* @__PURE__ */ jsx3("circle", { cx: "8", cy: "11", r: "0.5", fill: "currentColor" })
    ]
  }
);
var Button = forwardRef3(
  function Button2({
    variant = "primary",
    size = "md",
    loading = false,
    status: controlledStatus,
    statusLabels,
    statusIcons,
    onAction,
    successDuration = 2e3,
    errorDuration = 3e3,
    disabled = false,
    iconStart,
    iconEnd,
    children,
    className,
    type = "button",
    onClick,
    ...rest
  }, ref) {
    const reducedMotion = useReducedMotion3();
    const asyncRunner = useAsyncStatus({
      successDuration,
      errorDuration
    });
    const currentStatus = controlledStatus ?? (loading ? "pending" : onAction ? asyncRunner.status : "idle");
    const isPending = currentStatus === "pending";
    const isSuccess = currentStatus === "success";
    const isError = currentStatus === "error";
    const isDisabled = disabled || isPending;
    async function handleClick(event) {
      onClick?.(event);
      if (onAction && !event.defaultPrevented && !disabled && !isPending) {
        try {
          await asyncRunner.run(onAction);
        } catch {
        }
      }
    }
    const activeLabel = statusLabels?.[currentStatus] ?? children;
    const classNames = [
      "b4-button",
      `b4-button--${variant}`,
      `b4-button--${size}`,
      isPending ? "b4-button--loading b4-button--status-pending" : "",
      isSuccess ? "b4-button--status-success" : "",
      isError ? "b4-button--status-error" : "",
      className ?? ""
    ].filter(Boolean).join(" ");
    let leadingIcon = null;
    if (isPending) {
      leadingIcon = statusIcons?.pending ?? /* @__PURE__ */ jsx3("span", { className: "b4-button__spinner", "aria-hidden": "true" });
    } else if (isSuccess) {
      leadingIcon = /* @__PURE__ */ jsx3("span", { className: "b4-button__icon b4-button__icon--success", "aria-hidden": "true", children: statusIcons?.success ?? SuccessCheckIcon });
    } else if (isError) {
      leadingIcon = /* @__PURE__ */ jsx3("span", { className: "b4-button__icon b4-button__icon--error", "aria-hidden": "true", children: statusIcons?.error ?? ErrorAlertIcon });
    } else if (iconStart) {
      leadingIcon = /* @__PURE__ */ jsx3("span", { className: "b4-button__icon b4-button__icon--start", "aria-hidden": "true", children: iconStart });
    }
    const showIconEnd = !isPending && !isSuccess && !isError && iconEnd;
    return /* @__PURE__ */ jsxs2(
      motion2.button,
      {
        ref,
        type,
        className: classNames,
        disabled: isDisabled,
        "aria-disabled": isDisabled || void 0,
        "aria-busy": isPending || void 0,
        onClick: handleClick,
        whileTap: reducedMotion || isDisabled ? void 0 : { scale: 0.97 },
        transition: springs3.snap,
        ...rest,
        children: [
          leadingIcon,
          statusLabels && (typeof activeLabel === "string" || typeof activeLabel === "number") ? /* @__PURE__ */ jsx3("span", { className: "b4-button__label", children: /* @__PURE__ */ jsx3(TextTransition, { value: activeLabel, mode: "crossfade" }) }) : activeLabel && /* @__PURE__ */ jsx3("span", { className: "b4-button__label", children: activeLabel }),
          showIconEnd && /* @__PURE__ */ jsx3("span", { className: "b4-button__icon b4-button__icon--end", "aria-hidden": "true", children: iconEnd })
        ]
      }
    );
  }
);

// src/components/SegmentedControl/SegmentedControl.tsx
import { useId } from "react";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";

// src/components/AnimatedIndicator/AnimatedIndicator.tsx
import { motion as motion3 } from "motion/react";
import { springs as springs4, useReducedMotion as useReducedMotion4 } from "@b4/motion";
import { jsx as jsx4 } from "react/jsx-runtime";
function AnimatedIndicator({
  as = "div",
  layoutId,
  spring = "travel",
  className,
  ...rest
}) {
  const reducedMotion = useReducedMotion4();
  const Indicator = as === "span" ? motion3.span : motion3.div;
  return /* @__PURE__ */ jsx4(
    Indicator,
    {
      layoutId,
      className,
      transition: reducedMotion ? { duration: 0 } : springs4[spring],
      ...rest
    }
  );
}

// src/hooks/useControllableState.ts
import { useState as useState2, useCallback as useCallback2, useRef as useRef2 } from "react";
function useControllableState({
  value: controlledValue,
  defaultValue,
  onChange
}) {
  const isControlled = controlledValue !== void 0;
  const [internalValue, setInternalValue] = useState2(() => {
    if (defaultValue !== void 0) {
      return typeof defaultValue === "function" ? defaultValue() : defaultValue;
    }
    return controlledValue;
  });
  const onChangeRef = useRef2(onChange);
  onChangeRef.current = onChange;
  const value = isControlled ? controlledValue : internalValue;
  const setValue = useCallback2(
    (next) => {
      const resolved = typeof next === "function" ? next(value) : next;
      if (Object.is(resolved, value)) return;
      if (!isControlled) {
        setInternalValue(resolved);
      }
      onChangeRef.current?.(resolved);
    },
    [isControlled, value]
  );
  return [value, setValue];
}

// src/hooks/usePointerSelection.ts
import { useState as useState4, useRef as useRef4, useCallback as useCallback4, useEffect as useEffect2 } from "react";

// src/hooks/useGestureIntent.ts
import { useRef as useRef3, useCallback as useCallback3, useState as useState3 } from "react";
function useGestureIntent({
  threshold = 8,
  targetAxis = "horizontal",
  onGestureStart,
  onGestureMove,
  onGestureEnd,
  onGestureCancel
} = {}) {
  const [isTracking, setIsTracking] = useState3(false);
  const [isIntentConfirmed, setIsIntentConfirmed] = useState3(false);
  const [axis, setAxis] = useState3(null);
  const [deltas, setDeltas] = useState3({ deltaX: 0, deltaY: 0 });
  const startRef = useRef3(null);
  const axisRef = useRef3(null);
  const confirmedRef = useRef3(false);
  const cancelledRef = useRef3(false);
  const reset = useCallback3(() => {
    startRef.current = null;
    axisRef.current = null;
    confirmedRef.current = false;
    cancelledRef.current = false;
    setIsTracking(false);
    setIsIntentConfirmed(false);
    setAxis(null);
    setDeltas({ deltaX: 0, deltaY: 0 });
  }, []);
  const handlePointerDown = useCallback3(
    (e) => {
      if (e.button !== 0) return;
      startRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      axisRef.current = null;
      confirmedRef.current = false;
      cancelledRef.current = false;
      setIsTracking(true);
      setIsIntentConfirmed(false);
      setAxis(null);
      setDeltas({ deltaX: 0, deltaY: 0 });
      onGestureStart?.(e.nativeEvent);
    },
    [onGestureStart]
  );
  const handlePointerMove = useCallback3(
    (e) => {
      if (!startRef.current || e.pointerId !== startRef.current.id || cancelledRef.current) {
        return;
      }
      const dx = e.clientX - startRef.current.x;
      const dy = e.clientY - startRef.current.y;
      setDeltas({ deltaX: dx, deltaY: dy });
      if (!confirmedRef.current) {
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);
        if (absX >= threshold || absY >= threshold) {
          if (targetAxis === "horizontal") {
            if (absX > absY) {
              axisRef.current = "horizontal";
              confirmedRef.current = true;
              setIsIntentConfirmed(true);
              setAxis("horizontal");
            } else {
              cancelledRef.current = true;
              confirmedRef.current = false;
              setIsTracking(false);
              setIsIntentConfirmed(false);
              setAxis("vertical");
              onGestureCancel?.(e.nativeEvent);
              return;
            }
          } else {
            if (absY > absX) {
              axisRef.current = "vertical";
              confirmedRef.current = true;
              setIsIntentConfirmed(true);
              setAxis("vertical");
            } else {
              cancelledRef.current = true;
              confirmedRef.current = false;
              setIsTracking(false);
              setIsIntentConfirmed(false);
              setAxis("horizontal");
              onGestureCancel?.(e.nativeEvent);
              return;
            }
          }
        }
      }
      if (confirmedRef.current) {
        onGestureMove?.(dx, dy, e.nativeEvent);
      }
    },
    [threshold, targetAxis, onGestureMove, onGestureCancel]
  );
  const handlePointerUp = useCallback3(
    (e) => {
      if (!startRef.current || e.pointerId !== startRef.current.id) return;
      if (confirmedRef.current && !cancelledRef.current) {
        const dx = e.clientX - startRef.current.x;
        const dy = e.clientY - startRef.current.y;
        onGestureEnd?.(dx, dy, e.nativeEvent);
      }
      reset();
    },
    [onGestureEnd, reset]
  );
  const handlePointerCancel = useCallback3(
    (e) => {
      if (!startRef.current || e.pointerId !== startRef.current.id) return;
      if (!cancelledRef.current) {
        onGestureCancel?.(e.nativeEvent);
      }
      reset();
    },
    [onGestureCancel, reset]
  );
  return {
    isTracking,
    isIntentConfirmed,
    axis,
    deltaX: deltas.deltaX,
    deltaY: deltas.deltaY,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    reset
  };
}

// src/hooks/usePointerSelection.ts
function usePointerSelection({
  items,
  value,
  onCommit,
  disabled = false,
  enabled = true,
  orientation = "horizontal"
}) {
  const [previewValue, setPreviewValue] = useState4(null);
  const containerRef = useRef4(null);
  const isScrubbingRef = useRef4(false);
  const [isScrubbingState, setIsScrubbingState] = useState4(false);
  const valueRef = useRef4(value);
  valueRef.current = value;
  const lastValidHitRef = useRef4(value);
  const didScrubRef = useRef4(false);
  const suppressClickUntilRef = useRef4(0);
  useEffect2(() => {
    if (!isScrubbingRef.current) {
      lastValidHitRef.current = value;
      setPreviewValue(null);
    }
  }, [value]);
  const findItemFromPoint = useCallback4(
    (clientX, clientY) => {
      if (!containerRef.current) return null;
      const itemElements = Array.from(
        containerRef.current.querySelectorAll("[data-b4-segment-value]")
      );
      for (const el of itemElements) {
        const rect = el.getBoundingClientRect();
        if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
          const itemVal = el.getAttribute("data-b4-segment-value");
          const match = items.find((i) => i.value === itemVal);
          if (match && !match.disabled) {
            return itemVal;
          }
          return null;
        }
      }
      if (orientation === "horizontal") {
        for (const el of itemElements) {
          const rect = el.getBoundingClientRect();
          if (clientX >= rect.left && clientX <= rect.right) {
            const itemVal = el.getAttribute("data-b4-segment-value");
            const match = items.find((i) => i.value === itemVal);
            if (match && !match.disabled) {
              return itemVal;
            }
          }
        }
      }
      return null;
    },
    [items, orientation]
  );
  const gesture = useGestureIntent({
    threshold: 6,
    targetAxis: orientation,
    onGestureStart: (e) => {
      if (disabled || !enabled) return;
      didScrubRef.current = false;
      const hit = findItemFromPoint(e.clientX, e.clientY);
      if (hit) {
        lastValidHitRef.current = hit;
      }
    },
    onGestureMove: (_dx, _dy, e) => {
      if (disabled || !enabled) return;
      const container = containerRef.current;
      if (container && !container.hasPointerCapture?.(e.pointerId)) {
        try {
          container.setPointerCapture(e.pointerId);
        } catch {
        }
      }
      didScrubRef.current = true;
      if (!isScrubbingRef.current) {
        isScrubbingRef.current = true;
        setIsScrubbingState(true);
      }
      const hit = findItemFromPoint(e.clientX, e.clientY);
      if (hit) {
        lastValidHitRef.current = hit;
        setPreviewValue(hit);
      }
    },
    onGestureEnd: (_dx, _dy, e) => {
      if (disabled || !enabled) return;
      const wasScrubbing = didScrubRef.current;
      if (wasScrubbing) {
        suppressClickUntilRef.current = Date.now() + 250;
      }
      const releaseHit = findItemFromPoint(e.clientX, e.clientY);
      const target = releaseHit ?? lastValidHitRef.current;
      isScrubbingRef.current = false;
      setIsScrubbingState(false);
      setPreviewValue(null);
      didScrubRef.current = false;
      if (wasScrubbing && target && target !== valueRef.current) {
        onCommit(target);
      }
    },
    onGestureCancel: () => {
      isScrubbingRef.current = false;
      setIsScrubbingState(false);
      setPreviewValue(null);
      didScrubRef.current = false;
    }
  });
  const onPointerDown = useCallback4(
    (e) => {
      if (disabled || !enabled) return;
      containerRef.current = e.currentTarget;
      gesture.handlePointerDown(e);
    },
    [disabled, enabled, gesture]
  );
  const onPointerMove = useCallback4(
    (e) => {
      gesture.handlePointerMove(e);
    },
    [gesture]
  );
  const onPointerUp = useCallback4(
    (e) => {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
      }
      gesture.handlePointerUp(e);
    },
    [gesture]
  );
  const onPointerCancel = useCallback4(
    (e) => {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
      }
      gesture.handlePointerCancel(e);
    },
    [gesture]
  );
  const onClickCapture = useCallback4((e) => {
    if (Date.now() < suppressClickUntilRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);
  const onKeyDown = useCallback4(
    (e) => {
      if (e.key === "Escape" && isScrubbingRef.current) {
        isScrubbingRef.current = false;
        setIsScrubbingState(false);
        setPreviewValue(null);
        didScrubRef.current = false;
        gesture.reset();
      }
    },
    [gesture]
  );
  const displayValue = previewValue ?? value;
  return {
    displayValue,
    isScrubbing: isScrubbingState,
    containerProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onClickCapture,
      onKeyDown,
      style: {
        touchAction: orientation === "horizontal" ? "pan-y" : "pan-x",
        userSelect: isScrubbingState ? "none" : void 0,
        WebkitUserSelect: isScrubbingState ? "none" : void 0
      }
    }
  };
}

// src/components/SegmentedControl/SegmentedControl.tsx
import { jsx as jsx5, jsxs as jsxs3 } from "react/jsx-runtime";
function SegmentedControl({
  items,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  size = "md",
  scrub = true,
  className,
  ...rest
}) {
  const indicatorId = useId();
  const [committedValue, setCommittedValue] = useControllableState({
    value,
    defaultValue: defaultValue ?? items[0]?.value,
    onChange: onValueChange
  });
  const { displayValue, isScrubbing, containerProps } = usePointerSelection({
    items,
    value: committedValue ?? items[0]?.value,
    onCommit: (next) => setCommittedValue(next),
    disabled,
    enabled: scrub,
    orientation: "horizontal"
  });
  function handleBaseUIValueChange(next) {
    if (isScrubbing) return;
    const first = next[0];
    if (first === void 0) return;
    setCommittedValue(first);
  }
  const { style: gestureStyle, ...gestureHandlers } = containerProps;
  return /* @__PURE__ */ jsx5(
    ToggleGroup,
    {
      value: displayValue !== void 0 ? [displayValue] : [],
      onValueChange: handleBaseUIValueChange,
      disabled,
      className: ["b4-segmented-control", `b4-segmented-control--${size}`, className ?? ""].filter(Boolean).join(" "),
      style: gestureStyle,
      ...gestureHandlers,
      ...rest,
      children: items.map((item) => {
        const isSelected = item.value === displayValue;
        return /* @__PURE__ */ jsxs3(
          Toggle,
          {
            value: item.value,
            disabled: item.disabled,
            "data-b4-segment-value": item.value,
            className: "b4-segmented-control__item",
            children: [
              isSelected && /* @__PURE__ */ jsx5(
                AnimatedIndicator,
                {
                  layoutId: `b4-segmented-indicator-${indicatorId}`,
                  layoutDependency: displayValue,
                  className: "b4-segmented-control__indicator"
                }
              ),
              /* @__PURE__ */ jsx5("span", { className: "b4-segmented-control__label", children: item.label })
            ]
          },
          item.value
        );
      })
    }
  );
}

// src/components/NumberTransition/NumberTransition.tsx
import { forwardRef as forwardRef4, useRef as useRef5 } from "react";
import { jsx as jsx6 } from "react/jsx-runtime";
var defaultFormatter = new Intl.NumberFormat(void 0);
var NumberTransition = forwardRef4(function NumberTransition2({
  value,
  format = (n) => defaultFormatter.format(n),
  mode = "vertical",
  className
}, ref) {
  if (mode === "digits" || mode === "morph") {
    return /* @__PURE__ */ jsx6(
      TextMorph,
      {
        ref,
        value: format(value),
        mode: "numbers",
        className: ["b4-number-transition", className ?? ""].filter(Boolean).join(" ")
      }
    );
  }
  const previousValue = useRef5(value);
  const direction = value >= previousValue.current ? "forward" : "backward";
  previousValue.current = value;
  return /* @__PURE__ */ jsx6(
    TextTransition,
    {
      ref,
      value: format(value),
      mode: "vertical",
      direction,
      className: ["b4-number-transition", className ?? ""].filter(Boolean).join(" ")
    }
  );
});

// src/components/IconButton/IconButton.tsx
import { forwardRef as forwardRef5 } from "react";
import { motion as motion4 } from "motion/react";
import { springs as springs5, useReducedMotion as useReducedMotion5 } from "@b4/motion";
import { jsx as jsx7 } from "react/jsx-runtime";
var IconButton = forwardRef5(
  function IconButton2({ variant = "primary", size = "md", loading = false, disabled = false, icon, className, type = "button", ...rest }, ref) {
    const reducedMotion = useReducedMotion5();
    const isDisabled = disabled || loading;
    const classNames = [
      "b4-icon-button",
      `b4-icon-button--${variant}`,
      `b4-icon-button--${size}`,
      loading ? "b4-icon-button--loading" : "",
      className ?? ""
    ].filter(Boolean).join(" ");
    return /* @__PURE__ */ jsx7(
      motion4.button,
      {
        ref,
        type,
        className: classNames,
        disabled: isDisabled,
        "aria-disabled": isDisabled || void 0,
        "aria-busy": loading || void 0,
        whileTap: reducedMotion || isDisabled ? void 0 : { scale: 0.94 },
        transition: springs5.snap,
        ...rest,
        children: loading ? /* @__PURE__ */ jsx7("span", { className: "b4-icon-button__spinner", "aria-hidden": "true" }) : /* @__PURE__ */ jsx7("span", { className: "b4-icon-button__icon", "aria-hidden": "true", children: icon })
      }
    );
  }
);

// src/components/ToggleButton/ToggleButton.tsx
import { forwardRef as forwardRef6 } from "react";
import { Toggle as Toggle2 } from "@base-ui/react/toggle";
import { jsx as jsx8 } from "react/jsx-runtime";
var ToggleButton = forwardRef6(function ToggleButton2({
  pressed,
  defaultPressed,
  onPressedChange,
  disabled = false,
  size = "md",
  children,
  className
}, ref) {
  return /* @__PURE__ */ jsx8(
    Toggle2,
    {
      ref,
      pressed,
      defaultPressed,
      onPressedChange,
      disabled,
      className: ["b4-toggle-button", `b4-toggle-button--${size}`, className ?? ""].filter(Boolean).join(" "),
      children
    }
  );
});

// src/components/ToggleGroup/ToggleGroup.tsx
import { forwardRef as forwardRef7 } from "react";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle as Toggle3 } from "@base-ui/react/toggle";
import { jsx as jsx9 } from "react/jsx-runtime";
function ToggleGroupInner({
  items,
  value,
  defaultValue,
  onValueChange,
  multiple = false,
  disabled = false,
  size = "md",
  orientation = "horizontal",
  loop = true,
  className,
  ...rest
}, ref) {
  return /* @__PURE__ */ jsx9(
    BaseToggleGroup,
    {
      ref,
      value,
      defaultValue,
      onValueChange: (next) => onValueChange?.(next),
      multiple,
      disabled,
      orientation,
      loopFocus: loop,
      className: [
        "b4-toggle-group",
        `b4-toggle-group--${size}`,
        `b4-toggle-group--${orientation}`,
        className ?? ""
      ].filter(Boolean).join(" "),
      ...rest,
      children: items.map((item) => /* @__PURE__ */ jsx9(
        Toggle3,
        {
          value: item.value,
          disabled: item.disabled,
          "aria-label": item.label,
          className: "b4-toggle-group__item",
          children: item.children
        },
        item.value
      ))
    }
  );
}
var ToggleGroup2 = forwardRef7(ToggleGroupInner);

// src/components/Badge/Badge.tsx
import { forwardRef as forwardRef8 } from "react";
import { jsx as jsx10 } from "react/jsx-runtime";
var Badge = forwardRef8(function Badge2({ tone = "neutral", children, className }, ref) {
  return /* @__PURE__ */ jsx10(
    "span",
    {
      ref,
      className: ["b4-badge", `b4-badge--${tone}`, className ?? ""].filter(Boolean).join(" "),
      children
    }
  );
});

// src/components/Checkbox/Checkbox.tsx
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { forwardRef as forwardRef9 } from "react";
import { motion as motion5 } from "motion/react";
import { springs as springs6, useReducedMotion as useReducedMotion6 } from "@b4/motion";

// src/internal/motionCompatibleProps.ts
function motionCompatibleProps(props) {
  const result = { ...props };
  delete result.onAnimationStart;
  delete result.onDrag;
  delete result.onDragStart;
  delete result.onDragEnd;
  return result;
}

// src/components/Checkbox/Checkbox.tsx
import { jsx as jsx11, jsxs as jsxs4 } from "react/jsx-runtime";
var Checkbox = forwardRef9(function Checkbox2({
  checked,
  defaultChecked,
  indeterminate = false,
  onCheckedChange,
  disabled = false,
  required = false,
  name,
  id,
  label,
  className,
  ...rest
}, ref) {
  const reducedMotion = useReducedMotion6();
  const transition = reducedMotion ? { duration: 0 } : springs6.snap;
  return /* @__PURE__ */ jsxs4(
    "label",
    {
      className: ["b4-checkbox", className ?? ""].filter(Boolean).join(" "),
      "data-disabled": disabled || void 0,
      children: [
        /* @__PURE__ */ jsx11(
          BaseCheckbox.Root,
          {
            ref,
            checked,
            defaultChecked,
            indeterminate,
            onCheckedChange,
            disabled,
            required,
            name,
            id,
            nativeButton: true,
            className: "b4-checkbox__box",
            render: (props, state) => /* @__PURE__ */ jsx11(
              motion5.button,
              {
                ...motionCompatibleProps(props),
                whileTap: state.disabled || reducedMotion ? void 0 : { scale: 0.9 },
                transition
              }
            ),
            ...rest,
            children: /* @__PURE__ */ jsx11(
              BaseCheckbox.Indicator,
              {
                keepMounted: true,
                className: "b4-checkbox__indicator",
                render: (props, state) => /* @__PURE__ */ jsx11(
                  motion5.span,
                  {
                    ...motionCompatibleProps(props),
                    "aria-hidden": "true",
                    initial: false,
                    animate: {
                      scale: state.checked || indeterminate ? 1 : 0.6,
                      opacity: state.checked || indeterminate ? 1 : 0
                    },
                    transition,
                    children: /* @__PURE__ */ jsx11("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx11(
                      motion5.path,
                      {
                        initial: false,
                        animate: {
                          // Matching commands keep mixed-to-checked morphs continuous.
                          d: indeterminate ? "M4 8 8 8 12 8" : "M3.5 8.5 6.5 11.5 12.5 4.5",
                          pathLength: state.checked || indeterminate ? 1 : 0
                        },
                        transition,
                        strokeLinecap: "round",
                        strokeLinejoin: "round"
                      }
                    ) })
                  }
                )
              }
            )
          }
        ),
        label && /* @__PURE__ */ jsx11("span", { className: "b4-checkbox__label", children: label })
      ]
    }
  );
});

// src/components/Switch/Switch.tsx
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { forwardRef as forwardRef10 } from "react";
import { motion as motion6 } from "motion/react";
import { springs as springs7, useReducedMotion as useReducedMotion7 } from "@b4/motion";
import { jsx as jsx12, jsxs as jsxs5 } from "react/jsx-runtime";
var Switch = forwardRef10(function Switch2({
  checked,
  defaultChecked,
  onCheckedChange,
  disabled = false,
  required = false,
  name,
  id,
  label,
  className,
  ...rest
}, ref) {
  const reducedMotion = useReducedMotion7();
  return /* @__PURE__ */ jsxs5(
    "label",
    {
      className: ["b4-switch", className ?? ""].filter(Boolean).join(" "),
      "data-disabled": disabled || void 0,
      children: [
        /* @__PURE__ */ jsx12(
          BaseSwitch.Root,
          {
            ref,
            checked,
            defaultChecked,
            onCheckedChange,
            disabled,
            required,
            name,
            id,
            className: "b4-switch__track",
            nativeButton: true,
            render: (props, state) => /* @__PURE__ */ jsx12(
              motion6.button,
              {
                ...motionCompatibleProps(props),
                whileTap: state.disabled || reducedMotion ? void 0 : { scale: 0.96 },
                transition: reducedMotion ? { duration: 0 } : springs7.snap
              }
            ),
            ...rest,
            children: /* @__PURE__ */ jsx12(
              BaseSwitch.Thumb,
              {
                className: "b4-switch__thumb",
                render: /* @__PURE__ */ jsx12(
                  motion6.span,
                  {
                    initial: false,
                    layout: reducedMotion ? false : "position",
                    transition: reducedMotion ? { duration: 0 } : springs7.travel
                  }
                )
              }
            )
          }
        ),
        label && /* @__PURE__ */ jsx12("span", { className: "b4-switch__label", children: label })
      ]
    }
  );
});

// src/components/RadioGroup/RadioGroup.tsx
import { useId as useId2 } from "react";
import { motion as motion7 } from "motion/react";
import { springs as springs8, useReducedMotion as useReducedMotion8 } from "@b4/motion";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Radio } from "@base-ui/react/radio";
import { jsx as jsx13, jsxs as jsxs6 } from "react/jsx-runtime";
function RadioGroup({
  items,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  className,
  ...rest
}) {
  const indicatorId = useId2();
  const reducedMotion = useReducedMotion8();
  const [selected, setSelected] = useControllableState({
    value,
    defaultValue,
    onChange: (val) => {
      if (val !== void 0) {
        onValueChange?.(val);
      }
    }
  });
  return /* @__PURE__ */ jsx13(
    BaseRadioGroup,
    {
      ...value !== void 0 ? { value } : defaultValue !== void 0 ? { defaultValue } : {},
      onValueChange: (next) => {
        setSelected(next);
      },
      disabled,
      className: ["b4-radio-group", className ?? ""].filter(Boolean).join(" "),
      ...rest,
      children: items.map((item) => /* @__PURE__ */ jsxs6(
        "label",
        {
          className: [
            "b4-radio-group__item",
            item.value === selected ? "b4-radio-group__item--selected" : ""
          ].filter(Boolean).join(" "),
          "data-disabled": item.disabled || disabled || void 0,
          children: [
            item.value === selected && /* @__PURE__ */ jsx13(
              AnimatedIndicator,
              {
                as: "span",
                layoutId: `b4-radio-selection-${indicatorId}`,
                layoutDependency: selected,
                className: "b4-radio-group__selection",
                "aria-hidden": "true"
              }
            ),
            /* @__PURE__ */ jsx13(
              Radio.Root,
              {
                value: item.value,
                disabled: item.disabled,
                className: "b4-radio-group__control",
                render: /* @__PURE__ */ jsx13(
                  motion7.span,
                  {
                    whileTap: disabled || item.disabled || reducedMotion ? void 0 : { scale: 0.9 },
                    transition: reducedMotion ? { duration: 0 } : springs8.snap
                  }
                ),
                children: /* @__PURE__ */ jsx13(
                  Radio.Indicator,
                  {
                    keepMounted: true,
                    className: "b4-radio-group__dot",
                    render: (props, state) => /* @__PURE__ */ jsx13(
                      motion7.span,
                      {
                        ...motionCompatibleProps(props),
                        initial: false,
                        animate: {
                          scale: state.checked ? 1 : 0,
                          opacity: state.checked ? 1 : 0
                        },
                        transition: reducedMotion ? { duration: 0 } : springs8.snap
                      }
                    )
                  }
                )
              }
            ),
            /* @__PURE__ */ jsxs6("span", { className: "b4-radio-group__content", children: [
              /* @__PURE__ */ jsx13("span", { className: "b4-radio-group__label", children: item.label }),
              item.description && /* @__PURE__ */ jsx13("span", { className: "b4-radio-group__description", children: item.description })
            ] })
          ]
        },
        item.value
      ))
    }
  );
}

// src/components/Field/Field.tsx
import { Field as BaseField } from "@base-ui/react/field";
import { jsx as jsx14, jsxs as jsxs7 } from "react/jsx-runtime";
function Field({
  label,
  hideLabel = false,
  hint,
  error,
  required = false,
  disabled = false,
  className,
  children
}) {
  const hasError = Boolean(error);
  return /* @__PURE__ */ jsxs7(
    BaseField.Root,
    {
      invalid: hasError,
      disabled,
      className: ["b4-text-field", className ?? ""].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsxs7(
          BaseField.Label,
          {
            className: ["b4-text-field__label", hideLabel ? "b4-text-field__label--hidden" : ""].filter(Boolean).join(" "),
            children: [
              label,
              required && /* @__PURE__ */ jsxs7("span", { className: "b4-text-field__required", "aria-hidden": "true", children: [
                " ",
                "*"
              ] })
            ]
          }
        ),
        children,
        hasError ? /* @__PURE__ */ jsx14(BaseField.Error, { match: true, className: "b4-text-field__message b4-text-field__message--error", children: error }) : hint && /* @__PURE__ */ jsx14(BaseField.Description, { className: "b4-text-field__message", children: hint })
      ]
    }
  );
}

// src/components/TextField/TextField.tsx
import { forwardRef as forwardRef12 } from "react";
import { Input } from "@base-ui/react/input";

// src/internal/FieldControl.tsx
import { forwardRef as forwardRef11, useState as useState5 } from "react";
import { motion as motion8 } from "motion/react";
import { springs as springs9, useReducedMotion as useReducedMotion9 } from "@b4/motion";
import { jsx as jsx15, jsxs as jsxs8 } from "react/jsx-runtime";
var FieldControl = forwardRef11(
  function FieldControl2({ disabled = false, children, className, onFocusCapture, onBlurCapture, ...props }, ref) {
    const [focused, setFocused] = useState5(false);
    const reducedMotion = useReducedMotion9();
    const active = focused && !disabled;
    return /* @__PURE__ */ jsxs8(
      motion8.div,
      {
        ...props,
        ref,
        className: ["b4-field-control", className ?? ""].filter(Boolean).join(" "),
        "data-focus-within": active || void 0,
        onFocusCapture: (event) => {
          setFocused(true);
          onFocusCapture?.(event);
        },
        onBlurCapture: (event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setFocused(false);
          onBlurCapture?.(event);
        },
        children: [
          /* @__PURE__ */ jsx15(
            motion8.span,
            {
              className: "b4-field-control__halo",
              "aria-hidden": "true",
              initial: false,
              animate: {
                opacity: active ? 1 : 0,
                scale: active || reducedMotion ? 1 : 0.985
              },
              transition: reducedMotion ? { duration: 0 } : springs9.snap
            }
          ),
          children
        ]
      }
    );
  }
);

// src/components/TextField/TextField.tsx
import { jsx as jsx16, jsxs as jsxs9 } from "react/jsx-runtime";
var TextField = forwardRef12(function TextField2({
  label,
  hideLabel,
  hint,
  error,
  size = "md",
  startIcon,
  endIcon,
  disabled = false,
  required = false,
  className,
  onValueChange,
  ...rest
}, ref) {
  const hasError = Boolean(error);
  return /* @__PURE__ */ jsx16(
    Field,
    {
      label,
      hideLabel,
      hint,
      error,
      required,
      disabled,
      className,
      children: /* @__PURE__ */ jsxs9(
        FieldControl,
        {
          disabled,
          className: [
            "b4-text-field__control",
            `b4-text-field__control--${size}`,
            hasError ? "b4-text-field__control--error" : ""
          ].filter(Boolean).join(" "),
          children: [
            startIcon && /* @__PURE__ */ jsx16("span", { className: "b4-text-field__icon", "aria-hidden": "true", children: startIcon }),
            /* @__PURE__ */ jsx16(
              Input,
              {
                ref,
                disabled,
                required,
                onValueChange,
                className: "b4-text-field__input",
                ...rest
              }
            ),
            endIcon && /* @__PURE__ */ jsx16("span", { className: "b4-text-field__icon", "aria-hidden": "true", children: endIcon })
          ]
        }
      )
    }
  );
});

// src/components/Textarea/Textarea.tsx
import { forwardRef as forwardRef13 } from "react";
import { Field as BaseField2 } from "@base-ui/react/field";
import { jsx as jsx17 } from "react/jsx-runtime";
var Textarea = forwardRef13(function Textarea2({
  label,
  hideLabel,
  hint,
  error,
  disabled = false,
  required = false,
  className,
  rows = 4,
  ...rest
}, ref) {
  const hasError = Boolean(error);
  return /* @__PURE__ */ jsx17(
    Field,
    {
      label,
      hideLabel,
      hint,
      error,
      required,
      disabled,
      className,
      children: /* @__PURE__ */ jsx17(
        FieldControl,
        {
          disabled,
          className: [
            "b4-text-field__control",
            "b4-text-field__control--textarea",
            hasError ? "b4-text-field__control--error" : ""
          ].filter(Boolean).join(" "),
          children: /* @__PURE__ */ jsx17(
            BaseField2.Control,
            {
              render: /* @__PURE__ */ jsx17("textarea", { ref, rows, className: "b4-text-field__input", ...rest }),
              disabled,
              required
            }
          )
        }
      )
    }
  );
});

// src/components/PasswordField/PasswordField.tsx
import { forwardRef as forwardRef14, useImperativeHandle, useLayoutEffect as useLayoutEffect2, useRef as useRef6, useState as useState6 } from "react";
import { Input as Input2 } from "@base-ui/react/input";
import { jsx as jsx18, jsxs as jsxs10 } from "react/jsx-runtime";
var EyeIcon = /* @__PURE__ */ jsxs10("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, children: [
  /* @__PURE__ */ jsx18(
    "path",
    {
      d: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }
  ),
  /* @__PURE__ */ jsx18("circle", { cx: "12", cy: "12", r: "3" })
] });
var EyeOffIcon = /* @__PURE__ */ jsx18("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx18(
  "path",
  {
    d: "M3 3l18 18M10.6 10.6a3 3 0 0 0 4.24 4.24M9.88 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a14.5 14.5 0 0 1-3.08 3.94M6.1 6.1A14.6 14.6 0 0 0 2 12s3.5 7 10 7c1.08 0 2.1-.16 3.03-.46",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }
) });
var PasswordField = forwardRef14(
  function PasswordField2({
    label,
    hideLabel,
    hint,
    error,
    required = false,
    disabled = false,
    name,
    id,
    placeholder,
    value,
    defaultValue,
    onValueChange,
    autoComplete,
    className
  }, ref) {
    const [visible, setVisible] = useState6(false);
    const inputRef = useRef6(null);
    const selection = useRef6(null);
    useImperativeHandle(ref, () => inputRef.current, []);
    useLayoutEffect2(() => {
      const input = inputRef.current;
      const range = selection.current;
      selection.current = null;
      if (input && range) input.setSelectionRange(range[0], range[1], range[2] ?? void 0);
    }, [visible]);
    const hasError = Boolean(error);
    return /* @__PURE__ */ jsx18(
      Field,
      {
        label,
        hideLabel,
        hint,
        error,
        required,
        disabled,
        className,
        children: /* @__PURE__ */ jsxs10(
          FieldControl,
          {
            disabled,
            className: [
              "b4-text-field__control",
              hasError ? "b4-text-field__control--error" : ""
            ].filter(Boolean).join(" "),
            children: [
              /* @__PURE__ */ jsx18(
                Input2,
                {
                  ref: inputRef,
                  type: visible ? "text" : "password",
                  disabled,
                  required,
                  name,
                  id,
                  placeholder,
                  value,
                  defaultValue,
                  onValueChange,
                  autoComplete,
                  className: "b4-text-field__input"
                }
              ),
              /* @__PURE__ */ jsx18(
                IconButton,
                {
                  type: "button",
                  variant: "ghost",
                  size: "sm",
                  disabled,
                  className: "b4-field-action",
                  onMouseDown: (event) => {
                    if (document.activeElement === inputRef.current) event.preventDefault();
                  },
                  onClick: () => {
                    const input = inputRef.current;
                    if (input?.selectionStart != null && input.selectionEnd != null) {
                      selection.current = [input.selectionStart, input.selectionEnd, input.selectionDirection];
                    }
                    setVisible((v) => !v);
                  },
                  "aria-label": visible ? "Hide password" : "Show password",
                  "aria-pressed": visible,
                  icon: /* @__PURE__ */ jsx18(
                    TextTransition,
                    {
                      value: visible ? "visible" : "masked",
                      className: "b4-field-action__glyph",
                      children: visible ? EyeOffIcon : EyeIcon
                    }
                  )
                }
              )
            ]
          }
        )
      }
    );
  }
);

// src/components/SearchField/SearchField.tsx
import { forwardRef as forwardRef15, useImperativeHandle as useImperativeHandle2, useRef as useRef7, useState as useState7 } from "react";
import { Input as Input3 } from "@base-ui/react/input";
import { jsx as jsx19, jsxs as jsxs11 } from "react/jsx-runtime";
var SearchIcon = /* @__PURE__ */ jsxs11("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, children: [
  /* @__PURE__ */ jsx19("circle", { cx: "11", cy: "11", r: "7" }),
  /* @__PURE__ */ jsx19("path", { d: "m20 20-3.5-3.5", strokeLinecap: "round" })
] });
var ClearIcon = /* @__PURE__ */ jsx19("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx19("path", { d: "M6 6l12 12M18 6 6 18", strokeLinecap: "round" }) });
var SearchField = forwardRef15(
  function SearchField2({
    label,
    hideLabel,
    hint,
    error,
    disabled = false,
    placeholder,
    value,
    defaultValue,
    onValueChange,
    className
  }, ref) {
    const [internalValue, setInternalValue] = useState7(defaultValue ?? "");
    const inputRef = useRef7(null);
    useImperativeHandle2(ref, () => inputRef.current, []);
    const currentValue = value ?? internalValue;
    const hasError = Boolean(error);
    function handleChange(next) {
      if (value === void 0) setInternalValue(next);
      onValueChange?.(next);
    }
    return /* @__PURE__ */ jsx19(
      Field,
      {
        label,
        hideLabel,
        hint,
        error,
        disabled,
        className,
        children: /* @__PURE__ */ jsxs11(
          FieldControl,
          {
            disabled,
            className: [
              "b4-text-field__control",
              hasError ? "b4-text-field__control--error" : ""
            ].filter(Boolean).join(" "),
            children: [
              /* @__PURE__ */ jsx19("span", { className: "b4-text-field__icon", "aria-hidden": "true", children: SearchIcon }),
              /* @__PURE__ */ jsx19(
                Input3,
                {
                  ref: inputRef,
                  type: "search",
                  disabled,
                  placeholder,
                  value: currentValue,
                  onValueChange: handleChange,
                  className: "b4-text-field__input"
                }
              ),
              currentValue && /* @__PURE__ */ jsx19(
                IconButton,
                {
                  type: "button",
                  variant: "ghost",
                  size: "sm",
                  disabled,
                  className: "b4-field-action",
                  icon: ClearIcon,
                  onClick: () => {
                    handleChange("");
                    inputRef.current?.focus();
                  },
                  "aria-label": "Clear search"
                }
              )
            ]
          }
        )
      }
    );
  }
);

// src/components/NumberField/NumberField.tsx
import { forwardRef as forwardRef17, useRef as useRef9 } from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";

// src/internal/SteppingInput.tsx
import { forwardRef as forwardRef16, useEffect as useEffect3, useRef as useRef8 } from "react";
import { motion as motion9, useAnimationControls } from "motion/react";
import { springs as springs10, useReducedMotion as useReducedMotion10 } from "@b4/motion";
import { jsx as jsx20 } from "react/jsx-runtime";
var SteppingInput = forwardRef16(
  function SteppingInput2({ numericValue, stepChange, ...props }, ref) {
    const previous = useRef8(numericValue);
    const controls = useAnimationControls();
    const reducedMotion = useReducedMotion10();
    useEffect3(() => {
      const before = previous.current;
      previous.current = numericValue;
      controls.stop();
      if (before === numericValue || before === null || numericValue === null || !stepChange || reducedMotion || props.disabled) {
        controls.set({ y: "0%", opacity: 1 });
        return;
      }
      controls.set({ y: numericValue > before ? "35%" : "-35%", opacity: 0.65 });
      void controls.start({ y: "0%", opacity: 1, transition: springs10.snap });
    }, [numericValue, stepChange, reducedMotion, props.disabled, controls]);
    return /* @__PURE__ */ jsx20(
      motion9.input,
      {
        ...props,
        ref,
        initial: false,
        animate: controls,
        onBeforeInput: (event) => {
          controls.stop();
          controls.set({ y: "0%", opacity: 1 });
          props.onBeforeInput?.(event);
        }
      }
    );
  }
);

// src/components/NumberField/NumberField.tsx
import { useReducedMotion as useReducedMotion11 } from "@b4/motion";
import { jsx as jsx21, jsxs as jsxs12 } from "react/jsx-runtime";
var MinusIcon = /* @__PURE__ */ jsx21("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx21("path", { d: "M3 8h10", strokeLinecap: "round" }) });
var PlusIcon = /* @__PURE__ */ jsx21("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx21("path", { d: "M8 3v10M3 8h10", strokeLinecap: "round" }) });
var NumberField = forwardRef17(
  function NumberField2({
    label,
    hideLabel,
    hint,
    error,
    required = false,
    disabled = false,
    min,
    max,
    step,
    value,
    defaultValue,
    onValueChange,
    placeholder,
    className
  }, ref) {
    const hasError = Boolean(error);
    const reducedMotion = useReducedMotion11();
    const stepChange = useRef9(false);
    return /* @__PURE__ */ jsx21(
      Field,
      {
        label,
        hideLabel,
        hint,
        error,
        required,
        disabled,
        className,
        children: /* @__PURE__ */ jsx21(
          BaseNumberField.Root,
          {
            min,
            max,
            step,
            value,
            defaultValue,
            onValueChange: (next, details) => {
              stepChange.current = [
                "increment-press",
                "decrement-press",
                "keyboard",
                "scrub",
                "wheel"
              ].includes(details.reason);
              onValueChange?.(next, details);
            },
            disabled,
            required,
            children: /* @__PURE__ */ jsxs12(
              BaseNumberField.Group,
              {
                render: /* @__PURE__ */ jsx21(FieldControl, { disabled }),
                className: [
                  "b4-text-field__control",
                  hasError ? "b4-text-field__control--error" : ""
                ].filter(Boolean).join(" "),
                children: [
                  /* @__PURE__ */ jsx21(
                    BaseNumberField.Decrement,
                    {
                      render: (props, state) => /* @__PURE__ */ jsx21(
                        IconButton,
                        {
                          ...motionCompatibleProps(props),
                          variant: "ghost",
                          size: "sm",
                          className: "b4-field-action",
                          "aria-label": "Decrease value",
                          icon: MinusIcon,
                          whileTap: reducedMotion || state.disabled ? void 0 : { scale: 0.9 }
                        }
                      )
                    }
                  ),
                  /* @__PURE__ */ jsx21("span", { className: "b4-number-field__value", children: /* @__PURE__ */ jsx21(
                    BaseNumberField.Input,
                    {
                      ref,
                      placeholder,
                      className: "b4-text-field__input b4-number-field__input",
                      render: (props, state) => /* @__PURE__ */ jsx21(
                        SteppingInput,
                        {
                          ...motionCompatibleProps(props),
                          numericValue: state.value,
                          stepChange: stepChange.current
                        }
                      )
                    }
                  ) }),
                  /* @__PURE__ */ jsx21(
                    BaseNumberField.Increment,
                    {
                      render: (props, state) => /* @__PURE__ */ jsx21(
                        IconButton,
                        {
                          ...motionCompatibleProps(props),
                          variant: "ghost",
                          size: "sm",
                          className: "b4-field-action",
                          "aria-label": "Increase value",
                          icon: PlusIcon,
                          whileTap: reducedMotion || state.disabled ? void 0 : { scale: 0.9 }
                        }
                      )
                    }
                  )
                ]
              }
            )
          }
        )
      }
    );
  }
);

// src/components/InputOTP/InputOTP.tsx
import { forwardRef as forwardRef18 } from "react";
import { OTPField } from "@base-ui/react/otp-field";
import { jsx as jsx22 } from "react/jsx-runtime";
var InputOTP = forwardRef18(function InputOTP2({
  label,
  hideLabel,
  hint,
  error,
  length = 6,
  value,
  defaultValue,
  onValueChange,
  onComplete,
  validationType = "numeric",
  mask = false,
  disabled = false,
  readOnly = false,
  required = false,
  autoSubmit = false,
  name,
  size = "md",
  groupEvery,
  className
}, ref) {
  const hasError = Boolean(error);
  return /* @__PURE__ */ jsx22(
    Field,
    {
      label,
      hideLabel,
      hint,
      error,
      required,
      disabled,
      className,
      children: /* @__PURE__ */ jsx22(
        OTPField.Root,
        {
          ref,
          length,
          value,
          defaultValue,
          onValueChange: (next) => onValueChange?.(next),
          onValueComplete: (next) => onComplete?.(next),
          validationType,
          mask,
          disabled,
          readOnly,
          required,
          autoSubmit,
          name,
          className: ["b4-input-otp", `b4-input-otp--${size}`].join(" "),
          "data-invalid": hasError || void 0,
          children: Array.from({ length }, (_, index) => /* @__PURE__ */ jsx22(
            OTPField.Input,
            {
              className: "b4-input-otp__slot",
              "data-group-end": groupEvery && (index + 1) % groupEvery === 0 && index !== length - 1 ? "" : void 0
            },
            index
          ))
        }
      )
    }
  );
});

// src/components/TagsInput/TagsInput.tsx
import {
  forwardRef as forwardRef19,
  useRef as useRef10
} from "react";
import { Input as Input4 } from "@base-ui/react/input";
import { jsx as jsx23, jsxs as jsxs13 } from "react/jsx-runtime";
var REMOVE_GLYPH = /* @__PURE__ */ jsx23("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": "true", children: /* @__PURE__ */ jsx23("path", { d: "m4.5 4.5 7 7m0-7-7 7", strokeLinecap: "round" }) });
var TagsInput = forwardRef19(function TagsInput2({
  label,
  hideLabel,
  hint,
  error,
  size = "md",
  placeholder,
  value,
  defaultValue,
  onValueChange,
  addOnComma = true,
  lowercase = false,
  allowDuplicates = false,
  maxTags,
  maxLength,
  validate,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  className
}, ref) {
  const [tags, setTags] = useControllableState({
    value,
    defaultValue: defaultValue ?? [],
    onChange: onValueChange
  });
  const [draft, setDraft] = useControllableState({ defaultValue: "" });
  const inputRef = useRef10(null);
  const listRef = useRef10(null);
  const composingRef = useRef10(false);
  const interactive = !disabled && !readOnly;
  const hasError = Boolean(error);
  function normalize(raw) {
    const trimmed = raw.trim();
    return lowercase ? trimmed.toLowerCase() : trimmed;
  }
  function accepts(tag, against) {
    if (!tag) return false;
    if (maxLength !== void 0 && tag.length > maxLength) return false;
    if (maxTags !== void 0 && against.length >= maxTags) return false;
    if (!allowDuplicates && against.includes(tag)) return false;
    if (validate && !validate(tag)) return false;
    return true;
  }
  function commit(raws) {
    if (!interactive) return;
    setTags((prev) => {
      const next = [...prev];
      for (const raw of raws) {
        const tag = normalize(raw);
        if (accepts(tag, next)) next.push(tag);
      }
      return next;
    });
  }
  function removeAt(index) {
    if (!interactive) return;
    setTags((prev) => prev.filter((_, i) => i !== index));
  }
  function focusTagButton(index) {
    const buttons = listRef.current?.querySelectorAll("[data-b4-tag-remove]");
    buttons?.[index]?.focus();
  }
  function handleInputKeyDown(event) {
    if (!interactive) return;
    if (event.key === "Enter") {
      if (composingRef.current || event.nativeEvent.isComposing) return;
      event.preventDefault();
      if (draft.trim()) {
        commit([draft]);
        setDraft("");
      }
      return;
    }
    if (event.key === "," && addOnComma) {
      if (composingRef.current || event.nativeEvent.isComposing) return;
      event.preventDefault();
      if (draft.trim()) {
        commit([draft]);
        setDraft("");
      }
      return;
    }
    if (event.key === "Backspace" && draft === "" && tags.length > 0) {
      event.preventDefault();
      removeAt(tags.length - 1);
      return;
    }
    if (event.key === "ArrowLeft" && draft === "" && tags.length > 0) {
      event.preventDefault();
      focusTagButton(tags.length - 1);
    }
  }
  function handleTagKeyDown(event, index) {
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusTagButton(index - 1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (index < tags.length - 1) focusTagButton(index + 1);
      else inputRef.current?.focus();
      return;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      removeAt(index);
      if (tags.length - 1 > index) requestAnimationFrame(() => focusTagButton(index));
      else if (index > 0) requestAnimationFrame(() => focusTagButton(index - 1));
      else inputRef.current?.focus();
    }
  }
  function handlePaste(event) {
    if (!interactive) return;
    const text = event.clipboardData.getData("text");
    const pattern = addOnComma ? /[,\n\r\t]+/ : /[\n\r\t]+/;
    const parts = text.split(pattern).filter((part) => part.trim());
    if (parts.length < 2) return;
    event.preventDefault();
    commit(parts);
    setDraft("");
  }
  return /* @__PURE__ */ jsxs13(
    Field,
    {
      label,
      hideLabel,
      hint,
      error,
      required,
      disabled,
      className: ["b4-tags-input", className ?? ""].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsxs13(
          FieldControl,
          {
            disabled,
            "data-readonly": readOnly || void 0,
            className: [
              "b4-text-field__control",
              "b4-tags-input__control",
              `b4-tags-input__control--${size}`,
              hasError ? "b4-text-field__control--error" : ""
            ].filter(Boolean).join(" "),
            onMouseDown: (event) => {
              if (event.target === event.currentTarget) {
                event.preventDefault();
                inputRef.current?.focus();
              }
            },
            children: [
              tags.length > 0 && /* @__PURE__ */ jsx23("ul", { ref: listRef, className: "b4-tags-input__list", children: tags.map((tag, index) => /* @__PURE__ */ jsxs13("li", { className: "b4-tags-input__tag", children: [
                /* @__PURE__ */ jsx23("span", { className: "b4-tags-input__tag-label", children: tag }),
                interactive && /* @__PURE__ */ jsx23(
                  "button",
                  {
                    type: "button",
                    "data-b4-tag-remove": "",
                    className: "b4-tags-input__tag-remove",
                    "aria-label": `Remove ${tag}`,
                    onClick: () => {
                      removeAt(index);
                      inputRef.current?.focus();
                    },
                    onKeyDown: (event) => handleTagKeyDown(event, index),
                    children: REMOVE_GLYPH
                  }
                )
              ] }, `${tag}-${index}`)) }),
              /* @__PURE__ */ jsx23(
                Input4,
                {
                  ref: (node) => {
                    inputRef.current = node;
                    if (typeof ref === "function") ref(node);
                    else if (ref) ref.current = node;
                  },
                  className: "b4-text-field__input b4-tags-input__input",
                  value: draft,
                  onValueChange: setDraft,
                  onKeyDown: handleInputKeyDown,
                  onPaste: handlePaste,
                  onCompositionStart: () => {
                    composingRef.current = true;
                  },
                  onCompositionEnd: () => {
                    composingRef.current = false;
                  },
                  onBlur: () => {
                    if (interactive && draft.trim()) {
                      commit([draft]);
                      setDraft("");
                    }
                  },
                  disabled,
                  readOnly,
                  required: required && tags.length === 0,
                  maxLength,
                  placeholder: tags.length === 0 ? placeholder : void 0
                }
              )
            ]
          }
        ),
        name && tags.map((tag, index) => /* @__PURE__ */ jsx23("input", { type: "hidden", name, value: tag }, `${name}-${tag}-${index}`))
      ]
    }
  );
});

// src/components/Slider/Slider.tsx
import { forwardRef as forwardRef20, useId as useId3 } from "react";
import { springs as springs11, useReducedMotion as useReducedMotion12 } from "@b4/motion";
import { motion as motion10 } from "motion/react";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import { Field as BaseField3 } from "@base-ui/react/field";
import { jsx as jsx24, jsxs as jsxs14 } from "react/jsx-runtime";
var Slider = forwardRef20(function Slider2({
  label,
  hint,
  error,
  size = "md",
  variant = "secondary",
  name,
  form,
  thumbLabels,
  onValueCommitted,
  disabled = false,
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  onValueChange,
  format = (v) => String(v),
  className
}, ref) {
  const reducedMotion = useReducedMotion12();
  const labelId = useId3();
  const initial = value ?? defaultValue;
  const thumbCount = Array.isArray(initial) ? initial.length : 1;
  return /* @__PURE__ */ jsxs14(
    BaseField3.Root,
    {
      ref,
      disabled,
      invalid: Boolean(error),
      "data-invalid": error ? "" : void 0,
      className: [
        "b4-slider-field",
        `b4-slider-field--${size}`,
        `b4-slider-field--${variant}`,
        className ?? ""
      ].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsxs14(
          BaseSlider.Root,
          {
            "aria-labelledby": labelId,
            value,
            defaultValue,
            onValueChange,
            onValueCommitted,
            name,
            form,
            disabled,
            "data-invalid": error ? "" : void 0,
            min,
            max,
            step,
            className: "b4-slider",
            children: [
              /* @__PURE__ */ jsxs14("div", { className: "b4-slider-field__header", children: [
                /* @__PURE__ */ jsx24(
                  BaseField3.Label,
                  {
                    id: labelId,
                    className: "b4-text-field__label b4-slider-field__label",
                    children: label
                  }
                ),
                /* @__PURE__ */ jsx24(BaseSlider.Value, { className: "b4-slider-field__value", "aria-hidden": "true", children: (_formatted, values) => values.map((v) => format(v)).join(" \u2013 ") })
              ] }),
              /* @__PURE__ */ jsx24(BaseSlider.Control, { className: "b4-slider__control", children: /* @__PURE__ */ jsxs14(BaseSlider.Track, { className: "b4-slider__track", children: [
                /* @__PURE__ */ jsx24(BaseSlider.Indicator, { className: "b4-slider__indicator" }),
                Array.from({ length: thumbCount }, (_, i) => /* @__PURE__ */ jsx24(
                  BaseSlider.Thumb,
                  {
                    index: i,
                    className: "b4-slider__thumb",
                    "aria-label": thumbLabels?.[i] ?? (thumbCount > 1 ? thumbCount === 2 ? i === 0 ? "Minimum value" : "Maximum value" : `Value ${i + 1}` : void 0),
                    "aria-invalid": error ? true : void 0,
                    getAriaValueText: (_text, current) => format(current),
                    render: /* @__PURE__ */ jsx24(
                      motion10.div,
                      {
                        tabIndex: -1,
                        whileHover: disabled || reducedMotion ? void 0 : { scale: 1.08 },
                        whileTap: disabled || reducedMotion ? void 0 : { scale: 1.14 },
                        transition: reducedMotion ? { duration: 0 } : springs11.snap
                      }
                    )
                  },
                  i
                ))
              ] }) })
            ]
          }
        ),
        error ? /* @__PURE__ */ jsx24(
          BaseField3.Error,
          {
            match: true,
            className: "b4-text-field__message b4-text-field__message--error",
            children: error
          }
        ) : hint && /* @__PURE__ */ jsx24(BaseField3.Description, { className: "b4-text-field__message", children: hint })
      ]
    }
  );
});

// src/components/Select/Select.tsx
import { forwardRef as forwardRef22, useRef as useRef11, useState as useState8 } from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import { useReducedMotion as useReducedMotion14 } from "@b4/motion";

// src/internal/OptionPopupSurface.tsx
import { forwardRef as forwardRef21 } from "react";
import { motion as motion11 } from "motion/react";
import { springs as springs12, useReducedMotion as useReducedMotion13 } from "@b4/motion";
import { jsx as jsx25 } from "react/jsx-runtime";
var OptionPopupSurface = forwardRef21(
  function OptionPopupSurface2({ open, onExitComplete, ...props }, ref) {
    const reducedMotion = useReducedMotion13();
    return /* @__PURE__ */ jsx25(
      motion11.div,
      {
        ...props,
        ref,
        initial: reducedMotion ? false : { opacity: 0, scale: 0.98 },
        animate: { opacity: open ? 1 : 0, scale: open ? 1 : 0.98 },
        transition: reducedMotion ? { duration: 0 } : springs12.settle,
        onAnimationComplete: () => {
          if (!open) onExitComplete();
        }
      }
    );
  }
);

// src/components/Select/Select.tsx
import { jsx as jsx26, jsxs as jsxs15 } from "react/jsx-runtime";
var Select = forwardRef22(function Select2({
  label,
  hideLabel,
  hint,
  error,
  items,
  placeholder = "Choose an option",
  emptyMessage = "No options available",
  size = "md",
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  id,
  form,
  autoComplete,
  className
}, ref) {
  const reducedMotion = useReducedMotion14();
  const [open, setOpen] = useState8(false);
  const openRef = useRef11(false);
  const actionsRef = useRef11(null);
  return /* @__PURE__ */ jsx26(
    Field,
    {
      label,
      hideLabel,
      hint,
      error,
      required,
      disabled,
      className,
      children: /* @__PURE__ */ jsxs15(
        BaseSelect.Root,
        {
          items,
          value,
          defaultValue,
          onValueChange: (next) => onValueChange?.(next),
          name,
          id,
          form,
          autoComplete,
          required,
          disabled,
          readOnly,
          open,
          actionsRef,
          onOpenChange: (next, details) => {
            if (!next && !reducedMotion) details.preventUnmountOnClose();
            openRef.current = next;
            setOpen(next);
          },
          children: [
            /* @__PURE__ */ jsxs15(
              BaseSelect.Trigger,
              {
                ref,
                "aria-invalid": Boolean(error) || void 0,
                className: `b4-select b4-select--${size}`,
                children: [
                  /* @__PURE__ */ jsx26(BaseSelect.Value, { className: "b4-select__value", placeholder }),
                  /* @__PURE__ */ jsx26(BaseSelect.Icon, { className: "b4-select__icon", children: /* @__PURE__ */ jsx26(
                    "svg",
                    {
                      viewBox: "0 0 24 24",
                      fill: "none",
                      stroke: "currentColor",
                      strokeWidth: "2",
                      "aria-hidden": "true",
                      children: /* @__PURE__ */ jsx26("path", { d: "m7 10 5 5 5-5" })
                    }
                  ) })
                ]
              }
            ),
            /* @__PURE__ */ jsx26(BaseSelect.Portal, { children: /* @__PURE__ */ jsx26(
              BaseSelect.Positioner,
              {
                alignItemWithTrigger: false,
                sideOffset: () => Number.parseFloat(
                  getComputedStyle(document.documentElement).getPropertyValue(
                    "--b4-space-2"
                  )
                ) || 0,
                className: "b4-select__positioner",
                children: /* @__PURE__ */ jsx26(
                  BaseSelect.Popup,
                  {
                    className: "b4-select__popup",
                    render: /* @__PURE__ */ jsx26(
                      OptionPopupSurface,
                      {
                        open,
                        onExitComplete: () => {
                          if (!openRef.current) actionsRef.current?.unmount();
                        }
                      }
                    ),
                    children: /* @__PURE__ */ jsx26(BaseSelect.List, { className: "b4-select__list", children: items.length === 0 ? /* @__PURE__ */ jsx26("div", { className: "b4-select__empty", role: "status", children: emptyMessage }) : items.map((item) => /* @__PURE__ */ jsxs15(
                      BaseSelect.Item,
                      {
                        value: item.value,
                        label: item.label,
                        disabled: item.disabled,
                        className: "b4-select__item",
                        children: [
                          /* @__PURE__ */ jsxs15("span", { className: "b4-select__item-content", children: [
                            /* @__PURE__ */ jsx26(BaseSelect.ItemText, { render: /* @__PURE__ */ jsx26("span", {}), children: item.label }),
                            item.description && /* @__PURE__ */ jsx26("span", { className: "b4-select__description", children: item.description })
                          ] }),
                          /* @__PURE__ */ jsx26(BaseSelect.ItemIndicator, { className: "b4-select__check", keepMounted: true, children: /* @__PURE__ */ jsx26(
                            "svg",
                            {
                              viewBox: "0 0 24 24",
                              fill: "none",
                              stroke: "currentColor",
                              strokeWidth: "2",
                              "aria-hidden": "true",
                              children: /* @__PURE__ */ jsx26("path", { d: "m5 12 4 4 10-10" })
                            }
                          ) })
                        ]
                      },
                      item.value
                    )) })
                  }
                )
              }
            ) })
          ]
        }
      )
    }
  );
});

// src/components/Combobox/Combobox.tsx
import { forwardRef as forwardRef23, useMemo, useRef as useRef12, useState as useState9 } from "react";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { useReducedMotion as useReducedMotion15 } from "@b4/motion";
import { jsx as jsx27, jsxs as jsxs16 } from "react/jsx-runtime";
var Combobox = forwardRef23(function Combobox2({
  label,
  hideLabel,
  hint,
  error,
  items,
  placeholder = "Search options",
  emptyMessage = "No matching options",
  clearLabel = "Clear selection",
  showOptionsLabel = "Show options",
  size = "md",
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  id,
  form,
  autoComplete,
  className,
  inputValue,
  onInputValueChange,
  loading = false,
  loadingMessage = "Loading options",
  filter
}, ref) {
  const reducedMotion = useReducedMotion15();
  const [open, setOpen] = useState9(false);
  const openRef = useRef12(false);
  const actionsRef = useRef12(null);
  const collection = useMemo(
    () => BaseCombobox.createItems(items, {
      getValue: (item) => item.value,
      getLabel: (item) => item.label
    }),
    [items]
  );
  return /* @__PURE__ */ jsx27(
    Field,
    {
      label,
      hideLabel,
      hint,
      error,
      disabled,
      required,
      className,
      children: /* @__PURE__ */ jsxs16(
        BaseCombobox.Root,
        {
          items: collection,
          value,
          defaultValue,
          onValueChange: (next) => onValueChange?.(next),
          inputValue,
          onInputValueChange: (next) => onInputValueChange?.(next),
          filter,
          filteredItems: loading ? [] : void 0,
          disabled,
          readOnly,
          required,
          name,
          form,
          autoComplete,
          open,
          actionsRef,
          onOpenChange: (next, details) => {
            if (!next && !reducedMotion) details.preventUnmountOnClose();
            openRef.current = next;
            setOpen(next);
          },
          children: [
            /* @__PURE__ */ jsxs16(BaseCombobox.InputGroup, { className: `b4-combobox b4-combobox--${size}`, children: [
              /* @__PURE__ */ jsx27(
                BaseCombobox.Input,
                {
                  ref,
                  id,
                  placeholder,
                  "aria-busy": loading || void 0,
                  className: "b4-combobox__input"
                }
              ),
              /* @__PURE__ */ jsx27(
                BaseCombobox.Clear,
                {
                  "aria-label": clearLabel,
                  className: "b4-text-field__action-button b4-combobox__action",
                  children: /* @__PURE__ */ jsx27(
                    "svg",
                    {
                      viewBox: "0 0 24 24",
                      fill: "none",
                      stroke: "currentColor",
                      strokeWidth: "2",
                      "aria-hidden": "true",
                      children: /* @__PURE__ */ jsx27("path", { d: "m7 7 10 10M17 7 7 17" })
                    }
                  )
                }
              ),
              /* @__PURE__ */ jsx27(
                BaseCombobox.Trigger,
                {
                  render: (props) => /* @__PURE__ */ jsx27(
                    "button",
                    {
                      ...props,
                      "aria-label": showOptionsLabel,
                      "aria-labelledby": void 0
                    }
                  ),
                  className: "b4-text-field__action-button b4-combobox__action",
                  children: /* @__PURE__ */ jsx27(
                    "svg",
                    {
                      viewBox: "0 0 24 24",
                      fill: "none",
                      stroke: "currentColor",
                      strokeWidth: "2",
                      "aria-hidden": "true",
                      children: /* @__PURE__ */ jsx27("path", { d: "m7 10 5 5 5-5" })
                    }
                  )
                }
              )
            ] }),
            /* @__PURE__ */ jsx27(BaseCombobox.Portal, { children: /* @__PURE__ */ jsx27(
              BaseCombobox.Positioner,
              {
                className: "b4-select__positioner",
                sideOffset: () => Number.parseFloat(
                  getComputedStyle(document.documentElement).getPropertyValue(
                    "--b4-space-2"
                  )
                ) || 0,
                children: /* @__PURE__ */ jsxs16(
                  BaseCombobox.Popup,
                  {
                    className: "b4-select__popup",
                    render: /* @__PURE__ */ jsx27(
                      OptionPopupSurface,
                      {
                        open,
                        onExitComplete: () => {
                          if (!openRef.current) actionsRef.current?.unmount();
                        }
                      }
                    ),
                    children: [
                      /* @__PURE__ */ jsx27(BaseCombobox.Empty, { className: "b4-combobox__empty", children: loading ? loadingMessage : emptyMessage }),
                      /* @__PURE__ */ jsx27(BaseCombobox.List, { className: "b4-select__list", children: (item) => /* @__PURE__ */ jsxs16(
                        BaseCombobox.Item,
                        {
                          value: item.value,
                          disabled: item.disabled,
                          className: "b4-select__item",
                          children: [
                            /* @__PURE__ */ jsxs16("span", { className: "b4-select__item-content", children: [
                              /* @__PURE__ */ jsx27("span", { children: item.label }),
                              item.description && /* @__PURE__ */ jsx27("span", { className: "b4-select__description", children: item.description })
                            ] }),
                            /* @__PURE__ */ jsx27(BaseCombobox.ItemIndicator, { className: "b4-select__check", keepMounted: true, children: /* @__PURE__ */ jsx27(
                              "svg",
                              {
                                viewBox: "0 0 24 24",
                                fill: "none",
                                stroke: "currentColor",
                                strokeWidth: "2",
                                "aria-hidden": "true",
                                children: /* @__PURE__ */ jsx27("path", { d: "m5 12 4 4 10-10" })
                              }
                            ) })
                          ]
                        },
                        item.value
                      ) })
                    ]
                  }
                )
              }
            ) })
          ]
        }
      )
    }
  );
});

// src/components/MultiSelect/MultiSelect.tsx
import { forwardRef as forwardRef24, useRef as useRef13, useState as useState10 } from "react";
import { Select as BaseSelect2 } from "@base-ui/react/select";
import { useReducedMotion as useReducedMotion16 } from "@b4/motion";
import { jsx as jsx28, jsxs as jsxs17 } from "react/jsx-runtime";
var MultiSelect = forwardRef24(
  function MultiSelect2({
    label,
    hideLabel,
    hint,
    error,
    items,
    placeholder = "Choose options",
    emptyMessage = "No options available",
    size = "md",
    value,
    defaultValue,
    onValueChange,
    disabled = false,
    required = false,
    name,
    id,
    form,
    className
  }, ref) {
    const reducedMotion = useReducedMotion16();
    const [open, setOpen] = useState10(false);
    const openRef = useRef13(false);
    const actionsRef = useRef13(null);
    return /* @__PURE__ */ jsx28(
      Field,
      {
        label,
        hideLabel,
        hint,
        error,
        required,
        disabled,
        className,
        children: /* @__PURE__ */ jsxs17(
          BaseSelect2.Root,
          {
            multiple: true,
            items,
            value,
            defaultValue,
            onValueChange: (next) => onValueChange?.(next),
            name,
            id,
            form,
            required,
            disabled,
            open,
            actionsRef,
            onOpenChange: (next, details) => {
              if (!next && !reducedMotion) details.preventUnmountOnClose();
              openRef.current = next;
              setOpen(next);
            },
            children: [
              /* @__PURE__ */ jsxs17(
                BaseSelect2.Trigger,
                {
                  ref,
                  "aria-invalid": Boolean(error) || void 0,
                  className: `b4-select b4-select--${size}`,
                  children: [
                    /* @__PURE__ */ jsx28(BaseSelect2.Value, { className: "b4-select__value", placeholder, children: (selected) => {
                      if (!selected || selected.length === 0) return placeholder;
                      if (selected.length <= 2) {
                        return selected.map((v) => items.find((item) => item.value === v)?.label ?? v).join(", ");
                      }
                      return `${selected.length} selected`;
                    } }),
                    /* @__PURE__ */ jsx28(BaseSelect2.Icon, { className: "b4-select__icon", children: /* @__PURE__ */ jsx28("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", "aria-hidden": "true", children: /* @__PURE__ */ jsx28("path", { d: "m7 10 5 5 5-5" }) }) })
                  ]
                }
              ),
              /* @__PURE__ */ jsx28(BaseSelect2.Portal, { children: /* @__PURE__ */ jsx28(
                BaseSelect2.Positioner,
                {
                  alignItemWithTrigger: false,
                  sideOffset: () => Number.parseFloat(
                    getComputedStyle(document.documentElement).getPropertyValue("--b4-space-2")
                  ) || 0,
                  className: "b4-select__positioner",
                  children: /* @__PURE__ */ jsx28(
                    BaseSelect2.Popup,
                    {
                      className: "b4-select__popup",
                      render: /* @__PURE__ */ jsx28(
                        OptionPopupSurface,
                        {
                          open,
                          onExitComplete: () => {
                            if (!openRef.current) actionsRef.current?.unmount();
                          }
                        }
                      ),
                      children: /* @__PURE__ */ jsx28(BaseSelect2.List, { className: "b4-select__list", children: items.length === 0 ? /* @__PURE__ */ jsx28("div", { className: "b4-select__empty", role: "status", children: emptyMessage }) : items.map((item) => /* @__PURE__ */ jsxs17(
                        BaseSelect2.Item,
                        {
                          value: item.value,
                          label: item.label,
                          disabled: item.disabled,
                          className: "b4-select__item",
                          children: [
                            /* @__PURE__ */ jsxs17("span", { className: "b4-select__item-content", children: [
                              /* @__PURE__ */ jsx28(BaseSelect2.ItemText, { render: /* @__PURE__ */ jsx28("span", {}), children: item.label }),
                              item.description && /* @__PURE__ */ jsx28("span", { className: "b4-select__description", children: item.description })
                            ] }),
                            /* @__PURE__ */ jsx28(BaseSelect2.ItemIndicator, { className: "b4-select__check", keepMounted: true, children: /* @__PURE__ */ jsx28("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", "aria-hidden": "true", children: /* @__PURE__ */ jsx28("path", { d: "m5 12 4 4 10-10" }) }) })
                          ]
                        },
                        item.value
                      )) })
                    }
                  )
                }
              ) })
            ]
          }
        )
      }
    );
  }
);

// src/components/InputGroup/InputGroup.tsx
import { jsx as jsx29, jsxs as jsxs18 } from "react/jsx-runtime";
function InputGroup({
  label,
  hideLabel,
  hint,
  error,
  disabled = false,
  required = false,
  startAddon,
  endAddon,
  children,
  className
}) {
  const hasError = Boolean(error);
  return /* @__PURE__ */ jsx29(
    Field,
    {
      label,
      hideLabel,
      hint,
      error,
      required,
      disabled,
      className,
      children: /* @__PURE__ */ jsxs18(
        "div",
        {
          className: ["b4-text-field__control", hasError ? "b4-text-field__control--error" : ""].filter(Boolean).join(" "),
          children: [
            startAddon && /* @__PURE__ */ jsx29("span", { className: "b4-input-group__addon", children: startAddon }),
            children,
            endAddon && /* @__PURE__ */ jsx29("span", { className: "b4-input-group__addon", children: endAddon })
          ]
        }
      )
    }
  );
}

// src/components/Tooltip/Tooltip.tsx
import { useRef as useRef14, useState as useState11 } from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { useReducedMotion as useReducedMotion17 } from "@b4/motion";
import { jsx as jsx30, jsxs as jsxs19 } from "react/jsx-runtime";
function Tooltip({ content, children, side = "top" }) {
  const reducedMotion = useReducedMotion17();
  const [open, setOpen] = useState11(false);
  const openRef = useRef14(false);
  const actionsRef = useRef14(null);
  return /* @__PURE__ */ jsxs19(
    BaseTooltip.Root,
    {
      open,
      actionsRef,
      onOpenChange: (next, details) => {
        if (!next && !reducedMotion) details.preventUnmountOnClose();
        openRef.current = next;
        setOpen(next);
      },
      children: [
        /* @__PURE__ */ jsx30(BaseTooltip.Trigger, { render: children }),
        /* @__PURE__ */ jsx30(BaseTooltip.Portal, { children: /* @__PURE__ */ jsx30(
          BaseTooltip.Positioner,
          {
            side,
            sideOffset: () => Number.parseFloat(
              getComputedStyle(document.documentElement).getPropertyValue("--b4-space-3")
            ) || 0,
            className: "b4-tooltip__positioner",
            children: /* @__PURE__ */ jsx30(
              BaseTooltip.Popup,
              {
                className: "b4-tooltip__popup",
                render: /* @__PURE__ */ jsx30(
                  OptionPopupSurface,
                  {
                    open,
                    onExitComplete: () => {
                      if (!openRef.current) actionsRef.current?.unmount();
                    }
                  }
                ),
                children: content
              }
            )
          }
        ) })
      ]
    }
  );
}

// src/components/Popover/Popover.tsx
import { useRef as useRef15, useState as useState12 } from "react";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { useReducedMotion as useReducedMotion18 } from "@b4/motion";
import { jsx as jsx31, jsxs as jsxs20 } from "react/jsx-runtime";
function Popover({
  title,
  children,
  trigger,
  side = "bottom",
  initialFocus,
  open: controlledOpen,
  onOpenChange
}) {
  const reducedMotion = useReducedMotion18();
  const [uncontrolledOpen, setUncontrolledOpen] = useState12(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const openRef = useRef15(open);
  const actionsRef = useRef15(null);
  return /* @__PURE__ */ jsxs20(
    BasePopover.Root,
    {
      open,
      actionsRef,
      onOpenChange: (next, details) => {
        if (!next && !reducedMotion) details.preventUnmountOnClose();
        openRef.current = next;
        setUncontrolledOpen(next);
        onOpenChange?.(next);
      },
      children: [
        /* @__PURE__ */ jsx31(BasePopover.Trigger, { render: trigger }),
        /* @__PURE__ */ jsx31(BasePopover.Portal, { children: /* @__PURE__ */ jsx31(
          BasePopover.Positioner,
          {
            side,
            sideOffset: () => Number.parseFloat(
              getComputedStyle(document.documentElement).getPropertyValue("--b4-space-3")
            ) || 0,
            className: "b4-popover__positioner",
            children: /* @__PURE__ */ jsxs20(
              BasePopover.Popup,
              {
                className: "b4-popover__popup",
                initialFocus,
                render: /* @__PURE__ */ jsx31(
                  OptionPopupSurface,
                  {
                    open,
                    onExitComplete: () => {
                      if (!openRef.current) actionsRef.current?.unmount();
                    }
                  }
                ),
                children: [
                  title && /* @__PURE__ */ jsx31(BasePopover.Title, { className: "b4-popover__title", children: title }),
                  /* @__PURE__ */ jsx31("div", { className: "b4-popover__content", children })
                ]
              }
            )
          }
        ) })
      ]
    }
  );
}

// src/components/Tabs/Tabs.tsx
import { Tabs as BaseTabs } from "@base-ui/react/tabs";

// src/hooks/useSwipeNavigation.ts
import { useState as useState13, useRef as useRef16, useCallback as useCallback5 } from "react";
function isInteractiveTarget(target, container) {
  let curr = target;
  while (curr && curr !== container) {
    const tag = curr.tagName ? curr.tagName.toLowerCase() : "";
    if (tag === "button" || tag === "input" || tag === "textarea" || tag === "select" || tag === "a" && curr.hasAttribute("href")) {
      return true;
    }
    const role = curr.getAttribute ? curr.getAttribute("role") : null;
    if (role === "button" || role === "slider" || role === "tab" || role === "switch" || role === "checkbox") {
      return true;
    }
    if (curr.hasAttribute && curr.hasAttribute("data-no-swipe")) {
      return true;
    }
    if (curr.scrollWidth > curr.clientWidth) {
      const overflowX = window.getComputedStyle(curr).overflowX;
      if (overflowX === "auto" || overflowX === "scroll") {
        return true;
      }
    }
    curr = curr.parentElement;
  }
  return false;
}
function useSwipeNavigation({
  items,
  value,
  onNavigate,
  disabled = false,
  enabled = true,
  minDistance = 48
}) {
  const [dragOffset, setDragOffset] = useState13(0);
  const [isSwiping, setIsSwiping] = useState13(false);
  const [direction, setDirection] = useState13(null);
  const containerRef = useRef16(null);
  const startTimeRef = useRef16(0);
  const activePointerIdRef = useRef16(null);
  const isInteractiveTouchRef = useRef16(false);
  const enabledItems = items.filter((item) => !item.disabled);
  const currentIndex = enabledItems.findIndex((item) => item.value === value);
  const isRtl = useCallback5(() => {
    if (!containerRef.current) return false;
    return window.getComputedStyle(containerRef.current).direction === "rtl";
  }, []);
  const hasPrev = isRtl() ? currentIndex < enabledItems.length - 1 && currentIndex !== -1 : currentIndex > 0;
  const hasNext = isRtl() ? currentIndex > 0 : currentIndex < enabledItems.length - 1 && currentIndex !== -1;
  const gesture = useGestureIntent({
    threshold: 8,
    targetAxis: "horizontal",
    onGestureStart: () => {
      if (disabled || !enabled) return;
      startTimeRef.current = performance.now();
    },
    onGestureMove: (dx, _dy) => {
      if (disabled || !enabled || isInteractiveTouchRef.current) return;
      setIsSwiping(true);
      if (containerRef.current && activePointerIdRef.current !== null) {
        try {
          if (!containerRef.current.hasPointerCapture(activePointerIdRef.current)) {
            containerRef.current.setPointerCapture(activePointerIdRef.current);
          }
        } catch {
        }
      }
      let clampedDx = dx;
      const rtl = isRtl();
      const cannotGoRight = rtl ? !hasNext : !hasPrev;
      const cannotGoLeft = rtl ? !hasPrev : !hasNext;
      if (dx > 0 && cannotGoRight || dx < 0 && cannotGoLeft) {
        clampedDx = dx * 0.28;
      }
      setDragOffset(clampedDx);
      setDirection(dx > 0 ? "right" : dx < 0 ? "left" : null);
    },
    onGestureEnd: (dx, _dy) => {
      if (disabled || !enabled || isInteractiveTouchRef.current) {
        setIsSwiping(false);
        setDragOffset(0);
        setDirection(null);
        return;
      }
      const dt = performance.now() - startTimeRef.current;
      const velocity = Math.abs(dx) / Math.max(dt, 1);
      const containerWidth = containerRef.current?.offsetWidth || 300;
      const threshold = Math.min(minDistance, containerWidth * 0.25);
      const isFlick = velocity > 0.4 && Math.abs(dx) > 20;
      const isDistanceMet = Math.abs(dx) >= threshold;
      if (isFlick || isDistanceMet) {
        const rtl = isRtl();
        const goNext = rtl ? dx > 0 : dx < 0;
        const goPrev = rtl ? dx < 0 : dx > 0;
        if (goNext && currentIndex < enabledItems.length - 1 && currentIndex !== -1) {
          const nextItem = enabledItems[currentIndex + 1];
          if (nextItem) onNavigate(nextItem.value);
        } else if (goPrev && currentIndex > 0) {
          const prevItem = enabledItems[currentIndex - 1];
          if (prevItem) onNavigate(prevItem.value);
        }
      }
      if (containerRef.current && activePointerIdRef.current !== null) {
        try {
          if (containerRef.current.hasPointerCapture(activePointerIdRef.current)) {
            containerRef.current.releasePointerCapture(activePointerIdRef.current);
          }
        } catch {
        }
      }
      activePointerIdRef.current = null;
      setIsSwiping(false);
      setDragOffset(0);
      setDirection(null);
    },
    onGestureCancel: () => {
      if (containerRef.current && activePointerIdRef.current !== null) {
        try {
          if (containerRef.current.hasPointerCapture(activePointerIdRef.current)) {
            containerRef.current.releasePointerCapture(activePointerIdRef.current);
          }
        } catch {
        }
      }
      activePointerIdRef.current = null;
      setIsSwiping(false);
      setDragOffset(0);
      setDirection(null);
    }
  });
  const onPointerDown = useCallback5(
    (e) => {
      if (disabled || !enabled || e.button !== 0) return;
      containerRef.current = e.currentTarget;
      activePointerIdRef.current = e.pointerId;
      const target = e.target;
      isInteractiveTouchRef.current = isInteractiveTarget(target, e.currentTarget);
      gesture.handlePointerDown(e);
    },
    [disabled, enabled, gesture]
  );
  return {
    dragOffset,
    isSwiping,
    direction,
    containerProps: {
      onPointerDown,
      onPointerMove: gesture.handlePointerMove,
      onPointerUp: gesture.handlePointerUp,
      onPointerCancel: gesture.handlePointerCancel,
      style: {
        touchAction: "pan-y",
        userSelect: isSwiping ? "none" : void 0,
        WebkitUserSelect: isSwiping ? "none" : void 0
      }
    }
  };
}

// src/components/Tabs/Tabs.tsx
import { jsx as jsx32, jsxs as jsxs21 } from "react/jsx-runtime";
function Tabs({
  items,
  value,
  defaultValue,
  onValueChange,
  swipeable = false,
  className,
  ...rest
}) {
  const [activeValue, setActiveValue] = useControllableState({
    value,
    defaultValue: defaultValue ?? items[0]?.value ?? "",
    onChange: onValueChange
  });
  const { dragOffset, isSwiping, containerProps } = useSwipeNavigation({
    items,
    value: activeValue,
    onNavigate: (next) => setActiveValue(next),
    enabled: swipeable
  });
  const { style: swipeStyle, ...swipeHandlers } = containerProps;
  return /* @__PURE__ */ jsxs21(
    BaseTabs.Root,
    {
      value: activeValue,
      onValueChange: (next) => setActiveValue(next),
      className: ["b4-tabs", className ?? ""].filter(Boolean).join(" "),
      ...rest,
      children: [
        /* @__PURE__ */ jsxs21(BaseTabs.List, { className: "b4-tabs__list", children: [
          items.map((item) => /* @__PURE__ */ jsx32(
            BaseTabs.Tab,
            {
              value: item.value,
              disabled: item.disabled,
              className: "b4-tabs__tab",
              children: item.label
            },
            item.value
          )),
          /* @__PURE__ */ jsx32(BaseTabs.Indicator, { className: "b4-tabs__indicator" })
        ] }),
        /* @__PURE__ */ jsx32(
          "div",
          {
            className: "b4-tabs__panels-viewport",
            style: swipeable ? swipeStyle : void 0,
            ...swipeable ? swipeHandlers : {},
            children: items.map((item) => {
              const isActive = item.value === activeValue;
              return /* @__PURE__ */ jsx32(
                BaseTabs.Panel,
                {
                  value: item.value,
                  className: [
                    "b4-tabs__panel",
                    isSwiping && isActive ? "b4-tabs__panel--swiping" : ""
                  ].filter(Boolean).join(" "),
                  style: isSwiping && isActive ? {
                    transform: `translateX(${dragOffset}px)`,
                    transition: "none"
                  } : void 0,
                  children: item.content
                },
                item.value
              );
            })
          }
        )
      ]
    }
  );
}

// src/components/Accordion/Accordion.tsx
import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { jsx as jsx33, jsxs as jsxs22 } from "react/jsx-runtime";
var ChevronIcon = /* @__PURE__ */ jsx33("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": "true", children: /* @__PURE__ */ jsx33("path", { d: "m4 6 4 4 4-4", strokeLinecap: "round", strokeLinejoin: "round" }) });
function toArray(v) {
  if (v === void 0) return void 0;
  return Array.isArray(v) ? v : [v];
}
function Accordion({ items, multiple = false, value, defaultValue, onValueChange, className }) {
  return /* @__PURE__ */ jsx33(
    BaseAccordion.Root,
    {
      multiple,
      value: toArray(value),
      defaultValue: toArray(defaultValue),
      onValueChange: (next) => {
        const values = next;
        onValueChange?.(multiple ? values : values[0] ?? "");
      },
      className: ["b4-accordion", className ?? ""].filter(Boolean).join(" "),
      children: items.map((item) => /* @__PURE__ */ jsxs22(
        BaseAccordion.Item,
        {
          value: item.value,
          disabled: item.disabled,
          className: "b4-accordion__item",
          children: [
            /* @__PURE__ */ jsx33(BaseAccordion.Header, { className: "b4-accordion__header", children: /* @__PURE__ */ jsxs22(BaseAccordion.Trigger, { className: "b4-accordion__trigger", children: [
              /* @__PURE__ */ jsx33("span", { className: "b4-accordion__chevron", children: ChevronIcon }),
              /* @__PURE__ */ jsx33("span", { className: "b4-accordion__title", children: item.title })
            ] }) }),
            /* @__PURE__ */ jsx33(BaseAccordion.Panel, { className: "b4-accordion__panel", children: /* @__PURE__ */ jsx33("div", { className: "b4-accordion__content", children: item.content }) })
          ]
        },
        item.value
      ))
    }
  );
}

// src/components/Dialog/Dialog.tsx
import { useRef as useRef17, useState as useState14 } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useReducedMotion as useReducedMotion19 } from "@b4/motion";
import { jsx as jsx34, jsxs as jsxs23 } from "react/jsx-runtime";
var CloseIcon = /* @__PURE__ */ jsx34("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx34("path", { d: "M4 4l8 8M12 4l-8 8", strokeLinecap: "round" }) });
function Dialog({
  title,
  description,
  children,
  trigger,
  open: controlledOpen,
  defaultOpen,
  onOpenChange
}) {
  const reducedMotion = useReducedMotion19();
  const [uncontrolledOpen, setUncontrolledOpen] = useState14(defaultOpen ?? false);
  const open = controlledOpen ?? uncontrolledOpen;
  const openRef = useRef17(open);
  const actionsRef = useRef17(null);
  return /* @__PURE__ */ jsxs23(
    BaseDialog.Root,
    {
      open,
      actionsRef,
      onOpenChange: (next, details) => {
        if (!next && !reducedMotion) details.preventUnmountOnClose();
        openRef.current = next;
        setUncontrolledOpen(next);
        onOpenChange?.(next);
      },
      children: [
        trigger && /* @__PURE__ */ jsx34(BaseDialog.Trigger, { render: trigger }),
        /* @__PURE__ */ jsxs23(BaseDialog.Portal, { children: [
          /* @__PURE__ */ jsx34(
            BaseDialog.Backdrop,
            {
              className: "b4-dialog__backdrop",
              render: /* @__PURE__ */ jsx34(
                OptionPopupSurface,
                {
                  open,
                  onExitComplete: () => {
                  }
                }
              )
            }
          ),
          /* @__PURE__ */ jsxs23(
            BaseDialog.Popup,
            {
              className: "b4-dialog__popup",
              render: /* @__PURE__ */ jsx34(
                OptionPopupSurface,
                {
                  open,
                  onExitComplete: () => {
                    if (!openRef.current) actionsRef.current?.unmount();
                  }
                }
              ),
              children: [
                /* @__PURE__ */ jsxs23("div", { className: "b4-dialog__header", children: [
                  /* @__PURE__ */ jsx34(BaseDialog.Title, { className: "b4-dialog__title", children: title }),
                  /* @__PURE__ */ jsx34(
                    BaseDialog.Close,
                    {
                      render: /* @__PURE__ */ jsx34(IconButton, { variant: "ghost", size: "sm", icon: CloseIcon, "aria-label": "Close" })
                    }
                  )
                ] }),
                description && /* @__PURE__ */ jsx34(BaseDialog.Description, { className: "b4-dialog__description", children: description }),
                /* @__PURE__ */ jsx34("div", { className: "b4-dialog__content", children })
              ]
            }
          )
        ] })
      ]
    }
  );
}

// src/components/AlertDialog/AlertDialog.tsx
import { useRef as useRef18, useState as useState15 } from "react";
import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { useReducedMotion as useReducedMotion20 } from "@b4/motion";
import { jsx as jsx35, jsxs as jsxs24 } from "react/jsx-runtime";
function AlertDialog({
  title,
  description,
  trigger,
  cancelLabel = "Cancel",
  confirmLabel,
  onConfirm,
  open: controlledOpen,
  onOpenChange
}) {
  const reducedMotion = useReducedMotion20();
  const [uncontrolledOpen, setUncontrolledOpen] = useState15(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const openRef = useRef18(open);
  const actionsRef = useRef18(null);
  function close() {
    setUncontrolledOpen(false);
    onOpenChange?.(false);
  }
  return /* @__PURE__ */ jsxs24(
    BaseAlertDialog.Root,
    {
      open,
      actionsRef,
      onOpenChange: (next, details) => {
        if (!next && !reducedMotion) details.preventUnmountOnClose();
        openRef.current = next;
        setUncontrolledOpen(next);
        onOpenChange?.(next);
      },
      children: [
        trigger && /* @__PURE__ */ jsx35(BaseAlertDialog.Trigger, { render: trigger }),
        /* @__PURE__ */ jsxs24(BaseAlertDialog.Portal, { children: [
          /* @__PURE__ */ jsx35(
            BaseAlertDialog.Backdrop,
            {
              className: "b4-dialog__backdrop",
              render: /* @__PURE__ */ jsx35(OptionPopupSurface, { open, onExitComplete: () => {
              } })
            }
          ),
          /* @__PURE__ */ jsxs24(
            BaseAlertDialog.Popup,
            {
              className: "b4-dialog__popup",
              render: /* @__PURE__ */ jsx35(
                OptionPopupSurface,
                {
                  open,
                  onExitComplete: () => {
                    if (!openRef.current) actionsRef.current?.unmount();
                  }
                }
              ),
              children: [
                /* @__PURE__ */ jsx35(BaseAlertDialog.Title, { className: "b4-dialog__title", children: title }),
                description && /* @__PURE__ */ jsx35(BaseAlertDialog.Description, { className: "b4-dialog__description", children: description }),
                /* @__PURE__ */ jsxs24("div", { className: "b4-alert-dialog__actions", children: [
                  /* @__PURE__ */ jsx35(Button, { variant: "secondary", onClick: close, children: cancelLabel }),
                  /* @__PURE__ */ jsx35(
                    Button,
                    {
                      variant: "destructive",
                      onClick: () => {
                        onConfirm();
                        close();
                      },
                      children: confirmLabel
                    }
                  )
                ] })
              ]
            }
          )
        ] })
      ]
    }
  );
}

// src/components/ContextMenu/ContextMenu.tsx
import { useState as useState16 } from "react";
import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import { jsx as jsx36, jsxs as jsxs25 } from "react/jsx-runtime";
function ContextMenu({ items, onSelect, children, className }) {
  const [open, setOpen] = useState16(false);
  return /* @__PURE__ */ jsxs25(BaseContextMenu.Root, { open, onOpenChange: (next) => setOpen(next), children: [
    /* @__PURE__ */ jsx36(BaseContextMenu.Trigger, { className, children }),
    /* @__PURE__ */ jsx36(BaseContextMenu.Portal, { children: /* @__PURE__ */ jsx36(BaseContextMenu.Positioner, { className: "b4-dropdown-menu__positioner", children: /* @__PURE__ */ jsx36(
      BaseContextMenu.Popup,
      {
        className: "b4-dropdown-menu__popup",
        render: /* @__PURE__ */ jsx36(OptionPopupSurface, { open, onExitComplete: () => {
        } }),
        children: items.map((item) => /* @__PURE__ */ jsx36(
          BaseContextMenu.Item,
          {
            disabled: item.disabled,
            onClick: () => onSelect(item.value),
            className: [
              "b4-dropdown-menu__item",
              item.destructive ? "b4-dropdown-menu__item--destructive" : ""
            ].filter(Boolean).join(" "),
            children: item.label
          },
          item.value
        ))
      }
    ) }) })
  ] });
}

// src/components/HoverCard/HoverCard.tsx
import { useRef as useRef19, useState as useState17 } from "react";
import { PreviewCard } from "@base-ui/react/preview-card";
import { useReducedMotion as useReducedMotion21 } from "@b4/motion";
import { jsx as jsx37, jsxs as jsxs26 } from "react/jsx-runtime";
function HoverCard({ children, trigger, side = "bottom" }) {
  const reducedMotion = useReducedMotion21();
  const [open, setOpen] = useState17(false);
  const openRef = useRef19(open);
  const actionsRef = useRef19(null);
  return /* @__PURE__ */ jsxs26(
    PreviewCard.Root,
    {
      open,
      actionsRef,
      onOpenChange: (next, details) => {
        if (!next && !reducedMotion) details.preventUnmountOnClose();
        openRef.current = next;
        setOpen(next);
      },
      children: [
        /* @__PURE__ */ jsx37(PreviewCard.Trigger, { render: trigger }),
        /* @__PURE__ */ jsx37(PreviewCard.Portal, { children: /* @__PURE__ */ jsx37(PreviewCard.Positioner, { side, className: "b4-hover-card__positioner", children: /* @__PURE__ */ jsx37(
          PreviewCard.Popup,
          {
            className: "b4-hover-card__popup",
            render: /* @__PURE__ */ jsx37(
              OptionPopupSurface,
              {
                open,
                onExitComplete: () => {
                  if (!openRef.current) actionsRef.current?.unmount();
                }
              }
            ),
            children
          }
        ) }) })
      ]
    }
  );
}

// src/components/Link/Link.tsx
import { forwardRef as forwardRef25 } from "react";
import { jsx as jsx38, jsxs as jsxs27 } from "react/jsx-runtime";
var Link = forwardRef25(function Link2({ tone = "accent", external = false, className, children, ...rest }, ref) {
  return /* @__PURE__ */ jsxs27(
    "a",
    {
      ref,
      className: ["b4-link", `b4-link--${tone}`, className ?? ""].filter(Boolean).join(" "),
      target: external ? "_blank" : void 0,
      rel: external ? "noopener noreferrer" : void 0,
      ...rest,
      children: [
        children,
        external && /* @__PURE__ */ jsx38(
          "svg",
          {
            className: "b4-link__icon",
            "aria-hidden": "true",
            viewBox: "0 0 16 16",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: 1.5,
            children: /* @__PURE__ */ jsx38("path", { d: "M6 3h7v7M13 3 3 13", strokeLinecap: "round", strokeLinejoin: "round" })
          }
        )
      ]
    }
  );
});

// src/components/StatusBadge/StatusBadge.tsx
import { forwardRef as forwardRef26 } from "react";
import { jsx as jsx39, jsxs as jsxs28 } from "react/jsx-runtime";
var dotToneByStatus = {
  online: "success",
  offline: "danger",
  degraded: "warning",
  idle: "neutral"
};
var StatusBadge = forwardRef26(function StatusBadge2({ status, children, className }, ref) {
  return /* @__PURE__ */ jsxs28("span", { ref, className: ["b4-status-badge", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsx39(
      "span",
      {
        className: `b4-status-badge__dot b4-status-badge__dot--${dotToneByStatus[status]}`,
        "aria-hidden": "true"
      }
    ),
    /* @__PURE__ */ jsx39("span", { className: "b4-status-badge__label", children })
  ] });
});

// src/components/Avatar/Avatar.tsx
import { forwardRef as forwardRef27, useState as useState18 } from "react";
import { jsx as jsx40 } from "react/jsx-runtime";
function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts.at(0);
  if (first === void 0) return "";
  const last = parts.at(-1);
  if (last === void 0 || first === last) return first.slice(0, 2).toUpperCase();
  return (first[0] + last[0]).toUpperCase();
}
var Avatar = forwardRef27(function Avatar2({ name, src, size = "md", className }, ref) {
  const [imageFailed, setImageFailed] = useState18(false);
  const showImage = Boolean(src) && !imageFailed;
  return /* @__PURE__ */ jsx40(
    "span",
    {
      ref,
      role: "img",
      "aria-label": name,
      className: ["b4-avatar", `b4-avatar--${size}`, className ?? ""].filter(Boolean).join(" "),
      children: showImage ? /* @__PURE__ */ jsx40(
        "img",
        {
          src,
          alt: "",
          className: "b4-avatar__image",
          onError: () => setImageFailed(true)
        }
      ) : /* @__PURE__ */ jsx40("span", { className: "b4-avatar__initials", "aria-hidden": "true", children: getInitials(name) })
    }
  );
});

// src/components/AvatarGroup/AvatarGroup.tsx
import { forwardRef as forwardRef28 } from "react";
import { jsx as jsx41, jsxs as jsxs29 } from "react/jsx-runtime";
var AvatarGroup = forwardRef28(function AvatarGroup2({ people, max = 4, size = "md", className }, ref) {
  const visible = people.slice(0, max);
  const overflow = people.length - visible.length;
  return /* @__PURE__ */ jsxs29(
    "div",
    {
      ref,
      className: ["b4-avatar-group", `b4-avatar-group--${size}`, className ?? ""].filter(Boolean).join(" "),
      children: [
        visible.map((person, i) => /* @__PURE__ */ jsx41("span", { className: "b4-avatar-group__item", children: /* @__PURE__ */ jsx41(Avatar, { name: person.name, src: person.src, size }) }, `${person.name}-${i}`)),
        overflow > 0 && /* @__PURE__ */ jsxs29(
          "span",
          {
            className: "b4-avatar-group__item b4-avatar-group__overflow",
            role: "img",
            "aria-label": `${overflow} more ${overflow === 1 ? "person" : "people"}`,
            children: [
              "+",
              overflow
            ]
          }
        )
      ]
    }
  );
});

// src/components/KeyboardShortcut/KeyboardShortcut.tsx
import { forwardRef as forwardRef29 } from "react";
import { jsx as jsx42 } from "react/jsx-runtime";
var KeyboardShortcut = forwardRef29(function KeyboardShortcut2({ keys, className }, ref) {
  return /* @__PURE__ */ jsx42("span", { ref, className: ["b4-keyboard-shortcut", className ?? ""].filter(Boolean).join(" "), children: keys.map((key, i) => /* @__PURE__ */ jsx42("kbd", { className: "b4-keyboard-shortcut__key", children: key }, `${key}-${i}`)) });
});

// src/components/ButtonGroup/ButtonGroup.tsx
import { forwardRef as forwardRef30 } from "react";
import { jsx as jsx43 } from "react/jsx-runtime";
var ButtonGroup = forwardRef30(function ButtonGroup2({ children, className, ...rest }, ref) {
  return /* @__PURE__ */ jsx43(
    "div",
    {
      ref,
      role: "group",
      className: ["b4-button-group", className ?? ""].filter(Boolean).join(" "),
      ...rest,
      children
    }
  );
});

// src/components/DropdownMenu/DropdownMenu.tsx
import { useRef as useRef20, useState as useState19 } from "react";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import { useReducedMotion as useReducedMotion22 } from "@b4/motion";
import { jsx as jsx44, jsxs as jsxs30 } from "react/jsx-runtime";
function DropdownMenu({ items, onSelect, trigger, className }) {
  const reducedMotion = useReducedMotion22();
  const [open, setOpen] = useState19(false);
  const openRef = useRef20(false);
  const actionsRef = useRef20(null);
  return /* @__PURE__ */ jsxs30(
    BaseMenu.Root,
    {
      open,
      actionsRef,
      onOpenChange: (next, details) => {
        if (!next && !reducedMotion) details.preventUnmountOnClose();
        openRef.current = next;
        setOpen(next);
      },
      children: [
        /* @__PURE__ */ jsx44(BaseMenu.Trigger, { render: trigger }),
        /* @__PURE__ */ jsx44(BaseMenu.Portal, { children: /* @__PURE__ */ jsx44(
          BaseMenu.Positioner,
          {
            side: "bottom",
            align: "end",
            sideOffset: () => Number.parseFloat(
              getComputedStyle(document.documentElement).getPropertyValue("--b4-space-2")
            ) || 0,
            className: "b4-dropdown-menu__positioner",
            children: /* @__PURE__ */ jsx44(
              BaseMenu.Popup,
              {
                className: ["b4-dropdown-menu__popup", className ?? ""].filter(Boolean).join(" "),
                render: /* @__PURE__ */ jsx44(
                  OptionPopupSurface,
                  {
                    open,
                    onExitComplete: () => {
                      if (!openRef.current) actionsRef.current?.unmount();
                    }
                  }
                ),
                children: items.map((item) => /* @__PURE__ */ jsx44(
                  BaseMenu.Item,
                  {
                    disabled: item.disabled,
                    onClick: () => onSelect(item.value),
                    className: [
                      "b4-dropdown-menu__item",
                      item.destructive ? "b4-dropdown-menu__item--destructive" : ""
                    ].filter(Boolean).join(" "),
                    children: item.label
                  },
                  item.value
                ))
              }
            )
          }
        ) })
      ]
    }
  );
}

// src/components/SplitButton/SplitButton.tsx
import { jsx as jsx45, jsxs as jsxs31 } from "react/jsx-runtime";
var ChevronIcon2 = /* @__PURE__ */ jsx45("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx45("path", { d: "m4 6 4 4 4-4", strokeLinecap: "round", strokeLinejoin: "round" }) });
function SplitButton({
  children,
  onClick,
  items,
  onSelect,
  variant = "secondary",
  size = "md",
  disabled = false,
  className
}) {
  return /* @__PURE__ */ jsxs31(
    "div",
    {
      role: "group",
      "aria-label": children,
      className: ["b4-button-group", className ?? ""].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsx45(Button, { variant, size, disabled, onClick, children }),
        /* @__PURE__ */ jsx45(
          DropdownMenu,
          {
            items,
            onSelect,
            trigger: /* @__PURE__ */ jsx45(
              IconButton,
              {
                variant,
                size,
                disabled,
                icon: ChevronIcon2,
                "aria-label": `More ${children} options`
              }
            )
          }
        )
      ]
    }
  );
}

// src/components/Breadcrumbs/Breadcrumbs.tsx
import { forwardRef as forwardRef31 } from "react";
import { jsx as jsx46, jsxs as jsxs32 } from "react/jsx-runtime";
var ChevronIcon3 = /* @__PURE__ */ jsx46("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": "true", children: /* @__PURE__ */ jsx46("path", { d: "m6 4 4 4-4 4", strokeLinecap: "round", strokeLinejoin: "round" }) });
var Breadcrumbs = forwardRef31(function Breadcrumbs2({ items, className, ...rest }, ref) {
  return /* @__PURE__ */ jsx46("nav", { ref, className: ["b4-breadcrumbs", className ?? ""].filter(Boolean).join(" "), ...rest, children: /* @__PURE__ */ jsx46("ol", { className: "b4-breadcrumbs__list", children: items.map((item, index) => {
    const isLast = index === items.length - 1;
    return /* @__PURE__ */ jsxs32("li", { className: "b4-breadcrumbs__item", children: [
      isLast ? /* @__PURE__ */ jsx46("span", { className: "b4-breadcrumbs__current", "aria-current": "page", children: item.label }) : item.href ? /* @__PURE__ */ jsx46(Link, { href: item.href, tone: "neutral", className: "b4-breadcrumbs__link", children: item.label }) : /* @__PURE__ */ jsx46("span", { className: "b4-breadcrumbs__text", children: item.label }),
      !isLast && /* @__PURE__ */ jsx46("span", { className: "b4-breadcrumbs__separator", "aria-hidden": "true", children: ChevronIcon3 })
    ] }, index);
  }) }) });
});

// src/components/Pagination/Pagination.tsx
import { forwardRef as forwardRef32 } from "react";
import { jsx as jsx47, jsxs as jsxs33 } from "react/jsx-runtime";
var PrevIcon = /* @__PURE__ */ jsx47("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx47("path", { d: "m10 4-4 4 4 4", strokeLinecap: "round", strokeLinejoin: "round" }) });
var NextIcon = /* @__PURE__ */ jsx47("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx47("path", { d: "m6 4 4 4-4 4", strokeLinecap: "round", strokeLinejoin: "round" }) });
function getVisiblePages(page, totalPages) {
  const pages = /* @__PURE__ */ new Set([1, totalPages, page, page - 1, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result = [];
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (i > 0 && current - sorted[i - 1] > 1) result.push("ellipsis");
    result.push(current);
  }
  return result;
}
var Pagination = forwardRef32(function Pagination2({ page, totalPages, onPageChange, className, ...rest }, ref) {
  const visiblePages = getVisiblePages(page, totalPages);
  return /* @__PURE__ */ jsxs33("nav", { ref, className: ["b4-pagination", className ?? ""].filter(Boolean).join(" "), ...rest, children: [
    /* @__PURE__ */ jsx47(
      IconButton,
      {
        variant: "ghost",
        size: "sm",
        icon: PrevIcon,
        "aria-label": "Previous page",
        disabled: page <= 1,
        onClick: () => onPageChange(page - 1)
      }
    ),
    visiblePages.map(
      (item, index) => item === "ellipsis" ? /* @__PURE__ */ jsx47("span", { className: "b4-pagination__ellipsis", "aria-hidden": "true", children: "\u2026" }, `ellipsis-${index}`) : /* @__PURE__ */ jsx47(
        "button",
        {
          type: "button",
          className: "b4-pagination__page",
          "aria-current": item === page ? "page" : void 0,
          onClick: () => onPageChange(item),
          children: item
        },
        item
      )
    ),
    /* @__PURE__ */ jsx47(
      IconButton,
      {
        variant: "ghost",
        size: "sm",
        icon: NextIcon,
        "aria-label": "Next page",
        disabled: page >= totalPages,
        onClick: () => onPageChange(page + 1)
      }
    )
  ] });
});

// src/components/Stepper/Stepper.tsx
import { forwardRef as forwardRef33 } from "react";
import { jsx as jsx48, jsxs as jsxs34 } from "react/jsx-runtime";
var CheckIcon = /* @__PURE__ */ jsx48("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": "true", children: /* @__PURE__ */ jsx48("path", { d: "m3 8 3.5 3.5L13 5", strokeLinecap: "round", strokeLinejoin: "round" }) });
var Stepper = forwardRef33(function Stepper2({ steps, activeStep, orientation = "horizontal", className, ...rest }, ref) {
  return /* @__PURE__ */ jsx48(
    "ol",
    {
      ref,
      className: [
        "b4-stepper",
        `b4-stepper--${orientation}`,
        className ?? ""
      ].filter(Boolean).join(" "),
      ...rest,
      children: steps.map((step, index) => {
        const status = index < activeStep ? "complete" : index === activeStep ? "active" : "upcoming";
        const isLast = index === steps.length - 1;
        return /* @__PURE__ */ jsxs34(
          "li",
          {
            className: `b4-stepper__step b4-stepper__step--${status}`,
            "aria-current": status === "active" ? "step" : void 0,
            children: [
              /* @__PURE__ */ jsx48("span", { className: "b4-stepper__marker", "aria-hidden": "true", children: status === "complete" ? CheckIcon : /* @__PURE__ */ jsx48("span", { className: "b4-stepper__marker-text", children: index + 1 }) }),
              /* @__PURE__ */ jsxs34("span", { className: "b4-stepper__content", children: [
                /* @__PURE__ */ jsx48("span", { className: "b4-stepper__label", children: step.label }),
                step.description && /* @__PURE__ */ jsx48("span", { className: "b4-stepper__description", children: step.description })
              ] }),
              !isLast && /* @__PURE__ */ jsx48("span", { className: "b4-stepper__connector", "aria-hidden": "true" })
            ]
          },
          step.label
        );
      })
    }
  );
});

// src/components/NavigationMenu/NavigationMenu.tsx
import { NavigationMenu as BaseNavigationMenu } from "@base-ui/react/navigation-menu";
import { jsx as jsx49, jsxs as jsxs35 } from "react/jsx-runtime";
function NavigationMenu({ sections, className, ...rest }) {
  return /* @__PURE__ */ jsxs35(BaseNavigationMenu.Root, { className: ["b4-navigation-menu", className ?? ""].filter(Boolean).join(" "), ...rest, children: [
    /* @__PURE__ */ jsx49(BaseNavigationMenu.List, { className: "b4-navigation-menu__list", children: sections.map((section) => /* @__PURE__ */ jsxs35(BaseNavigationMenu.Item, { className: "b4-navigation-menu__item", children: [
      /* @__PURE__ */ jsxs35(BaseNavigationMenu.Trigger, { className: "b4-navigation-menu__trigger", children: [
        /* @__PURE__ */ jsx49("span", { className: "b4-navigation-menu__trigger-text", children: section.label }),
        /* @__PURE__ */ jsx49(ChevronIcon4, {})
      ] }),
      /* @__PURE__ */ jsxs35(BaseNavigationMenu.Content, { className: "b4-navigation-menu__content", children: [
        /* @__PURE__ */ jsx49(
          "ul",
          {
            className: [
              "b4-navigation-menu__link-list",
              section.columns === 2 ? "b4-navigation-menu__link-list--cols-2" : ""
            ].filter(Boolean).join(" "),
            children: section.items.map((item) => /* @__PURE__ */ jsx49("li", { className: "b4-navigation-menu__link-item", children: /* @__PURE__ */ jsxs35(BaseNavigationMenu.Link, { href: item.href, className: "b4-navigation-menu__link", children: [
              item.icon && /* @__PURE__ */ jsx49("span", { className: "b4-navigation-menu__link-icon", children: item.icon }),
              /* @__PURE__ */ jsxs35("div", { className: "b4-navigation-menu__link-body", children: [
                /* @__PURE__ */ jsxs35("div", { className: "b4-navigation-menu__link-header", children: [
                  /* @__PURE__ */ jsx49("span", { className: "b4-navigation-menu__link-label", children: item.label }),
                  item.badge && (typeof item.badge === "string" ? /* @__PURE__ */ jsx49("span", { className: "b4-navigation-menu__link-badge", children: item.badge }) : item.badge)
                ] }),
                item.description && /* @__PURE__ */ jsx49("span", { className: "b4-navigation-menu__link-description", children: item.description })
              ] })
            ] }) }, item.href))
          }
        ),
        section.footer && /* @__PURE__ */ jsx49("div", { className: "b4-navigation-menu__footer", children: /* @__PURE__ */ jsxs35("a", { href: section.footer.href, className: "b4-navigation-menu__footer-link", children: [
          /* @__PURE__ */ jsx49("span", { children: section.footer.label }),
          /* @__PURE__ */ jsx49(ArrowRightIcon, {})
        ] }) })
      ] })
    ] }, section.label)) }),
    /* @__PURE__ */ jsx49(BaseNavigationMenu.Portal, { children: /* @__PURE__ */ jsx49(BaseNavigationMenu.Positioner, { className: "b4-navigation-menu__positioner", sideOffset: 8, children: /* @__PURE__ */ jsx49(BaseNavigationMenu.Popup, { className: "b4-navigation-menu__popup", children: /* @__PURE__ */ jsx49(BaseNavigationMenu.Viewport, { className: "b4-navigation-menu__viewport" }) }) }) })
  ] });
}
function ChevronIcon4() {
  return /* @__PURE__ */ jsx49(
    "svg",
    {
      className: "b4-navigation-menu__trigger-icon",
      viewBox: "0 0 16 16",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.75,
      "aria-hidden": "true",
      children: /* @__PURE__ */ jsx49("path", { d: "m4 6 4 4 4-4", strokeLinecap: "round", strokeLinejoin: "round" })
    }
  );
}
function ArrowRightIcon() {
  return /* @__PURE__ */ jsx49(
    "svg",
    {
      className: "b4-navigation-menu__footer-icon",
      viewBox: "0 0 16 16",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.5,
      "aria-hidden": "true",
      children: /* @__PURE__ */ jsx49("path", { d: "M3 8h10M9 4l4 4-4 4", strokeLinecap: "round", strokeLinejoin: "round" })
    }
  );
}

// src/components/Drawer/Drawer.tsx
import { useState as useState20 } from "react";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { jsx as jsx50, jsxs as jsxs36 } from "react/jsx-runtime";
var CloseIcon2 = /* @__PURE__ */ jsx50("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx50("path", { d: "M4 4l8 8M12 4l-8 8", strokeLinecap: "round" }) });
function Drawer({
  title,
  description,
  children,
  trigger,
  open: controlledOpen,
  defaultOpen,
  onOpenChange
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState20(defaultOpen ?? false);
  const open = controlledOpen ?? uncontrolledOpen;
  return /* @__PURE__ */ jsxs36(
    BaseDrawer.Root,
    {
      open,
      swipeDirection: "right",
      onOpenChange: (next) => {
        setUncontrolledOpen(next);
        onOpenChange?.(next);
      },
      children: [
        trigger && /* @__PURE__ */ jsx50(BaseDrawer.Trigger, { render: trigger }),
        /* @__PURE__ */ jsxs36(BaseDrawer.Portal, { children: [
          /* @__PURE__ */ jsx50(BaseDrawer.Backdrop, { className: "b4-drawer__backdrop" }),
          /* @__PURE__ */ jsx50(BaseDrawer.Viewport, { className: "b4-drawer__viewport", children: /* @__PURE__ */ jsxs36(BaseDrawer.Popup, { className: "b4-drawer__popup", children: [
            /* @__PURE__ */ jsxs36("div", { className: "b4-drawer__header", children: [
              /* @__PURE__ */ jsx50(BaseDrawer.Title, { className: "b4-drawer__title", children: title }),
              /* @__PURE__ */ jsx50(BaseDrawer.Close, { render: /* @__PURE__ */ jsx50(IconButton, { variant: "ghost", size: "sm", icon: CloseIcon2, "aria-label": "Close" }) })
            ] }),
            description && /* @__PURE__ */ jsx50(BaseDrawer.Description, { className: "b4-drawer__description", children: description }),
            /* @__PURE__ */ jsx50("div", { className: "b4-drawer__content", children })
          ] }) })
        ] })
      ]
    }
  );
}

// src/components/Sheet/Sheet.tsx
import { useState as useState21 } from "react";
import { Drawer as BaseDrawer2 } from "@base-ui/react/drawer";
import { jsx as jsx51, jsxs as jsxs37 } from "react/jsx-runtime";
var CloseIcon3 = /* @__PURE__ */ jsx51("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx51("path", { d: "M4 4l8 8M12 4l-8 8", strokeLinecap: "round" }) });
function Sheet({ title, description, children, trigger, open: controlledOpen, defaultOpen, onOpenChange }) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState21(defaultOpen ?? false);
  const open = controlledOpen ?? uncontrolledOpen;
  return /* @__PURE__ */ jsxs37(
    BaseDrawer2.Root,
    {
      open,
      swipeDirection: "down",
      onOpenChange: (next) => {
        setUncontrolledOpen(next);
        onOpenChange?.(next);
      },
      children: [
        trigger && /* @__PURE__ */ jsx51(BaseDrawer2.Trigger, { render: trigger }),
        /* @__PURE__ */ jsxs37(BaseDrawer2.Portal, { children: [
          /* @__PURE__ */ jsx51(BaseDrawer2.Backdrop, { className: "b4-drawer__backdrop" }),
          /* @__PURE__ */ jsx51(BaseDrawer2.Viewport, { className: "b4-drawer__viewport", children: /* @__PURE__ */ jsxs37(BaseDrawer2.Popup, { className: "b4-sheet__popup", children: [
            /* @__PURE__ */ jsx51("div", { className: "b4-sheet__grabber", "aria-hidden": "true" }),
            /* @__PURE__ */ jsxs37("div", { className: "b4-drawer__header", children: [
              /* @__PURE__ */ jsx51(BaseDrawer2.Title, { className: "b4-drawer__title", children: title }),
              /* @__PURE__ */ jsx51(BaseDrawer2.Close, { render: /* @__PURE__ */ jsx51(IconButton, { variant: "ghost", size: "sm", icon: CloseIcon3, "aria-label": "Close" }) })
            ] }),
            description && /* @__PURE__ */ jsx51(BaseDrawer2.Description, { className: "b4-drawer__description", children: description }),
            /* @__PURE__ */ jsx51("div", { className: "b4-drawer__content", children })
          ] }) })
        ] })
      ]
    }
  );
}

// src/components/CommandPalette/CommandPalette.tsx
import { useMemo as useMemo2, useRef as useRef21 } from "react";
import { Dialog as BaseDialog2 } from "@base-ui/react/dialog";
import { Combobox as BaseCombobox2 } from "@base-ui/react/combobox";
import { useReducedMotion as useReducedMotion23 } from "@b4/motion";
import { jsx as jsx52, jsxs as jsxs38 } from "react/jsx-runtime";
function CommandPalette({
  items,
  onSelect,
  open,
  onOpenChange,
  placeholder = "Type a command or search\u2026",
  emptyMessage = "No matching commands",
  ...rest
}) {
  const reducedMotion = useReducedMotion23();
  const openRef = useRef21(open);
  openRef.current = open;
  const actionsRef = useRef21(null);
  const collection = useMemo2(
    () => BaseCombobox2.createItems(items, {
      getValue: (item) => item.value,
      getLabel: (item) => item.label
    }),
    [items]
  );
  return /* @__PURE__ */ jsx52(
    BaseDialog2.Root,
    {
      open,
      actionsRef,
      onOpenChange: (next, details) => {
        if (!next && !reducedMotion) details.preventUnmountOnClose();
        onOpenChange(next);
      },
      children: /* @__PURE__ */ jsxs38(BaseDialog2.Portal, { children: [
        /* @__PURE__ */ jsx52(
          BaseDialog2.Backdrop,
          {
            className: "b4-command-palette__backdrop",
            render: /* @__PURE__ */ jsx52(OptionPopupSurface, { open, onExitComplete: () => {
            } })
          }
        ),
        /* @__PURE__ */ jsx52(
          BaseDialog2.Popup,
          {
            className: "b4-command-palette__popup",
            render: /* @__PURE__ */ jsx52(
              OptionPopupSurface,
              {
                open,
                onExitComplete: () => {
                  if (!openRef.current) actionsRef.current?.unmount();
                }
              }
            ),
            ...rest,
            children: /* @__PURE__ */ jsxs38(
              BaseCombobox2.Root,
              {
                items: collection,
                inline: true,
                open,
                onOpenChange: (next) => onOpenChange(next),
                onValueChange: (value) => {
                  if (value === null) return;
                  onSelect(value);
                  onOpenChange(false);
                },
                children: [
                  /* @__PURE__ */ jsx52(BaseCombobox2.Input, { autoFocus: true, placeholder, className: "b4-command-palette__input" }),
                  /* @__PURE__ */ jsx52(BaseCombobox2.Empty, { className: "b4-command-palette__empty", children: emptyMessage }),
                  /* @__PURE__ */ jsx52(BaseCombobox2.List, { className: "b4-command-palette__list", children: (item) => /* @__PURE__ */ jsxs38(
                    BaseCombobox2.Item,
                    {
                      value: item.value,
                      disabled: item.disabled,
                      className: "b4-command-palette__item",
                      children: [
                        /* @__PURE__ */ jsxs38("span", { className: "b4-command-palette__item-content", children: [
                          /* @__PURE__ */ jsx52("span", { className: "b4-command-palette__item-label", children: item.label }),
                          item.description && /* @__PURE__ */ jsx52("span", { className: "b4-command-palette__item-description", children: item.description })
                        ] }),
                        item.shortcut && /* @__PURE__ */ jsx52(KeyboardShortcut, { keys: item.shortcut })
                      ]
                    },
                    item.value
                  ) })
                ]
              }
            )
          }
        )
      ] })
    }
  );
}

// src/components/TreeView/TreeView.tsx
import { useMemo as useMemo3, useRef as useRef22, useState as useState22 } from "react";
import { jsx as jsx53, jsxs as jsxs39 } from "react/jsx-runtime";
var ChevronIcon5 = /* @__PURE__ */ jsx53("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": "true", children: /* @__PURE__ */ jsx53("path", { d: "m6 4 4 4-4 4", strokeLinecap: "round", strokeLinejoin: "round" }) });
function flattenVisible(nodes, expanded, parentId) {
  const rows = [];
  for (const node of nodes) {
    const hasChildren = !!node.children && node.children.length > 0;
    rows.push({ node, parentId, hasChildren });
    if (hasChildren && expanded.has(node.id)) {
      rows.push(...flattenVisible(node.children, expanded, node.id));
    }
  }
  return rows;
}
function TreeView({
  data,
  "aria-label": ariaLabel,
  defaultExpandedIds,
  selectedId: controlledSelectedId,
  defaultSelectedId,
  onSelectedIdChange,
  className
}) {
  const [expanded, setExpanded] = useState22(() => new Set(defaultExpandedIds ?? []));
  const [uncontrolledSelectedId, setUncontrolledSelectedId] = useState22(defaultSelectedId ?? null);
  const selectedId = controlledSelectedId ?? uncontrolledSelectedId;
  const rootRef = useRef22(null);
  const visibleRows = useMemo3(() => flattenVisible(data, expanded, null), [data, expanded]);
  const enabledRows = visibleRows.filter((row) => !row.node.disabled);
  const [focusedId, setFocusedId] = useState22(() => enabledRows[0]?.node.id ?? null);
  const focusedExists = visibleRows.some((row) => row.node.id === focusedId && !row.node.disabled);
  const effectiveFocusedId = focusedExists ? focusedId : enabledRows[0]?.node.id ?? null;
  function focusRow(id) {
    setFocusedId(id);
    rootRef.current?.querySelector(`[data-tree-id="${CSS.escape(id)}"]`)?.focus();
  }
  function selectRow(id) {
    setUncontrolledSelectedId(id);
    onSelectedIdChange?.(id);
  }
  function toggleExpanded(id, next) {
    setExpanded((prev) => {
      const copy = new Set(prev);
      const shouldExpand = next ?? !copy.has(id);
      if (shouldExpand) copy.add(id);
      else copy.delete(id);
      return copy;
    });
  }
  function handleKeyDown(event, row) {
    if (event.currentTarget !== event.target) return;
    const index = enabledRows.findIndex((r) => r.node.id === row.node.id);
    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        const next = enabledRows[index + 1];
        if (next) focusRow(next.node.id);
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        const prev = enabledRows[index - 1];
        if (prev) focusRow(prev.node.id);
        break;
      }
      case "ArrowRight": {
        event.preventDefault();
        if (row.hasChildren && !expanded.has(row.node.id)) {
          toggleExpanded(row.node.id, true);
        } else if (row.hasChildren) {
          const firstChild = row.node.children[0];
          if (firstChild) focusRow(firstChild.id);
        }
        break;
      }
      case "ArrowLeft": {
        event.preventDefault();
        if (row.hasChildren && expanded.has(row.node.id)) {
          toggleExpanded(row.node.id, false);
        } else if (row.parentId) {
          focusRow(row.parentId);
        }
        break;
      }
      case "Home": {
        event.preventDefault();
        const first = enabledRows[0];
        if (first) focusRow(first.node.id);
        break;
      }
      case "End": {
        event.preventDefault();
        const last = enabledRows[enabledRows.length - 1];
        if (last) focusRow(last.node.id);
        break;
      }
      case "Enter":
      case " ": {
        event.preventDefault();
        selectRow(row.node.id);
        break;
      }
      default:
        break;
    }
  }
  function renderNodes(nodes, level) {
    return nodes.map((node) => {
      const hasChildren = !!node.children && node.children.length > 0;
      const isExpanded = expanded.has(node.id);
      const row = { node, parentId: null, hasChildren };
      return /* @__PURE__ */ jsxs39(
        "li",
        {
          role: "treeitem",
          "data-tree-id": node.id,
          "aria-expanded": hasChildren ? isExpanded : void 0,
          "aria-selected": node.id === selectedId,
          "aria-disabled": node.disabled || void 0,
          tabIndex: node.id === effectiveFocusedId && !node.disabled ? 0 : -1,
          className: [
            "b4-tree-view__item",
            node.id === selectedId ? "b4-tree-view__item--selected" : "",
            node.disabled ? "b4-tree-view__item--disabled" : ""
          ].filter(Boolean).join(" "),
          style: { "--tree-level": level },
          onFocus: () => !node.disabled && setFocusedId(node.id),
          onClick: (event) => {
            event.stopPropagation();
            if (!node.disabled) selectRow(node.id);
          },
          onKeyDown: (event) => handleKeyDown(event, row),
          children: [
            /* @__PURE__ */ jsxs39("span", { className: "b4-tree-view__row", children: [
              hasChildren ? (
                // A `<span>`, not a `<button>`: the row itself (`role="treeitem"`,
                // already keyboard-operable via Right/Left) is the single real
                // control here. A second *focusable* element doing the same
                // thing would need its own accessible name, and that name gets
                // folded into the row's name-from-content, turning "src" into
                // "Collapse src" for every assistive-tech user — confirmed via
                // a real Chromium accessibility snapshot, not assumed. Staying
                // non-focusable keeps `aria-hidden` here valid (WAI-ARIA
                // forbids `aria-hidden` on a focusable element) while still
                // giving mouse users a precise click target.
                /* @__PURE__ */ jsx53(
                  "span",
                  {
                    className: "b4-tree-view__disclosure",
                    "aria-hidden": "true",
                    onClick: (event) => {
                      event.stopPropagation();
                      toggleExpanded(node.id);
                    },
                    children: ChevronIcon5
                  }
                )
              ) : /* @__PURE__ */ jsx53("span", { className: "b4-tree-view__disclosure-spacer", "aria-hidden": "true" }),
              /* @__PURE__ */ jsx53("span", { className: "b4-tree-view__label", children: node.label })
            ] }),
            hasChildren && isExpanded && /* @__PURE__ */ jsx53("ul", { role: "group", className: "b4-tree-view__group", children: renderNodes(node.children, level + 1) })
          ]
        },
        node.id
      );
    });
  }
  return /* @__PURE__ */ jsx53("ul", { ref: rootRef, role: "tree", "aria-label": ariaLabel, className: ["b4-tree-view", className ?? ""].filter(Boolean).join(" "), children: renderNodes(data, 0) });
}

// src/components/DatePicker/DatePicker.tsx
import { useEffect as useEffect4, useId as useId5, useRef as useRef23, useState as useState23 } from "react";

// src/internal/PickerTrigger.tsx
import { forwardRef as forwardRef34, useId as useId4 } from "react";
import { Field as Field2 } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { jsx as jsx54, jsxs as jsxs40 } from "react/jsx-runtime";
var PickerTrigger = forwardRef34(
  function PickerTrigger2({ children, startIcon, placeholder, disabled, className, ...props }, ref) {
    const valueId = useId4();
    return /* @__PURE__ */ jsx54(
      Field2.Control,
      {
        ref,
        disabled,
        render: (fieldProps) => /* @__PURE__ */ jsxs40(
          "button",
          {
            ...mergeProps(
              fieldProps,
              props
            ),
            type: "button",
            "aria-labelledby": [fieldProps["aria-labelledby"], valueId].filter(Boolean).join(" "),
            className: `b4-select ${className ?? ""}`.trimEnd(),
            children: [
              startIcon,
              /* @__PURE__ */ jsx54(
                "span",
                {
                  className: "b4-select__value",
                  id: valueId,
                  "data-placeholder": placeholder || void 0,
                  children
                }
              ),
              /* @__PURE__ */ jsx54("span", { className: "b4-select__icon", "aria-hidden": "true", children: /* @__PURE__ */ jsx54("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ jsx54("path", { d: "m7 10 5 5 5-5" }) }) })
            ]
          }
        )
      }
    );
  }
);

// src/internal/monthGrid.ts
var WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
var monthYearFormatter = new Intl.DateTimeFormat(void 0, { month: "long", year: "numeric" });
var dateFormatter = new Intl.DateTimeFormat(void 0, { dateStyle: "medium" });
function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function addMonths(date, count) {
  return new Date(date.getFullYear(), date.getMonth() + count, 1);
}
function addDays(date, count) {
  const next = new Date(date);
  next.setDate(next.getDate() + count);
  return next;
}
function buildMonthGrid(anchor) {
  const firstOfMonth = startOfMonth(anchor);
  const gridStart = addDays(firstOfMonth, -firstOfMonth.getDay());
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
}

// src/components/DatePicker/DatePicker.tsx
import { jsx as jsx55, jsxs as jsxs41 } from "react/jsx-runtime";
function isOutOfRange(date, minDate, maxDate) {
  if (minDate && date < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())) return true;
  if (maxDate && date > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate())) return true;
  return false;
}
function DatePicker({
  label,
  hideLabel,
  hint,
  error,
  disabled = false,
  required = false,
  placeholder = "Select a date",
  value: controlledValue,
  defaultValue,
  onValueChange,
  minDate,
  maxDate,
  className
}) {
  const [uncontrolledValue, setUncontrolledValue] = useState23(defaultValue ?? null);
  const value = controlledValue !== void 0 ? controlledValue : uncontrolledValue;
  const [open, setOpen] = useState23(false);
  const [visibleMonth, setVisibleMonth] = useState23(() => startOfMonth(value ?? /* @__PURE__ */ new Date()));
  const [focusedDate, setFocusedDate] = useState23(() => value ?? /* @__PURE__ */ new Date());
  const gridRef = useRef23(null);
  const focusDay = useRef23(false);
  const gridId = useId5();
  function commit(date) {
    if (isOutOfRange(date, minDate, maxDate)) return;
    if (controlledValue === void 0) setUncontrolledValue(date);
    onValueChange?.(date);
    setOpen(false);
  }
  useEffect4(() => {
    if (!open || !focusDay.current) return;
    focusDay.current = false;
    gridRef.current?.querySelector(`[data-date="${focusedDate.toDateString()}"]`)?.focus();
  }, [focusedDate, open]);
  function moveFocus(next) {
    focusDay.current = true;
    setFocusedDate(next);
    if (next.getMonth() !== visibleMonth.getMonth() || next.getFullYear() !== visibleMonth.getFullYear()) {
      setVisibleMonth(startOfMonth(next));
    }
  }
  function changeVisibleMonth(offset) {
    const month = addMonths(visibleMonth, offset);
    setVisibleMonth(month);
    setFocusedDate(month);
  }
  function handleGridKeyDown(event) {
    const deltas = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7
    };
    if (event.key in deltas) {
      event.preventDefault();
      moveFocus(addDays(focusedDate, deltas[event.key]));
      return;
    }
    if (event.key === "PageUp") {
      event.preventDefault();
      moveFocus(addMonths(focusedDate, -1));
      return;
    }
    if (event.key === "PageDown") {
      event.preventDefault();
      moveFocus(addMonths(focusedDate, 1));
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      moveFocus(addDays(focusedDate, -focusedDate.getDay()));
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      moveFocus(addDays(focusedDate, 6 - focusedDate.getDay()));
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      commit(focusedDate);
    }
  }
  const grid = buildMonthGrid(visibleMonth);
  return /* @__PURE__ */ jsx55(Field, { label, hideLabel, hint, error, disabled, required, className, children: /* @__PURE__ */ jsx55(
    Popover,
    {
      open,
      initialFocus: (interaction) => {
        if (interaction === "touch") return true;
        return gridRef.current?.querySelector('button[tabindex="0"]') ?? true;
      },
      onOpenChange: (next) => {
        setOpen(next);
        if (next) {
          let anchor = value ?? /* @__PURE__ */ new Date();
          if (minDate && isOutOfRange(anchor, minDate)) anchor = minDate;
          if (maxDate && isOutOfRange(anchor, void 0, maxDate)) anchor = maxDate;
          setFocusedDate(anchor);
          setVisibleMonth(startOfMonth(anchor));
        }
      },
      title: label,
      trigger: /* @__PURE__ */ jsx55(PickerTrigger, { disabled, placeholder: !value, children: value ? dateFormatter.format(value) : placeholder }),
      children: /* @__PURE__ */ jsxs41("div", { className: "b4-date-picker__calendar", children: [
        /* @__PURE__ */ jsxs41("div", { className: "b4-date-picker__header", children: [
          /* @__PURE__ */ jsx55(
            IconButton,
            {
              variant: "ghost",
              size: "sm",
              "aria-label": "Previous month",
              onClick: () => changeVisibleMonth(-1),
              icon: /* @__PURE__ */ jsx55(ChevronIcon6, { direction: "left" })
            }
          ),
          /* @__PURE__ */ jsx55("span", { id: gridId, className: "b4-date-picker__month-label", "aria-live": "polite", children: monthYearFormatter.format(visibleMonth) }),
          /* @__PURE__ */ jsx55(
            IconButton,
            {
              variant: "ghost",
              size: "sm",
              "aria-label": "Next month",
              onClick: () => changeVisibleMonth(1),
              icon: /* @__PURE__ */ jsx55(ChevronIcon6, { direction: "right" })
            }
          )
        ] }),
        /* @__PURE__ */ jsxs41(
          "div",
          {
            ref: gridRef,
            role: "grid",
            "aria-labelledby": gridId,
            className: "b4-date-picker__grid",
            onKeyDown: handleGridKeyDown,
            children: [
              /* @__PURE__ */ jsx55("div", { role: "row", className: "b4-date-picker__weekday-row", children: WEEKDAY_LABELS.map((day) => /* @__PURE__ */ jsx55("span", { role: "columnheader", className: "b4-date-picker__weekday", children: day }, day)) }),
              Array.from({ length: 6 }, (_, week) => /* @__PURE__ */ jsx55("div", { role: "row", className: "b4-date-picker__week", children: grid.slice(week * 7, week * 7 + 7).map((date) => {
                const isCurrentMonth = date.getMonth() === visibleMonth.getMonth();
                const isSelected = value ? sameDay(date, value) : false;
                const isFocusTarget = sameDay(date, focusedDate);
                const outOfRange = isOutOfRange(date, minDate, maxDate);
                return /* @__PURE__ */ jsx55("span", { role: "gridcell", "aria-selected": isSelected, className: "b4-date-picker__cell", children: /* @__PURE__ */ jsx55(
                  "button",
                  {
                    type: "button",
                    "data-date": date.toDateString(),
                    "aria-label": dateFormatter.format(date),
                    tabIndex: isFocusTarget ? 0 : -1,
                    "aria-disabled": outOfRange || void 0,
                    "aria-current": sameDay(date, /* @__PURE__ */ new Date()) ? "date" : void 0,
                    className: [
                      "b4-date-picker__day",
                      !isCurrentMonth ? "b4-date-picker__day--outside" : "",
                      isSelected ? "b4-date-picker__day--selected" : "",
                      outOfRange ? "b4-date-picker__day--disabled" : ""
                    ].filter(Boolean).join(" "),
                    onClick: () => commit(date),
                    onFocus: () => setFocusedDate(date),
                    children: date.getDate()
                  }
                ) }, date.toDateString());
              }) }, week))
            ]
          }
        )
      ] })
    }
  ) });
}
function ChevronIcon6({ direction }) {
  return /* @__PURE__ */ jsx55("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": "true", children: /* @__PURE__ */ jsx55(
    "path",
    {
      d: direction === "left" ? "m10 4-4 4 4 4" : "m6 4 4 4-4 4",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }
  ) });
}

// src/components/TimePicker/TimePicker.tsx
import { useRef as useRef24, useState as useState24 } from "react";
import { NumberField as BaseNumberField2 } from "@base-ui/react/number-field";
import { jsx as jsx56, jsxs as jsxs42 } from "react/jsx-runtime";
var MinusIcon2 = /* @__PURE__ */ jsx56("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx56("path", { d: "M3 8h10", strokeLinecap: "round" }) });
var PlusIcon2 = /* @__PURE__ */ jsx56("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx56("path", { d: "M8 3v10M3 8h10", strokeLinecap: "round" }) });
function to12Hour(hours24) {
  const meridiem = hours24 >= 12 ? "PM" : "AM";
  const hour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return { hour12, meridiem };
}
function from12Hour(hour12, meridiem) {
  if (meridiem === "AM") return hour12 === 12 ? 0 : hour12;
  return hour12 === 12 ? 12 : hour12 + 12;
}
function TimePicker({
  label,
  hideLabel,
  hint,
  error,
  disabled = false,
  required = false,
  value,
  defaultValue,
  onValueChange,
  use24Hour = false,
  className
}) {
  const stepChangeHours = useRef24(false);
  const stepChangeMinutes = useRef24(false);
  const [uncontrolledValue, setUncontrolledValue] = useState24(
    defaultValue ?? { hours: 0, minutes: 0 }
  );
  const current = value ?? uncontrolledValue;
  const { hour12, meridiem } = to12Hour(current.hours);
  function emit(next) {
    setUncontrolledValue(next);
    onValueChange?.(next);
  }
  const STEP_REASONS = [
    "increment-press",
    "decrement-press",
    "keyboard",
    "scrub",
    "wheel"
  ];
  return /* @__PURE__ */ jsx56(
    Field,
    {
      label,
      hideLabel,
      hint,
      error,
      disabled,
      required,
      className,
      children: /* @__PURE__ */ jsxs42("div", { className: "b4-time-picker__row", children: [
        /* @__PURE__ */ jsxs42("div", { className: "b4-time-picker__segments", role: "group", "aria-label": label, children: [
          /* @__PURE__ */ jsx56(
            BaseNumberField2.Root,
            {
              min: use24Hour ? 0 : 1,
              max: use24Hour ? 23 : 12,
              value: use24Hour ? current.hours : hour12,
              format: { minimumIntegerDigits: 2 },
              disabled,
              required,
              onValueChange: (next, details) => {
                if (next === null) return;
                stepChangeHours.current = STEP_REASONS.includes(details.reason);
                emit({
                  hours: use24Hour ? next : from12Hour(next, meridiem),
                  minutes: current.minutes
                });
              },
              children: /* @__PURE__ */ jsxs42(
                BaseNumberField2.Group,
                {
                  render: /* @__PURE__ */ jsx56(FieldControl, { disabled }),
                  className: [
                    "b4-text-field__control",
                    "b4-time-picker__segment",
                    error ? "b4-text-field__control--error" : ""
                  ].filter(Boolean).join(" "),
                  children: [
                    /* @__PURE__ */ jsx56(
                      BaseNumberField2.Decrement,
                      {
                        render: (props, state) => /* @__PURE__ */ jsx56(
                          IconButton,
                          {
                            ...motionCompatibleProps(props),
                            variant: "ghost",
                            size: "sm",
                            className: "b4-field-action",
                            "aria-label": "Decrease hours",
                            icon: MinusIcon2,
                            disabled: state.disabled
                          }
                        )
                      }
                    ),
                    /* @__PURE__ */ jsx56(
                      BaseNumberField2.Input,
                      {
                        "aria-label": "Hours",
                        className: "b4-time-picker__input",
                        render: (props, state) => /* @__PURE__ */ jsx56(
                          SteppingInput,
                          {
                            ...motionCompatibleProps(props),
                            "aria-labelledby": void 0,
                            numericValue: state.value,
                            stepChange: stepChangeHours.current
                          }
                        )
                      }
                    ),
                    /* @__PURE__ */ jsx56(
                      BaseNumberField2.Increment,
                      {
                        render: (props, state) => /* @__PURE__ */ jsx56(
                          IconButton,
                          {
                            ...motionCompatibleProps(props),
                            variant: "ghost",
                            size: "sm",
                            className: "b4-field-action",
                            "aria-label": "Increase hours",
                            icon: PlusIcon2,
                            disabled: state.disabled
                          }
                        )
                      }
                    )
                  ]
                }
              )
            }
          ),
          /* @__PURE__ */ jsx56("span", { className: "b4-time-picker__separator", "aria-hidden": "true", children: ":" }),
          /* @__PURE__ */ jsx56(
            BaseNumberField2.Root,
            {
              min: 0,
              max: 59,
              value: current.minutes,
              format: { minimumIntegerDigits: 2 },
              disabled,
              required,
              onValueChange: (next, details) => {
                if (next === null) return;
                stepChangeMinutes.current = STEP_REASONS.includes(details.reason);
                emit({ hours: current.hours, minutes: next });
              },
              children: /* @__PURE__ */ jsxs42(
                BaseNumberField2.Group,
                {
                  render: /* @__PURE__ */ jsx56(FieldControl, { disabled }),
                  className: [
                    "b4-text-field__control",
                    "b4-time-picker__segment",
                    error ? "b4-text-field__control--error" : ""
                  ].filter(Boolean).join(" "),
                  children: [
                    /* @__PURE__ */ jsx56(
                      BaseNumberField2.Decrement,
                      {
                        render: (props, state) => /* @__PURE__ */ jsx56(
                          IconButton,
                          {
                            ...motionCompatibleProps(props),
                            variant: "ghost",
                            size: "sm",
                            className: "b4-field-action",
                            "aria-label": "Decrease minutes",
                            icon: MinusIcon2,
                            disabled: state.disabled
                          }
                        )
                      }
                    ),
                    /* @__PURE__ */ jsx56(
                      BaseNumberField2.Input,
                      {
                        "aria-label": "Minutes",
                        className: "b4-time-picker__input",
                        render: (props, state) => /* @__PURE__ */ jsx56(
                          SteppingInput,
                          {
                            ...motionCompatibleProps(props),
                            "aria-labelledby": void 0,
                            numericValue: state.value,
                            stepChange: stepChangeMinutes.current
                          }
                        )
                      }
                    ),
                    /* @__PURE__ */ jsx56(
                      BaseNumberField2.Increment,
                      {
                        render: (props, state) => /* @__PURE__ */ jsx56(
                          IconButton,
                          {
                            ...motionCompatibleProps(props),
                            variant: "ghost",
                            size: "sm",
                            className: "b4-field-action",
                            "aria-label": "Increase minutes",
                            icon: PlusIcon2,
                            disabled: state.disabled
                          }
                        )
                      }
                    )
                  ]
                }
              )
            }
          )
        ] }),
        !use24Hour && /* @__PURE__ */ jsx56(
          SegmentedControl,
          {
            "aria-label": "AM or PM",
            size: "sm",
            disabled,
            value: meridiem,
            items: [
              { value: "AM", label: "AM" },
              { value: "PM", label: "PM" }
            ],
            onValueChange: (nextMeridiem) => {
              emit({ hours: from12Hour(hour12, nextMeridiem), minutes: current.minutes });
            }
          }
        )
      ] })
    }
  );
}

// src/components/ColorPicker/ColorPicker.tsx
import { useRef as useRef25, useState as useState25 } from "react";
import { Slider as BaseSlider2 } from "@base-ui/react/slider";
import { jsx as jsx57, jsxs as jsxs43 } from "react/jsx-runtime";
function hsvToRgb({ h, s, v }) {
  const sat = s / 100;
  const val = v / 100;
  const c = val * sat;
  const x = c * (1 - Math.abs(h / 60 % 2 - 1));
  const m = val - c;
  const [r1, g1, b1] = h < 60 || h === 360 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r1 + m) * 255), Math.round((g1 + m) * 255), Math.round((b1 + m) * 255)];
}
function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = 60 * ((gn - bn) / delta % 6);
    else if (max === gn) h = 60 * ((bn - rn) / delta + 2);
    else h = 60 * ((rn - gn) / delta + 4);
  }
  if (h < 0) h += 360;
  const s = max === 0 ? 0 : delta / max * 100;
  const v = max * 100;
  return { h, s, v };
}
function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0")).join("")}`;
}
function hexToRgb(hex) {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const n = Number.parseInt(match[1], 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function hsvToHex(hsv) {
  return rgbToHex(...hsvToRgb(hsv));
}
function hexToHsv(hex) {
  const rgb = hexToRgb(hex);
  return rgb ? rgbToHsv(...rgb) : null;
}
function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}
function ColorPicker({
  label,
  hideLabel,
  hint,
  error,
  disabled = false,
  required = false,
  value,
  defaultValue,
  onValueChange,
  className
}) {
  const [uncontrolledHex, setUncontrolledHex] = useState25(defaultValue ?? "#3366cc");
  const hex = value ?? uncontrolledHex;
  const [lastEdit, setLastEdit] = useState25();
  const [draft, setDraft] = useState25();
  const [preview, setPreview] = useState25();
  const [open, setOpen] = useState25(false);
  const areaRef = useRef25(null);
  const pointer = useRef25(null);
  const selected = lastEdit?.hex === hex ? lastEdit.hsv : hexToHsv(hex);
  const hsv = preview ?? selected ?? { h: 220, s: 60, v: 80 };
  const hexInput = draft?.source === hex ? draft.text : hex;
  function commit(next) {
    const nextHex = hsvToHex(next);
    setLastEdit({ hex: nextHex, hsv: next });
    setDraft(void 0);
    if (value === void 0) setUncontrolledHex(nextHex);
    if (nextHex !== hex) onValueChange?.(nextHex);
  }
  function commitHexText(text) {
    const next = hexToHsv(text);
    if (next) {
      commit(next.s === 0 ? { ...next, h: hsv.h } : next);
    } else {
      setDraft({ source: hex, text });
    }
  }
  function colorAt(clientX, clientY) {
    const rect = areaRef.current?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return;
    const s = clamp((clientX - rect.left) / rect.width * 100, 0, 100);
    const v = clamp(100 - (clientY - rect.top) / rect.height * 100, 0, 100);
    return { h: hsv.h, s, v };
  }
  function handleAreaPointerDown(event) {
    if (disabled || event.button !== 0 || pointer.current !== null) return;
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setPreview(colorAt(event.clientX, event.clientY));
  }
  function cancelPreview() {
    pointer.current = null;
    setPreview(void 0);
  }
  function handleAreaKeyDown(event) {
    if (disabled || pointer.current !== null) return;
    const STEP2 = event.shiftKey ? 10 : 2;
    const deltas = {
      ArrowLeft: [-STEP2, 0],
      ArrowRight: [STEP2, 0],
      ArrowUp: [0, STEP2],
      ArrowDown: [0, -STEP2]
    };
    if (event.key in deltas) {
      event.preventDefault();
      const [ds, dv] = deltas[event.key];
      commit({ h: hsv.h, s: clamp(hsv.s + ds, 0, 100), v: clamp(hsv.v + dv, 0, 100) });
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      commit({ h: hsv.h, s: 0, v: hsv.v });
    }
    if (event.key === "End") {
      event.preventDefault();
      commit({ h: hsv.h, s: 100, v: hsv.v });
    }
  }
  const pureHueHex = hsvToHex({ h: hsv.h, s: 100, v: 100 });
  return /* @__PURE__ */ jsx57(Field, { label, hideLabel, hint, error, disabled, required, className, children: /* @__PURE__ */ jsx57(
    Popover,
    {
      title: label,
      open,
      onOpenChange: (next) => {
        setOpen(next);
        if (!next) {
          cancelPreview();
          setDraft(void 0);
        }
      },
      trigger: /* @__PURE__ */ jsx57(
        PickerTrigger,
        {
          disabled,
          className: "b4-color-picker__trigger",
          startIcon: /* @__PURE__ */ jsx57("span", { className: "b4-color-picker__swatch", style: { backgroundColor: hex }, "aria-hidden": "true" }),
          children: hex
        }
      ),
      children: /* @__PURE__ */ jsxs43("div", { className: "b4-color-picker__panel", children: [
        /* @__PURE__ */ jsxs43(
          "div",
          {
            ref: areaRef,
            className: "b4-color-picker__area",
            style: { backgroundColor: pureHueHex },
            onPointerDown: handleAreaPointerDown,
            onPointerMove: (event) => {
              if (!disabled && pointer.current === event.pointerId) {
                setPreview(colorAt(event.clientX, event.clientY));
              }
            },
            onPointerUp: (event) => {
              if (pointer.current !== event.pointerId) return;
              const next = colorAt(event.clientX, event.clientY);
              cancelPreview();
              if (next && !disabled) commit(next);
            },
            onLostPointerCapture: (event) => {
              if (pointer.current === event.pointerId) cancelPreview();
            },
            children: [
              /* @__PURE__ */ jsx57("div", { className: "b4-color-picker__area-white" }),
              /* @__PURE__ */ jsx57("div", { className: "b4-color-picker__area-black" }),
              /* @__PURE__ */ jsx57(
                "div",
                {
                  role: "slider",
                  tabIndex: disabled ? -1 : 0,
                  "aria-label": "Saturation and brightness",
                  "aria-valuenow": Math.round(hsv.s),
                  "aria-valuetext": `Saturation ${Math.round(hsv.s)}%, brightness ${Math.round(hsv.v)}%`,
                  className: "b4-color-picker__area-thumb",
                  style: { left: `${hsv.s}%`, top: `${100 - hsv.v}%`, backgroundColor: preview ? hsvToHex(preview) : hex },
                  onKeyDown: handleAreaKeyDown
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ jsx57(
          BaseSlider2.Root,
          {
            value: hsv.h,
            min: 0,
            max: 360,
            disabled,
            onValueChange: (next) => commit({ h: next, s: hsv.s, v: hsv.v }),
            children: /* @__PURE__ */ jsx57(BaseSlider2.Control, { className: "b4-color-picker__hue-control", children: /* @__PURE__ */ jsx57(BaseSlider2.Track, { className: "b4-color-picker__hue-track", children: /* @__PURE__ */ jsx57(
              BaseSlider2.Thumb,
              {
                "aria-label": "Hue",
                className: "b4-color-picker__hue-thumb",
                style: { backgroundColor: pureHueHex }
              }
            ) }) })
          }
        ),
        /* @__PURE__ */ jsx57(
          TextField,
          {
            label: "Hex color",
            hideLabel: true,
            value: hexInput,
            onValueChange: commitHexText,
            disabled,
            className: "b4-color-picker__hex-field"
          }
        )
      ] })
    }
  ) });
}

// src/components/FileUpload/FileUpload.tsx
import { useRef as useRef26, useState as useState26 } from "react";
import { Field as BaseField4 } from "@base-ui/react/field";
import { jsx as jsx58, jsxs as jsxs44 } from "react/jsx-runtime";
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function matchesAccept(file, accept) {
  const patterns = accept.toLowerCase().split(",").map((p) => p.trim()).filter(Boolean);
  if (patterns.length === 0) return true;
  return patterns.some((pattern) => {
    if (pattern.startsWith(".")) return file.name.toLowerCase().endsWith(pattern);
    if (pattern.endsWith("/*")) return file.type.toLowerCase().startsWith(pattern.slice(0, -1));
    return file.type.toLowerCase() === pattern;
  });
}
var RemoveIcon = /* @__PURE__ */ jsx58("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx58("path", { d: "M4 4l8 8M12 4l-8 8", strokeLinecap: "round" }) });
function FileUpload({
  label,
  hideLabel,
  hint,
  error,
  disabled = false,
  required = false,
  accept,
  maxSizeBytes,
  maxFiles,
  multiple = true,
  value,
  defaultValue,
  onValueChange,
  className
}) {
  const [uncontrolledFiles, setUncontrolledFiles] = useState26(() => [...defaultValue ?? []]);
  const files = value ?? uncontrolledFiles;
  const [rejections, setRejections] = useState26([]);
  const [dragActive, setDragActive] = useState26(false);
  const inputRef = useRef26(null);
  function applyFiles(incoming) {
    if (!incoming || incoming.length === 0) return;
    const accepted = [];
    const rejected = [];
    for (const file of Array.from(incoming)) {
      if (accept && !matchesAccept(file, accept)) {
        rejected.push(`${file.name}: not an accepted file type`);
        continue;
      }
      if (maxSizeBytes !== void 0 && file.size > maxSizeBytes) {
        rejected.push(`${file.name}: exceeds ${formatBytes(maxSizeBytes)}`);
        continue;
      }
      accepted.push(file);
    }
    let next = multiple ? [...files, ...accepted] : accepted.slice(0, 1);
    if (maxFiles !== void 0 && Number.isFinite(maxFiles)) {
      const limit = Math.max(0, Math.floor(maxFiles));
      const capacity = multiple ? Math.max(0, limit - files.length) : limit;
      const overflow = Math.max(0, (multiple ? accepted.length : next.length) - capacity);
      if (overflow) {
        rejected.push(`${overflow} file${overflow === 1 ? "" : "s"} skipped: limit is ${limit}`);
        next = next.slice(0, multiple ? files.length + capacity : capacity);
      }
    }
    setRejections(rejected);
    if (multiple ? next.length > files.length : next.length > 0) {
      if (value === void 0) setUncontrolledFiles(next);
    } else {
      next = [...files];
    }
    onValueChange?.(next);
    if (inputRef.current) inputRef.current.value = "";
  }
  function removeFile(index) {
    const next = files.filter((_, i) => i !== index);
    if (value === void 0) setUncontrolledFiles(next);
    onValueChange?.(next);
  }
  return /* @__PURE__ */ jsxs44(Field, { label, hideLabel, hint, error, disabled, required, className, children: [
    /* @__PURE__ */ jsxs44(
      "div",
      {
        className: ["b4-file-upload__dropzone", dragActive ? "b4-file-upload__dropzone--active" : ""].filter(Boolean).join(" "),
        onDragEnter: (event) => {
          event.preventDefault();
          if (!disabled) setDragActive(true);
        },
        onDragOver: (event) => event.preventDefault(),
        onDragLeave: (event) => {
          if (event.currentTarget.contains(event.relatedTarget)) return;
          setDragActive(false);
        },
        onDrop: (event) => {
          event.preventDefault();
          setDragActive(false);
          if (disabled) return;
          applyFiles(event.dataTransfer.files);
        },
        children: [
          /* @__PURE__ */ jsx58(
            BaseField4.Control,
            {
              render: /* @__PURE__ */ jsx58(
                "input",
                {
                  ref: inputRef,
                  type: "file",
                  accept,
                  multiple,
                  className: "b4-file-upload__input",
                  onChange: (event) => applyFiles(event.target.files)
                }
              ),
              disabled,
              required: required && files.length === 0
            }
          ),
          /* @__PURE__ */ jsxs44("p", { className: "b4-file-upload__instructions", children: [
            /* @__PURE__ */ jsx58("strong", { children: "Drag files here" }),
            " or click to browse"
          ] })
        ]
      }
    ),
    rejections.length > 0 && /* @__PURE__ */ jsx58("ul", { className: "b4-file-upload__rejections", role: "alert", children: rejections.map((message, index) => /* @__PURE__ */ jsx58("li", { children: message }, `${index}-${message}`)) }),
    files.length > 0 && /* @__PURE__ */ jsx58("ul", { className: "b4-file-upload__list", children: files.map((file, index) => /* @__PURE__ */ jsxs44("li", { className: "b4-file-upload__item", children: [
      /* @__PURE__ */ jsx58("span", { className: "b4-file-upload__item-name", children: file.name }),
      /* @__PURE__ */ jsx58("span", { className: "b4-file-upload__item-size", children: formatBytes(file.size) }),
      /* @__PURE__ */ jsx58(
        IconButton,
        {
          variant: "ghost",
          size: "sm",
          "aria-label": `Remove ${file.name}`,
          icon: RemoveIcon,
          disabled,
          onClick: () => removeFile(index)
        }
      )
    ] }, `${file.name}-${file.lastModified}-${index}`)) })
  ] });
}

// src/components/Spinner/Spinner.tsx
import { forwardRef as forwardRef35 } from "react";
import { jsx as jsx59 } from "react/jsx-runtime";
var Spinner = forwardRef35(function Spinner2({ size = "md", label = "Loading", className }, ref) {
  return /* @__PURE__ */ jsx59(
    "span",
    {
      ref,
      role: "status",
      "aria-label": label,
      className: ["b4-spinner", `b4-spinner--${size}`, className ?? ""].filter(Boolean).join(" "),
      children: /* @__PURE__ */ jsx59("span", { className: "b4-spinner__circle", "aria-hidden": "true" })
    }
  );
});

// src/components/Toast/Toast.tsx
import { Toast as BaseToast } from "@base-ui/react/toast";
import { Fragment, jsx as jsx60, jsxs as jsxs45 } from "react/jsx-runtime";
var SuccessIcon = /* @__PURE__ */ jsx60("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx60("polyline", { points: "3.5 8.5 6.5 11.5 12.5 5" }) });
var ErrorIcon = /* @__PURE__ */ jsxs45("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
  /* @__PURE__ */ jsx60("circle", { cx: "8", cy: "8", r: "6" }),
  /* @__PURE__ */ jsx60("line", { x1: "8", y1: "5", x2: "8", y2: "8.5" }),
  /* @__PURE__ */ jsx60("circle", { cx: "8", cy: "11.5", r: "0.5", fill: "currentColor" })
] });
var WarningIcon = /* @__PURE__ */ jsxs45("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
  /* @__PURE__ */ jsx60("path", { d: "M8 2.5l6 10.5H2L8 2.5z" }),
  /* @__PURE__ */ jsx60("line", { x1: "8", y1: "6.5", x2: "8", y2: "9.5" }),
  /* @__PURE__ */ jsx60("circle", { cx: "8", cy: "11.5", r: "0.5", fill: "currentColor" })
] });
var InfoIcon = /* @__PURE__ */ jsxs45("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
  /* @__PURE__ */ jsx60("circle", { cx: "8", cy: "8", r: "6" }),
  /* @__PURE__ */ jsx60("line", { x1: "8", y1: "5", x2: "8", y2: "5" }),
  /* @__PURE__ */ jsx60("line", { x1: "8", y1: "8", x2: "8", y2: "11" })
] });
var CloseIcon4 = /* @__PURE__ */ jsx60("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx60("path", { d: "M4 4l8 8M12 4l-8 8" }) });
var toastManager = BaseToast.createToastManager();
function ToastProvider({ children, limit = 3, timeout = 5e3 }) {
  return /* @__PURE__ */ jsxs45(BaseToast.Provider, { toastManager, limit, timeout, children: [
    children,
    /* @__PURE__ */ jsx60(BaseToast.Portal, { children: /* @__PURE__ */ jsx60(BaseToast.Viewport, { className: "b4-toast__viewport", children: /* @__PURE__ */ jsx60(ToastList, {}) }) })
  ] });
}
function getToastIcon(type) {
  switch (type) {
    case "success":
      return SuccessIcon;
    case "error":
      return ErrorIcon;
    case "warning":
      return WarningIcon;
    case "info":
      return InfoIcon;
    case "loading":
      return /* @__PURE__ */ jsx60("span", { className: "b4-toast__spinner", "aria-hidden": "true" });
    default:
      return null;
  }
}
function ToastList() {
  const { toasts } = BaseToast.useToastManager();
  return /* @__PURE__ */ jsx60(Fragment, { children: toasts.map((toast) => {
    const icon = getToastIcon(toast.type);
    return /* @__PURE__ */ jsxs45(
      BaseToast.Root,
      {
        toast,
        swipeDirection: ["down", "right"],
        className: "b4-toast",
        "data-type": toast.type,
        children: [
          icon && /* @__PURE__ */ jsx60("div", { className: "b4-toast__icon-wrapper", "data-type": toast.type, "aria-hidden": "true", children: icon }),
          /* @__PURE__ */ jsxs45("div", { className: "b4-toast__content", children: [
            toast.title && /* @__PURE__ */ jsx60(BaseToast.Title, { className: "b4-toast__title" }),
            toast.description && /* @__PURE__ */ jsx60(BaseToast.Description, { className: "b4-toast__description" }),
            toast.actionProps && /* @__PURE__ */ jsx60(BaseToast.Action, { className: "b4-toast__action" })
          ] }),
          /* @__PURE__ */ jsx60(BaseToast.Close, { className: "b4-toast__close", "aria-label": "Dismiss", children: CloseIcon4 })
        ]
      },
      toast.id
    );
  }) });
}
var useToast = BaseToast.useToastManager;

// src/components/InlineAlert/InlineAlert.tsx
import { forwardRef as forwardRef36 } from "react";
import { jsx as jsx61, jsxs as jsxs46 } from "react/jsx-runtime";
var CloseIcon5 = /* @__PURE__ */ jsx61("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx61("path", { d: "M4 4l8 8M12 4l-8 8", strokeLinecap: "round" }) });
var iconByTone = {
  info: /* @__PURE__ */ jsxs46("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, children: [
    /* @__PURE__ */ jsx61("circle", { cx: "8", cy: "8", r: "6.5" }),
    /* @__PURE__ */ jsx61("path", { d: "M8 7.25v4M8 5.25v.01", strokeLinecap: "round" })
  ] }),
  success: /* @__PURE__ */ jsxs46("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, children: [
    /* @__PURE__ */ jsx61("circle", { cx: "8", cy: "8", r: "6.5" }),
    /* @__PURE__ */ jsx61("path", { d: "m5.25 8 1.9 1.9L10.75 6", strokeLinecap: "round", strokeLinejoin: "round" })
  ] }),
  warning: /* @__PURE__ */ jsxs46("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, children: [
    /* @__PURE__ */ jsx61("path", { d: "M8 2.5 14.5 13.5h-13z", strokeLinejoin: "round" }),
    /* @__PURE__ */ jsx61("path", { d: "M8 6.5v3.25M8 11.75v.01", strokeLinecap: "round" })
  ] }),
  danger: /* @__PURE__ */ jsxs46("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, children: [
    /* @__PURE__ */ jsx61("circle", { cx: "8", cy: "8", r: "6.5" }),
    /* @__PURE__ */ jsx61("path", { d: "m5.5 5.5 5 5m0-5-5 5", strokeLinecap: "round" })
  ] })
};
var toneLabel = {
  info: "Info",
  success: "Success",
  warning: "Warning",
  danger: "Error"
};
var InlineAlert = forwardRef36(function InlineAlert2({ tone = "info", title, children, dismissible = false, onDismiss, className }, ref) {
  return /* @__PURE__ */ jsxs46(
    "div",
    {
      ref,
      role: "alert",
      className: ["b4-inline-alert", `b4-inline-alert--${tone}`, className ?? ""].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsx61("span", { className: "b4-inline-alert__icon", "aria-hidden": "true", children: iconByTone[tone] }),
        /* @__PURE__ */ jsxs46("div", { className: "b4-inline-alert__body", children: [
          /* @__PURE__ */ jsxs46("span", { className: "b4-inline-alert__visually-hidden-tone", children: [
            toneLabel[tone],
            ": "
          ] }),
          title && /* @__PURE__ */ jsx61("p", { className: "b4-inline-alert__title", children: title }),
          /* @__PURE__ */ jsx61("div", { className: "b4-inline-alert__message", children })
        ] }),
        dismissible && /* @__PURE__ */ jsx61(
          IconButton,
          {
            variant: "ghost",
            size: "sm",
            "aria-label": "Dismiss",
            icon: CloseIcon5,
            className: "b4-inline-alert__dismiss",
            onClick: onDismiss
          }
        )
      ]
    }
  );
});

// src/components/NotificationPanel/NotificationPanel.tsx
import { jsx as jsx62, jsxs as jsxs47 } from "react/jsx-runtime";
function NotificationPanel({
  items,
  onItemClick,
  onMarkAllRead,
  emptyMessage = "No notifications",
  trigger,
  open,
  onOpenChange
}) {
  const unreadCount = items.filter((item) => !item.read).length;
  return /* @__PURE__ */ jsx62(Popover, { title: "Notifications", trigger, open, onOpenChange, children: /* @__PURE__ */ jsxs47("div", { className: "b4-notification-panel", children: [
    unreadCount > 0 && onMarkAllRead && /* @__PURE__ */ jsx62("div", { className: "b4-notification-panel__header", children: /* @__PURE__ */ jsx62(Button, { variant: "ghost", size: "sm", onClick: onMarkAllRead, children: "Mark all as read" }) }),
    items.length === 0 ? /* @__PURE__ */ jsx62("p", { className: "b4-notification-panel__empty", children: emptyMessage }) : /* @__PURE__ */ jsx62("ul", { className: "b4-notification-panel__list", children: items.map((item) => /* @__PURE__ */ jsx62("li", { children: /* @__PURE__ */ jsxs47(
      "button",
      {
        type: "button",
        className: [
          "b4-notification-panel__item",
          !item.read ? "b4-notification-panel__item--unread" : ""
        ].filter(Boolean).join(" "),
        onClick: () => onItemClick?.(item.id),
        children: [
          /* @__PURE__ */ jsx62("span", { className: "b4-notification-panel__item-marker", "aria-hidden": "true" }),
          /* @__PURE__ */ jsxs47("span", { className: "b4-notification-panel__item-content", children: [
            /* @__PURE__ */ jsxs47("span", { className: "b4-notification-panel__item-title", children: [
              item.title,
              !item.read && /* @__PURE__ */ jsx62("span", { className: "b4-notification-panel__visually-hidden", children: " (unread)" })
            ] }),
            item.description && /* @__PURE__ */ jsx62("span", { className: "b4-notification-panel__item-description", children: item.description }),
            item.timestamp && /* @__PURE__ */ jsx62("span", { className: "b4-notification-panel__item-timestamp", children: item.timestamp })
          ] })
        ]
      }
    ) }, item.id)) })
  ] }) });
}

// src/components/MorphingSurface/MorphingSurface.tsx
import { motion as motion12 } from "motion/react";
import { springs as springs13, useReducedMotion as useReducedMotion24 } from "@b4/motion";
import { jsx as jsx63 } from "react/jsx-runtime";
function MorphingSurface({ as = "div", layoutId, spring = "travel", className, children, ...rest }) {
  const reducedMotion = useReducedMotion24();
  const Surface = as === "span" ? motion12.span : motion12.div;
  return /* @__PURE__ */ jsx63(
    Surface,
    {
      layout: true,
      layoutId,
      transition: reducedMotion ? { duration: 0 } : springs13[spring],
      className,
      ...rest,
      children
    }
  );
}

// src/components/ExpandingAction/ExpandingAction.tsx
import { forwardRef as forwardRef37, useState as useState27 } from "react";
import { AnimatePresence as AnimatePresence2, motion as motion13 } from "motion/react";
import { springs as springs14, useReducedMotion as useReducedMotion25 } from "@b4/motion";
import { jsx as jsx64, jsxs as jsxs48 } from "react/jsx-runtime";
var ExpandingAction = forwardRef37(function ExpandingAction2({
  icon,
  label,
  onClick,
  disabled = false,
  size = "md",
  className
}, ref) {
  const [expanded, setExpanded] = useState27(false);
  const reducedMotion = useReducedMotion25();
  return /* @__PURE__ */ jsxs48(
    motion13.button,
    {
      ref,
      type: "button",
      layout: true,
      disabled,
      "aria-label": label,
      "data-expanded": expanded ? "true" : void 0,
      onClick,
      onPointerEnter: () => setExpanded(true),
      onPointerLeave: () => setExpanded(false),
      onFocus: () => setExpanded(true),
      onBlur: () => setExpanded(false),
      transition: reducedMotion ? { duration: 0 } : springs14.snap,
      className: [
        "b4-expanding-action",
        `b4-expanding-action--${size}`,
        expanded ? "b4-expanding-action--expanded" : "",
        className ?? ""
      ].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsx64(motion13.span, { layout: "position", className: "b4-expanding-action__icon", "aria-hidden": "true", children: icon }),
        /* @__PURE__ */ jsx64(AnimatePresence2, { initial: false, children: expanded && /* @__PURE__ */ jsx64(
          motion13.span,
          {
            layout: true,
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: reducedMotion ? { duration: 0 } : { duration: 0.15 },
            className: "b4-expanding-action__label",
            "aria-hidden": "true",
            children: label
          },
          "label"
        ) })
      ]
    }
  );
});

// src/components/TransitionGroup/TransitionGroup.tsx
import {
  Children,
  forwardRef as forwardRef38,
  isValidElement
} from "react";
import { AnimatePresence as AnimatePresence3, motion as motion14 } from "motion/react";
import { springs as springs15, useReducedMotion as useReducedMotion26 } from "@b4/motion";
import { jsx as jsx65 } from "react/jsx-runtime";
function getVariants2(preset, direction) {
  if (preset === "scale-fade") {
    return {
      initial: { opacity: 0, scale: 0.94 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.94 }
    };
  }
  if (preset === "fade") {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 }
    };
  }
  if (direction === "horizontal") {
    return {
      initial: { opacity: 0, x: 12, scale: 0.98 },
      animate: { opacity: 1, x: 0, scale: 1 },
      exit: { opacity: 0, x: -12, scale: 0.98 }
    };
  }
  return {
    initial: { opacity: 0, y: 10, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -8, scale: 0.98 }
  };
}
var TransitionGroup = forwardRef38(function TransitionGroup2({
  children,
  as = "div",
  direction = "vertical",
  preset = "slide-fade",
  gap = "md",
  stagger = 0,
  className,
  style,
  itemClassName
}, ref) {
  const reducedMotion = useReducedMotion26();
  const Container = as === "ul" ? motion14.ul : as === "ol" ? motion14.ol : motion14.div;
  const Item = as === "div" ? motion14.div : motion14.li;
  const items = Children.toArray(children).filter(isValidElement);
  const variants = getVariants2(preset, direction);
  const containerClasses = [
    "b4-transition-group",
    `b4-transition-group--${direction}`,
    `b4-transition-group--gap-${gap}`,
    className ?? ""
  ].filter(Boolean).join(" ");
  const itemClasses = [
    "b4-transition-group__item",
    itemClassName ?? ""
  ].filter(Boolean).join(" ");
  return /* @__PURE__ */ jsx65(Container, { ref, className: containerClasses, style, children: /* @__PURE__ */ jsx65(AnimatePresence3, { mode: "popLayout", initial: false, children: items.map((child, index) => /* @__PURE__ */ jsx65(
    Item,
    {
      layout: true,
      initial: reducedMotion ? false : variants.initial,
      animate: variants.animate,
      exit: reducedMotion ? { opacity: 0 } : variants.exit,
      transition: reducedMotion ? { duration: 0 } : {
        ...springs15.snap,
        delay: stagger > 0 ? index * stagger : 0
      },
      className: itemClasses,
      children: child
    },
    child.key
  )) }) });
});

// src/components/LoadingOverlay/LoadingOverlay.tsx
import { forwardRef as forwardRef39 } from "react";
import { AnimatePresence as AnimatePresence4, motion as motion15 } from "motion/react";
import { useReducedMotion as useReducedMotion27 } from "@b4/motion";
import { jsx as jsx66, jsxs as jsxs49 } from "react/jsx-runtime";
var LoadingOverlay = forwardRef39(function LoadingOverlay2({
  visible,
  label = "Loading",
  message,
  spinnerSize = "lg",
  variant = "absolute",
  className
}, ref) {
  const reducedMotion = useReducedMotion27();
  return /* @__PURE__ */ jsx66(AnimatePresence4, { children: visible && /* @__PURE__ */ jsx66(
    motion15.div,
    {
      ref,
      className: [
        "b4-loading-overlay",
        `b4-loading-overlay--${variant}`,
        className ?? ""
      ].filter(Boolean).join(" "),
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: reducedMotion ? { duration: 0 } : { duration: 0.15 },
      children: /* @__PURE__ */ jsxs49("div", { className: "b4-loading-overlay__content", children: [
        /* @__PURE__ */ jsx66(Spinner, { size: spinnerSize, label }),
        message && /* @__PURE__ */ jsx66("p", { className: "b4-loading-overlay__message", children: message })
      ] })
    }
  ) });
});

// src/components/Progress/Progress.tsx
import { forwardRef as forwardRef40 } from "react";
import { Progress as BaseProgress } from "@base-ui/react/progress";
import { jsx as jsx67, jsxs as jsxs50 } from "react/jsx-runtime";
var Progress = forwardRef40(function Progress2({ label, hideLabel = false, value, min = 0, max = 100, showValue = true, className }, ref) {
  return /* @__PURE__ */ jsxs50(
    BaseProgress.Root,
    {
      ref,
      value,
      min,
      max,
      className: ["b4-progress", className ?? ""].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsxs50("div", { className: "b4-progress__header", children: [
          /* @__PURE__ */ jsx67(BaseProgress.Label, { className: ["b4-progress__label", hideLabel ? "b4-progress__label--hidden" : ""].filter(Boolean).join(" "), children: label }),
          showValue && value !== null && /* @__PURE__ */ jsx67(BaseProgress.Value, { className: "b4-progress__value" })
        ] }),
        /* @__PURE__ */ jsx67(BaseProgress.Track, { className: "b4-progress__track", children: /* @__PURE__ */ jsx67(BaseProgress.Indicator, { className: "b4-progress__indicator" }) })
      ]
    }
  );
});

// src/components/CircularProgress/CircularProgress.tsx
import { forwardRef as forwardRef41 } from "react";
import { Progress as BaseProgress2 } from "@base-ui/react/progress";
import { jsx as jsx68, jsxs as jsxs51 } from "react/jsx-runtime";
var CircularProgress = forwardRef41(function CircularProgress2({
  label,
  hideLabel = false,
  value,
  min = 0,
  max = 100,
  size = 48,
  strokeWidth = 4,
  showValue = false,
  className
}, ref) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = value === null ? null : Math.min(1, Math.max(0, (value - min) / (max - min)));
  const dashoffset = percentage === null ? circumference * 0.75 : circumference * (1 - percentage);
  return /* @__PURE__ */ jsxs51(
    BaseProgress2.Root,
    {
      ref,
      value,
      min,
      max,
      className: ["b4-circular-progress", className ?? ""].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsxs51("div", { className: "b4-circular-progress__ring-wrap", style: { width: size, height: size }, children: [
          /* @__PURE__ */ jsxs51("svg", { viewBox: `0 0 ${size} ${size}`, width: size, height: size, className: "b4-circular-progress__svg", children: [
            /* @__PURE__ */ jsx68(
              "circle",
              {
                className: "b4-circular-progress__track",
                cx: size / 2,
                cy: size / 2,
                r: radius,
                strokeWidth,
                fill: "none"
              }
            ),
            /* @__PURE__ */ jsx68(
              "circle",
              {
                className: "b4-circular-progress__indicator",
                cx: size / 2,
                cy: size / 2,
                r: radius,
                strokeWidth,
                fill: "none",
                strokeDasharray: circumference,
                strokeDashoffset: dashoffset,
                strokeLinecap: "round"
              }
            )
          ] }),
          showValue && value !== null && /* @__PURE__ */ jsx68(BaseProgress2.Value, { className: "b4-circular-progress__value" })
        ] }),
        /* @__PURE__ */ jsx68(BaseProgress2.Label, { className: ["b4-circular-progress__label", hideLabel ? "b4-circular-progress__label--hidden" : ""].filter(Boolean).join(" "), children: label })
      ]
    }
  );
});

// src/components/Skeleton/Skeleton.tsx
import { forwardRef as forwardRef42 } from "react";
import { jsx as jsx69 } from "react/jsx-runtime";
var Skeleton = forwardRef42(function Skeleton2({ variant = "text", width, height, className }, ref) {
  const style = {};
  if (width !== void 0) style.width = width;
  if (height !== void 0) style.height = height;
  return /* @__PURE__ */ jsx69(
    "span",
    {
      ref,
      "aria-hidden": "true",
      className: ["b4-skeleton", `b4-skeleton--${variant}`, className ?? ""].filter(Boolean).join(" "),
      style
    }
  );
});

// src/components/Card/Card.tsx
import { forwardRef as forwardRef43 } from "react";
import { jsx as jsx70 } from "react/jsx-runtime";
var Card = forwardRef43(function Card2({ variant = "flat", padding = "md", children, className, ...rest }, ref) {
  const classNames = [
    "b4-card",
    `b4-card--${variant}`,
    `b4-card--padding-${padding}`,
    className ?? ""
  ].filter(Boolean).join(" ");
  return /* @__PURE__ */ jsx70("div", { ref, className: classNames, ...rest, children });
});

// src/components/InteractiveCard/InteractiveCard.tsx
import { forwardRef as forwardRef44 } from "react";
import { motion as motion16 } from "motion/react";
import { springs as springs16 } from "@b4/motion";
import { useReducedMotion as useReducedMotion28 } from "@b4/motion";
import { jsx as jsx71 } from "react/jsx-runtime";
var InteractiveCard = forwardRef44(
  function InteractiveCard2({ padding = "md", disabled = false, children, className, type = "button", ...rest }, ref) {
    const reducedMotion = useReducedMotion28();
    const classNames = [
      "b4-interactive-card",
      `b4-interactive-card--padding-${padding}`,
      className ?? ""
    ].filter(Boolean).join(" ");
    return /* @__PURE__ */ jsx71(
      motion16.button,
      {
        ref,
        type,
        className: classNames,
        disabled,
        "aria-disabled": disabled || void 0,
        whileHover: reducedMotion || disabled ? void 0 : { y: -2 },
        whileTap: reducedMotion || disabled ? void 0 : { scale: 0.98 },
        transition: springs16.snap,
        ...rest,
        children
      }
    );
  }
);

// src/components/Stat/Stat.tsx
import { forwardRef as forwardRef45 } from "react";
import { jsx as jsx72, jsxs as jsxs52 } from "react/jsx-runtime";
var TrendIcon = ({ direction }) => {
  if (direction === "neutral") {
    return /* @__PURE__ */ jsx72("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.75, children: /* @__PURE__ */ jsx72("path", { d: "M3.5 8h9", strokeLinecap: "round" }) });
  }
  const rotate = direction === "down" ? "rotate(180deg)" : void 0;
  return /* @__PURE__ */ jsx72("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.75, style: { transform: rotate }, children: /* @__PURE__ */ jsx72("path", { d: "M8 12.5V3.5M4 7.5 8 3.5l4 4", strokeLinecap: "round", strokeLinejoin: "round" }) });
};
var Stat = forwardRef45(function Stat2({ label, value, description, trend, className }, ref) {
  return /* @__PURE__ */ jsxs52("div", { ref, className: ["b4-stat", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsx72("span", { className: "b4-stat__label", children: label }),
    /* @__PURE__ */ jsxs52("div", { className: "b4-stat__value-row", children: [
      /* @__PURE__ */ jsx72("span", { className: "b4-stat__value", children: value }),
      trend && /* @__PURE__ */ jsxs52("span", { className: ["b4-stat__trend", `b4-stat__trend--${trend.direction}`].join(" "), children: [
        /* @__PURE__ */ jsx72("span", { className: "b4-stat__trend-icon", "aria-hidden": "true", children: /* @__PURE__ */ jsx72(TrendIcon, { direction: trend.direction }) }),
        trend.label
      ] })
    ] }),
    description && /* @__PURE__ */ jsx72("span", { className: "b4-stat__description", children: description })
  ] });
});

// src/components/EmptyState/EmptyState.tsx
import { forwardRef as forwardRef46 } from "react";
import { jsx as jsx73, jsxs as jsxs53 } from "react/jsx-runtime";
var DefaultIcon = /* @__PURE__ */ jsxs53("svg", { viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", strokeWidth: 1.5, children: [
  /* @__PURE__ */ jsx73("rect", { x: "8", y: "14", width: "32", height: "24", rx: "3", strokeLinejoin: "round" }),
  /* @__PURE__ */ jsx73("path", { d: "M8 22h32" }),
  /* @__PURE__ */ jsx73("path", { d: "M18 30h12", strokeLinecap: "round" })
] });
var EmptyState = forwardRef46(function EmptyState2({ icon = DefaultIcon, title, description, action, className }, ref) {
  return /* @__PURE__ */ jsxs53("div", { ref, className: ["b4-empty-state", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsx73("span", { className: "b4-empty-state__icon", "aria-hidden": "true", children: icon }),
    /* @__PURE__ */ jsx73("p", { className: "b4-empty-state__title", children: title }),
    description && /* @__PURE__ */ jsx73("p", { className: "b4-empty-state__description", children: description }),
    action && /* @__PURE__ */ jsx73("div", { className: "b4-empty-state__action", children: action })
  ] });
});

// src/components/ErrorState/ErrorState.tsx
import { forwardRef as forwardRef47 } from "react";
import { jsx as jsx74, jsxs as jsxs54 } from "react/jsx-runtime";
var DefaultIcon2 = /* @__PURE__ */ jsxs54("svg", { viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", strokeWidth: 1.5, children: [
  /* @__PURE__ */ jsx74("path", { d: "M24 6 44 40H4z", strokeLinejoin: "round" }),
  /* @__PURE__ */ jsx74("path", { d: "M24 19v9M24 32.5v.01", strokeLinecap: "round" })
] });
var ErrorState = forwardRef47(function ErrorState2({ icon = DefaultIcon2, title, description, action, className }, ref) {
  return /* @__PURE__ */ jsxs54(
    "div",
    {
      ref,
      role: "alert",
      className: ["b4-error-state", className ?? ""].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsx74("span", { className: "b4-error-state__icon", "aria-hidden": "true", children: icon }),
        /* @__PURE__ */ jsx74("p", { className: "b4-error-state__title", children: title }),
        description && /* @__PURE__ */ jsx74("p", { className: "b4-error-state__description", children: description }),
        action && /* @__PURE__ */ jsx74("div", { className: "b4-error-state__action", children: action })
      ]
    }
  );
});

// src/components/Timeline/Timeline.tsx
import { forwardRef as forwardRef48 } from "react";
import { jsx as jsx75, jsxs as jsxs55 } from "react/jsx-runtime";
var Timeline = forwardRef48(function Timeline2({ items, className }, ref) {
  return /* @__PURE__ */ jsx75("ol", { ref, className: ["b4-timeline", className ?? ""].filter(Boolean).join(" "), children: items.map((item) => /* @__PURE__ */ jsxs55("li", { className: "b4-timeline__item", children: [
    /* @__PURE__ */ jsx75(
      "span",
      {
        className: `b4-timeline__dot b4-timeline__dot--${item.tone ?? "neutral"}`,
        "aria-hidden": "true"
      }
    ),
    /* @__PURE__ */ jsxs55("div", { className: "b4-timeline__content", children: [
      /* @__PURE__ */ jsxs55("div", { className: "b4-timeline__header", children: [
        /* @__PURE__ */ jsx75("span", { className: "b4-timeline__title", children: item.title }),
        item.timestamp && /* @__PURE__ */ jsx75("span", { className: "b4-timeline__timestamp", children: item.timestamp })
      ] }),
      item.description && /* @__PURE__ */ jsx75("div", { className: "b4-timeline__description", children: item.description })
    ] })
  ] }, item.id)) });
});

// src/components/ActivityFeed/ActivityFeed.tsx
import { forwardRef as forwardRef49 } from "react";
import { jsx as jsx76, jsxs as jsxs56 } from "react/jsx-runtime";
var ActivityFeed = forwardRef49(function ActivityFeed2({ items, className }, ref) {
  return /* @__PURE__ */ jsx76("ol", { ref, className: ["b4-activity-feed", className ?? ""].filter(Boolean).join(" "), children: items.map((item) => /* @__PURE__ */ jsxs56("li", { className: "b4-activity-feed__item", children: [
    /* @__PURE__ */ jsx76(Avatar, { name: item.actorName, src: item.actorAvatarSrc, size: "sm", className: "b4-activity-feed__avatar" }),
    /* @__PURE__ */ jsxs56("div", { className: "b4-activity-feed__content", children: [
      /* @__PURE__ */ jsxs56("span", { className: "b4-activity-feed__text", children: [
        /* @__PURE__ */ jsx76("span", { className: "b4-activity-feed__actor", children: item.actorName }),
        " ",
        item.action
      ] }),
      item.timestamp && /* @__PURE__ */ jsx76("span", { className: "b4-activity-feed__timestamp", children: item.timestamp })
    ] })
  ] }, item.id)) });
});

// src/components/CodeBlock/CodeBlock.tsx
import { forwardRef as forwardRef50, useEffect as useEffect5, useRef as useRef27, useState as useState28 } from "react";
import { jsx as jsx77, jsxs as jsxs57 } from "react/jsx-runtime";
var CopyIcon = /* @__PURE__ */ jsxs57("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, children: [
  /* @__PURE__ */ jsx77("rect", { x: "5.5", y: "5.5", width: "8", height: "8", rx: "1.5" }),
  /* @__PURE__ */ jsx77("path", { d: "M10.5 5.5V3.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" })
] });
var CheckIcon2 = /* @__PURE__ */ jsx77("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.75, children: /* @__PURE__ */ jsx77("path", { d: "m3.5 8.5 3 3 6-7", strokeLinecap: "round", strokeLinejoin: "round" }) });
var ErrorIcon2 = /* @__PURE__ */ jsx77("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.75, children: /* @__PURE__ */ jsx77("path", { d: "m4.5 4.5 7 7m0-7-7 7", strokeLinecap: "round" }) });
var iconByState = {
  idle: CopyIcon,
  copied: CheckIcon2,
  failed: ErrorIcon2
};
var labelByState = {
  idle: "Copy code",
  copied: "Copied",
  failed: "Copy failed"
};
var announcementByState = {
  idle: "",
  copied: "Copied to clipboard",
  failed: "Copy to clipboard failed"
};
var CodeBlock = forwardRef50(function CodeBlock2({ code, language, showLineNumbers = false, className }, ref) {
  const [state, setState] = useState28("idle");
  const resetTimer = useRef27(void 0);
  useEffect5(() => () => clearTimeout(resetTimer.current), []);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      setState("failed");
    }
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setState("idle"), 2e3);
  };
  const lines = code.split("\n");
  return /* @__PURE__ */ jsxs57("div", { ref, className: ["b4-code-block", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsxs57("div", { className: "b4-code-block__header", children: [
      /* @__PURE__ */ jsx77("span", { className: "b4-code-block__language", children: language ?? "code" }),
      /* @__PURE__ */ jsx77(
        IconButton,
        {
          variant: "ghost",
          size: "sm",
          "aria-label": labelByState[state],
          icon: iconByState[state],
          onClick: handleCopy,
          className: ["b4-code-block__copy", state === "failed" ? "b4-code-block__copy--failed" : ""].filter(Boolean).join(" ")
        }
      )
    ] }),
    /* @__PURE__ */ jsx77("pre", { className: "b4-code-block__pre", children: /* @__PURE__ */ jsx77("code", { className: "b4-code-block__code", children: showLineNumbers ? lines.map((line, i) => /* @__PURE__ */ jsxs57("span", { className: "b4-code-block__line", children: [
      /* @__PURE__ */ jsx77("span", { className: "b4-code-block__line-number", "aria-hidden": "true", children: i + 1 }),
      /* @__PURE__ */ jsx77("span", { className: "b4-code-block__line-content", children: line })
    ] }, i)) : code }) }),
    /* @__PURE__ */ jsx77("span", { className: "b4-code-block__live-region", role: "status", "aria-live": "polite", children: announcementByState[state] })
  ] });
});

// src/components/ChartContainer/ChartContainer.tsx
import { forwardRef as forwardRef51 } from "react";
import { jsx as jsx78, jsxs as jsxs58 } from "react/jsx-runtime";
var ChartContainer = forwardRef51(function ChartContainer2({ title, description, legend, actions, children, className }, ref) {
  return /* @__PURE__ */ jsxs58("div", { ref, className: ["b4-chart-container", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsxs58("div", { className: "b4-chart-container__header", children: [
      /* @__PURE__ */ jsxs58("div", { className: "b4-chart-container__heading", children: [
        /* @__PURE__ */ jsx78("p", { className: "b4-chart-container__title", children: title }),
        description && /* @__PURE__ */ jsx78("p", { className: "b4-chart-container__description", children: description })
      ] }),
      actions && /* @__PURE__ */ jsx78("div", { className: "b4-chart-container__actions", children: actions })
    ] }),
    /* @__PURE__ */ jsx78("div", { className: "b4-chart-container__chart", children }),
    legend && legend.length > 0 && /* @__PURE__ */ jsx78("ul", { className: "b4-chart-container__legend", children: legend.map((item) => /* @__PURE__ */ jsxs58("li", { className: "b4-chart-container__legend-item", children: [
      /* @__PURE__ */ jsx78(
        "span",
        {
          className: "b4-chart-container__legend-swatch",
          style: { backgroundColor: item.color },
          "aria-hidden": "true"
        }
      ),
      /* @__PURE__ */ jsx78("span", { className: "b4-chart-container__legend-label", children: item.label })
    ] }, item.label)) })
  ] });
});

// src/components/DataTable/DataTable.tsx
import { jsx as jsx79, jsxs as jsxs59 } from "react/jsx-runtime";
var SortIcon = ({ direction }) => /* @__PURE__ */ jsxs59(
  "svg",
  {
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    "aria-hidden": "true",
    children: [
      direction !== "desc" && /* @__PURE__ */ jsx79(
        "path",
        {
          d: "M5 6.5 8 3.5l3 3",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          opacity: direction === "asc" ? 1 : 0.4
        }
      ),
      direction !== "asc" && /* @__PURE__ */ jsx79(
        "path",
        {
          d: "M5 9.5 8 12.5l3-3",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          opacity: direction === "desc" ? 1 : 0.4
        }
      )
    ]
  }
);
function DataTable({
  columns,
  rows,
  getRowId,
  getRowLabel,
  caption,
  hideCaption = false,
  sort,
  onSortChange,
  selectedIds,
  onSelectedIdsChange,
  className
}) {
  const selectable = selectedIds !== void 0 && onSelectedIdsChange !== void 0;
  const allIds = rows.map(getRowId);
  const allSelected = selectable && allIds.length > 0 && allIds.every((id) => selectedIds.has(id));
  const someSelected = selectable && !allSelected && allIds.some((id) => selectedIds.has(id));
  const toggleAll = (checked) => {
    if (!selectable) return;
    const next = new Set(selectedIds);
    for (const id of allIds) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    onSelectedIdsChange(next);
  };
  const toggleRow = (id, checked) => {
    if (!selectable) return;
    const next = new Set(selectedIds);
    if (checked) next.add(id);
    else next.delete(id);
    onSelectedIdsChange(next);
  };
  const handleSort = (columnKey) => {
    if (!onSortChange) return;
    const direction = sort?.columnKey === columnKey && sort.direction === "asc" ? "desc" : "asc";
    onSortChange({ columnKey, direction });
  };
  return /* @__PURE__ */ jsx79(
    "div",
    {
      className: "b4-data-table__scroll",
      tabIndex: 0,
      role: "region",
      "aria-label": typeof caption === "string" ? `${caption} scroll area` : "Table scroll area",
      children: /* @__PURE__ */ jsxs59("table", { className: ["b4-data-table", className ?? ""].filter(Boolean).join(" "), children: [
        /* @__PURE__ */ jsx79(
          "caption",
          {
            className: [
              "b4-data-table__caption",
              hideCaption ? "b4-data-table__caption--hidden" : ""
            ].filter(Boolean).join(" "),
            children: caption
          }
        ),
        /* @__PURE__ */ jsx79("thead", { children: /* @__PURE__ */ jsxs59("tr", { children: [
          selectable && /* @__PURE__ */ jsx79("th", { scope: "col", className: "b4-data-table__select-cell", children: /* @__PURE__ */ jsx79(
            Checkbox,
            {
              checked: allSelected,
              indeterminate: someSelected,
              onCheckedChange: toggleAll,
              "aria-label": "Select all rows",
              disabled: allIds.length === 0
            }
          ) }),
          columns.map((column) => {
            const isSorted = sort?.columnKey === column.key;
            const ariaSort = isSorted ? sort.direction === "asc" ? "ascending" : "descending" : void 0;
            return /* @__PURE__ */ jsx79(
              "th",
              {
                scope: "col",
                "aria-sort": column.sortable ? ariaSort ?? "none" : void 0,
                className: [
                  "b4-data-table__header",
                  column.align === "end" ? "b4-data-table__header--end" : ""
                ].filter(Boolean).join(" "),
                children: column.sortable ? /* @__PURE__ */ jsxs59(
                  "button",
                  {
                    type: "button",
                    className: "b4-data-table__sort-button",
                    onClick: () => handleSort(column.key),
                    children: [
                      column.header,
                      /* @__PURE__ */ jsx79(SortIcon, { direction: isSorted ? sort.direction : "none" })
                    ]
                  }
                ) : column.header
              },
              column.key
            );
          })
        ] }) }),
        /* @__PURE__ */ jsx79("tbody", { children: rows.map((row) => {
          const id = getRowId(row);
          const isSelected = selectable && selectedIds.has(id);
          return /* @__PURE__ */ jsxs59("tr", { "data-selected": isSelected || void 0, children: [
            selectable && /* @__PURE__ */ jsx79("td", { className: "b4-data-table__select-cell", children: /* @__PURE__ */ jsx79(
              Checkbox,
              {
                checked: isSelected,
                onCheckedChange: (checked) => toggleRow(id, checked),
                "aria-label": `Select ${getRowLabel ? getRowLabel(row) : id}`
              }
            ) }),
            columns.map((column) => /* @__PURE__ */ jsx79(
              "td",
              {
                className: column.align === "end" ? "b4-data-table__cell--end" : void 0,
                children: column.render ? column.render(row) : String(row[column.key] ?? "")
              },
              column.key
            ))
          ] }, id);
        }) })
      ] })
    }
  );
}

// src/components/DataGrid/DataGrid.tsx
import { useMemo as useMemo4, useRef as useRef28, useState as useState29 } from "react";
import { jsx as jsx80, jsxs as jsxs60 } from "react/jsx-runtime";
var OVERSCAN = 4;
var SortIcon2 = ({ direction }) => /* @__PURE__ */ jsxs60("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.75, "aria-hidden": "true", children: [
  direction !== "desc" && /* @__PURE__ */ jsx80("path", { d: "M5 6.5 8 3.5l3 3", strokeLinecap: "round", strokeLinejoin: "round", opacity: direction === "asc" ? 1 : 0.4 }),
  direction !== "asc" && /* @__PURE__ */ jsx80("path", { d: "M5 9.5 8 12.5l3-3", strokeLinecap: "round", strokeLinejoin: "round", opacity: direction === "desc" ? 1 : 0.4 })
] });
function DataGrid({
  columns,
  rows,
  getRowId,
  caption,
  hideCaption = false,
  height = 360,
  rowHeight = 40,
  sort,
  defaultSort,
  onSortChange,
  filterValue,
  defaultFilterValue = "",
  onFilterChange,
  filterLabel = "Filter",
  className
}) {
  const [internalSort, setInternalSort] = useState29(defaultSort);
  const [internalFilter, setInternalFilter] = useState29(defaultFilterValue);
  const [scrollTop, setScrollTop] = useState29(0);
  const viewportRef = useRef28(null);
  const resolvedSort = sort !== void 0 ? sort : internalSort;
  const resolvedFilter = filterValue !== void 0 ? filterValue : internalFilter;
  const resetScroll = () => {
    setScrollTop(0);
    if (viewportRef.current) viewportRef.current.scrollTop = 0;
  };
  const setSort = (next) => {
    if (sort === void 0) setInternalSort(next);
    onSortChange?.(next);
    resetScroll();
  };
  const setFilter = (next) => {
    if (filterValue === void 0) setInternalFilter(next);
    onFilterChange?.(next);
    resetScroll();
  };
  const filteredRows = useMemo4(() => {
    const query = resolvedFilter.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((row) => columns.some((column) => String(column.getValue(row)).toLowerCase().includes(query)));
  }, [rows, columns, resolvedFilter]);
  const sortedRows = useMemo4(() => {
    if (!resolvedSort) return filteredRows;
    const column = columns.find((c) => c.key === resolvedSort.columnKey);
    if (!column) return filteredRows;
    const dir = resolvedSort.direction === "asc" ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      const va = column.getValue(a);
      const vb = column.getValue(b);
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });
  }, [filteredRows, resolvedSort, columns]);
  const handleSort = (columnKey) => {
    const next = resolvedSort?.columnKey === columnKey && resolvedSort.direction === "asc" ? { columnKey, direction: "desc" } : { columnKey, direction: "asc" };
    setSort(next);
  };
  const handleScroll = (event) => setScrollTop(event.currentTarget.scrollTop);
  const visibleCount = Math.ceil(height / rowHeight) + OVERSCAN * 2;
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN);
  const endIndex = Math.min(sortedRows.length, startIndex + visibleCount);
  const visibleRows = sortedRows.slice(startIndex, endIndex);
  const totalHeight = sortedRows.length * rowHeight;
  return /* @__PURE__ */ jsxs60("div", { className: ["b4-data-grid", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsxs60("div", { className: "b4-data-grid__toolbar", children: [
      /* @__PURE__ */ jsx80("p", { className: ["b4-data-grid__caption", hideCaption ? "b4-data-grid__caption--hidden" : ""].filter(Boolean).join(" "), children: caption }),
      /* @__PURE__ */ jsx80(
        SearchField,
        {
          label: filterLabel,
          hideLabel: true,
          placeholder: filterLabel,
          value: resolvedFilter,
          onValueChange: setFilter,
          className: "b4-data-grid__filter"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs60(
      "div",
      {
        ref: viewportRef,
        role: "grid",
        "aria-label": typeof caption === "string" ? caption : void 0,
        "aria-rowcount": sortedRows.length + 1,
        "aria-colcount": columns.length,
        className: "b4-data-grid__viewport",
        style: { height },
        onScroll: handleScroll,
        children: [
          /* @__PURE__ */ jsx80("div", { role: "row", "aria-rowindex": 1, className: "b4-data-grid__header-row", style: { "--b4-data-grid-columns": columns.length }, children: columns.map((column) => {
            const isSorted = resolvedSort?.columnKey === column.key;
            return /* @__PURE__ */ jsx80(
              "span",
              {
                role: "columnheader",
                "aria-sort": isSorted ? resolvedSort.direction === "asc" ? "ascending" : "descending" : "none",
                className: ["b4-data-grid__header-cell", column.align === "end" ? "b4-data-grid__cell--end" : ""].filter(Boolean).join(" "),
                style: { width: column.width },
                children: /* @__PURE__ */ jsxs60("button", { type: "button", className: "b4-data-grid__sort-button", onClick: () => handleSort(column.key), children: [
                  column.header,
                  /* @__PURE__ */ jsx80(SortIcon2, { direction: isSorted ? resolvedSort.direction : "none" })
                ] })
              },
              column.key
            );
          }) }),
          sortedRows.length === 0 ? /* @__PURE__ */ jsx80("div", { className: "b4-data-grid__empty", children: /* @__PURE__ */ jsx80(EmptyState, { title: "No matching rows", description: resolvedFilter ? `Nothing matches "${resolvedFilter}".` : void 0 }) }) : /* @__PURE__ */ jsx80("div", { className: "b4-data-grid__spacer", style: { height: totalHeight }, children: visibleRows.map((row, i) => {
            const index = startIndex + i;
            const id = getRowId(row);
            return /* @__PURE__ */ jsx80(
              "div",
              {
                role: "row",
                "aria-rowindex": index + 2,
                className: "b4-data-grid__row",
                style: { "--b4-data-grid-columns": columns.length, top: index * rowHeight, height: rowHeight },
                children: columns.map((column) => /* @__PURE__ */ jsx80(
                  "span",
                  {
                    role: "gridcell",
                    className: ["b4-data-grid__cell", column.align === "end" ? "b4-data-grid__cell--end" : ""].filter(Boolean).join(" "),
                    style: { width: column.width },
                    children: column.render ? column.render(row) : String(column.getValue(row))
                  },
                  column.key
                ))
              },
              id
            );
          }) })
        ]
      }
    )
  ] });
}

// src/components/Calendar/Calendar.tsx
import { forwardRef as forwardRef52, useEffect as useEffect6, useId as useId6, useRef as useRef29, useState as useState30 } from "react";
import { jsx as jsx81, jsxs as jsxs61 } from "react/jsx-runtime";
var Calendar = forwardRef52(function Calendar2({
  events = [],
  month: controlledMonth,
  defaultMonth,
  onMonthChange,
  onDateSelect,
  maxEventsPerDay = 3,
  className
}, ref) {
  const [uncontrolledMonth, setUncontrolledMonth] = useState30(() => startOfMonth(defaultMonth ?? /* @__PURE__ */ new Date()));
  const visibleMonth = controlledMonth !== void 0 ? startOfMonth(controlledMonth) : uncontrolledMonth;
  const [focusedDate, setFocusedDate] = useState30(() => defaultMonth ?? controlledMonth ?? /* @__PURE__ */ new Date());
  const gridRef = useRef29(null);
  const gridId = useId6();
  const setVisibleMonth = (next) => {
    if (controlledMonth === void 0) setUncontrolledMonth(startOfMonth(next));
    onMonthChange?.(startOfMonth(next));
  };
  useEffect6(() => {
    gridRef.current?.querySelector(`[data-date="${focusedDate.toDateString()}"]`)?.focus();
  }, [focusedDate]);
  function moveFocus(next) {
    setFocusedDate(next);
    if (next.getMonth() !== visibleMonth.getMonth() || next.getFullYear() !== visibleMonth.getFullYear()) {
      setVisibleMonth(next);
    }
  }
  function handleGridKeyDown(event) {
    const deltas = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in deltas) {
      event.preventDefault();
      moveFocus(addDays(focusedDate, deltas[event.key]));
      return;
    }
    if (event.key === "PageUp") {
      event.preventDefault();
      moveFocus(addMonths(focusedDate, -1));
      return;
    }
    if (event.key === "PageDown") {
      event.preventDefault();
      moveFocus(addMonths(focusedDate, 1));
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      moveFocus(addDays(focusedDate, -focusedDate.getDay()));
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      moveFocus(addDays(focusedDate, 6 - focusedDate.getDay()));
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onDateSelect?.(focusedDate);
    }
  }
  const grid = buildMonthGrid(visibleMonth);
  const eventsByDay = /* @__PURE__ */ new Map();
  for (const event of events) {
    const key = event.date.toDateString();
    const list = eventsByDay.get(key) ?? [];
    list.push(event);
    eventsByDay.set(key, list);
  }
  return /* @__PURE__ */ jsxs61("div", { ref, className: ["b4-calendar", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsxs61("div", { className: "b4-calendar__header", children: [
      /* @__PURE__ */ jsx81(
        IconButton,
        {
          variant: "ghost",
          size: "sm",
          "aria-label": "Previous month",
          onClick: () => setVisibleMonth(addMonths(visibleMonth, -1)),
          icon: /* @__PURE__ */ jsx81(ChevronIcon7, { direction: "left" })
        }
      ),
      /* @__PURE__ */ jsx81("span", { id: gridId, className: "b4-calendar__month-label", "aria-live": "polite", children: monthYearFormatter.format(visibleMonth) }),
      /* @__PURE__ */ jsx81(
        IconButton,
        {
          variant: "ghost",
          size: "sm",
          "aria-label": "Next month",
          onClick: () => setVisibleMonth(addMonths(visibleMonth, 1)),
          icon: /* @__PURE__ */ jsx81(ChevronIcon7, { direction: "right" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxs61("div", { ref: gridRef, role: "grid", "aria-labelledby": gridId, className: "b4-calendar__grid", onKeyDown: handleGridKeyDown, children: [
      /* @__PURE__ */ jsx81("div", { role: "row", className: "b4-calendar__weekday-row", children: WEEKDAY_LABELS.map((day) => /* @__PURE__ */ jsx81("span", { role: "columnheader", className: "b4-calendar__weekday", children: day }, day)) }),
      Array.from({ length: 6 }, (_, week) => /* @__PURE__ */ jsx81("div", { role: "row", className: "b4-calendar__week", children: grid.slice(week * 7, week * 7 + 7).map((date) => {
        const isCurrentMonth = date.getMonth() === visibleMonth.getMonth();
        const isFocusTarget = sameDay(date, focusedDate);
        const dayEvents = eventsByDay.get(date.toDateString()) ?? [];
        const visibleEvents = dayEvents.slice(0, maxEventsPerDay);
        const overflowCount = dayEvents.length - visibleEvents.length;
        return /* @__PURE__ */ jsx81("span", { role: "gridcell", className: "b4-calendar__cell", children: /* @__PURE__ */ jsxs61(
          "button",
          {
            type: "button",
            "data-date": date.toDateString(),
            tabIndex: isFocusTarget ? 0 : -1,
            "aria-current": sameDay(date, /* @__PURE__ */ new Date()) ? "date" : void 0,
            className: ["b4-calendar__day", !isCurrentMonth ? "b4-calendar__day--outside" : ""].filter(Boolean).join(" "),
            onClick: () => {
              setFocusedDate(date);
              onDateSelect?.(date);
            },
            onFocus: () => setFocusedDate(date),
            children: [
              /* @__PURE__ */ jsx81("span", { className: "b4-calendar__day-context", children: date.toLocaleDateString(void 0, { weekday: "long", month: "long", day: "numeric", year: "numeric" }) }),
              /* @__PURE__ */ jsx81("span", { className: "b4-calendar__day-number", children: date.getDate() }),
              visibleEvents.length > 0 && /* @__PURE__ */ jsxs61("span", { className: "b4-calendar__events", children: [
                visibleEvents.map((event) => /* @__PURE__ */ jsx81("span", { className: `b4-calendar__event b4-calendar__event--${event.tone ?? "neutral"}`, children: event.label }, event.id)),
                overflowCount > 0 && /* @__PURE__ */ jsxs61("span", { className: "b4-calendar__event-overflow", children: [
                  "+",
                  overflowCount,
                  " more"
                ] })
              ] })
            ]
          }
        ) }, date.toDateString());
      }) }, week))
    ] })
  ] });
});
function ChevronIcon7({ direction }) {
  return /* @__PURE__ */ jsx81("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": "true", children: /* @__PURE__ */ jsx81("path", { d: direction === "left" ? "m10 4-4 4 4 4" : "m6 4 4 4-4 4", strokeLinecap: "round", strokeLinejoin: "round" }) });
}

// src/components/AppShell/AppShell.tsx
import {
  useState as useState31,
  useCallback as useCallback6,
  useEffect as useEffect7,
  useRef as useRef30,
  useId as useId7,
  createContext,
  useContext
} from "react";
import { Fragment as Fragment2, jsx as jsx82, jsxs as jsxs62 } from "react/jsx-runtime";
var focusableSelector = "button, [href], input, select, textarea, [tabindex]";
var AppShellContext = createContext(null);
function useAppShell() {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    throw new Error("useAppShell must be used within an <AppShell> component tree.");
  }
  return ctx;
}
function AppShellMobileTrigger({
  className,
  children,
  "aria-label": ariaLabel = "Toggle navigation menu"
}) {
  const { mobileNavOpen, toggleMobileNav, sidebarId } = useAppShell();
  return /* @__PURE__ */ jsx82(
    "button",
    {
      type: "button",
      className: ["b4-app-shell__mobile-trigger", className ?? ""].filter(Boolean).join(" "),
      "aria-label": ariaLabel,
      "aria-expanded": mobileNavOpen,
      "aria-controls": sidebarId,
      onClick: toggleMobileNav,
      children: children ?? /* @__PURE__ */ jsx82(
        "svg",
        {
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": "true",
          className: "b4-app-shell__mobile-trigger-icon",
          children: mobileNavOpen ? /* @__PURE__ */ jsxs62(Fragment2, { children: [
            /* @__PURE__ */ jsx82("line", { x1: "18", y1: "6", x2: "6", y2: "18" }),
            /* @__PURE__ */ jsx82("line", { x1: "6", y1: "6", x2: "18", y2: "18" })
          ] }) : /* @__PURE__ */ jsxs62(Fragment2, { children: [
            /* @__PURE__ */ jsx82("line", { x1: "4", y1: "6", x2: "20", y2: "6" }),
            /* @__PURE__ */ jsx82("line", { x1: "4", y1: "12", x2: "20", y2: "12" }),
            /* @__PURE__ */ jsx82("line", { x1: "4", y1: "18", x2: "20", y2: "18" })
          ] })
        }
      )
    }
  );
}
function AppShell({
  header,
  sidebar,
  sidebarLabel = "Sidebar",
  sidebarWidth = 240,
  mobileNavOpen: controlledOpen,
  defaultMobileNavOpen = false,
  onMobileNavOpenChange,
  closeOnNavigate = true,
  children,
  className
}) {
  const [isOpen, setIsOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultMobileNavOpen,
    onChange: onMobileNavOpenChange
  });
  const sidebarId = useId7();
  const navRef = useRef30(null);
  const lastFocusedRef = useRef30(null);
  const [isMobile, setIsMobile] = useState31(false);
  const hasSidebar = Boolean(sidebar);
  const mobileDrawerOpen = hasSidebar && isMobile && isOpen;
  useEffect7(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(max-width: 768px)");
    setIsMobile(mql.matches);
    const handler = (e) => setIsMobile(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);
  const closeNav = useCallback6(() => {
    setIsOpen(false);
  }, [setIsOpen]);
  const toggleMobileNav = useCallback6(() => {
    setIsOpen((prev) => !prev);
  }, [setIsOpen]);
  useEffect7(() => {
    if (!isMobile || !hasSidebar) return;
    if (isOpen) {
      lastFocusedRef.current = document.activeElement;
      const getTabs = () => Array.from(
        navRef.current?.querySelectorAll(focusableSelector) ?? []
      ).filter(
        (element) => element.tabIndex >= 0 && !element.matches(":disabled") && element.getClientRects().length > 0
      );
      const frame = requestAnimationFrame(
        () => (getTabs()[0] ?? navRef.current)?.focus()
      );
      const handleKeyDown = (e) => {
        if (e.defaultPrevented) return;
        if (e.key === "Escape") {
          e.preventDefault();
          closeNav();
        }
        if (e.key === "Tab") {
          const tabs = getTabs();
          const first = tabs[0];
          const last = tabs.at(-1);
          const active = document.activeElement;
          if (!tabs.includes(active) || active === (e.shiftKey ? first : last)) {
            e.preventDefault();
            (e.shiftKey ? last : first)?.focus();
          }
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else {
      if (lastFocusedRef.current && document.contains(lastFocusedRef.current)) {
        lastFocusedRef.current.focus();
        lastFocusedRef.current = null;
      }
    }
  }, [isOpen, isMobile, closeNav, hasSidebar]);
  const handleNavClick = useCallback6(
    (e) => {
      if (!isMobile || !closeOnNavigate) return;
      const target = e.target;
      if (target.closest("a, button, [role='button'], [role='menuitem']")) {
        closeNav();
      }
    },
    [isMobile, closeOnNavigate, closeNav]
  );
  const contextValue = {
    mobileNavOpen: !!isOpen,
    setMobileNavOpen: setIsOpen,
    toggleMobileNav,
    sidebarId
  };
  return /* @__PURE__ */ jsx82(AppShellContext.Provider, { value: contextValue, children: /* @__PURE__ */ jsxs62("div", { className: ["b4-app-shell", className ?? ""].filter(Boolean).join(" "), children: [
    header && /* @__PURE__ */ jsx82("header", { className: "b4-app-shell__header", children: header }),
    /* @__PURE__ */ jsxs62("div", { className: "b4-app-shell__body", children: [
      sidebar && /* @__PURE__ */ jsxs62(Fragment2, { children: [
        isOpen && /* @__PURE__ */ jsx82(
          "div",
          {
            className: "b4-app-shell__backdrop",
            "aria-hidden": "true",
            onClick: closeNav
          }
        ),
        /* @__PURE__ */ jsx82(
          "nav",
          {
            ref: navRef,
            id: sidebarId,
            "aria-label": sidebarLabel,
            tabIndex: -1,
            "data-open": isOpen ? "true" : "false",
            className: "b4-app-shell__sidebar",
            inert: isMobile && !isOpen ? true : void 0,
            "aria-hidden": isMobile && !isOpen ? true : void 0,
            onClick: handleNavClick,
            style: {
              "--sidebar-width": `${sidebarWidth}px`
            },
            children: sidebar
          }
        )
      ] }),
      /* @__PURE__ */ jsx82("main", { className: "b4-app-shell__content", inert: mobileDrawerOpen || void 0, children })
    ] })
  ] }) });
}

// src/components/Sidebar/Sidebar.tsx
import { forwardRef as forwardRef53 } from "react";
import { Fragment as Fragment3, jsx as jsx83, jsxs as jsxs63 } from "react/jsx-runtime";
var Sidebar = forwardRef53(function Sidebar2({ sections, activeItemId, className }, ref) {
  return /* @__PURE__ */ jsx83("div", { ref, className: ["b4-sidebar", className ?? ""].filter(Boolean).join(" "), children: sections.map((section) => /* @__PURE__ */ jsxs63("div", { className: "b4-sidebar__section", children: [
    section.label && /* @__PURE__ */ jsx83("p", { className: "b4-sidebar__section-label", children: section.label }),
    /* @__PURE__ */ jsx83("ul", { className: "b4-sidebar__list", children: section.items.map((item) => {
      const isActive = item.id === activeItemId;
      const content = /* @__PURE__ */ jsxs63(Fragment3, { children: [
        item.icon && /* @__PURE__ */ jsx83("span", { className: "b4-sidebar__icon", "aria-hidden": "true", children: item.icon }),
        /* @__PURE__ */ jsx83("span", { className: "b4-sidebar__label", children: item.label })
      ] });
      return /* @__PURE__ */ jsx83("li", { children: item.href ? /* @__PURE__ */ jsx83(
        "a",
        {
          href: item.href,
          "aria-current": isActive ? "page" : void 0,
          className: ["b4-sidebar__item", isActive ? "b4-sidebar__item--active" : ""].filter(Boolean).join(" "),
          onClick: item.onClick,
          children: content
        }
      ) : /* @__PURE__ */ jsx83(
        "button",
        {
          type: "button",
          "aria-current": isActive ? "page" : void 0,
          className: ["b4-sidebar__item", isActive ? "b4-sidebar__item--active" : ""].filter(Boolean).join(" "),
          onClick: item.onClick,
          children: content
        }
      ) }, item.id);
    }) })
  ] }, section.id)) });
});

// src/components/PageHeader/PageHeader.tsx
import { forwardRef as forwardRef54 } from "react";
import { jsx as jsx84, jsxs as jsxs64 } from "react/jsx-runtime";
var PageHeader = forwardRef54(function PageHeader2({ title, description, breadcrumbs, actions, headingLevel = 1, className }, ref) {
  const Heading = `h${headingLevel}`;
  return /* @__PURE__ */ jsxs64("div", { ref, className: ["b4-page-header", className ?? ""].filter(Boolean).join(" "), children: [
    breadcrumbs && /* @__PURE__ */ jsx84("div", { className: "b4-page-header__breadcrumbs", children: breadcrumbs }),
    /* @__PURE__ */ jsxs64("div", { className: "b4-page-header__row", children: [
      /* @__PURE__ */ jsxs64("div", { className: "b4-page-header__heading", children: [
        /* @__PURE__ */ jsx84(Heading, { className: "b4-page-header__title", children: title }),
        description && /* @__PURE__ */ jsx84("p", { className: "b4-page-header__description", children: description })
      ] }),
      actions && /* @__PURE__ */ jsx84("div", { className: "b4-page-header__actions", children: actions })
    ] })
  ] });
});

// src/components/Toolbar/Toolbar.tsx
import { forwardRef as forwardRef55 } from "react";
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";
import { jsx as jsx85 } from "react/jsx-runtime";
function Toolbar({ children, className, ...rest }) {
  return /* @__PURE__ */ jsx85(BaseToolbar.Root, { className: ["b4-toolbar", className ?? ""].filter(Boolean).join(" "), ...rest, children });
}
function ToolbarGroup({ children, className }) {
  return /* @__PURE__ */ jsx85(BaseToolbar.Group, { className: ["b4-toolbar__group", className ?? ""].filter(Boolean).join(" "), children });
}
function ToolbarSeparator({ className }) {
  return /* @__PURE__ */ jsx85(BaseToolbar.Separator, { className: ["b4-toolbar__separator", className ?? ""].filter(Boolean).join(" ") });
}
var ToolbarButton = forwardRef55(function ToolbarButton2({ variant, size, loading, iconStart, iconEnd, children, className, ...rest }, ref) {
  return /* @__PURE__ */ jsx85(
    BaseToolbar.Button,
    {
      render: (baseProps) => /* @__PURE__ */ jsx85(
        Button,
        {
          ref,
          ...motionCompatibleProps(baseProps),
          variant,
          size,
          loading,
          iconStart,
          iconEnd,
          className,
          children
        }
      ),
      ...rest
    }
  );
});
var ToolbarIconButton = forwardRef55(function ToolbarIconButton2({ variant, size, loading, icon, className, "aria-label": ariaLabel, ...rest }, ref) {
  return /* @__PURE__ */ jsx85(
    BaseToolbar.Button,
    {
      "aria-label": ariaLabel,
      render: (baseProps) => /* @__PURE__ */ jsx85(
        IconButton,
        {
          ref,
          ...motionCompatibleProps(baseProps),
          variant,
          size,
          loading,
          icon,
          className,
          "aria-label": ariaLabel
        }
      ),
      ...rest
    }
  );
});

// src/components/FilterBar/FilterBar.tsx
import { forwardRef as forwardRef56 } from "react";
import { jsx as jsx86, jsxs as jsxs65 } from "react/jsx-runtime";
var CloseIcon6 = /* @__PURE__ */ jsx86("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx86("path", { d: "M4 4l8 8M12 4l-8 8", strokeLinecap: "round" }) });
var FilterBar = forwardRef56(function FilterBar2({ children, activeFilters = [], onRemoveFilter, onClearAll, className }, ref) {
  return /* @__PURE__ */ jsxs65("div", { ref, className: ["b4-filter-bar", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsx86("div", { className: "b4-filter-bar__controls", children }),
    activeFilters.length > 0 && /* @__PURE__ */ jsxs65("div", { className: "b4-filter-bar__active", children: [
      /* @__PURE__ */ jsx86("div", { role: "list", "aria-label": "Active filters", className: "b4-filter-bar__chips", children: activeFilters.map((filter) => /* @__PURE__ */ jsx86("span", { role: "listitem", className: "b4-filter-bar__chip", children: /* @__PURE__ */ jsxs65(Badge, { children: [
        filter.label,
        /* @__PURE__ */ jsx86(
          "button",
          {
            type: "button",
            "aria-label": `Remove filter: ${typeof filter.label === "string" ? filter.label : filter.id}`,
            onClick: () => onRemoveFilter?.(filter.id),
            className: "b4-filter-bar__chip-remove",
            children: CloseIcon6
          }
        )
      ] }) }, filter.id)) }),
      onClearAll && /* @__PURE__ */ jsx86(Button, { variant: "ghost", size: "sm", onClick: onClearAll, children: "Clear all" })
    ] })
  ] });
});

// src/components/InspectorPanel/InspectorPanel.tsx
import { forwardRef as forwardRef57 } from "react";
import { jsx as jsx87, jsxs as jsxs66 } from "react/jsx-runtime";
var CloseIcon7 = /* @__PURE__ */ jsx87("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, children: /* @__PURE__ */ jsx87("path", { d: "M4 4l8 8M12 4l-8 8", strokeLinecap: "round" }) });
var InspectorPanel = forwardRef57(function InspectorPanel2({ title, sections, onClose, className }, ref) {
  return /* @__PURE__ */ jsxs66("aside", { ref, className: ["b4-inspector-panel", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsxs66("div", { className: "b4-inspector-panel__header", children: [
      /* @__PURE__ */ jsx87("p", { className: "b4-inspector-panel__title", children: title }),
      onClose && /* @__PURE__ */ jsx87(IconButton, { variant: "ghost", size: "sm", "aria-label": "Close panel", icon: CloseIcon7, onClick: onClose })
    ] }),
    /* @__PURE__ */ jsx87("div", { className: "b4-inspector-panel__body", children: sections.map((section) => /* @__PURE__ */ jsxs66("div", { className: "b4-inspector-panel__section", children: [
      section.title && /* @__PURE__ */ jsx87("p", { className: "b4-inspector-panel__section-title", children: section.title }),
      /* @__PURE__ */ jsx87("dl", { className: "b4-inspector-panel__list", children: section.properties.map((property) => /* @__PURE__ */ jsxs66("div", { className: "b4-inspector-panel__row", children: [
        /* @__PURE__ */ jsx87("dt", { className: "b4-inspector-panel__label", children: property.label }),
        /* @__PURE__ */ jsx87("dd", { className: "b4-inspector-panel__value", children: property.value })
      ] }, property.id)) })
    ] }, section.id)) })
  ] });
});

// src/components/ResizablePanels/ResizablePanels.tsx
import { useRef as useRef31, useState as useState32 } from "react";
import { jsx as jsx88, jsxs as jsxs67 } from "react/jsx-runtime";
var STEP = 2;
function ResizablePanels({
  children,
  orientation = "horizontal",
  split: controlledSplit,
  defaultSplit = 50,
  onSplitChange,
  minSplit = 10,
  maxSplit = 90,
  className,
  ...rest
}) {
  const [uncontrolledSplit, setUncontrolledSplit] = useState32(defaultSplit);
  const split = controlledSplit !== void 0 ? controlledSplit : uncontrolledSplit;
  const containerRef = useRef31(null);
  const isHorizontal = orientation === "horizontal";
  const setSplit = (next) => {
    const clamped = Math.min(maxSplit, Math.max(minSplit, next));
    if (controlledSplit === void 0) setUncontrolledSplit(clamped);
    onSplitChange?.(clamped);
  };
  const handlePointerDown = (event) => {
    event.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const divider = event.currentTarget;
    divider.setPointerCapture(event.pointerId);
    const handleMove = (moveEvent) => {
      const rect = container.getBoundingClientRect();
      const ratio = isHorizontal ? (moveEvent.clientX - rect.left) / rect.width : (moveEvent.clientY - rect.top) / rect.height;
      setSplit(ratio * 100);
    };
    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };
  const handleKeyDown = (event) => {
    const decreaseKey = isHorizontal ? "ArrowLeft" : "ArrowUp";
    const increaseKey = isHorizontal ? "ArrowRight" : "ArrowDown";
    if (event.key === decreaseKey) {
      event.preventDefault();
      setSplit(split - STEP);
    } else if (event.key === increaseKey) {
      event.preventDefault();
      setSplit(split + STEP);
    } else if (event.key === "Home") {
      event.preventDefault();
      setSplit(minSplit);
    } else if (event.key === "End") {
      event.preventDefault();
      setSplit(maxSplit);
    }
  };
  return /* @__PURE__ */ jsxs67(
    "div",
    {
      ref: containerRef,
      className: ["b4-resizable-panels", `b4-resizable-panels--${orientation}`, className ?? ""].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsx88("div", { className: "b4-resizable-panels__panel", style: { flexBasis: `${split}%` }, children: children[0] }),
        /* @__PURE__ */ jsx88(
          "div",
          {
            role: "separator",
            "aria-orientation": orientation,
            "aria-valuenow": Math.round(split),
            "aria-valuemin": minSplit,
            "aria-valuemax": maxSplit,
            tabIndex: 0,
            className: "b4-resizable-panels__divider",
            onPointerDown: handlePointerDown,
            onKeyDown: handleKeyDown,
            ...rest
          }
        ),
        /* @__PURE__ */ jsx88("div", { className: "b4-resizable-panels__panel b4-resizable-panels__panel--fill", children: children[1] })
      ]
    }
  );
}

// src/components/ResourceMeter/ResourceMeter.tsx
import { forwardRef as forwardRef58, useId as useId8 } from "react";
import { jsx as jsx89, jsxs as jsxs68 } from "react/jsx-runtime";
function autoTone(percentage) {
  if (percentage >= 90) return "danger";
  if (percentage >= 75) return "warning";
  return "neutral";
}
var ResourceMeter = forwardRef58(function ResourceMeter2({ label, value, max = 100, unit, tone, className }, ref) {
  const percentage = Math.min(100, Math.max(0, value / max * 100));
  const resolvedTone = tone ?? autoTone(percentage);
  const formattedValue = unit ? `${value} ${unit}` : String(value);
  const formattedMax = unit ? `${max} ${unit}` : String(max);
  const labelId = useId8();
  return /* @__PURE__ */ jsxs68("div", { ref, className: ["b4-resource-meter", className ?? ""].filter(Boolean).join(" "), children: [
    /* @__PURE__ */ jsxs68("div", { className: "b4-resource-meter__header", children: [
      /* @__PURE__ */ jsx89("span", { id: labelId, className: "b4-resource-meter__label", children: label }),
      /* @__PURE__ */ jsxs68("span", { className: "b4-resource-meter__value", children: [
        formattedValue,
        " / ",
        formattedMax
      ] })
    ] }),
    /* @__PURE__ */ jsx89(
      "div",
      {
        role: "meter",
        "aria-labelledby": labelId,
        "aria-valuenow": value,
        "aria-valuemin": 0,
        "aria-valuemax": max,
        "aria-valuetext": `${formattedValue} of ${formattedMax}`,
        className: "b4-resource-meter__track",
        children: /* @__PURE__ */ jsx89(
          "div",
          {
            className: `b4-resource-meter__fill b4-resource-meter__fill--${resolvedTone}`,
            style: { width: `${percentage}%` }
          }
        )
      }
    )
  ] });
});

// src/components/FileExplorer/FileExplorer.tsx
import { useMemo as useMemo5 } from "react";
import { jsx as jsx90, jsxs as jsxs69 } from "react/jsx-runtime";
var FolderIcon = /* @__PURE__ */ jsx90("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": "true", children: /* @__PURE__ */ jsx90("path", { d: "M2 4.5a1 1 0 0 1 1-1h3.5l1.5 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z", strokeLinejoin: "round" }) });
var FileIcon = /* @__PURE__ */ jsxs69("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": "true", children: [
  /* @__PURE__ */ jsx90("path", { d: "M4 2h5l3 3v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z", strokeLinejoin: "round" }),
  /* @__PURE__ */ jsx90("path", { d: "M9 2v3h3", strokeLinejoin: "round" })
] });
function sortEntries(nodes) {
  return [...nodes].sort((a, b) => {
    if (a.type !== b.type) return a.type === "folder" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}
function toTreeNodes(nodes) {
  return sortEntries(nodes).map((node) => ({
    id: node.id,
    label: /* @__PURE__ */ jsxs69("span", { className: "b4-file-explorer__entry", children: [
      /* @__PURE__ */ jsx90("span", { className: "b4-file-explorer__icon", "aria-hidden": "true", children: node.type === "folder" ? FolderIcon : FileIcon }),
      node.name
    ] }),
    children: node.children ? toTreeNodes(node.children) : void 0
  }));
}
function findNode(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children) {
      const found = findNode(node.children, id);
      if (found) return found;
    }
  }
  return void 0;
}
function FileExplorer({ data, onFileSelect, onSelectedIdChange, className, ...rest }) {
  const treeData = useMemo5(() => toTreeNodes(data), [data]);
  return /* @__PURE__ */ jsx90(
    TreeView,
    {
      data: treeData,
      className: ["b4-file-explorer", className ?? ""].filter(Boolean).join(" "),
      onSelectedIdChange: (id) => {
        onSelectedIdChange?.(id);
        if (!id || !onFileSelect) return;
        const node = findNode(data, id);
        if (node?.type === "file") onFileSelect(node);
      },
      ...rest
    }
  );
}

// src/components/QueryEditor/QueryEditor.tsx
import { forwardRef as forwardRef59, useId as useId9, useState as useState33 } from "react";

// src/components/QueryEditor/queryLanguage.ts
var KEYWORDS = /* @__PURE__ */ new Set([
  "select",
  "from",
  "where",
  "and",
  "or",
  "not",
  "insert",
  "into",
  "values",
  "update",
  "set",
  "delete",
  "join",
  "left",
  "right",
  "inner",
  "outer",
  "on",
  "group",
  "by",
  "order",
  "limit",
  "offset",
  "as",
  "distinct",
  "null",
  "is",
  "in",
  "like",
  "between",
  "create",
  "table",
  "drop",
  "alter",
  "having",
  "union",
  "all",
  "asc",
  "desc",
  "true",
  "false"
]);
function tokenizeQuery(source) {
  const tokens = [];
  let i = 0;
  let diagnostic = null;
  function mark(message, index) {
    if (!diagnostic) diagnostic = { message, index };
  }
  while (i < source.length) {
    const rest = source.slice(i);
    if (rest.startsWith("--")) {
      const end = source.indexOf("\n", i);
      const stop = end === -1 ? source.length : end;
      tokens.push({ type: "comment", text: source.slice(i, stop), index: i });
      i = stop;
      continue;
    }
    if (rest.startsWith("/*")) {
      const end = source.indexOf("*/", i + 2);
      if (end === -1) {
        tokens.push({ type: "invalid", text: source.slice(i), index: i });
        mark("Unclosed block comment.", i);
        break;
      }
      tokens.push({ type: "comment", text: source.slice(i, end + 2), index: i });
      i = end + 2;
      continue;
    }
    if (source[i] === "'") {
      let j = i + 1;
      let closed = false;
      while (j < source.length) {
        if (source[j] === "'" && source[j + 1] === "'") {
          j += 2;
          continue;
        }
        if (source[j] === "'") {
          closed = true;
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: closed ? "string" : "invalid", text: source.slice(i, j), index: i });
      if (!closed) mark("Unclosed string.", i);
      i = j;
      continue;
    }
    const whitespace = /^[ \t\r\n]+/.exec(rest);
    if (whitespace) {
      tokens.push({ type: "whitespace", text: whitespace[0], index: i });
      i += whitespace[0].length;
      continue;
    }
    const number = /^(?:\d+\.\d+|\d+)/.exec(rest);
    if (number) {
      tokens.push({ type: "number", text: number[0], index: i });
      i += number[0].length;
      continue;
    }
    const identifier = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest);
    if (identifier) {
      const word = identifier[0];
      tokens.push({
        type: KEYWORDS.has(word.toLowerCase()) ? "keyword" : "identifier",
        text: word,
        index: i
      });
      i += word.length;
      continue;
    }
    const operator = /^(?:<>|!=|<=|>=|.)/s.exec(rest);
    const text = operator?.[0] ?? source[i];
    tokens.push({ type: "operator", text, index: i });
    i += text.length;
  }
  if (!diagnostic) {
    let depth = 0;
    for (const token of tokens) {
      if (token.type === "string" || token.type === "comment" || token.type === "invalid") continue;
      for (let n = 0; n < token.text.length; n += 1) {
        const char = token.text[n];
        if (char === "(") depth += 1;
        if (char === ")") {
          depth -= 1;
          if (depth < 0) {
            mark("Unexpected closing parenthesis.", token.index + n);
            break;
          }
        }
      }
      if (diagnostic) break;
    }
    if (!diagnostic && depth > 0) mark("Unclosed parenthesis.", source.length);
  }
  return { tokens, diagnostic };
}

// src/components/QueryEditor/QueryEditor.tsx
import { jsx as jsx91, jsxs as jsxs70 } from "react/jsx-runtime";
function tokenClass(token) {
  if (token.type === "keyword" || token.type === "string" || token.type === "number" || token.type === "comment" || token.type === "invalid") {
    return `b4-query-editor__token b4-query-editor__token--${token.type}`;
  }
  return void 0;
}
var QueryEditor = forwardRef59(function QueryEditor2({
  "aria-label": ariaLabel,
  value: controlledValue,
  defaultValue,
  onValueChange,
  placeholder,
  readOnly,
  disabled,
  className,
  language = "sql"
}, ref) {
  const [uncontrolled, setUncontrolled] = useState33(defaultValue ?? "");
  const value = controlledValue ?? uncontrolled;
  const { tokens, diagnostic } = tokenizeQuery(value);
  const errorId = useId9();
  const lineCount = value.split("\n").length;
  function onChange(event) {
    const next = event.target.value;
    if (controlledValue === void 0) setUncontrolled(next);
    onValueChange?.(next);
  }
  function onScroll(event) {
    const stage = event.currentTarget.parentElement;
    const highlight = stage?.querySelector(".b4-query-editor__highlight");
    const gutter = stage?.parentElement?.querySelector(".b4-query-editor__gutter");
    if (highlight) {
      highlight.scrollTop = event.currentTarget.scrollTop;
      highlight.scrollLeft = event.currentTarget.scrollLeft;
    }
    if (gutter) gutter.scrollTop = event.currentTarget.scrollTop;
  }
  return /* @__PURE__ */ jsxs70("div", { className: ["b4-query-editor", className ?? ""].filter(Boolean).join(" "), "data-language": language, children: [
    /* @__PURE__ */ jsxs70(
      "div",
      {
        className: "b4-query-editor__frame",
        "data-invalid": diagnostic ? "" : void 0,
        "data-disabled": disabled ? "" : void 0,
        children: [
          /* @__PURE__ */ jsx91("div", { className: "b4-query-editor__gutter", "aria-hidden": "true", children: Array.from({ length: lineCount }, (_, index) => /* @__PURE__ */ jsx91("div", { className: "b4-query-editor__line-number", children: index + 1 }, index)) }),
          /* @__PURE__ */ jsxs70("div", { className: "b4-query-editor__stage", children: [
            /* @__PURE__ */ jsx91("pre", { className: "b4-query-editor__highlight", "aria-hidden": "true", children: tokens.map((token) => /* @__PURE__ */ jsx91("span", { className: tokenClass(token), children: token.text }, token.index)) }),
            /* @__PURE__ */ jsx91(
              "textarea",
              {
                ref,
                className: "b4-query-editor__input",
                "aria-label": ariaLabel,
                "aria-invalid": diagnostic ? true : void 0,
                "aria-describedby": diagnostic ? errorId : void 0,
                value,
                placeholder,
                readOnly,
                disabled,
                spellCheck: false,
                autoCapitalize: "off",
                autoCorrect: "off",
                wrap: "off",
                onChange,
                onScroll
              }
            )
          ] })
        ]
      }
    ),
    diagnostic ? /* @__PURE__ */ jsx91("p", { id: errorId, className: "b4-query-editor__error", role: "alert", children: diagnostic.message }) : null
  ] });
});

// src/components/Separator/Separator.tsx
import { forwardRef as forwardRef60 } from "react";
import { Separator as BaseSeparator } from "@base-ui/react/separator";
import { jsx as jsx92 } from "react/jsx-runtime";
var Separator = forwardRef60(function Separator2({ orientation = "horizontal", className }, ref) {
  return /* @__PURE__ */ jsx92(
    BaseSeparator,
    {
      ref,
      orientation,
      className: ["b4-separator", `b4-separator--${orientation}`, className ?? ""].filter(Boolean).join(" ")
    }
  );
});

// src/components/VisuallyHidden/VisuallyHidden.tsx
import { forwardRef as forwardRef61 } from "react";
import { jsx as jsx93 } from "react/jsx-runtime";
var VisuallyHidden = forwardRef61(function VisuallyHidden2({ children, as: Component = "span", className }, ref) {
  const Tag = Component;
  return /* @__PURE__ */ jsx93(Tag, { ref, className: ["b4-visually-hidden", className ?? ""].filter(Boolean).join(" "), children });
});

// src/components/AspectRatio/AspectRatio.tsx
import { forwardRef as forwardRef62 } from "react";
import { jsx as jsx94 } from "react/jsx-runtime";
var AspectRatio = forwardRef62(function AspectRatio2({ ratio = 1, children, className }, ref) {
  return /* @__PURE__ */ jsx94(
    "div",
    {
      ref,
      className: ["b4-aspect-ratio", className ?? ""].filter(Boolean).join(" "),
      style: { aspectRatio: ratio },
      children: /* @__PURE__ */ jsx94("div", { className: "b4-aspect-ratio__content", children })
    }
  );
});

// src/components/Collapsible/Collapsible.tsx
import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { jsx as jsx95, jsxs as jsxs71 } from "react/jsx-runtime";
var ChevronIcon8 = /* @__PURE__ */ jsx95("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": "true", children: /* @__PURE__ */ jsx95("path", { d: "m4 6 4 4 4-4", strokeLinecap: "round", strokeLinejoin: "round" }) });
function Collapsible({ trigger, children, open, defaultOpen, onOpenChange, disabled, className }) {
  return /* @__PURE__ */ jsxs71(
    BaseCollapsible.Root,
    {
      open,
      defaultOpen,
      onOpenChange,
      disabled,
      className: ["b4-collapsible", className ?? ""].filter(Boolean).join(" "),
      children: [
        /* @__PURE__ */ jsxs71(BaseCollapsible.Trigger, { className: "b4-collapsible__trigger", children: [
          /* @__PURE__ */ jsx95("span", { className: "b4-collapsible__chevron", children: ChevronIcon8 }),
          /* @__PURE__ */ jsx95("span", { className: "b4-collapsible__trigger-content", children: trigger })
        ] }),
        /* @__PURE__ */ jsx95(BaseCollapsible.Panel, { className: "b4-collapsible__panel", children: /* @__PURE__ */ jsx95("div", { className: "b4-collapsible__content", children }) })
      ]
    }
  );
}

// src/components/ScrollArea/ScrollArea.tsx
import { forwardRef as forwardRef63 } from "react";
import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import { jsx as jsx96, jsxs as jsxs72 } from "react/jsx-runtime";
var ScrollArea = forwardRef63(function ScrollArea2({ children, maxHeight, className }, ref) {
  return /* @__PURE__ */ jsxs72(
    BaseScrollArea.Root,
    {
      ref,
      className: ["b4-scroll-area", className ?? ""].filter(Boolean).join(" "),
      style: { maxHeight },
      children: [
        /* @__PURE__ */ jsx96(BaseScrollArea.Viewport, { className: "b4-scroll-area__viewport", children: /* @__PURE__ */ jsx96(BaseScrollArea.Content, { className: "b4-scroll-area__content", children }) }),
        /* @__PURE__ */ jsx96(BaseScrollArea.Scrollbar, { orientation: "vertical", className: "b4-scroll-area__scrollbar", children: /* @__PURE__ */ jsx96(BaseScrollArea.Thumb, { className: "b4-scroll-area__thumb" }) }),
        /* @__PURE__ */ jsx96(BaseScrollArea.Scrollbar, { orientation: "horizontal", className: "b4-scroll-area__scrollbar", children: /* @__PURE__ */ jsx96(BaseScrollArea.Thumb, { className: "b4-scroll-area__thumb" }) }),
        /* @__PURE__ */ jsx96(BaseScrollArea.Corner, { className: "b4-scroll-area__corner" })
      ]
    }
  );
});

// src/hooks/usePressFeedback.ts
import { useState as useState34, useCallback as useCallback7, useRef as useRef32 } from "react";
import { useReducedMotion as useReducedMotion29 } from "@b4/motion";
function usePressFeedback({
  disabled = false,
  scale = 0.96,
  onPress
} = {}) {
  const [isPressed, setIsPressed] = useState34(false);
  const reducedMotion = useReducedMotion29();
  const pointerIdRef = useRef32(null);
  const isKeyboardPressedRef = useRef32(false);
  const onPointerDown = useCallback7(
    (e) => {
      if (disabled || e.button !== 0) return;
      pointerIdRef.current = e.pointerId;
      setIsPressed(true);
    },
    [disabled]
  );
  const onPointerUp = useCallback7(
    (e) => {
      if (pointerIdRef.current === e.pointerId) {
        pointerIdRef.current = null;
        if (isPressed) {
          setIsPressed(false);
          onPress?.();
        }
      }
    },
    [isPressed, onPress]
  );
  const onPointerLeave = useCallback7(
    (e) => {
      if (pointerIdRef.current === e.pointerId) {
        pointerIdRef.current = null;
        setIsPressed(false);
      }
    },
    []
  );
  const onPointerCancel = useCallback7(
    (e) => {
      if (pointerIdRef.current === e.pointerId) {
        pointerIdRef.current = null;
        setIsPressed(false);
      }
    },
    []
  );
  const onKeyDown = useCallback7(
    (e) => {
      if (disabled || e.repeat) return;
      if (e.key === " " || e.key === "Enter") {
        isKeyboardPressedRef.current = true;
        setIsPressed(true);
      }
    },
    [disabled]
  );
  const onKeyUp = useCallback7(
    (e) => {
      if (e.key === " " || e.key === "Enter") {
        if (isKeyboardPressedRef.current) {
          isKeyboardPressedRef.current = false;
          setIsPressed(false);
        }
      }
    },
    []
  );
  const style = {
    transform: !disabled && !reducedMotion && isPressed ? `scale(${scale})` : void 0,
    transition: reducedMotion ? "none" : "transform var(--b4-duration-fast, 140ms) var(--b4-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))"
  };
  return {
    isPressed,
    pressProps: {
      onPointerDown,
      onPointerUp,
      onPointerLeave,
      onPointerCancel,
      onKeyDown,
      onKeyUp,
      style
    }
  };
}
export {
  Accordion,
  ActivityFeed,
  AlertDialog,
  AnimatedIndicator,
  AppShell,
  AppShellMobileTrigger,
  AspectRatio,
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Calendar,
  Card,
  ChartContainer,
  Checkbox,
  CircularProgress,
  CodeBlock,
  Collapsible,
  ColorPicker,
  Combobox,
  CommandPalette,
  ContextMenu,
  DataGrid,
  DataTable,
  DatePicker,
  Dialog,
  Drawer,
  DropdownMenu,
  EmptyState,
  ErrorState,
  ExpandingAction,
  Field,
  FileExplorer,
  FileUpload,
  FilterBar,
  HoverCard,
  IconButton,
  InlineAlert,
  InputGroup,
  InputOTP,
  InspectorPanel,
  InteractiveCard,
  KeyboardShortcut,
  Link,
  LoadingOverlay,
  MorphingSurface,
  MultiSelect,
  NavigationMenu,
  NotificationPanel,
  NumberField,
  NumberTransition,
  PageHeader,
  Pagination,
  PasswordField,
  Popover,
  Progress,
  QueryEditor,
  RadioGroup,
  ResizablePanels,
  ResourceMeter,
  ScrollArea,
  SearchField,
  SegmentedControl,
  Select,
  Separator,
  Sheet,
  Sidebar,
  Skeleton,
  Slider,
  Spinner,
  SplitButton,
  Stat,
  StatusBadge,
  Stepper,
  Switch,
  Tabs,
  TagsInput,
  TextField,
  TextMorph,
  TextTransition,
  Textarea,
  TimePicker,
  Timeline,
  ToastProvider,
  ToggleButton,
  ToggleGroup2 as ToggleGroup,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarIconButton,
  ToolbarSeparator,
  Tooltip,
  TransitionGroup,
  TreeView,
  VisuallyHidden,
  toastManager,
  useAppShell,
  useControllableState,
  useGestureIntent,
  usePointerSelection,
  usePressFeedback,
  useSwipeNavigation,
  useToast
};
