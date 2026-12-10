import { forwardRef } from 'react';
import { Spinner } from './LoadingIndicator';

const variantClasses = {
  primary:
    'bg-accent text-white hover:bg-accent-hover border border-transparent shadow-subtle dark:text-[#131416] font-medium',
  secondary:
    'bg-bg text-text border border-border hover:bg-bg-secondary hover:border-border-strong font-medium shadow-subtle',
  ghost:
    'bg-transparent text-text-secondary hover:text-text hover:bg-bg-secondary border border-transparent font-medium',
  danger:
    'bg-[var(--color-danger-bg)] text-[var(--color-danger)] border border-[var(--color-danger-border)] hover:opacity-90 font-medium',
};

const sizeClasses = {
  sm: 'h-8 px-3 text-[13px] rounded-sm gap-1.5',
  md: 'h-9 px-4 text-[13.5px] rounded-md gap-2',
  lg: 'h-11 px-5 text-[14px] rounded-md gap-2',
};

export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    disabled = false,
    className = '',
    type = 'button',
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center whitespace-nowrap transition-all duration-fast active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none select-none ${
        variantClasses[variant] || variantClasses.primary
      } ${sizeClasses[size] || sizeClasses.md} ${className}`}
      {...props}
    >
      {isLoading && <Spinner size="sm" />}
      {children}
    </button>
  );
});
