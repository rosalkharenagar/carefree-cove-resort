import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-resort-deepgreen/50 p-4 backdrop-blur-sm">
      <div className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-resort-sand`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-resort-sand/70 bg-white px-6 py-4">
          <h3 className="text-2xl font-semibold text-resort-darkgreen">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-resort-muted transition hover:bg-resort-beige hover:text-resort-darkgreen"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
