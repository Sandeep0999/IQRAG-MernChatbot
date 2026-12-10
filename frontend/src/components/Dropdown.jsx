import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function Dropdown({
  items = [],
  selectedValue,
  onSelect,
  placeholder = 'Select an option',
  icon: Icon,
  align = 'left',
  direction = 'down',
  disabled = false,
  className = '',
  buttonClassName = '',
  ariaLabel = 'Select option',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedItem = items.find((item) => item.value === selectedValue);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const positionClass =
    direction === 'up'
      ? 'bottom-full mb-2'
      : 'top-full mt-1.5';
  const alignClass = align === 'right' ? 'right-0' : 'left-0';

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex items-center justify-between gap-2 h-8 px-2.5 rounded-md border border-border bg-bg text-[13px] text-text hover:bg-bg-secondary hover:border-border-strong transition-colors duration-fast disabled:opacity-50 disabled:pointer-events-none max-w-full ${buttonClassName}`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          {Icon && <Icon className="h-3.5 w-3.5 shrink-0 text-text-secondary" />}
          <span className="truncate font-medium">
            {selectedItem ? selectedItem.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-text-secondary transition-transform duration-fast ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: direction === 'up' ? 4 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direction === 'up' ? 4 : -4 }}
            transition={{ duration: 0.14 }}
            role="listbox"
            className={`absolute ${positionClass} ${alignClass} z-[var(--z-dropdown)] min-w-[230px] max-w-[300px] max-h-64 overflow-y-auto rounded-lg border border-border bg-bg-elevated p-1 shadow-floating`}
          >
            {items.length === 0 ? (
              <div className="px-3 py-2.5 text-[12.5px] text-text-secondary">
                No documents available
              </div>
            ) : (
              items.map((item) => {
                const isSelected = item.value === selectedValue;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={item.disabled}
                    onClick={() => {
                      onSelect(item.value);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-sm text-left text-[13px] transition-colors duration-fast disabled:opacity-45 disabled:pointer-events-none ${
                      isSelected
                        ? 'bg-accent-subtle text-accent font-medium'
                        : 'text-text hover:bg-bg-secondary'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{item.label}</div>
                      {item.sublabel && (
                        <div className="text-[11px] text-text-secondary truncate">
                          {item.sublabel}
                        </div>
                      )}
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
