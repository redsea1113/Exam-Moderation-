import React, { useRef } from 'react';
import { UploadIcon, CheckCircleIcon, EyeIcon } from './Icons';
import { DocumentType } from '../types';
import type { UploadedFile } from '../types';

interface FileUploadProps {
  type: DocumentType;
  label: string;
  required?: boolean;
  file: UploadedFile | null;
  onFileChange: (file: File, type: DocumentType) => void;
  onView?: (file: File) => void;
  accept?: string;
  fileTypeDescription?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({ type, label, required = false, file, onFileChange, onView, accept = 'application/pdf', fileTypeDescription = 'PDF document only' }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      onFileChange(selectedFile, type);
    }
    // Reset the input value to allow re-uploading the same file
    if (inputRef.current) {
        inputRef.current.value = '';
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div>
      <h3 className="text-md font-semibold text-slate-800 mb-2 flex items-center">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </h3>
      <div
        onClick={handleClick}
        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors duration-200 flex items-center ${
          file 
            ? 'border-green-300 bg-green-50' 
            : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
        }`}
      >
        <input
          type="file"
          ref={inputRef}
          onChange={handleFileSelect}
          className="hidden"
          accept={accept}
          id={`file-upload-${type}`}
        />
        {file ? (
          <div className="flex items-center justify-between text-green-700 w-full">
            <div className="flex items-center min-w-0">
                <CheckCircleIcon className="h-6 w-6 mr-3 flex-shrink-0" />
                <div className="text-left min-w-0">
                    <p className="text-sm font-medium truncate" title={file.name}>{file.name}</p>
                    <p className="text-xs text-green-600">File uploaded successfully</p>
                </div>
            </div>
            {onView && (
              <button 
                onClick={(e) => { e.stopPropagation(); onView(file.file); }}
                className="ml-4 text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1.5 p-2 rounded-lg hover:bg-blue-50 transition-colors flex-shrink-0"
                aria-label="View file"
              >
                <EyeIcon className="h-5 w-5"/> View
              </button>
            )}
          </div>
        ) : (
          <div className="text-slate-500 w-full">
            <UploadIcon className="h-8 w-8 mx-auto mb-2 text-slate-400" />
            <p className="text-sm font-medium">
              <span className="text-blue-600 font-semibold">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs">{fileTypeDescription}</p>
          </div>
        )}
      </div>
    </div>
  );
};