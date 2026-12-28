"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Brings a line of text into focus word by word.
 * Cut down from React Bits "BlurText" (https://reactbits.dev, MIT + Commons Clause).
 */
export function RevealText({ text, delay = 0 }: { text: string; delay?: number }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <span className="block">
      {/* Screen readers get the whole line instead of separate words. */}
      <span className="sr-only">{text} </span>
      {text.split(" ").map((word, index) => (
        <motion.span
          key={index}
          aria-hidden="true"
          className="inline-block whitespace-pre"
          initial={{ filter: "blur(8px)", opacity: 0, y: -12 }}
          animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.45, delay: delay + index * 0.07, ease: "easeOut" }
          }
        >
          {`${word} `}
        </motion.span>
      ))}
    </span>
  );
}
