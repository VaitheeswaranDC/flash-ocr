export interface ExtractedContent {
  text: string;
  timestamp: number;
}

export enum FileType {
  IMAGE = 'image',
  PDF = 'pdf',
  UNKNOWN = 'unknown'
}

export interface ProcessingStatus {
  isProcessing: boolean;
  error: string | null;
  progress: number; // 0 to 100
}