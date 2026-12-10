import { Check, Copy } from 'lucide-react';
import { isValidElement, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';

function extractTextFromNode(node) {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(extractTextFromNode).join('');
  if (isValidElement(node) && node.props?.children) {
    return extractTextFromNode(node.props.children);
  }
  return '';
}

function CodeBlock({ children, className }) {
  const [copied, setCopied] = useState(false);

  let language = 'text';
  if (isValidElement(children) && typeof children.props?.className === 'string') {
    const match = children.props.className.match(/language-([a-zA-Z0-9_-]+)/);
    if (match) language = match[1];
  } else if (typeof className === 'string') {
    const match = className.match(/language-([a-zA-Z0-9_-]+)/);
    if (match) language = match[1];
  }

  const rawCode = extractTextFromNode(children).replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="my-3.5 rounded-md border border-border bg-bg-secondary overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-border bg-bg-sidebar text-[12px] text-text-secondary">
        <span className="font-mono uppercase tracking-wider text-[11px]">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm hover:bg-bg-secondary hover:text-text transition-colors"
          aria-label="Copy code block"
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
      <div className="overflow-x-auto p-3.5">
        <pre className="m-0 font-mono text-[13px] leading-relaxed">{children}</pre>
      </div>
    </div>
  );
}

export function MarkdownRenderer({ content }) {
  return (
    <div className="qrag-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          pre: ({ children, className }) => (
            <CodeBlock className={className}>{children}</CodeBlock>
          ),
          table: ({ children }) => (
            <div className="my-3.5 overflow-x-auto rounded-md border border-border">
              <table>{children}</table>
            </div>
          ),
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}
