import React, { useState } from 'react';
import type { ModerationResultData, Exam } from '../types';
import { ScoreDisplay } from './ScoreDisplay';
import { ModerationResult } from './ModerationResult';
import { PrintIcon, DownloadIcon, ClockIcon, SparklesIcon } from './Icons';
import { generateNewExamVersion } from '../services/geminiService';

interface ModerationModalProps {
  result: ModerationResultData;
  exam: Exam;
  onClose: () => void;
}

// Inform TypeScript about the global variables from the CDN scripts
declare const jspdf: any;
declare const html2canvas: any;

export const ModerationModal: React.FC<ModerationModalProps> = ({ result, exam, onClose }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [newVersionContent, setNewVersionContent] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const handlePrint = () => {
    window.print();
  };
    
  const handleExportPdf = async () => {
    setIsExporting(true);
    const reportElement = document.getElementById('printable-report');
    if (!reportElement) {
        console.error("Printable report element not found");
        setIsExporting(false);
        return;
    }

    try {
        const canvas = await html2canvas(reportElement, {
            scale: 2, // Improve resolution for better quality PDF
            useCORS: true,
            logging: false,
            windowWidth: reportElement.scrollWidth,
            windowHeight: reportElement.scrollHeight,
        });

        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = jspdf;
        
        // A4 dimensions in mm: 210 x 297
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const canvasAspectRatio = canvasWidth / canvasHeight;

        const imgHeight = pdfWidth / canvasAspectRatio;
        let heightLeft = imgHeight;
        let position = 0;

        // Add the first page
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdf.internal.pageSize.getHeight();

        // Add new pages if content overflows
        while (heightLeft > 0) {
            position = -pdf.internal.pageSize.getHeight() + position;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
            heightLeft -= pdf.internal.pageSize.getHeight();
        }
        
        pdf.save('Moderation-Report.pdf');

    } catch (error) {
        console.error("Error exporting PDF:", error);
    } finally {
        setIsExporting(false);
    }
  };

  const handleCreateNewVersion = async () => {
    setIsGenerating(true);
    setNewVersionContent(null);
    setGenerationError(null);
    try {
      const content = await generateNewExamVersion(exam.file, result.report);
      setNewVersionContent(content);
    } catch (e: any) {
      console.error("Failed to generate new exam version:", e);
      setGenerationError(e.message || "An unknown error occurred while generating the new version.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadNewVersion = () => {
    if (!newVersionContent) return;
    
    const { jsPDF } = jspdf;
    const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const pageHeight = pdf.internal.pageSize.getHeight();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 15;
    const maxLineWidth = pageWidth - margin * 2;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);

    const lines = pdf.splitTextToSize(newVersionContent, maxLineWidth);

    let cursorY = margin;
    const lineHeight = 6; // 6mm line height for 11pt font size

    lines.forEach((line: string) => {
        if (cursorY + lineHeight > pageHeight - margin) {
            pdf.addPage();
            cursorY = margin;
        }
        pdf.text(line, margin, cursorY);
        cursorY += lineHeight;
    });

    pdf.save(`${exam.name.replace(/\.[^/.]+$/, "")}-Revised.pdf`);
  };

  return (
    <div
      id="moderation-modal-wrapper"
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-fade-in-fast"
      onClick={onClose}
    >
      <div 
        className="bg-slate-50 rounded-xl shadow-2xl w-full max-w-4xl h-[90vh] overflow-y-auto relative animate-slide-up flex flex-col"
        onClick={e => e.stopPropagation()} // Prevent closing when clicking inside
      >
        <div className="sticky top-0 bg-slate-50/80 backdrop-blur-sm p-4 border-b border-slate-200 flex justify-between items-center z-10">
            <h2 className="text-xl font-bold text-slate-800">Moderation Analysis</h2>
            <div className="flex items-center gap-2">
                {newVersionContent ? (
                  <button
                      onClick={handleDownloadNewVersion}
                      className="flex items-center gap-2 bg-green-600 text-white font-semibold py-2 px-3 rounded-lg text-sm shadow-sm hover:bg-green-700 transition-all"
                  >
                      <DownloadIcon className="h-5 w-5" />
                      Download New Version
                  </button>
                ) : (
                  <button
                      onClick={handleCreateNewVersion}
                      disabled={isGenerating}
                      className="flex items-center gap-1.5 bg-blue-600 text-white font-semibold py-2 px-3 rounded-lg text-sm shadow-sm hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-wait transition-all"
                  >
                      {isGenerating ? (
                          <>
                              <ClockIcon className="h-5 w-5 animate-spin" />
                              <span>Generating...</span>
                          </>
                      ) : (
                          <>
                              <SparklesIcon className="h-5 w-5" />
                              <span>Create New Version</span>
                          </>
                      )}
                  </button>
                )}
                <button
                    onClick={handleExportPdf}
                    disabled={isExporting}
                    className="text-slate-500 hover:bg-slate-200 rounded-full p-2 disabled:opacity-50 disabled:cursor-wait"
                    aria-label="Export as PDF"
                >
                    {isExporting ? <ClockIcon className="h-6 w-6 animate-spin" /> : <DownloadIcon className="h-6 w-6" />}
                </button>
                <button
                    onClick={handlePrint}
                    className="text-slate-500 hover:bg-slate-200 rounded-full p-2"
                    aria-label="Print Report"
                >
                    <PrintIcon className="h-6 w-6" />
                </button>
                <button
                    onClick={onClose}
                    className="text-slate-500 hover:bg-slate-200 rounded-full p-2"
                    aria-label="Close"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
            </div>
        </div>
        <div className='flex-grow overflow-y-auto'>
            <div id="printable-report" className="p-4 sm:p-6 lg:p-8 space-y-8">
                <ScoreDisplay scores={result.scores} />
                <ModerationResult result={result.report} />
            </div>
            {generationError && (
              <div className="px-4 sm:px-6 lg:px-8 pb-4">
                  <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-md text-sm">
                      <strong>Generation Failed:</strong> {generationError}
                  </div>
              </div>
            )}
        </div>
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

        @media print {
            body * {
                visibility: hidden;
            }
            #moderation-modal-wrapper, #moderation-modal-wrapper * {
                visibility: visible;
            }
            #moderation-modal-wrapper {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
            }
            #moderation-modal-wrapper > div > .sticky { /* Hide modal header */
                display: none;
            }
            #printable-report {
                padding: 1.5cm;
                font-size: 10pt;
            }
            .rounded-xl, .rounded-lg, .rounded-full {
                border-radius: 0 !important;
            }
            .shadow-sm, .shadow-2xl {
                box-shadow: none !important;
            }
            .bg-white, .bg-slate-50, .bg-slate-50\\/70, .bg-green-50, .bg-blue-100, .bg-green-100 {
                background-color: transparent !important;
            }
            .border, .border-slate-100, .border-slate-200, .border-green-300, .border-slate-200\\/80 {
                border: 1px solid #ccc !important;
            }
            * {
                color: #000 !important;
            }
            .text-green-500, .text-yellow-500, .text-red-500 {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .text-slate-200 {
                stroke: #e2e8f0 !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .flex-col.lg\\:flex-row, .grid {
                page-break-inside: avoid;
            }
            thead {
                display: table-header-group;
            }
        }
      `}</style>
    </div>
  );
};
