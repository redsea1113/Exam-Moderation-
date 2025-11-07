import React from 'react';
import { CheckCircleIcon } from './Icons';

interface ModerationResultProps {
  result: string;
}

const formatPlainTextReport = (text: string): React.ReactNode[] => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        if (line === '') {
            continue; // Skip empty lines
        }

        // Check if the line is an uppercase title
        const isTitle = line === line.toUpperCase() && /[A-Z]/.test(line) && line.length > 3;

        if (isTitle) {
            elements.push(
                <h3 key={i} className="text-xl font-semibold text-slate-800 mt-6 mb-3 pb-2 border-b border-slate-200">
                    {line}
                </h3>
            );
        } else {
            // Treat as a regular paragraph
            elements.push(
                <p key={i} className="text-slate-600 leading-relaxed my-2">
                    {line}
                </p>
            );
        }
    }

    return elements;
};


export const ModerationResult: React.FC<ModerationResultProps> = ({ result }) => {
  return (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-100">
        <header className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-200">
          <div className="p-2 bg-green-100 rounded-full">
            <CheckCircleIcon className="h-6 w-6 text-green-600"/>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Moderation Report</h2>
        </header>
        <div className="prose prose-slate max-w-none">
            {formatPlainTextReport(result)}
        </div>
    </div>
  );
};