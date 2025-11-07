export enum DocumentType {
  DESCRIPTION = 'description',
  CONTENT = 'content',
  ASSESSMENT_SPEC = 'assessment_spec',
  TEST = 'test'
}

export interface UploadedFile {
  fileId: string; // Key in IndexedDB
  file: File;
  name: string;
}

export interface ModerationScores {
  overallScore: number;
  validity: number;
  language: number;
  formatting: number;
  cloCoverage: number;
}

export interface ModerationResultData {
  scores: ModerationScores;
  report: string;
}

export type ExamStatus = 'unmoderated' | 'moderating' | 'moderated' | 'failed';

export interface Exam {
  id: string;
  name: string;
  file: UploadedFile;
  status: ExamStatus;
  moderationResult: ModerationResultData | null;
  coveredClos: string[];
  teacherName: string;
  semester: string;
  crn: string;
  linkedAssessmentName: string | null;
}

export interface AssessmentItem {
  name: string;
  type: string;
  weight: string;
  cognitiveComplexity: string;
  itemType: string;
  itemCount: number;
  duration: string;
  markAllocation: string;
}

export interface Course {
  id: string;
  name: string;
  description: UploadedFile | null;
  assessmentSpec: UploadedFile | null;
  content: UploadedFile[];
  clos: string | null; // Course Learning Outcomes extracted from description
  isExtractingClos: boolean;
  exams: Exam[];
  assessments: AssessmentItem[] | null;
  isExtractingAssessments: boolean;
}
