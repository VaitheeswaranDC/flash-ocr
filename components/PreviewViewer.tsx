import React from 'react';
import { FileType } from '../types';

interface PreviewViewerProps {
  file: File | null;
  fileUrl: string | null;
  fileType: FileType;
}

export const PreviewViewer: React.FC<PreviewViewerProps> = ({ file, fileUrl, fileType }) => {
  if (!file || !fileUrl) {
    return (
      <div className="w-full h-full bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 border border-slate-200">
        <p>No preview available</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-slate-800 rounded-xl overflow-hidden shadow-inner flex items-center justify-center relative">
      {fileType === FileType.IMAGE && (
        <img 
          src={fileUrl} 
          alt="Preview" 
          className="max-w-full max-h-full object-contain"
        />
      )}
      
      {fileType === FileType.PDF && (
        <iframe
          src={`${fileUrl}#toolbar=0&view=FitH`}
          title="PDF Preview"
          className="w-full h-full"
        />
      )}

      <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-sm text-white text-xs px-3 py-1 rounded-full">
        {file.name}
      </div>
    </div>
  );
};