import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown, Copy, Quote, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime } from '../../utils/formatters';
import { MarkdownRenderer } from '../MarkdownRenderer';

export function ChatMessage({ message }) {
  const prefersReducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [sourcesExpanded, setSourcesExpanded] = useState(false);

  const isUser = message.role === 'user';
  const sources = Array.isArray(message.sources) ? message.sources : [];

  const handleCopyResponse = async () => {
    try {
      await navigator.clipboard.writeText(message.content || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={`w-full ${isUser ? 'flex justify-end' : ''}`}
    >
      {isUser ? (
        <div className="max-w-[85%] sm:max-w-[75%]">
          <div className="rounded-2xl rounded-br-sm bg-bg-secondary border border-border px-4 py-2.5 text-[15px] text-text leading-relaxed whitespace-pre-wrap break-words">
            {message.content}
          </div>
          {message.createdAt && (
            <div className="mt-1 text-right text-[11px] text-text-muted pr-1">
              {formatDateTime(message.createdAt)}
            </div>
          )}
        </div>
      ) : (
        <div className="w-full space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-text-secondary">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>!QRAG</span>
              {message.createdAt && (
                <span className="text-text-muted font-normal">
                  · {formatDateTime(message.createdAt)}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyResponse}
              aria-label="Copy response"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[12px] text-text-secondary hover:text-text hover:bg-bg-secondary transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="pl-0.5">
            <MarkdownRenderer content={message.content} />
          </div>

          {/* Retrieved Source Citations */}
          {sources.length > 0 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSourcesExpanded((prev) => !prev)}
                aria-expanded={sourcesExpanded}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-bg-secondary/60 hover:bg-bg-secondary text-[12px] font-medium text-text-secondary hover:text-text transition-colors"
              >
                <Quote className="h-3 w-3 text-accent" />
                <span>
                  {sources.length} retrieved {sources.length === 1 ? 'source' : 'sources'}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-fast ${
                    sourcesExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {sourcesExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2.5 space-y-2">
                      <p className="text-[11.5px] text-text-muted">
                        Retrieved context excerpts matched by cosine similarity (shown for
                        reference):
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {sources.map((src, idx) => (
                          <div
                            key={`${src.chunkIndex}-${idx}`}
                            className="p-3 rounded-md border border-border bg-bg-secondary/50 text-[12.5px]"
                          >
                            <div className="font-mono text-[11px] font-medium text-accent mb-1">
                              Chunk #{src.chunkIndex}
                            </div>
                            <p className="text-text-secondary leading-relaxed whitespace-pre-wrap break-words">
                              {src.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
