import { ArrowDown, FileText, FolderOpen, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { ChatMessage } from '../components/chat/ChatMessage';
import { PromptComposer } from '../components/chat/PromptComposer';
import { UploadDropzone } from '../components/documents/UploadDropzone';
import { Spinner, ThinkingIndicator } from '../components/LoadingIndicator';
import { ConfirmModal, Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { chatApi, documentsApi } from '../services/api';

const SUGGESTED_PROMPTS = [
  'Summarize the main topics covered in this document.',
  'List the key definitions and concepts explained here.',
  'What important conclusions or takeaways are mentioned?',
];

export function ChatPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [docsError, setDocsError] = useState('');

  const [selectedDocumentId, setSelectedDocumentId] = useState(
    () => searchParams.get('doc') || ''
  );

  const [messages, setMessages] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const [question, setQuestion] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [failedQuestion, setFailedQuestion] = useState('');

  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const scrollContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const forceScrollRef = useRef(false);
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);

  // Load user's documents
  const fetchDocuments = useCallback(async () => {
    setDocsLoading(true);
    setDocsError('');
    try {
      const response = await documentsApi.list();
      const list = response.documents || [];
      setDocuments(list);

      const urlDocId = searchParams.get('doc');
      const hasUrlDoc = urlDocId && list.some((d) => d._id === urlDocId);

      if (hasUrlDoc) {
        setSelectedDocumentId(urlDocId);
      } else if (list.length > 0) {
        const firstReady = list.find((d) => d.status === 'ready') || list[0];
        setSelectedDocumentId((prev) =>
          prev && list.some((d) => d._id === prev) ? prev : firstReady._id
        );
      } else {
        setSelectedDocumentId('');
      }
    } catch (error) {
      setDocsError(error.message || 'Unable to load your documents.');
    } finally {
      setDocsLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const selectedDocument = useMemo(
    () => documents.find((doc) => doc._id === selectedDocumentId) || null,
    [documents, selectedDocumentId]
  );

  // Load chat history whenever the active document changes
  const fetchChatHistory = useCallback(async (docId) => {
    if (!docId) {
      setMessages([]);
      return;
    }

    setHistoryLoading(true);
    setHistoryError('');
    setSendError('');
    setFailedQuestion('');

    try {
      const response = await chatApi.getHistory(docId);
      setMessages(response.messages || []);
      isNearBottomRef.current = true;
      forceScrollRef.current = true;
    } catch (error) {
      setHistoryError(error.message || 'Failed to load chat history.');
      setMessages([]);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedDocumentId) {
      fetchChatHistory(selectedDocumentId);
    } else {
      setMessages([]);
    }
  }, [selectedDocumentId, fetchChatHistory]);

  const scrollToBottom = useCallback((smooth = true) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    messagesEndRef.current?.scrollIntoView({
      behavior: smooth && !prefersReduced ? 'smooth' : 'auto',
      block: 'end',
    });
  }, []);

  // Scroll thoughtfully when messages update without forcing readers away from older messages
  useEffect(() => {
    if (forceScrollRef.current || isNearBottomRef.current) {
      scrollToBottom(true);
      forceScrollRef.current = false;
    }
  }, [messages, isSending, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 120;
    isNearBottomRef.current = nearBottom;
    setShowJumpToBottom(!nearBottom && messages.length > 0);
  };

  const handleSelectDocument = (docId) => {
    setSelectedDocumentId(docId);
    setSearchParams(docId ? { doc: docId } : {});
  };

  const handleSendQuestion = async (customText) => {
    const textToSend = (typeof customText === 'string' ? customText : question).trim();
    if (!textToSend || !selectedDocumentId || isSending) return;
    if (selectedDocument?.status !== 'ready') return;

    setSendError('');
    setFailedQuestion('');
    if (typeof customText !== 'string') {
      setQuestion('');
    }

    const optimisticUserMessage = {
      role: 'user',
      content: textToSend,
      sources: [],
      createdAt: new Date().toISOString(),
    };

    forceScrollRef.current = true;
    setMessages((prev) => [...prev, optimisticUserMessage]);
    setIsSending(true);

    try {
      const response = await chatApi.ask({
        documentId: selectedDocumentId,
        question: textToSend,
      });

      const assistantMessage = {
        role: 'assistant',
        content: response.answer,
        sources: response.sources || [],
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      // Remove optimistic message on failure and let user retry effortlessly
      setMessages((prev) => prev.slice(0, -1));
      setFailedQuestion(textToSend);
      setSendError(error.message || 'Failed to generate an answer. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleNewChatTrigger = () => {
    if (!selectedDocumentId || messages.length === 0) {
      setSendError('');
      setFailedQuestion('');
      return;
    }
    setClearModalOpen(true);
  };

  const handleConfirmClearChat = async () => {
    if (!selectedDocumentId) return;
    setIsClearing(true);
    try {
      await chatApi.clearHistory(selectedDocumentId);
      setMessages([]);
      setSendError('');
      setFailedQuestion('');
      setClearModalOpen(false);
    } catch (error) {
      setSendError(error.message || 'Unable to clear chat history.');
      setClearModalOpen(false);
    } finally {
      setIsClearing(false);
    }
  };

  const handleInlineUpload = async (file, onProgress) => {
    const response = await documentsApi.upload(file, onProgress);
    const newDoc = response.document;
    setDocuments((prev) => [newDoc, ...prev]);
    handleSelectDocument(newDoc._id);
    setUploadModalOpen(false);
    return newDoc;
  };

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <WorkspaceLayout
      documents={documents}
      selectedDocumentId={selectedDocumentId}
      onSelectDocument={handleSelectDocument}
      onNewChat={handleNewChatTrigger}
      lockViewportHeight
    >
      {/* Top Conversation Header */}
      <header className="h-14 shrink-0 px-4 sm:px-6 border-b border-border bg-bg flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="h-4 w-4 text-text-secondary shrink-0" />
          <span className="text-[14px] font-medium text-text truncate">
            {selectedDocument ? selectedDocument.originalName : 'New Conversation'}
          </span>
          {selectedDocument && <StatusBadge status={selectedDocument.status} />}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedDocument && messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setClearModalOpen(true)}
              title="Clear chat history for this document"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear chat</span>
            </Button>
          )}
          <Link to="/documents">
            <Button variant="secondary" size="sm">
              <FolderOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Manage PDFs</span>
            </Button>
          </Link>
        </div>
      </header>

      {/* Dedicated Scrollable Chat Container */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto scroll-container px-4 sm:px-6"
        >
          <div className="max-w-3xl mx-auto py-6 sm:py-8 min-h-full flex flex-col">
            {docsLoading || historyLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16 text-text-secondary">
                <Spinner size="lg" className="text-accent" />
                <span className="text-[13.5px]">
                  {docsLoading ? 'Loading your documents…' : 'Loading conversation…'}
                </span>
              </div>
            ) : docsError ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-16">
                <p className="text-[14px] text-[var(--color-danger)] mb-3">{docsError}</p>
                <Button variant="secondary" onClick={fetchDocuments}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              </div>
            ) : documents.length === 0 ? (
              /* Empty Knowledge Base State */
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 max-w-md mx-auto">
                <div className="h-12 w-12 rounded-xl bg-accent-subtle text-accent flex items-center justify-center mb-4">
                  <FileText className="h-6 w-6" />
                </div>
                <h1 className="text-[24px] font-semibold tracking-tight text-text">
                  Hello, {firstName}
                </h1>
                <p className="mt-2 text-[14.5px] text-text-secondary leading-relaxed">
                  Upload your first PDF document to start asking questions and receiving
                  source-backed answers.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Button onClick={() => setUploadModalOpen(true)}>Upload a PDF</Button>
                  <Link to="/documents">
                    <Button variant="secondary">Open Knowledge Base</Button>
                  </Link>
                </div>
              </div>
            ) : historyError ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-16">
                <p className="text-[14px] text-[var(--color-danger)] mb-3">{historyError}</p>
                <Button
                  variant="secondary"
                  onClick={() => fetchChatHistory(selectedDocumentId)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              </div>
            ) : messages.length === 0 ? (
              /* Welcoming Empty Chat State for Selected Document */
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-border bg-bg-secondary text-[12px] font-medium text-text-secondary mb-5">
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  <span>!QRAG Document Assistant</span>
                </div>

                <h1 className="text-[26px] sm:text-[32px] font-semibold tracking-tight text-text">
                  Ask anything about your PDF
                </h1>
                <p className="mt-2.5 text-[14.5px] text-text-secondary max-w-lg leading-relaxed">
                  Currently focused on{' '}
                  <span className="font-medium text-text">
                    {selectedDocument?.originalName}
                  </span>
                  . Responses are grounded strictly in retrieved document excerpts.
                </p>

                {selectedDocument?.status === 'ready' ? (
                  <div className="mt-7 w-full max-w-xl grid grid-cols-1 gap-2 text-left">
                    {SUGGESTED_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleSendQuestion(prompt)}
                        className="px-4 py-3 rounded-lg border border-border bg-bg-secondary/40 hover:bg-bg-secondary hover:border-border-strong text-[13.5px] text-text transition-colors duration-fast text-left"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 p-4 rounded-lg border border-border bg-bg-secondary/50 text-[13.5px] text-text-secondary max-w-md">
                    {selectedDocument?.status === 'processing'
                      ? 'This document is still being processed. Select an indexed PDF or upload a new one.'
                      : 'This document failed processing and cannot be queried. Please select another PDF or re-upload.'}
                  </div>
                )}
              </div>
            ) : (
              /* Active Conversation Messages */
              <div className="space-y-7 pb-4">
                {messages.map((msg, index) => (
                  <ChatMessage
                    key={`${msg.role}-${msg.createdAt || index}-${index}`}
                    message={msg}
                  />
                ))}

                {isSending && (
                  <div className="pt-1">
                    <ThinkingIndicator />
                  </div>
                )}
              </div>
            )}

            {/* Inline Send Error with Retry */}
            {sendError && (
              <div
                role="alert"
                className="mt-3 p-3.5 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)] text-[13.5px] flex items-center justify-between gap-3 flex-wrap"
              >
                <span>{sendError}</span>
                {failedQuestion && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleSendQuestion(failedQuestion)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} className="h-2 shrink-0" />
          </div>
        </div>

        {/* Floating Jump-to-Latest Button when reading older messages */}
        {showJumpToBottom && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10">
            <button
              type="button"
              onClick={() => {
                isNearBottomRef.current = true;
                setShowJumpToBottom(false);
                scrollToBottom(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-bg-elevated text-[12.5px] font-medium text-text shadow-floating hover:bg-bg-secondary transition-colors"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              <span>Latest messages</span>
            </button>
          </div>
        )}
      </div>

      {/* Anchored Prompt Composer */}
      <div className="shrink-0 px-4 sm:px-6 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] bg-bg border-t border-border/60">
        <div className="max-w-3xl mx-auto">
          <PromptComposer
            value={question}
            onChange={setQuestion}
            onSubmit={() => handleSendQuestion()}
            documents={documents}
            selectedDocumentId={selectedDocumentId}
            onSelectDocument={handleSelectDocument}
            onUploadClick={() => setUploadModalOpen(true)}
            isSending={isSending}
            disabled={docsLoading}
            placeholder={
              documents.length === 0
                ? 'Upload a PDF to start asking questions…'
                : selectedDocument?.status !== 'ready'
                  ? 'Select an indexed PDF to ask a question…'
                  : `Ask about ${selectedDocument.originalName}…`
            }
          />
          <p className="mt-2 text-center text-[11.5px] text-text-muted">
            !QRAG answers using retrieved document chunks only. Always verify critical details
            against the cited excerpts.
          </p>
        </div>
      </div>

      {/* Clear Chat Confirmation Modal */}
      <ConfirmModal
        isOpen={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        onConfirm={handleConfirmClearChat}
        title="Start a new chat?"
        description={`This will clear the existing conversation history for "${
          selectedDocument?.originalName || 'this document'
        }". Your uploaded document will not be deleted.`}
        confirmLabel="Clear & start new chat"
        isLoading={isClearing}
      />

      {/* Quick Upload PDF Modal */}
      <Modal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Upload PDF Document"
        description="Add a text-based PDF (up to 100 MB) to start chatting with it immediately."
        maxWidth="max-w-lg"
      >
        <UploadDropzone
          onUploadSuccess={handleInlineUpload}
          onUploadCompleteRefresh={fetchDocuments}
        />
      </Modal>
    </WorkspaceLayout>
  );
}
