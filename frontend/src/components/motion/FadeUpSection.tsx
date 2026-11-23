import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { appleEase } from './AppleEasing';

interface FadeUpSectionProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
  amount?: number | 'some' | 'all';
}

export const FadeUpSection: React.FC<FadeUpSectionProps> = ({
  children,
  delay = 0,
  duration = 0.45,
  className = '',
  amount = 'some',
  ...rest
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration,
        delay,
        ease: appleEase,
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

export default FadeUpSection;

