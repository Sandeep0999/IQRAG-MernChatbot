export function Spinner({ size = 'md', className = '' }) {
  const dim = size === 'sm' ? 'h-3.5 w-3.5 border-[1.75px]' : size === 'lg' ? 'h-6 w-6 border-2' : 'h-4 w-4 border-2';

  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block ${dim} rounded-full border-current border-t-transparent animate-spin ${className}`}
    />
  );
}

export function ThinkingIndicator() {
  return (
    <div className="inline-flex items-center gap-1.5 py-1" role="status" aria-label="Generating answer">
      <span className="h-1.5 w-1.5 rounded-full bg-text-secondary animate-pulse" />
      <span
        className="h-1.5 w-1.5 rounded-full bg-text-secondary animate-pulse"
        style={{ animationDelay: '150ms' }}
      />
      <span
        className="h-1.5 w-1.5 rounded-full bg-text-secondary animate-pulse"
        style={{ animationDelay: '300ms' }}
      />
      <span className="ml-1.5 text-[13px] text-text-secondary">
        Searching document & generating answer…
      </span>
    </div>
  );
}
