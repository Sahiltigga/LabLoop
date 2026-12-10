import React from 'react';

/**
 * Reusable card surface with subtle GPU-composited entrance animation
 * and clean hover elevation. Respects prefers-reduced-motion via CSS.
 */
export const AnimatedCard = ({
  children,
  className = '',
  delayMs = 0,
  hoverable = true,
  onClick,
  ...rest
}) => {
  return (
    <div
      onClick={onClick}
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      className={`labloop-card-enter ${hoverable ? 'labloop-card-hover' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export default AnimatedCard;
