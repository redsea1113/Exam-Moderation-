import React, { useState, useEffect } from 'react';
import type { Exam, ModerationResultData, AssessmentItem } from '../types';
import {
  DocumentTextIcon,
  CheckCircleIcon,
  ClockIcon,
  AlertTriangleIcon,
  SparklesIcon,
  PencilIcon,
  EyeIcon,
  BookOpenIcon,
  LinkIcon,
} from './Icons';

interface ExamDetailModalProps {
  exam: Exam;
  isModerationReady: boolean;
  courseClos: string | null;
  assessments: AssessmentItem[] | null;
  onClose: () => void;
  onModerate: (examId: string) => void;
  onViewReport: (exam: Exam) => void;
  onUpdateExam: (exam: Exam) => void;
  onViewFile: (file: File) => void;
}

const StatusIndicator: React.FC<{ status: Exam['status'] }> = ({ status }) => {
  const statusConfig = {
    moderated: {
      icon: <CheckCircleIcon className="h-5 w-5 text-green-500" />,
      text: 'Moderated',
      textColor: 'text-green-700',
      bgColor: 'bg-green-100',
    },
    moderating: {
      icon: <ClockIcon className="h-5 w-5 text-blue-500 animate-spin" />,
      text: 'Moderating...',
      textColor: 'text-blue-700',
      bgColor: 'bg-blue-100',
    },
    failed: {
      icon: <AlertTriangleIcon className="h-5 w-5 text-red-500" />,
      text: 'Moderation Failed',
      textColor: 'text-red-700',
      bgColor: 'bg-red-100',
    },
    unmoderated: {
      icon: <div className="h-3 w-3 rounded-full bg-slate-400"></div>,
      text: 'Unmoderated',
      textColor: 'text-slate-700',
      bgColor: 'bg-slate-100',
    },
  };

  const config = statusConfig[status];

  return (
    <div className={`inline-flex items-center gap-2 py-1 px-3 rounded-full text-sm font-medium ${config.bgColor} ${config.textColor}`}>
      {config.icon}
      <span>{config.text}</span>
    </div>
  );
};

