import { forwardRef, useId } from 'react';

export const Input = forwardRef(function Input(
  {
    label,
    error,
    hint,
    rightElement,
    className = '',
    id: providedId,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = providedId || generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[13px] font-medium text-text mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`w-full h-10 px-3.5 text-[14px] bg-bg text-text placeholder:text-text-muted rounded-md border transition-colors duration-fast focus:outline-none ${
            error
              ? 'border-[var(--color-danger)] focus:border-[var(--color-danger)]'
              : 'border-border hover:border-border-strong focus:border-accent'
          } ${rightElement ? 'pr-10' : ''} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {rightElement}
          </div>
        )}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-[12.5px] text-[var(--color-danger)]">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-[12px] text-text-secondary">{hint}</p>
      )}
    </div>
  );
});
