import React from 'react';
import { motion } from 'framer-motion';
import { appleEase } from './AppleEasing';

interface RevealTextProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
}

export const RevealText: React.FC<RevealTextProps> = ({
  children,
  className = '',
  delay = 0,
  duration = 0.5,
}) => {
  return (
    <motion.span
      initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{
        duration,
        delay,
        ease: appleEase,
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.span>
  );
};

export default RevealText;

