import React, { useRef } from 'react';
import type { UploadedFile } from '../types';
import { UploadIcon, PdfFileIcon, TrashIcon, EyeIcon } from './Icons';
import { saveFile } from '../services/fileDbService';

interface ContentFileUploadProps {
  files: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
  onViewFile: (file: File) => void;
  label: string;
  required?: boolean;
}

export const ContentFileUpload: React.FC<ContentFileUploadProps> = ({ files, onFilesChange, onViewFile, label, required = false }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      const newUploadedFiles: UploadedFile[] = await Promise.all(
        Array.from(selectedFiles).map(async (file: File) => {
            const fileId = await saveFile(file);
            return { fileId, file, name: file.name };
        })
      );
      
      // Prevent duplicates by name
      const currentFileNames = new Set(files.map(f => f.name));
      const uniqueNewFiles = newUploadedFiles.filter(f => !currentFileNames.has(f.name));

      if (uniqueNewFiles.length > 0) {
        onFilesChange([...files, ...uniqueNewFiles]);
      }
    }
    // Reset the input value to allow re-uploading the same file if needed
    if (inputRef.current) {
        inputRef.current.value = '';
    }
  };

  const handleRemoveFile = (fileName: string) => {
    onFilesChange(files.filter(f => f.name !== fileName));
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
      <div className="space-y-3">
        {files.length > 0 && (
            <ul className="space-y-2 max-h-48 overflow-y-auto pr-2">
                {files.map(uploadedFile => (
                    <li key={uploadedFile.name} className="flex items-center justify-between p-2 pl-3 bg-slate-100 border border-slate-200 rounded-lg">
                        <div className="flex items-center gap-3 overflow-hidden">
                            <PdfFileIcon className="h-6 w-6 text-red-500 flex-shrink-0" />
                            <span className="text-sm font-medium text-slate-700 truncate">{uploadedFile.name}</span>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                                onClick={() => onViewFile(uploadedFile.file)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-200 rounded-full transition-colors"
                                aria-label={`View ${uploadedFile.name}`}
                            >
                                <EyeIcon className="h-5 w-5" />
                            </button>
                            <button 
                                onClick={() => handleRemoveFile(uploadedFile.name)}
                                className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-slate-200 rounded-full transition-colors"
                                aria-label={`Remove ${uploadedFile.name}`}
                            >
                                <TrashIcon className="h-5 w-5" />
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
        )}
        <div
          onClick={handleClick}
          className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors duration-200 border-slate-300 hover:border-blue-400 hover:bg-slate-50"
        >
          <input
            type="file"
            ref={inputRef}
            onChange={handleFileSelect}
            className="hidden"
            accept="application/pdf"
            id="content-file-upload"
            multiple
          />
          <div className="text-slate-500">
            <UploadIcon className="h-8 w-8 mx-auto mb-2 text-slate-400" />
            <p className="text-sm font-medium">
              <span className="text-blue-600 font-semibold">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs">Add one or more PDF documents</p>
          </div>
        </div>
      </div>
    </div>
  );
};
