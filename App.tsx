import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FileUploader } from './components/FileUploader';
import { PreviewViewer } from './components/PreviewViewer';
import { performOCR } from './services/gemini';
import { exportToExcel } from './services/excel';
import { FileType } from './types';
import { Loader2, Download, Copy, Check, Sparkles, AlertCircle } from 'lucide-react';

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileType, setFileType] = useState<FileType>(FileType.UNKNOWN);
  const [extractedText, setExtractedText] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  // Convert File to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data URL prefix (e.g., "data:image/png;base64,")
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const processFile = useCallback(async (currentFile: File) => {
    setIsProcessing(true);
    setError(null);

    try {
      const base64 = await fileToBase64(currentFile);
      const text = await performOCR(base64, currentFile.type);
      setExtractedText(text);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to process document. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleFileSelect = useCallback(async (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);
    setExtractedText('');
    
    // Create preview URL
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);

    // Determine type
    if (selectedFile.type.startsWith('image/')) {
      setFileType(FileType.IMAGE);
    } else if (selectedFile.type === 'application/pdf') {
      setFileType(FileType.PDF);
    } else {
      setFileType(FileType.UNKNOWN);
      setError("Unsupported file type selected.");
      return;
    }

    // Auto start OCR
    processFile(selectedFile);
  }, [processFile]);

  // Handle Paste Event
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;

      const items = e.clipboardData.items;
      let fileToUpload: File | null = null;

      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'file') {
          const file = items[i].getAsFile();
          if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
            fileToUpload = file;
            break;
          }
        }
      }

      if (fileToUpload) {
        // If pasting into a text input/textarea with text content in clipboard, skip
        const isTextInput = (e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'INPUT';
        const hasText = Array.from(items).some(i => i.kind === 'string' && i.type === 'text/plain');

        if (isTextInput && hasText) {
          return; 
        }

        e.preventDefault();
        handleFileSelect(fileToUpload);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [handleFileSelect]);

  const handleExport = () => {
    if (!extractedText) return;
    exportToExcel(extractedText, file?.name.split('.')[0] || 'ocr-export');
  };

  const handleCopy = () => {
    if (!extractedText) return;
    navigator.clipboard.writeText(extractedText);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
  };

  // Cleanup object URL
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">FlashOCR</h1>
          </div>
          <div className="flex items-center space-x-4">
             {file && (
               <button 
                 onClick={() => setFile(null)} 
                 className="text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors"
               >
                 New Scan
               </button>
             )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        
        {!file ? (
          // Empty State - Upload Screen
          <div className="max-w-xl mx-auto mt-12">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-slate-900 mb-4">
                Instant Text Extraction
              </h2>
              <p className="text-lg text-slate-600">
                Upload images or PDFs and convert them to editable text in seconds using Gemini 2.5 Flash.
              </p>
            </div>
            <FileUploader onFileSelect={handleFileSelect} isLoading={false} />
            
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
               <div className="p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                 <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
                   <span className="font-bold text-lg">1</span>
                 </div>
                 <h3 className="font-medium text-slate-900">Upload</h3>
                 <p className="text-sm text-slate-500 mt-1">Drag & drop or Paste (Ctrl+V)</p>
               </div>
               <div className="p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                 <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Loader2 className="w-5 h-5 animate-spin-slow" />
                 </div>
                 <h3 className="font-medium text-slate-900">Process</h3>
                 <p className="text-sm text-slate-500 mt-1">AI extracts text instantly</p>
               </div>
               <div className="p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                 <div className="w-10 h-10 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                   <Download className="w-5 h-5" />
                 </div>
                 <h3 className="font-medium text-slate-900">Export</h3>
                 <p className="text-sm text-slate-500 mt-1">Copy or download as Excel</p>
               </div>
            </div>
          </div>
        ) : (
          // Workspace Screen
          <div className="h-[calc(100vh-8rem)] flex flex-col lg:flex-row gap-6">
            
            {/* Left Column: Preview */}
            <div className="lg:w-1/2 flex flex-col h-full">
              <div className="bg-white rounded-t-xl border border-slate-200 border-b-0 p-4 flex justify-between items-center">
                <h3 className="font-semibold text-slate-700">Original Document</h3>
                {isProcessing && (
                  <span className="text-xs font-medium px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full animate-pulse flex items-center">
                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                    Processing...
                  </span>
                )}
              </div>
              <div className="flex-1 bg-slate-100 border border-slate-200 rounded-b-xl overflow-hidden p-4">
                 <PreviewViewer file={file} fileUrl={previewUrl} fileType={fileType} />
              </div>
            </div>

            {/* Right Column: Result */}
            <div className="lg:w-1/2 flex flex-col h-full">
              <div className="bg-white rounded-t-xl border border-slate-200 border-b-0 p-3 flex justify-between items-center">
                <h3 className="font-semibold text-slate-700 pl-2">Extracted Text</h3>
                <div className="flex space-x-2">
                  <button 
                    onClick={handleCopy}
                    disabled={!extractedText}
                    className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors flex items-center text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Copy to clipboard"
                  >
                    {hasCopied ? <Check className="w-4 h-4 mr-1.5" /> : <Copy className="w-4 h-4 mr-1.5" />}
                    {hasCopied ? 'Copied' : 'Copy'}
                  </button>
                  <button 
                    onClick={handleExport}
                    disabled={!extractedText}
                    className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center text-sm font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4 mr-1.5" />
                    Export Excel
                  </button>
                </div>
              </div>
              
              <div className="flex-1 relative bg-white border border-slate-200 rounded-b-xl overflow-hidden shadow-sm">
                {isProcessing ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-10">
                    <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
                    <p className="text-slate-600 font-medium">Analyzing document layout...</p>
                  </div>
                ) : error ? (
                   <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                     <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                       <AlertCircle className="w-6 h-6" />
                     </div>
                     <h3 className="text-lg font-semibold text-slate-800 mb-2">Processing Error</h3>
                     <p className="text-slate-500 mb-6">{error}</p>
                     <button 
                       onClick={() => file && processFile(file)}
                       className="px-4 py-2 bg-white border border-slate-300 shadow-sm text-slate-700 font-medium rounded-lg hover:bg-slate-50"
                     >
                       Try Again
                     </button>
                   </div>
                ) : (
                  <textarea 
                    className="w-full h-full p-6 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 leading-relaxed font-mono text-sm"
                    value={extractedText}
                    onChange={(e) => setExtractedText(e.target.value)}
                    placeholder="Extracted text will appear here..."
                    spellCheck={false}
                  />
                )}
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default App;