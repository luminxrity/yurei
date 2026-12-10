import React from "react";

export const Lines = ({ lines, className = "" }) => (
  <span className={className}>
    {lines.map((line, index) => <span key={index} className="block">{line}</span>)}
  </span>
);

export const Reveal = ({ children, className = "" }) => (
  <div className={className}>{children}</div>
);

export const Eyebrow = ({ children, className = "" }) => (
  <div className={`label text-ink-2 ${className}`}>{children}</div>
);
