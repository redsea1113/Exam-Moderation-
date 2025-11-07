import React from 'react';
import type { ModerationScores } from '../types';
import { SparklesIcon } from './Icons';

interface ScoreDisplayProps {
  scores: ModerationScores;
}

const getScoreColor = (score: number): string => {
  if (score >= 80) return 'text-green-500';
  if (score >= 60) return 'text-yellow-500';
  return 'text-red-500';
};

const CircularProgress: React.FC<{ score: number, size: number, stroke: number }> = ({ score, size, stroke }) => {
  const radius = (size - stroke) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - ((score || 0) / 100) * circumference;
  const colorClass = getScoreColor(score);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        height={size}
        width={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <circle
          stroke="currentColor"
          className="text-slate-200"
          fill="transparent"
          strokeWidth={stroke}
          r={radius}
          cx={size/2}
          cy={size/2}
        />
        <circle
          stroke="currentColor"
          className={`transition-all duration-1000 ease-in-out ${colorClass}`}
          fill="transparent"
          strokeWidth={stroke}
          strokeDasharray={`${circumference} ${circumference}`}
          style={{ strokeDashoffset }}
          strokeLinecap="round"
          r={radius}
          cx={size/2}
          cy={size/2}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={`font-bold ${size >= 120 ? 'text-3xl' : 'text-xl'} ${colorClass}`}>{Math.round(score || 0)}</span>
        <span className={`font-semibold ${size >= 120 ? 'text-lg' : 'text-base'} ${colorClass} mt-1`}>%</span>
      </div>
    </div>
  );
};

export const ScoreDisplay: React.FC<ScoreDisplayProps> = ({ scores }) => {
  const scoreItems = [
    { label: 'Validity', score: scores.validity },
    { label: 'Language', score: scores.language },
    { label: 'Formatting', score: scores.formatting },
    { label: 'CLO Coverage', score: scores.cloCoverage },
  ];

  return (
    <div className="bg-white p-6 md:p-8 rounded-xl shadow-sm border border-slate-100 animate-fade-in">
      <header className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-200">
        <div className="p-2 bg-blue-100 rounded-full">
          <SparklesIcon className="h-6 w-6 text-blue-600"/>
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Quantitative Analysis</h2>
      </header>
      
      <div className="flex flex-col lg:flex-row items-center justify-center gap-8">
        <div className="flex-shrink-0 flex flex-col items-center p-4 rounded-lg">
          <h3 className="text-lg font-bold text-slate-800 mb-3">Overall Score</h3>
          <CircularProgress score={scores.overallScore} size={140} stroke={12} />
        </div>

        <div className="w-full flex-grow grid grid-cols-2 gap-4">
          {scoreItems.map(item => (
             <div key={item.label} className="bg-slate-50/70 p-4 rounded-lg flex flex-col items-center justify-center text-center border border-slate-200/80">
              <CircularProgress score={item.score} size={90} stroke={9} />
              <h4 className="text-sm font-semibold text-slate-700 mt-3 text-center">{item.label}</h4>
            </div>
          ))}
        </div>
      </div>
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
            animation: fade-in 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};