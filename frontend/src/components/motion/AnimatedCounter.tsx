import React, { useEffect, useRef } from 'react';
import { useMotionValue, useSpring } from 'framer-motion';

interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  isCurrency?: boolean;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  isCurrency = false,
  className = '',
}) => {
  const motionVal = useMotionValue(0);
  const springVal = useSpring(motionVal, {
    stiffness: 75,
    damping: 18,
    mass: 0.8,
  });

  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    motionVal.set(value);
  }, [value, motionVal]);

  useEffect(() => {
    const unsubscribe = springVal.on('change', (latest) => {
      if (spanRef.current) {
        let formatted: string;
        if (isCurrency) {
          formatted = Math.round(latest).toLocaleString('en-IN');
        } else if (decimals > 0) {
          formatted = latest.toFixed(decimals);
        } else {
          formatted = Math.round(latest).toLocaleString();
        }
        spanRef.current.textContent = `${prefix}${formatted}${suffix}`;
      }
    });
    return () => unsubscribe();
  }, [springVal, prefix, suffix, decimals, isCurrency]);

  const initialFormatted = isCurrency
    ? Math.round(value).toLocaleString('en-IN')
    : decimals > 0
    ? value.toFixed(decimals)
    : Math.round(value).toLocaleString();

  return (
    <span
      ref={spanRef}
      className={`tabular-nums font-mono font-semibold tracking-tight ${className}`}
    >
      {prefix}
      {initialFormatted}
      {suffix}
    </span>
  );
};

export default AnimatedCounter;