export const ExamDetailModal: React.FC<ExamDetailModalProps> = ({
  exam,
  isModerationReady,
  courseClos,
  assessments,
  onClose,
  onModerate,
  onViewReport,
  onUpdateExam,
  onViewFile,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(exam.name);
  const [isEditingTeacher, setIsEditingTeacher] = useState(false);
  const [editedTeacher, setEditedTeacher] = useState(exam.teacherName);
  const [isEditingSemester, setIsEditingSemester] = useState(false);
  const [editedSemester, setEditedSemester] = useState(exam.semester);
  const [isEditingCrn, setIsEditingCrn] = useState(false);
  const [editedCrn, setEditedCrn] = useState(exam.crn);
  const [isEditingClos, setIsEditingClos] = useState(false);
  const [selectedClos, setSelectedClos] = useState<string[]>(exam.coveredClos || []);

  const allClos = courseClos
    ? courseClos.split('\n').filter(line => line.trim()).map(line => line.replace(/^- /, '').trim())
    : [];

  useEffect(() => {
    setEditedName(exam.name);
    setEditedTeacher(exam.teacherName);
    setEditedSemester(exam.semester);
    setEditedCrn(exam.crn);
    setSelectedClos(exam.coveredClos || []);
    setIsEditing(false);
    setIsEditingTeacher(false);
    setIsEditingSemester(false);
    setIsEditingCrn(false);
    setIsEditingClos(false);
  }, [exam]);

  const handleSaveName = () => {
    if (editedName.trim()) {
      onUpdateExam({ ...exam, name: editedName.trim() });
      setIsEditing(false);
    }
  };

  const handleCancelEdit = () => {
    setEditedName(exam.name);
    setIsEditing(false);
  };
  
  const handleSaveTeacher = () => {
    onUpdateExam({ ...exam, teacherName: editedTeacher.trim() });
    setIsEditingTeacher(false);
  };
  const handleCancelTeacher = () => {
    setEditedTeacher(exam.teacherName);
    setIsEditingTeacher(false);
  };

  const handleSaveSemester = () => {
    onUpdateExam({ ...exam, semester: editedSemester.trim() });
    setIsEditingSemester(false);
  };
  const handleCancelSemester = () => {
    setEditedSemester(exam.semester);
    setIsEditingSemester(false);
  };

  const handleSaveCrn = () => {
    onUpdateExam({ ...exam, crn: editedCrn.trim() });
    setIsEditingCrn(false);
  };
  const handleCancelCrn = () => {
    setEditedCrn(exam.crn);
    setIsEditingCrn(false);
  };


  const handleSaveClos = () => {
    onUpdateExam({ ...exam, coveredClos: selectedClos });
    setIsEditingClos(false);
  };

  const handleCancelEditClos = () => {
    setSelectedClos(exam.coveredClos || []);
    setIsEditingClos(false);
  };
  
  const handleCloSelectionChange = (clo: string) => {
    setSelectedClos(prev => 
      prev.includes(clo) ? prev.filter(c => c !== clo) : [...prev, clo]
    );
  };

  const handleViewReport = () => {
    if (exam.moderationResult) {
      onViewReport(exam);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4 animate-fade-in-fast"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-lg relative animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-slate-100 rounded-full">
                <DocumentTextIcon className="h-6 w-6 text-slate-600" />
             </div>
             <div>
                <h2 className="text-xl font-bold text-slate-800">Exam Details</h2>
                <p className="text-sm text-slate-500 truncate">{exam.file.name}</p>
             </div>
          </div>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="exam-name" className="text-sm font-medium text-slate-500">
                  Exam Name
                </label>
                {!isEditing && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors p-1 rounded-md hover:bg-blue-50"
                  >
                    <PencilIcon className="h-3 w-3" />
                    Edit
                  </button>
                )}
              </div>
              {isEditing ? (
                <div>
                  <input
                    id="exam-name"
                    type="text"
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveName();
                      if (e.key === 'Escape') handleCancelEdit();
                    }}
                  />
                  <div className="flex justify-end gap-2 mt-2">
                    <button onClick={handleCancelEdit} className="font-semibold text-slate-600 hover:bg-slate-200 py-2 px-3 rounded-lg transition-colors text-sm">
                      Cancel
                    </button>
                    <button onClick={handleSaveName} className="font-semibold bg-blue-600 text-white hover:bg-blue-700 py-2 px-3 rounded-lg shadow-sm transition-colors text-sm">
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-slate-800 font-semibold bg-slate-50 p-3 rounded-md border border-slate-200 min-h-[44px]">{exam.name}</p>
              )}
            </div>
            
            <div>
                <div className="flex items-center justify-between mb-1">
                    <label className="text-sm font-medium text-slate-500">
                    Teacher Name
                    </label>
                    {!isEditingTeacher && (
                    <button
                        onClick={() => setIsEditingTeacher(true)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors p-1 rounded-md hover:bg-blue-50"
                    >
                        <PencilIcon className="h-3 w-3" />
                        Edit
                    </button>
                    )}
                </div>
                {isEditingTeacher ? (
                    <div>
                    <input
                        type="text"
                        value={editedTeacher}
                        onChange={(e) => setEditedTeacher(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                        placeholder="e.g. Dr. Smith"
                        autoFocus
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveTeacher();
                            if (e.key === 'Escape') handleCancelTeacher();
                        }}
                    />
                    <div className="flex justify-end gap-2 mt-2">
                        <button onClick={handleCancelTeacher} className="font-semibold text-slate-600 hover:bg-slate-200 py-2 px-3 rounded-lg transition-colors text-sm">
                        Cancel
                        </button>
                        <button onClick={handleSaveTeacher} className="font-semibold bg-blue-600 text-white hover:bg-blue-700 py-2 px-3 rounded-lg shadow-sm transition-colors text-sm">
                        Save
                        </button>
                    </div>
                    </div>
                ) : (
                    <p className="text-slate-800 font-semibold bg-slate-50 p-3 rounded-md border border-slate-200 min-h-[44px]">
                    {exam.teacherName || <span className="text-slate-400 italic">Not set</span>}
                    </p>
                )}
            </div>

            <div>
                <div className="flex items-center justify-between mb-1">
                    <label className="text-sm font-medium text-slate-500">
                    Semester
                    </label>
                    {!isEditingSemester && (
                    <button
                        onClick={() => setIsEditingSemester(true)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors p-1 rounded-md hover:bg-blue-50"
                    >
                        <PencilIcon className="h-3 w-3" />
                        Edit
                    </button>
                    )}
                </div>
                {isEditingSemester ? (
                    <div>
                    <input
                        type="text"
                        value={editedSemester}
                        onChange={(e) => setEditedSemester(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                        placeholder="e.g. Fall 2024"
                        autoFocus
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveSemester();
                            if (e.key === 'Escape') handleCancelSemester();
                        }}
                    />
                    <div className="flex justify-end gap-2 mt-2">
                        <button onClick={handleCancelSemester} className="font-semibold text-slate-600 hover:bg-slate-200 py-2 px-3 rounded-lg transition-colors text-sm">
                        Cancel
                        </button>
                        <button onClick={handleSaveSemester} className="font-semibold bg-blue-600 text-white hover:bg-blue-700 py-2 px-3 rounded-lg shadow-sm transition-colors text-sm">
                        Save
                        </button>
                    </div>
                    </div>
                ) : (
                    <p className="text-slate-800 font-semibold bg-slate-50 p-3 rounded-md border border-slate-200 min-h-[44px]">
                    {exam.semester || <span className="text-slate-400 italic">Not set</span>}
                    </p>
                )}
            </div>

            <div>
                <div className="flex items-center justify-between mb-1">
                    <label className="text-sm font-medium text-slate-500">
                    CRN
                    </label>
                    {!isEditingCrn && (
                    <button
                        onClick={() => setIsEditingCrn(true)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors p-1 rounded-md hover:bg-blue-50"
                    >
                        <PencilIcon className="h-3 w-3" />
                        Edit
                    </button>
                    )}
                </div>
                {isEditingCrn ? (
                    <div>
                    <input
                        type="text"
                        value={editedCrn}
                        onChange={(e) => setEditedCrn(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                        placeholder="e.g. 12345"
                        autoFocus
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveCrn();
                            if (e.key === 'Escape') handleCancelCrn();
                        }}
                    />
                    <div className="flex justify-end gap-2 mt-2">
                        <button onClick={handleCancelCrn} className="font-semibold text-slate-600 hover:bg-slate-200 py-2 px-3 rounded-lg transition-colors text-sm">
                        Cancel
                        </button>
                        <button onClick={handleSaveCrn} className="font-semibold bg-blue-600 text-white hover:bg-blue-700 py-2 px-3 rounded-lg shadow-sm transition-colors text-sm">
                        Save
                        </button>
                    </div>
                    </div>
                ) : (
                    <p className="text-slate-800 font-semibold bg-slate-50 p-3 rounded-md border border-slate-200 min-h-[44px]">
                    {exam.crn || <span className="text-slate-400 italic">Not set</span>}
                    </p>
                )}
            </div>

            <div>
                <h3 className="text-sm font-medium text-slate-500 mb-1">Uploaded File</h3>
                 <div className="flex items-center justify-between bg-slate-50 p-3 rounded-md border border-slate-200">
                    <p className="text-slate-800 font-medium truncate pr-4" title={exam.file.name}>{exam.file.name}</p>
                    <button 
                        onClick={() => onViewFile(exam.file.file)}
                        className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1.5 py-1 px-2 rounded-lg hover:bg-blue-50 transition-colors flex-shrink-0"
                    >
                        <EyeIcon className="h-4 w-4" /> View
                    </button>
                 </div>
            </div>

            <div>
                <h3 className="text-sm font-medium text-slate-500 mb-1">Status</h3>
                <StatusIndicator status={exam.status} />
            </div>

            <div>
                <h3 className="text-sm font-medium text-slate-500 mb-1 flex items-center gap-1.5">
                    <LinkIcon className="h-4 w-4" />
                    Linked Assessment Specification
                </h3>
                {assessments && assessments.length > 0 ? (
                    <select
                        value={exam.linkedAssessmentName || ''}
                        onChange={e => onUpdateExam({ ...exam, linkedAssessmentName: e.target.value || null })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 bg-white"
                        aria-label="Linked Assessment Specification"
                    >
                        <option value="">-- Not Linked --</option>
                        {assessments.map(a => (
                            <option key={a.name} value={a.name}>
                                {a.name} ({a.weight})
                            </option>
                        ))}
                    </select>
                ) : (
                    <div className="bg-slate-50 p-3 rounded-md border border-slate-200 text-sm text-slate-500 text-center">
                        Upload and extract an Assessment Specification CSV to link this exam.
                    </div>
                )}
            </div>

            <div>
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-medium text-slate-500 flex items-center gap-1.5">
                        <BookOpenIcon className="h-4 w-4" />
                        CLO Coverage
                    </h3>
                    {allClos.length > 0 && !isEditingClos && (
                        <button
                            onClick={() => setIsEditingClos(true)}
                            className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors p-1 rounded-md hover:bg-blue-50"
                        >
                            <PencilIcon className="h-3 w-3" />
                            Edit
                        </button>
                    )}
                </div>
                {isEditingClos ? (
                    <div className="bg-slate-50 p-3 rounded-md border border-slate-200">
                        <p className="text-sm text-slate-600 mb-3">Select the CLOs covered by this exam:</p>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                            {allClos.map((clo, index) => (
                                <label key={index} className="flex items-start gap-3 p-2 rounded-md hover:bg-slate-100 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                        checked={selectedClos.includes(clo)}
                                        onChange={() => handleCloSelectionChange(clo)}
                                    />
                                    <span className="text-sm text-slate-700">{clo}</span>
                                 </label>
                            ))}
                        </div>
                        <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-slate-200">
                            <button onClick={handleCancelEditClos} className="font-semibold text-slate-600 hover:bg-slate-200 py-2 px-3 rounded-lg transition-colors text-sm">
                                Cancel
                            </button>
                            <button onClick={handleSaveClos} className="font-semibold bg-blue-600 text-white hover:bg-blue-700 py-2 px-3 rounded-lg shadow-sm transition-colors text-sm">
                                Save CLOs
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="bg-slate-50 p-3 rounded-md border border-slate-200 min-h-[60px]">
                        {exam.coveredClos && exam.coveredClos.length > 0 ? (
                            <ul className="list-disc list-inside space-y-1 text-sm text-slate-700">
                                {exam.coveredClos.map((clo, index) => (
                                    <li key={index}>{clo}</li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-slate-500 text-center py-2">
                                {allClos.length > 0 ? 'No CLOs linked. Click "Edit" to select.' : 'No CLOs extracted for this course yet.'}
                            </p>
                        )}
                    </div>
                )}
            </div>

            {exam.status === 'failed' && (
                <p className="text-sm text-red-600">
                    Something went wrong during the last moderation attempt. You can try again.
                </p>
            )}
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end items-center gap-3 rounded-b-xl">
          <button
            onClick={onClose}
            className="font-semibold text-slate-600 hover:bg-slate-200 py-2 px-4 rounded-lg transition-colors text-sm"
          >
            Close
          </button>
          {exam.status === 'moderated' && exam.moderationResult ? (
            <button
              onClick={handleViewReport}
              className="font-semibold bg-blue-600 text-white hover:bg-blue-700 py-2 px-4 rounded-lg shadow-sm transition-colors text-sm"
            >
              View Report
            </button>
          ) : (
            <button
              onClick={() => onModerate(exam.id)}
              disabled={!isModerationReady || exam.status === 'moderating'}
              className="flex items-center gap-1.5 bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg text-sm shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-all"
            >
              <SparklesIcon className="h-4 w-4" />
              {exam.status === 'failed' || exam.status === 'unmoderated' ? 'Moderate Exam' : 'Moderating...'}
            </button>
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
        .animate-fade-in-fast { animation: fade-in-fast 0.2s ease-out forwards; }
        .animate-slide-up { animation: slide-up 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
};
