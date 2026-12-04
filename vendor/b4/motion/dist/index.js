// src/tokens.ts
var durations = {
  instant: 0.08,
  fast: 0.14,
  base: 0.22,
  slow: 0.36,
  slower: 0.52
};
var easings = {
  standard: [0.4, 0, 0.2, 1],
  enter: [0.16, 1, 0.3, 1],
  exit: [0.4, 0, 1, 1],
  emphasized: [0.2, 0, 0, 1]
};
var springs = {
  snap: { type: "spring", stiffness: 500, damping: 40, mass: 1 },
  travel: { type: "spring", stiffness: 420, damping: 38, mass: 1 },
  settle: { type: "spring", stiffness: 300, damping: 32, mass: 1 },
  gentle: { type: "spring", stiffness: 220, damping: 26, mass: 1 }
};
function tween(duration, easing) {
  return {
    type: "tween",
    duration: durations[duration],
    ease: easings[easing]
  };
}

// src/use-reduced-motion.ts
import { useEffect, useState } from "react";
function useReducedMotion() {
  const [reduced, setReduced] = useState(() => readReducedMotion());
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(readReducedMotion());
    mediaQuery.addEventListener("change", update);
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-b4-motion"],
      subtree: true
    });
    return () => {
      mediaQuery.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);
  return reduced;
}
function readReducedMotion() {
  if (typeof window === "undefined") return false;
  const override = document.querySelector("[data-b4-motion]")?.getAttribute("data-b4-motion");
  if (override === "full") return false;
  if (override === "reduced") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// src/use-async-status.ts
import { useCallback, useRef, useState as useState2 } from "react";
function useAsyncStatus(options = {}) {
  const { successDuration, errorDuration } = options;
  const [status, setStatus] = useState2("idle");
  const generation = useRef(0);
  const run = useCallback(
    async (action) => {
      const myGeneration = ++generation.current;
      setStatus("pending");
      try {
        await action();
        if (myGeneration !== generation.current) return;
        setStatus("success");
        if (successDuration) {
          setTimeout(() => {
            if (myGeneration === generation.current) setStatus("idle");
          }, successDuration);
        }
      } catch (error) {
        if (myGeneration === generation.current) {
          setStatus("error");
          if (errorDuration) {
            setTimeout(() => {
              if (myGeneration === generation.current) setStatus("idle");
            }, errorDuration);
          }
        }
        throw error;
      }
    },
    [successDuration, errorDuration]
  );
  const reset = useCallback(() => {
    generation.current += 1;
    setStatus("idle");
  }, []);
  return { status, run, reset };
}
export {
  durations,
  easings,
  springs,
  tween,
  useAsyncStatus,
  useReducedMotion
};
