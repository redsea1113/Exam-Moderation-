import React, { useState, useEffect } from 'react';
import type { Course, Exam, ModerationResultData, UploadedFile } from '../types';
import { DocumentType } from '../types';
import { FileUpload } from '../components/FileUpload';
import { ContentFileUpload } from '../components/ContentFileUpload';
import { ModerationModal } from '../components/ModerationModal';
import { ExamDetailModal } from '../components/ExamDetailModal';
import { PdfViewerModal } from '../components/PdfViewerModal';
import { AssessmentDetails } from '../components/AssessmentDetails';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { extractCLOsWithGemini, moderateExamWithGemini, extractAssessmentsWithGemini } from '../services/geminiService';
import { saveFile } from '../services/fileDbService';
import { ArrowLeftIcon, BookOpenIcon, CheckCircleIcon, DocumentTextIcon, SparklesIcon, AlertTriangleIcon, ClockIcon, PencilIcon, ChevronRightIcon, TrashIcon } from '../components/Icons';

interface CourseDetailProps {
  course: Course;
  onUpdate: (updatedCourse: Course) => void;
  onBack: () => void;
  onDeleteExam: (examId: string) => void;
}

// A simple unique ID generator
const generateId = () => `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const CourseDetailView: React.FC<CourseDetailProps> = ({ course, onUpdate, onBack, onDeleteExam }) => {
  const [error, setError] = useState<string | null>(null);
  const [selectedExamForReport, setSelectedExamForReport] = useState<Exam | null>(null);
  const [selectedExamForDetail, setSelectedExamForDetail] = useState<Exam | null>(null);
  const [examToDelete, setExamToDelete] = useState<Exam | null>(null);
  const [isEditingClos, setIsEditingClos] = useState(false);
  const [editedClos, setEditedClos] = useState(course.clos || '');
  const [viewingFile, setViewingFile] = useState<File | null>(null);

  useEffect(() => {
    if (course.clos) {
      setEditedClos(course.clos);
    }
  }, [course.clos]);

  const handleSaveClos = () => {
    onUpdate({ ...course, clos: editedClos.trim() });
    setIsEditingClos(false);
  };

  const handleCancelEditClos = () => {
    setEditedClos(course.clos || '');
    setIsEditingClos(false);
  };

  const handleFileChange = async (file: File, type: DocumentType) => {
    const fileId = await saveFile(file);
    const uploadedFile: UploadedFile = { fileId, file, name: file.name };
    let updatedCourse: Course = { ...course };

    if (type === DocumentType.DESCRIPTION) {
      updatedCourse = { ...updatedCourse, description: uploadedFile, clos: null, isExtractingClos: true };
      onUpdate(updatedCourse); // Update UI to show loading state

      try {
        const extractedClos = await extractCLOsWithGemini(uploadedFile);
        updatedCourse = { ...updatedCourse, clos: extractedClos, isExtractingClos: false };
        setError(null);
      } catch (e: any) {
        console.error("CLO Extraction Failed:", e);
        setError("Failed to extract CLOs from the description. Please try a different file.");
        updatedCourse = { ...updatedCourse, isExtractingClos: false };
      }
    } else if (type === DocumentType.ASSESSMENT_SPEC) {
      updatedCourse = { ...updatedCourse, assessmentSpec: uploadedFile, assessments: null, isExtractingAssessments: true };
      onUpdate(updatedCourse); // Update UI to show loading state

      try {
        const extractedAssessments = await extractAssessmentsWithGemini(uploadedFile);
        updatedCourse = { ...updatedCourse, assessments: extractedAssessments, isExtractingAssessments: false };
        setError(null);
      } catch (e: any) {
        console.error("Assessment Extraction Failed:", e);
        setError("Failed to extract assessments from the specification. Please check the file and try again.");
        updatedCourse = { ...updatedCourse, isExtractingAssessments: false };
      }
    } else if (type === DocumentType.TEST) {
      const newExam: Exam = {
        id: generateId(),
        name: file.name,
        file: uploadedFile,
        status: 'unmoderated',
        moderationResult: null,
        coveredClos: [],
        teacherName: '',
        semester: '',
        crn: '',
        linkedAssessmentName: null,
      };
      updatedCourse = { ...updatedCourse, exams: [...course.exams, newExam] };
    }
    
    onUpdate(updatedCourse);
  };
  
  const handleContentFilesChange = (files: UploadedFile[]) => {
    onUpdate({ ...course, content: files });
  };

  const handleModerate = async (examId: string) => {
    const examToModerate = course.exams.find(e => e.id === examId);
    if (!examToModerate) return;
    
    // Set status to 'moderating'
    const updatedExams = course.exams.map(e => e.id === examId ? { ...e, status: 'moderating' as const } : e);
    onUpdate({ ...course, exams: updatedExams });
    setError(null);

    try {
      const result = await moderateExamWithGemini(examToModerate, course);
      // We need to refetch the course object to get the latest exams array before updating
      const finalExams = (currentCourse => currentCourse.exams.map(e => e.id === examId ? { ...e, status: 'moderated' as const, moderationResult: result } : e))(course);
      onUpdate({ ...course, exams: finalExams });
      
      // Update the exam in the detail modal if it's open
      if(selectedExamForDetail && selectedExamForDetail.id === examId) {
        setSelectedExamForDetail(prev => prev ? { ...prev, status: 'moderated', moderationResult: result } : null);
      }

    } catch (e: any) {
      console.error("Moderation failed:", e);
      setError(`Moderation for ${examToModerate.file.name} failed: ${e.message}`);
      const finalExams = course.exams.map(e => e.id === examId ? { ...e, status: 'failed' as const } : e);
      onUpdate({ ...course, exams: finalExams });
       if(selectedExamForDetail && selectedExamForDetail.id === examId) {
        setSelectedExamForDetail(prev => prev ? { ...prev, status: 'failed' } : null);
      }
    }
  };
  
  const handleUpdateExam = (updatedExam: Exam) => {
    const updatedExams = course.exams.map(exam =>
      exam.id === updatedExam.id ? updatedExam : exam
    );
    onUpdate({ ...course, exams: updatedExams });

    if (selectedExamForDetail && selectedExamForDetail.id === updatedExam.id) {
        setSelectedExamForDetail(updatedExam);
    }
  };

  const confirmDeleteExam = () => {
    if (examToDelete) {
      onDeleteExam(examToDelete.id);
      setExamToDelete(null);
    }
  };

  const isModerationReady = !!course.description && !!course.clos;
  const totalClosCount = course.clos ? course.clos.split('\n').filter(line => line.trim()).length : 0;

  return (
    <div>
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600 mb-6">
        <ArrowLeftIcon className="h-4 w-4" />
        Back to Courses
      </button>

      <div className="border-b border-slate-200 pb-5 mb-8">
        <h2 className="text-3xl font-bold text-slate-900">{course.name}</h2>
      </div>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg mb-6 flex items-start gap-3">
          <AlertTriangleIcon className="h-5 w-5 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="font-semibold">An Error Occurred</h3>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        
        {/* Main Content: Exams */}
        <div className="lg:col-span-3">
           <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
              <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <DocumentTextIcon className="h-6 w-6 text-slate-500" />
                  Exams for Moderation
              </h3>
              <div className="mb-6">
                  <FileUpload type={DocumentType.TEST} onFileChange={handleFileChange} file={null} label="Upload a New Exam" />
              </div>
              
              <h4 className="text-lg font-semibold text-slate-700 mb-3">Uploaded Exams</h4>
              {course.exams.length > 0 ? (
                  <ul className="space-y-3">
                      {course.exams.map(exam => {
                          const coveredClosCount = exam.coveredClos?.length || 0;
                          return (
                          <li key={exam.id} className="bg-slate-50 border border-slate-200 rounded-lg flex justify-between items-center p-3 transition-colors duration-200">
                            <div className="flex flex-col overflow-hidden">
                                <span className="font-medium text-slate-800 truncate pr-2">{exam.name}</span>
                                <div className="flex items-center gap-3 mt-1.5">
                                    {totalClosCount > 0 && (
                                        <span className="text-xs font-semibold text-slate-500 bg-slate-200 px-2 py-1 rounded-full">
                                            {coveredClosCount}/{totalClosCount} CLOs
                                        </span>
                                    )}
                                    <span className="text-sm font-medium capitalize flex items-center gap-1.5">
                                        {exam.status === 'moderated' && <CheckCircleIcon className="h-5 w-5 text-green-500"/>}
                                        {exam.status === 'moderating' && <ClockIcon className="h-5 w-5 text-blue-500 animate-spin"/>}
                                        {exam.status === 'failed' && <AlertTriangleIcon className="h-5 w-5 text-red-500"/>}
                                        {exam.status === 'unmoderated' && <div className="h-2 w-2 rounded-full bg-slate-400"></div>}
                                        <span className={exam.status === 'moderated' ? 'text-green-600' : exam.status === 'failed' ? 'text-red-600' : 'text-slate-600'}>
                                          {exam.status}
                                        </span>
                                    </span>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                                <button 
                                    onClick={() => setSelectedExamForDetail(exam)}
                                    className="text-sm font-semibold text-slate-600 hover:text-blue-700 py-2 px-3 rounded-lg hover:bg-slate-200 transition-colors"
                                >
                                    Details
                                </button>
                                <button 
                                    onClick={() => setExamToDelete(exam)}
                                    className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                    aria-label={`Delete exam ${exam.name}`}
                                >
                                    <TrashIcon className="h-5 w-5" />
                                </button>
                            </div>
                        </li>
                      )})}
                  </ul>
              ) : (
                  <p className="text-slate-500 text-center py-5 border-2 border-dashed border-slate-200 rounded-lg">No exams uploaded for this course yet.</p>
              )}
              {!isModerationReady && course.exams.length > 0 &&
                  <p className="text-sm text-yellow-700 mt-4 bg-yellow-50 p-3 rounded-md border border-yellow-200">
                      Please upload a course description and ensure CLOs are extracted before you can moderate an exam.
                  </p>
              }
            </div>
        </div>
        
        {/* Sidebar: Documents, CLOs, Assessments */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 space-y-6">
             <FileUpload
                type={DocumentType.DESCRIPTION}
                onFileChange={handleFileChange}
                file={course.description}
                label="Course Description"
                required
                onView={(file) => setViewingFile(file)}
              />
              <FileUpload
                type={DocumentType.ASSESSMENT_SPEC}
                onFileChange={handleFileChange}
                file={course.assessmentSpec}
                label="Assessment Specification"
                accept="text/csv"
                fileTypeDescription="CSV document only"
              />
               <ContentFileUpload
                files={course.content}
                onFilesChange={handleContentFilesChange}
                label="Course Content"
                onViewFile={(file) => setViewingFile(file)}
              />
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <BookOpenIcon className="h-6 w-6 text-slate-500" />
                    CLOs
                </h3>
                {course.clos && !course.isExtractingClos && !isEditingClos && (
                    <button onClick={() => setIsEditingClos(true)} className="flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors py-1 px-2 rounded-md hover:bg-blue-50">
                        <PencilIcon className="h-4 w-4" />
                        Edit
                    </button>
                )}
            </div>

            {course.isExtractingClos && (
              <div className="flex items-center gap-3 text-slate-500">
                <div className="loader ease-linear rounded-full border-2 border-t-2 border-slate-200 h-5 w-5 animate-spin" style={{ borderTopColor: '#3b82f6' }}></div>
                <span>Extracting CLOs...</span>
              </div>
            )}

            {course.clos && !course.isExtractingClos ? (
                isEditingClos ? (
                    <div>
                        <p className="text-sm text-slate-600 mb-2">Edit the CLOs below. Ensure each outcome is on a new line.</p>
                        <textarea
                            value={editedClos}
                            onChange={(e) => setEditedClos(e.target.value)}
                            className="w-full p-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            rows={8}
                            aria-label="Course Learning Outcomes Editor"
                        />
                        <div className="flex justify-end gap-3 mt-4">
                            <button onClick={handleCancelEditClos} className="font-semibold text-slate-600 hover:bg-slate-100 py-2 px-4 rounded-lg transition-colors text-sm">
                                Cancel
                            </button>
                            <button onClick={handleSaveClos} className="font-semibold bg-blue-600 text-white hover:bg-blue-700 py-2 px-4 rounded-lg shadow-sm transition-colors text-sm">
                                Save Changes
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="prose prose-sm prose-slate max-w-none text-slate-600 bg-slate-50 p-4 rounded-md border border-slate-200 max-h-60 overflow-y-auto">
                        <ul>
                            {course.clos.split('\n').filter(line => line.trim()).map((line, index) => (
                                <li key={index}>{line.replace(/^- /, '')}</li>
                            ))}
                        </ul>
                    </div>
                )
            ) : null}
            
            {!course.clos && !course.isExtractingClos && (
                <p className="text-slate-500 text-sm">Upload a course description to automatically extract CLOs.</p>
            )}
          </div>
          
          <AssessmentDetails
            assessments={course.assessments}
            isExtracting={course.isExtractingAssessments}
            hasSpecFile={!!course.assessmentSpec}
          />
        </div>

      </div>

      {selectedExamForDetail && (
        <ExamDetailModal
            exam={selectedExamForDetail}
            isModerationReady={isModerationReady}
            courseClos={course.clos}
            assessments={course.assessments}
            onClose={() => setSelectedExamForDetail(null)}
            onModerate={(examId) => {
                handleModerate(examId);
            }}
            onViewReport={(exam) => {
                setSelectedExamForDetail(null);
                setSelectedExamForReport(exam);
            }}
            onUpdateExam={handleUpdateExam}
            onViewFile={(file) => setViewingFile(file)}
        />
      )}

      {selectedExamForReport && selectedExamForReport.moderationResult && (
        <ModerationModal
            exam={selectedExamForReport}
            result={selectedExamForReport.moderationResult}
            onClose={() => setSelectedExamForReport(null)}
        />
      )}

      {viewingFile && (
        <PdfViewerModal file={viewingFile} onClose={() => setViewingFile(null)} />
      )}

      <ConfirmationModal
        isOpen={!!examToDelete}
        onClose={() => setExamToDelete(null)}
        onConfirm={confirmDeleteExam}
        title="Delete Exam"
        message={`Are you sure you want to permanently delete "${examToDelete?.name}"? Its moderation report will also be removed. This action cannot be undone.`}
       />
    </div>
  );
};
