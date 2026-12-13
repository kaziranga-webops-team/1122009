export const SOFT = [0.22, 1, 0.36, 1] as const;

export const swap = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.35, ease: SOFT },
};

/** The list and the card trade places quickly: it is routine, not a scene change. */
export const panelSwap = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, transition: { duration: 0.1 } },
  transition: { duration: 0.2, ease: SOFT },
};
