import React, { useState, useEffect, useRef } from 'react';
import { CourseListView } from './views/CourseListView';
import { CourseDetailView } from './views/CourseDetailView';
import type { Course, Exam } from './types';
import { LogoIcon, ClockIcon, CheckCircleIcon } from './components/Icons';
import { getFile, deleteFile, deleteFiles } from './services/fileDbService';

// A simple unique ID generator
const generateId = () => `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const SaveStatusIndicator: React.FC<{ status: 'idle' | 'saving' | 'saved' }> = ({ status }) => {
  // Using a placeholder with fixed width to prevent layout shift when the indicator appears/disappears
  const placeholder = <div className="w-36 h-6" />;

  if (status === 'idle') {
    return placeholder;
  }

  const content = {
    saving: {
      icon: <ClockIcon className="h-5 w-5 text-slate-400 animate-spin" />,
      text: 'Saving...',
    },
    saved: {
      icon: <CheckCircleIcon className="h-5 w-5 text-green-500" />,
      text: 'All changes saved',
    },
  };

  const currentContent = content[status as 'saving' | 'saved'];

  return (
    <div className="flex items-center justify-end gap-2 text-sm text-slate-500 w-36 h-6">
      {currentContent.icon}
      <span>{currentContent.text}</span>
    </div>
  );
};


const App: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const isInitialMount = useRef(true);

  // Effect to load courses from storage on initial mount
  useEffect(() => {
    const loadState = async () => {
      try {
        const savedCoursesJSON = localStorage.getItem('examModerationCourses');
        if (!savedCoursesJSON) {
          isInitialMount.current = false;
          return; // No saved data
        }
        
        const storableCourses = JSON.parse(savedCoursesJSON);
        
        // Rehydrate files from IndexedDB
        const rehydrate = async (obj: any): Promise<any> => {
          if (Array.isArray(obj)) {
            return Promise.all(obj.map(item => rehydrate(item)));
          }
          if (obj !== null && typeof obj === 'object') {
            if (obj._isStorableFile) {
              const file = await getFile(obj.fileId);
              if (file) {
                return { fileId: obj.fileId, name: obj.name, file };
              }
              console.warn(`File with ID ${obj.fileId} not found in DB.`);
              return null;
            }
            
            const newObj: { [key: string]: any } = {};
            for (const key in obj) {
              if (Object.prototype.hasOwnProperty.call(obj, key)) {
                newObj[key] = await rehydrate(obj[key]);
              }
            }
            return newObj;
          }
          return obj;
        };
  
        const hydratedCourses = await rehydrate(storableCourses);
        setCourses(hydratedCourses.filter(Boolean));
  
      } catch (error) {
        console.error("Failed to load and rehydrate courses", error);
        // If loading fails, start with a clean slate
        setCourses([]);
      } finally {
        isInitialMount.current = false;
      }
    };
  
    loadState();
  }, []);

  // Effect to save courses to storage when they change
  useEffect(() => {
    if (isInitialMount.current) {
      return;
    }
  
    const saveState = async () => {
      setSaveStatus('saving');
      try {
        const prepareForStorage = (obj: any): any => {
           if (Array.isArray(obj)) {
            return obj.map(item => prepareForStorage(item));
          }
          if (obj !== null && typeof obj === 'object') {
            // Check for UploadedFile structure (has fileId, file, name)
            if (obj.fileId && obj.file instanceof File && obj.name) {
              return {
                _isStorableFile: true,
                fileId: obj.fileId,
                name: obj.name,
              };
            }
            
            const newObj: { [key: string]: any } = {};
            for (const key in obj) {
              if (Object.prototype.hasOwnProperty.call(obj, key)) {
                newObj[key] = prepareForStorage(obj[key]);
              }
            }
            return newObj;
          }
          return obj;
        };
        
        const storableCourses = prepareForStorage(courses);
        localStorage.setItem('examModerationCourses', JSON.stringify(storableCourses));
        setSaveStatus('saved');
  
      } catch (error) {
        console.error("Failed to save courses to storage", error);
        setSaveStatus('idle');
      }
    };
    
    // Debounce saving
    const handler = setTimeout(saveState, 1000);
    return () => clearTimeout(handler);
  
  }, [courses]);

  // Effect to manage the display of the 'saved' status message
  useEffect(() => {
    if (saveStatus === 'saved') {
      const handler = setTimeout(() => {
        setSaveStatus('idle');
      }, 2000); // Display 'saved' for 2 seconds
      return () => clearTimeout(handler);
    }
  }, [saveStatus]);


  const handleCreateCourse = (name: string) => {
    const newCourse: Course = {
      id: generateId(),
      name,
      description: null,
      assessmentSpec: null,
      content: [],
      clos: null,
      isExtractingClos: false,
      exams: [],
      assessments: null,
      isExtractingAssessments: false,
    };
    setCourses(prevCourses => [...prevCourses, newCourse]);
    setSelectedCourseId(newCourse.id);
  };

  const handleUpdateCourse = (updatedCourse: Course) => {
    setCourses(prevCourses =>
      prevCourses.map(course =>
        course.id === updatedCourse.id ? updatedCourse : course
      )
    );
  };
  
  const handleSelectCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
  };

  const handleBackToList = () => {
    setSelectedCourseId(null);
  };

  const handleDeleteCourse = async (courseId: string) => {
    const courseToDelete = courses.find(c => c.id === courseId);
    if (!courseToDelete) return;

    // Collect all file IDs to delete from IndexedDB
    const fileIdsToDelete: string[] = [];
    if (courseToDelete.description) fileIdsToDelete.push(courseToDelete.description.fileId);
    if (courseToDelete.assessmentSpec) fileIdsToDelete.push(courseToDelete.assessmentSpec.fileId);
    courseToDelete.content.forEach(f => fileIdsToDelete.push(f.fileId));
    courseToDelete.exams.forEach(e => fileIdsToDelete.push(e.file.fileId));

    try {
      if (fileIdsToDelete.length > 0) {
        await deleteFiles(fileIdsToDelete);
      }
    } catch (error) {
      console.error("Failed to delete course files from DB", error);
      // Optional: show an error to the user
    }
    
    if (selectedCourseId === courseId) {
        setSelectedCourseId(null);
    }

    setCourses(prevCourses => prevCourses.filter(course => course.id !== courseId));
  };

  const handleDeleteExam = async (courseId: string, examId: string) => {
    const course = courses.find(c => c.id === courseId);
    if (!course) return;

    const examToDelete = course.exams.find(e => e.id === examId);
    if (!examToDelete) return;

    try {
        await deleteFile(examToDelete.file.fileId);
    } catch (error) {
        console.error("Failed to delete exam file from DB", error);
    }

    const updatedExams = course.exams.filter(e => e.id !== examId);
    handleUpdateCourse({ ...course, exams: updatedExams });
  };
  
  const selectedCourse = courses.find(c => c.id === selectedCourseId);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <header className="bg-white border-b border-slate-200 p-4 flex items-center justify-between shadow-sm sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <LogoIcon className="h-9 w-9 text-blue-600" />
          <div>
            <h1 className="text-lg font-bold text-slate-900">Exam Moderation Assistant</h1>
          </div>
        </div>
        <SaveStatusIndicator status={saveStatus} />
      </header>
      <main className="p-4 sm:p-6 lg:p-8">
        {selectedCourse ? (
          <CourseDetailView
            key={selectedCourse.id} // Add key to force re-mount on course change
            course={selectedCourse}
            onUpdate={handleUpdateCourse}
            onBack={handleBackToList}
            onDeleteExam={(examId) => handleDeleteExam(selectedCourse.id, examId)}
          />
        ) : (
          <CourseListView
            courses={courses}
            onCreateCourse={handleCreateCourse}
            onSelectCourse={handleSelectCourse}
            onDeleteCourse={handleDeleteCourse}
          />
        )}
      </main>
    </div>
  );
};

export default App;