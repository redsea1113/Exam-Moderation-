import React, { useState } from 'react';
import type { Course } from '../types';
import { SparklesIcon, ChevronRightIcon, TrashIcon } from '../components/Icons';
import { ConfirmationModal } from '../components/ConfirmationModal';

interface CourseListProps {
  courses: Course[];
  onCreateCourse: (name: string) => void;
  onSelectCourse: (courseId: string) => void;
  onDeleteCourse: (courseId: string) => void;
}

export const CourseListView: React.FC<CourseListProps> = ({ courses, onCreateCourse, onSelectCourse, onDeleteCourse }) => {
  const [newCourseName, setNewCourseName] = useState('');
  const [error, setError] = useState('');
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

  const handleCreate = () => {
    if (newCourseName.trim() === '') {
      setError('Course name cannot be empty.');
      return;
    }
    onCreateCourse(newCourseName.trim());
    setNewCourseName('');
    setError('');
  };

  const confirmDelete = () => {
    if (courseToDelete) {
      onDeleteCourse(courseToDelete.id);
      setCourseToDelete(null);
    }
  };


  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-8">
        <h2 className="text-xl font-bold text-slate-800 mb-4">Create a New Course</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newCourseName}
            onChange={(e) => {
              setNewCourseName(e.target.value)
              if (error) setError('');
            }}
            placeholder="e.g., Introduction to Computer Science"
            className="flex-grow w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleCreate}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-2 px-6 rounded-lg shadow-sm hover:bg-blue-700 disabled:bg-slate-300 transition-all duration-200"
          >
            Create Course
          </button>
        </div>
        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <h2 className="text-xl font-bold text-slate-800 mb-4">Your Courses</h2>
        {courses.length > 0 ? (
          <ul className="space-y-3">
            {courses.map(course => (
              <li key={course.id} className="flex items-center gap-2">
                <button
                  onClick={() => onSelectCourse(course.id)}
                  className="w-full text-left p-4 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg flex justify-between items-center transition-all duration-200 group"
                >
                  <div>
                    <p className="font-semibold text-slate-800">{course.name}</p>
                    <p className="text-sm text-slate-500">{course.exams.length} exam(s) | {course.clos ? 'CLOs Extracted' : 'CLOs Pending'}</p>
                  </div>
                  <ChevronRightIcon className="h-6 w-6 text-slate-400 group-hover:text-blue-600 transition-colors" />
                </button>
                 <button
                    onClick={() => setCourseToDelete(course)}
                    className="p-3 h-14 text-slate-500 hover:text-red-600 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors"
                    aria-label={`Delete course ${course.name}`}
                >
                    <TrashIcon className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-center py-10 px-6 border-2 border-dashed border-slate-200 rounded-lg">
            <SparklesIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-600">No courses yet</h3>
            <p className="text-slate-500 mt-1">Create your first course above to get started.</p>
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={!!courseToDelete}
        onClose={() => setCourseToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Course"
        message={`Are you sure you want to permanently delete "${courseToDelete?.name}"? All associated documents and moderation reports will be removed. This action cannot be undone.`}
      />
    </div>
  );
};