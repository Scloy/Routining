import React from 'react';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'active' | 'completed' | 'missed' | 'skipped' | 'postponed' | 'primary' | 'secondary' | 'warning' | 'info';
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'info',
  dot = false,
  className = '',
  style,
  ...props
}) => {
  const baseClass = 'status-badge';
  const variantClass = `status-badge--${variant}`;
  const classes = [baseClass, variantClass, className].filter(Boolean).join(' ');

  return (
    <span className={classes} style={style} {...props}>
      {dot && <span className="status-badge__dot" />}
      {children}
    </span>
  );
};
