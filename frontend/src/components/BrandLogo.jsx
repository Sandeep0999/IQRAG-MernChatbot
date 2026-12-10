export function BrandLogo({ size = 'md', showTagline = false, collapsed = false }) {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-9 w-9' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-lg' : 'text-base';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconDim} shrink-0 rounded-md bg-accent-subtle border border-accent/20 flex items-center justify-center text-accent`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-[60%] w-[60%]"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z" />
          <path d="M14 2v5h5" />
          <path d="M9.5 13.5l1.5 1.5 3.5-3.5" />
        </svg>
      </div>

      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className={`${textSize} font-semibold tracking-tight text-text`}>
            !QRAG
          </span>
          {showTagline && (
            <span className="mt-1 text-[11px] font-medium text-text-secondary tracking-wide">
              Upload. Ask. Understand.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
