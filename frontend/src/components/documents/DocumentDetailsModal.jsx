import { MessageSquare } from 'lucide-react';
import { formatDateTime, formatFileSize, getDocumentStatusMeta } from '../../utils/formatters';
import { Button } from '../Button';
import { Modal } from '../Modal';
import { StatusBadge } from '../StatusBadge';

export function DocumentDetailsModal({ document, onClose, onOpenChat }) {
  if (!document) return null;

  const statusMeta = getDocumentStatusMeta(document.status);

  return (
    <Modal
      isOpen={Boolean(document)}
      onClose={onClose}
      title="Document Details"
      description="Metadata and indexing status from your knowledge base."
    >
      <div className="space-y-3 text-[13.5px]">
        <div className="flex items-center justify-between py-2 border-b border-border gap-4">
          <span className="text-text-secondary">File name</span>
          <span className="font-medium text-text truncate text-right">
            {document.originalName}
          </span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-border gap-4">
          <span className="text-text-secondary">Format</span>
          <span className="font-mono text-[12.5px] text-text">PDF</span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-border gap-4">
          <span className="text-text-secondary">File size</span>
          <span className="text-text">{formatFileSize(document.fileSize)}</span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-border gap-4">
          <span className="text-text-secondary">Uploaded</span>
          <span className="text-text">{formatDateTime(document.createdAt)}</span>
        </div>
        <div className="flex items-center justify-between py-2 gap-4">
          <span className="text-text-secondary">Status</span>
          <div className="flex items-center gap-2">
            <StatusBadge status={document.status} />
            <span className="text-[12px] text-text-muted">{statusMeta.description}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-end gap-2.5">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        {document.status === 'ready' && (
          <Button
            onClick={() => {
              onClose();
              onOpenChat(document._id);
            }}
          >
            <MessageSquare className="h-4 w-4" />
            Ask in Chat
          </Button>
        )}
      </div>
    </Modal>
  );
}
