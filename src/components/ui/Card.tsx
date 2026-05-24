import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'glass' | 'active' | 'next' | 'borderless';
  glow?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  glow = false,
  className = '',
  style,
  ...props
}) => {
  const baseClass = 'card';
  const variantClass = variant !== 'default' ? `card--${variant}` : '';
  const classes = [baseClass, variantClass, className].filter(Boolean).join(' ');

  const glowStyle: React.CSSProperties = glow
    ? {
        position: 'relative',
        overflow: 'hidden',
      }
    : {};

  return (
    <div className={classes} style={style} {...props}>
      <div>{children}</div>
    </div>
  );
};
