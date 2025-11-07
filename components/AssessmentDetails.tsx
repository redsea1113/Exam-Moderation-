import React from 'react';
import type { AssessmentItem } from '../types';
import { DocumentTextIcon } from './Icons';

interface AssessmentDetailsProps {
  assessments: AssessmentItem[] | null;
  isExtracting: boolean;
  hasSpecFile: boolean;
}

export const AssessmentDetails: React.FC<AssessmentDetailsProps> = ({ assessments, isExtracting, hasSpecFile }) => {
  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-8">
      <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
        <DocumentTextIcon className="h-6 w-6 text-slate-500" />
        Extracted Assessment Specifications
      </h3>
      {isExtracting && (
        <div className="flex items-center gap-3 text-slate-500">
          <div className="loader ease-linear rounded-full border-2 border-t-2 border-slate-200 h-5 w-5 animate-spin" style={{ borderTopColor: '#3b82f6' }}></div>
          <span>Analyzing specification and extracting assessment details...</span>
        </div>
      )}
      {!isExtracting && assessments && assessments.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Assessment</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Type</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Weight</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Cognitive Complexity</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Item Type</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Item Count</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Duration</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Mark Allocation</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {assessments.map((item, index) => (
                <tr key={index} className="hover:bg-slate-50/50">
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{item.name || '-'}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">{item.type || '-'}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">{item.weight || '-'}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">{item.cognitiveComplexity || '-'}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">{item.itemType || '-'}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">{item.itemCount ?? '-'}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">{item.duration || '-'}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">{item.markAllocation || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!isExtracting && hasSpecFile && (!assessments || assessments.length === 0) && (
         <p className="text-slate-500">Could not extract any assessment details from the provided file. Please check the file format and content.</p>
      )}
       {!isExtracting && !hasSpecFile && (
         <p className="text-slate-500">Please upload an assessment specification CSV to automatically extract assessment details.</p>
      )}
    </div>
  );
};