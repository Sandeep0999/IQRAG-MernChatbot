export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes < 0) {
    return '0 B';
  }
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/**
 * Maps backend document statuses ('processing' | 'ready' | 'failed')
 * into accessible labels and semantic visual styling.
 */
export function getDocumentStatusMeta(status) {
  switch (status) {
    case 'ready':
      return {
        label: 'Indexed',
        tone: 'success',
        description: 'Ready for questions',
      };
    case 'processing':
      return {
        label: 'Processing',
        tone: 'warning',
        description: 'Extracting & embedding text',
      };
    case 'failed':
      return {
        label: 'Failed',
        tone: 'danger',
        description: 'Could not process PDF',
      };
    default:
      return {
        label: status || 'Unknown',
        tone: 'neutral',
        description: '',
      };
  }
}

export function getUserInitials(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
