import React, { useState, useEffect } from 'react';

interface PdfViewerModalProps {
  file: File;
  onClose: () => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({ file, onClose }) => {
  const [fileUrl, setFileUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setFileUrl(url);

    // Cleanup the object URL on component unmount
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 animate-fade-in-fast"
      onClick={onClose}
    >
      <div
        className="bg-slate-100 rounded-xl shadow-2xl w-full max-w-4xl h-[90vh] overflow-hidden flex flex-col relative animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        <header className="bg-white p-4 border-b border-slate-200 flex justify-between items-center flex-shrink-0">
          <h2 className="text-lg font-bold text-slate-800 truncate pr-4" title={file.name}>
            Viewing: {file.name}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-500 hover:bg-slate-200 rounded-full p-2"
            aria-label="Close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>
        <main className="flex-grow bg-slate-200">
          {fileUrl ? (
            <iframe
              src={fileUrl}
              title={file.name}
              className="w-full h-full border-none"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <p className="text-slate-500">Loading PDF...</p>
            </div>
          )}
        </main>
      </div>
      <style>{`
        @keyframes fade-in-fast {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-fast { animation: fade-in-fast 0.3s ease-out forwards; }
        .animate-slide-up { animation: slide-up 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
};
