import { ArrowUp, FileText, Paperclip } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Dropdown } from '../Dropdown';
import { Spinner } from '../LoadingIndicator';

export function PromptComposer({
  value,
  onChange,
  onSubmit,
  documents = [],
  selectedDocumentId,
  onSelectDocument,
  onUploadClick,
  isSending = false,
  disabled = false,
  placeholder = 'Ask a question about your document…',
}) {
  const textareaRef = useRef(null);

  // Auto-resize multiline textarea up to 180px without layout jitter
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const readyDocs = documents.filter((doc) => doc.status === 'ready');
  const dropdownItems = documents.map((doc) => ({
    value: doc._id,
    label: doc.originalName,
    sublabel:
      doc.status === 'ready'
        ? 'Ready'
        : doc.status === 'processing'
          ? 'Processing…'
          : 'Failed',
    disabled: doc.status !== 'ready',
  }));

  const canSend =
    Boolean(value.trim()) &&
    Boolean(selectedDocumentId) &&
    readyDocs.some((d) => d._id === selectedDocumentId) &&
    !isSending &&
    !disabled;

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (canSend) {
        onSubmit();
      }
    }
  };

  return (
    <div className="w-full rounded-xl border border-border bg-bg-elevated shadow-floating focus-within:border-border-strong transition-colors duration-fast">
      <div className="px-4 pt-3 pb-2">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          disabled={disabled || isSending}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Ask a question about your document"
          className="w-full resize-none bg-transparent text-[15px] text-text placeholder:text-text-muted leading-relaxed focus:outline-none max-h-[180px] overflow-y-auto disabled:opacity-60"
        />
      </div>

      <div className="px-3 pb-2.5 pt-1 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0 max-w-full">
          {onUploadClick && (
            <button
              type="button"
              onClick={onUploadClick}
              title="Upload a PDF document"
              aria-label="Upload a PDF document"
              className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-md border border-border bg-bg text-text-secondary hover:text-text hover:bg-bg-secondary transition-colors"
            >
              <Paperclip className="h-4 w-4" />
            </button>
          )}

          <Dropdown
            items={dropdownItems}
            selectedValue={selectedDocumentId}
            onSelect={onSelectDocument}
            placeholder={
              documents.length === 0 ? 'No PDFs uploaded' : 'Select a PDF'
            }
            icon={FileText}
            direction="up"
            ariaLabel="Select document context"
            buttonClassName="max-w-[200px] sm:max-w-[260px]"
          />
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <span className="hidden sm:inline text-[11.5px] text-text-muted">
            Enter to send · Shift+Enter for new line
          </span>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSend}
            aria-label="Send question"
            className="h-8 w-8 shrink-0 rounded-lg bg-accent text-white dark:text-[#131416] hover:bg-accent-hover disabled:opacity-40 disabled:pointer-events-none inline-flex items-center justify-center transition-all duration-fast active:scale-95"
          >
            {isSending ? <Spinner size="sm" /> : <ArrowUp className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
