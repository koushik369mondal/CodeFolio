import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle } from 'lucide-react';

/**
 * ChaiUI ConfirmDialog
 * - Portal to body
 * - Frosted backdrop (bg-black/60 backdrop-blur-sm)
 * - role="alertdialog" card (rounded-2xl border border-card-edge-hover bg-card p-6, no drop shadow)
 * - Warning icon in red-tinted circle
 * - Focus on the safe choice first
 * - Escape key & backdrop click cancel
 */
const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, problemTitle, isDeleting }) => {
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      // Focus safe button first
      setTimeout(() => cancelBtnRef.current?.focus(), 50);

      const handleKeyDown = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const content = (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      aria-describedby="delete-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onClose();
      }}
    >
      <div
        className="max-w-md w-full p-6 rounded-2xl bg-card border border-card-edge-hover shadow-none animate-scale-in my-auto"
      >
        {/* Warning Icon & Heading */}
        <div className="flex items-start gap-4 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0 text-red-500">
            <AlertTriangle className="w-5 h-5 stroke-[2]" />
          </div>
          <div>
            <h3 id="delete-modal-title" className="text-base font-semibold text-foreground tracking-tight">
              Delete problem
            </h3>
            <p id="delete-modal-desc" className="text-xs text-muted mt-1 leading-relaxed">
              You are about to permanently delete <span className="font-semibold text-foreground">"{problemTitle}"</span>.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-red-500/20 bg-red-500/[0.05] text-xs text-red-400 leading-relaxed mb-6">
          This will permanently remove the problem and all associated practice attempts and spaced recall data. This action cannot be undone.
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="btn-secondary text-xs px-4 py-2"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="btn-danger text-xs px-4 py-2"
          >
            {isDeleting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1.5" />
                <span>Deleting…</span>
              </>
            ) : (
              'Delete permanently'
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};

export default DeleteConfirmModal;
