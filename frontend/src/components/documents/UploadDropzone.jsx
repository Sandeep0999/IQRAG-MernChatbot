import { AlertCircle, CheckCircle2, FileText, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '../Button';

const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB (matches backend MAX_FILE_SIZE_MB)

export function UploadDropzone({ onUploadSuccess, onUploadCompleteRefresh }) {
  const inputRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text: string }

  const validateFile = (file) => {
    if (!file) return 'Please select a file.';
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return 'Only PDF (.pdf) documents are supported.';
    }
    if (file.size === 0) {
      return 'The selected PDF file is empty.';
    }
    if (file.size > MAX_SIZE_BYTES) {
      return 'File exceeds the 100 MB upload limit.';
    }
    return null;
  };

  const processFile = async (file) => {
    const validationError = validateFile(file);
    if (validationError) {
      setStatusMessage({ type: 'error', text: validationError });
      return;
    }

    setStatusMessage(null);
    setSelectedFileName(file.name);
    setUploadProgress(0);
    setIsUploading(true);

    try {
      const uploadedDoc = await onUploadSuccess(file, (percent) => {
        setUploadProgress(percent);
      });
      setStatusMessage({
        type: 'success',
        text: `"${uploadedDoc.originalName}" was processed and indexed successfully.`,
      });
    } catch (error) {
      setStatusMessage({
        type: 'error',
        text: error.message || 'Failed to upload and process the PDF.',
      });
      if (onUploadCompleteRefresh) {
        onUploadCompleteRefresh();
      }
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (isUploading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isUploading) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border border-dashed transition-colors duration-fast p-6 sm:p-8 text-center ${
          isDragging
            ? 'border-accent bg-accent-subtle/40'
            : 'border-border-strong bg-bg-secondary/40 hover:bg-bg-secondary/70'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          disabled={isUploading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processFile(file);
          }}
        />

        <div className="mx-auto h-11 w-11 rounded-lg bg-accent-subtle text-accent flex items-center justify-center mb-3.5">
          <UploadCloud className="h-5 w-5" />
        </div>

        {isUploading ? (
          <div className="max-w-sm mx-auto space-y-2.5">
            <div className="flex items-center justify-center gap-2 text-[14px] font-medium text-text">
              <FileText className="h-4 w-4 text-accent shrink-0" />
              <span className="truncate">{selectedFileName}</span>
            </div>

            <div className="w-full h-2 rounded-full bg-border overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-200"
                style={{ width: `${Math.max(uploadProgress, 8)}%` }}
              />
            </div>

            <p className="text-[12.5px] text-text-secondary">
              {uploadProgress < 100
                ? `Uploading PDF (${uploadProgress}%)…`
                : 'Extracting text, chunking, and generating Gemini embeddings…'}
            </p>
          </div>
        ) : (
          <>
            <p className="text-[15px] font-medium text-text">
              Drag and drop your PDF file here
            </p>
            <p className="mt-1 text-[13px] text-text-secondary">
              Supports text-based PDFs (.pdf) up to 100 MB per file.
            </p>
            <div className="mt-4">
              <Button
                variant="secondary"
                size="md"
                onClick={() => inputRef.current?.click()}
              >
                Browse files
              </Button>
            </div>
          </>
        )}
      </div>

      {statusMessage && (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 p-3.5 rounded-lg border text-[13.5px] ${
            statusMessage.type === 'error'
              ? 'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]'
              : 'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]'
          }`}
        >
          {statusMessage.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}
    </div>
  );
}
