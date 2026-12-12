export type DocumentCategory =
  | "Prescriptions"
  | "Blood Reports"
  | "Scan Reports"
  | "Diagnosis Reports"
  | "Other Documents";

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  "Prescriptions",
  "Blood Reports",
  "Scan Reports",
  "Diagnosis Reports",
  "Other Documents",
];

export type FileKind = "PDF" | "JPG" | "PNG" | "WEBP";

export interface MedicalDocument {
  id: string;
  title: string;
  fileName: string;
  category: DocumentCategory;
  date: string;
  hospital: string;
  doctor: string;
  sizeKb: number;
  pages: number;
  fileKind: FileKind;
  summary: string;
  /** Path in the private `records` storage bucket, when a file was uploaded. */
  storagePath?: string;
}

export interface PatientProfile {
  name: string;
  email: string;
  phone: string;
  patientId: string;
  bloodGroup: string;
  memberSince: string;
}
