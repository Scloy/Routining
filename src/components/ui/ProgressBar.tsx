import React from 'react';

interface ProgressBarProps {
  progress: number;
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'info';
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  size = 'md',
  color = 'success',
  className = '',
}) => {
  const normalizedProgress = Math.max(0, Math.min(100, progress));
  const fillGradient =
    color === 'success'
      ? 'var(--accent-success)'
      : color === 'warning'
      ? 'var(--accent-warning)'
      : color === 'primary'
      ? 'var(--accent-primary)'
      : 'var(--accent-secondary)';

  return (
    <div className={`progress-bar progress-bar--${size} ${className}`}>
      <div
        className="progress-bar__fill"
        style={{
          width: `${normalizedProgress}%`,
          background: fillGradient,
          transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />
    </div>
  );
};
