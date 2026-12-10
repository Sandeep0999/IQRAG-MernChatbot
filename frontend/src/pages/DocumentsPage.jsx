import { motion, useReducedMotion } from 'framer-motion';
import {
  Eye,
  FileText,
  MessageSquare,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { DocumentDetailsModal } from '../components/documents/DocumentDetailsModal';
import { UploadDropzone } from '../components/documents/UploadDropzone';
import { Spinner } from '../components/LoadingIndicator';
import { ConfirmModal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { documentsApi } from '../services/api';
import { formatDate, formatFileSize } from '../utils/formatters';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'ready', label: 'Indexed' },
  { id: 'processing', label: 'Processing' },
  { id: 'failed', label: 'Failed' },
];

export function DocumentsPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const uploadSectionRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [detailsDoc, setDetailsDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  const fetchDocuments = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await documentsApi.list();
      setDocuments(response.documents || []);
    } catch (err) {
      setError(err.message || 'Unable to load documents.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUploadSuccess = async (file, onProgress) => {
    const response = await documentsApi.upload(file, onProgress);
    const createdDoc = response.document;
    setDocuments((prev) => [createdDoc, ...prev]);
    return createdDoc;
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setActionError('');

    try {
      await documentsApi.remove(deleteTarget._id);
      setDocuments((prev) => prev.filter((d) => d._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err.message || 'Failed to delete document.');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
      const matchesQuery = !q || doc.originalName?.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [documents, searchQuery, statusFilter]);

  const scrollToUpload = () => {
    uploadSectionRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <WorkspaceLayout documents={documents} lockViewportHeight={false}>
      {/* Sticky Page Header */}
      <header className="sticky top-0 z-[var(--z-sticky)] bg-bg/95 backdrop-blur-sm border-b border-border px-4 sm:px-8 py-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-semibold tracking-tight text-text">
              Your Knowledge Base
            </h1>
            <p className="mt-0.5 text-[14px] text-text-secondary">
              Manage the documents your AI assistant uses to answer questions.
            </p>
          </div>
          <Button onClick={scrollToUpload} className="self-start sm:self-auto">
            <Upload className="h-4 w-4" />
            Upload document
          </Button>
        </div>
      </header>

      {/* Natural Page-Level Scrolling Content */}
      <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Upload Area */}
          <section ref={uploadSectionRef} className="scroll-mt-24">
            <UploadDropzone
              onUploadSuccess={handleUploadSuccess}
              onUploadCompleteRefresh={fetchDocuments}
            />
          </section>

          {/* Search & Filter Toolbar */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:max-w-xs">
                <Search className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search documents…"
                  aria-label="Search documents"
                  className="w-full h-9 pl-9 pr-3 text-[13.5px] rounded-md border border-border bg-bg text-text placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              <div
                role="tablist"
                aria-label="Filter documents by status"
                className="inline-flex items-center p-0.5 rounded-md border border-border bg-bg-secondary self-start overflow-x-auto max-w-full"
              >
                {STATUS_FILTERS.map((filter) => {
                  const active = statusFilter === filter.id;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(filter.id)}
                      className={`px-3 py-1 rounded-[5px] text-[12.5px] font-medium whitespace-nowrap transition-all duration-fast ${
                        active
                          ? 'bg-bg text-text shadow-subtle'
                          : 'text-text-secondary hover:text-text'
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {actionError && (
              <div
                role="alert"
                className="p-3 rounded-md border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)] text-[13.5px]"
              >
                {actionError}
              </div>
            )}

            {/* Document List States */}
            {isLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-text-secondary border border-border rounded-xl bg-bg">
                <Spinner size="lg" className="text-accent" />
                <span className="text-[13.5px]">Loading documents…</span>
              </div>
            ) : error ? (
              <div className="py-14 px-4 text-center border border-border rounded-xl bg-bg space-y-3">
                <p className="text-[14px] text-[var(--color-danger)]">{error}</p>
                <Button variant="secondary" onClick={fetchDocuments}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="py-14 px-4 text-center border border-border rounded-xl bg-bg-secondary/30">
                <div className="mx-auto h-10 w-10 rounded-lg bg-bg-secondary border border-border flex items-center justify-center text-text-secondary mb-3">
                  <FileText className="h-5 w-5" />
                </div>
                <p className="text-[15px] font-medium text-text">
                  {documents.length === 0
                    ? 'No documents uploaded yet'
                    : 'No documents match your filter'}
                </p>
                <p className="mt-1 text-[13.5px] text-text-secondary">
                  {documents.length === 0
                    ? 'Upload a PDF above to index it into your knowledge base.'
                    : 'Try clearing the search query or changing the status filter.'}
                </p>
              </div>
            ) : (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
              >
                {/* Desktop & Tablet Table */}
                <div className="hidden md:block rounded-xl border border-border bg-bg overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-bg-secondary/60 text-[12px] font-medium uppercase tracking-wider text-text-secondary">
                        <th className="py-3 px-4">Document</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Size</th>
                        <th className="py-3 px-4">Uploaded</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-[13.5px]">
                      {filteredDocuments.map((doc) => (
                        <tr
                          key={doc._id}
                          className="hover:bg-bg-secondary/40 transition-colors duration-fast"
                        >
                          <td className="py-3.5 px-4 max-w-[280px]">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText className="h-4 w-4 text-accent shrink-0" />
                              <span
                                className="font-medium text-text truncate"
                                title={doc.originalName}
                              >
                                {doc.originalName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[12px] text-text-secondary">
                            PDF
                          </td>
                          <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap">
                            {formatFileSize(doc.fileSize)}
                          </td>
                          <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap">
                            {formatDate(doc.createdAt)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <StatusBadge status={doc.status} />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              {doc.status === 'ready' && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => navigate(`/chat?doc=${doc._id}`)}
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                  Chat
                                </Button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDetailsDoc(doc)}
                                title="View document details"
                                aria-label={`View details for ${doc.originalName}`}
                                className="p-2 rounded-md text-text-secondary hover:text-text hover:bg-bg-secondary transition-colors"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionError('');
                                  setDeleteTarget(doc);
                                }}
                                title="Delete document"
                                aria-label={`Delete ${doc.originalName}`}
                                className="p-2 rounded-md text-text-secondary hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Compact Cards */}
                <div className="md:hidden space-y-3">
                  {filteredDocuments.map((doc) => (
                    <div
                      key={doc._id}
                      className="p-4 rounded-xl border border-border bg-bg space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <FileText className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="font-medium text-[14px] text-text break-words">
                              {doc.originalName}
                            </div>
                            <div className="mt-1 text-[12px] text-text-secondary">
                              PDF · {formatFileSize(doc.fileSize)} ·{' '}
                              {formatDate(doc.createdAt)}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status={doc.status} />
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/70">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDetailsDoc(doc)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setActionError('');
                            setDeleteTarget(doc);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                        {doc.status === 'ready' && (
                          <Button
                            size="sm"
                            onClick={() => navigate(`/chat?doc=${doc._id}`)}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Chat
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </section>
        </div>
      </main>

      <DocumentDetailsModal
        document={detailsDoc}
        onClose={() => setDetailsDoc(null)}
        onOpenChat={(docId) => navigate(`/chat?doc=${docId}`)}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete document?"
        description={`"${
          deleteTarget?.originalName || ''
        }" along with all its indexed chunks and chat history will be permanently deleted.`}
        confirmLabel="Delete permanently"
        isLoading={isDeleting}
      />
    </WorkspaceLayout>
  );
}
