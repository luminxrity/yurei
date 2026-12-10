import React from "react";
import { motion } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1];

export const Lines = ({ lines, className = "", delay = 0 }) => (
  <span className={className}>
    {lines.map((l, i) => (
      <motion.span key={i} className="block" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6, delay: delay + i * 0.15, ease: EASE }}>
        {l}
      </motion.span>
    ))}
  </span>
);

export const Reveal = ({ children, className = "", delay = 0 }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0.001 }}
    whileInView={{ opacity: 1 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 1.4, delay, ease: EASE }}
  >
    {children}
  </motion.div>
);

export const Eyebrow = ({ children, className = "" }) => (
  <div className={`label text-ink-2 ${className}`}>{children}</div>
);
