"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/**
 * A rubber-stamp cancellation in red ink: a dated ring and three wavy lines,
 * printed unevenly the way a real hand stamp is. `thump` lands it with a
 * press; otherwise (already taken on an earlier visit) it is simply there.
 */
export function Postmark({ when, thump, className = "" }: { when: string; thump: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const d = new Date(when);
  const day = Number.isNaN(d.getTime()) ? "" : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const year = Number.isNaN(d.getTime()) ? "" : String(d.getFullYear());

  return (
    <motion.svg
      viewBox="0 0 132 84"
      aria-hidden="true"
      className={`pointer-events-none absolute text-[#c8102e] ${className}`}
      initial={thump && !reduce ? { scale: 1.6, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 0.95 }}
      transition={{ duration: 0.22, ease: [0.3, 1.4, 0.5, 1] }}
      style={{ rotate: "-14deg" }}
    >
      <defs>
        {/* Patchy ink: noise eats into the strokes like a dry stamp pad. */}
        <filter id={`ink${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.65" result="holes" />
          <feComposite in="SourceGraphic" in2="holes" operator="in" />
        </filter>
        <path id={`ring${id}`} d="M42,42 m-29,0 a29,29 0 1,1 58,0 a29,29 0 1,1 -58,0" />
      </defs>
      <g filter={`url(#ink${id})`} fill="none" stroke="currentColor">
        <circle cx="42" cy="42" r="38" strokeWidth="3" />
        <circle cx="42" cy="42" r="21" strokeWidth="1.5" />
        <text fill="currentColor" stroke="none" fontSize="8.6" letterSpacing="1.4" fontWeight="700" fontFamily="var(--kz-f-sign), sans-serif">
          <textPath href={`#ring${id}`}>KAZIRANGA HOUSE · IITM BS ·</textPath>
        </text>
        <text x="42" y="41" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9.5" fontWeight="700" fontFamily="var(--kz-f-sign), sans-serif">
          {day}
        </text>
        <text x="42" y="52" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9" fontFamily="var(--kz-f-sign), sans-serif">
          {year}
        </text>
        {[30, 42, 54].map((y) => (
          <path key={y} d={`M82 ${y} q6 -5 12 0 t12 0 t12 0 t12 0`} strokeWidth="2.8" strokeLinecap="round" />
        ))}
      </g>
    </motion.svg>
  );
}
