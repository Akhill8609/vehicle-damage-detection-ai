export const appleEase = [0.22, 1, 0.36, 1] as const;

export const appleSpring = {
  type: 'spring',
  stiffness: 320,
  damping: 32,
  mass: 0.9,
} as const;

export const appleGentleSpring = {
  type: 'spring',
  stiffness: 180,
  damping: 24,
  mass: 1.0,
} as const;

export const appleBouncySpring = {
  type: 'spring',
  stiffness: 400,
  damping: 28,
  mass: 0.8,
} as const;

