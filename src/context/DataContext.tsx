import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import {
  fetchEmergency,
  fetchEvents,
  fetchGrants,
  fetchRecords,
  insertEvent,
  insertGrant,
  insertRecords,
  markGrantRevoked,
  updateRecordExtraction,
  upsertEmergency,
  type EmergencyRow,
  type EventRow,
  type GrantRow,
  type NewRecordInput,
  type RecordFields,
  type RecordRow,
} from "../lib/db";
import {
  durationFor,
  durationMs,
  newCode,
  newId,
  newToken,
  sha256Hex,
  type AccessGrant,
  type DoctorIdentity,
  type GrantDuration,
  type SharedRecord,
} from "../lib/access";
import type { ExtractedDocument, SectionId } from "../lib/extract";
import { SECTION_IDS } from "../lib/extract";
import { signedFileUrl } from "../lib/storage";
import type { DocumentCategory, FileKind, MedicalDocument, PatientProfile } from "../lib/types";
import { DOCUMENT_CATEGORIES } from "../lib/types";

export interface EmergencyCardView {
  enabled: boolean;
  token: string;
  bloodGroup: string;
  allergies: string;
  medicines: string[];
  contactName: string;
  contactPhone: string;
}

interface UpdateRecordInput {
  title: string;
  category: string;
  hospital: string;
  doctor: string;
  recordDate: string;
  textContent: string;
  fields: RecordFields;
}

interface CreateGrantInput {
  duration: GrantDuration;
  oneTime: boolean;
  patientName: string;
  sectionIds: SectionId[];
  records: SharedRecord[];
}

interface AppDataValue {
  loading: boolean;
  error: string | null;
  profile: PatientProfile;
  records: RecordRow[];
  documents: MedicalDocument[];
  extracted: ExtractedDocument[];
  grants: AccessGrant[];
  events: EventRow[];
  emergency: EmergencyCardView;
  refresh: () => Promise<void>;
  addRecords: (inputs: NewRecordInput[]) => Promise<RecordRow[]>;
  updateRecord: (id: string, input: UpdateRecordInput) => Promise<void>;
  createGrant: (input: CreateGrantInput) => Promise<AccessGrant>;
  revokeGrant: (id: string) => Promise<void>;
  updateEmergency: (next: Partial<EmergencyCardView>) => Promise<void>;
}

const AppDataContext = createContext<AppDataValue | null>(null);

const EMPTY_EMERGENCY: EmergencyCardView = {
  enabled: false,
  token: "",
  bloodGroup: "",
  allergies: "",
  medicines: [],
  contactName: "",
  contactPhone: "",
};

function parseMedicines(value: string | null | undefined): string[] {
  if (!value) return [];
  const text = value.trim();
  if (text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      /* fall through to the comma split */
    }
  }
  return text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function sectionFor(row: RecordRow): SectionId {
  const stored = row.fields?.section;
  if (stored && SECTION_IDS.includes(stored as SectionId)) return stored as SectionId;
  switch (row.category) {
    case "Prescriptions":
      return "prescriptions";
    case "Diagnosis Reports":
      return "diagnosis";
    case "Blood Reports":
      return "labs";
    default:
      return "other";
  }
}

function categoryFor(row: RecordRow): DocumentCategory {
  return DOCUMENT_CATEGORIES.includes(row.category as DocumentCategory)
    ? (row.category as DocumentCategory)
    : "Other Documents";
}

function fileKindFor(row: RecordRow): FileKind {
  const stored = row.fields?.fileKind;
  return stored === "PDF" || stored === "PNG" || stored === "JPG" || stored === "WEBP"
    ? stored
    : "PDF";
}

function toDocument(row: RecordRow): MedicalDocument {
  return {
    id: row.id,
    title: row.title,
    fileName: row.fields?.fileName ?? row.title,
    category: categoryFor(row),
    date: row.record_date,
    hospital: row.hospital,
    doctor: row.doctor,
    sizeKb: row.fields?.sizeKb ?? 0,
    pages: row.fields?.pages ?? 1,
    fileKind: fileKindFor(row),
    summary: row.fields?.diagnosis ?? row.text_content.slice(0, 160),
    storagePath: row.fields?.storagePath,
  };
}

function toExtracted(row: RecordRow): ExtractedDocument {
  return {
    id: row.id,
    fileName: row.fields?.fileName ?? row.title,
    fileKind: fileKindFor(row),
    section: sectionFor(row),
    title: row.title,
    hospital: row.hospital,
    doctor: row.doctor,
    date: row.record_date,
    medicines: row.fields?.medicines ?? [],
    tests: row.fields?.tests ?? [],
    diagnosis: row.fields?.diagnosis ?? "",
    insuranceId: row.fields?.insuranceId ?? "",
    text: row.text_content,
    confidence: row.fields?.confidence ?? 0.8,
    createdAt: row.created_at,
  };
}

function toSharedRecord(row: RecordRow): SharedRecord {
  return {
    id: row.id,
    title: row.title,
    category: categoryFor(row),
    date: row.record_date,
    hospital: row.hospital,
    doctor: row.doctor,
    summary: row.fields?.diagnosis ?? row.text_content.slice(0, 160),
    fileName: row.fields?.fileName ?? row.title,
    fileKind: fileKindFor(row),
    storagePath: row.fields?.storagePath,
  };
}

function toGrant(row: GrantRow, records: RecordRow[], patientName: string): AccessGrant {
  const shared = records.filter((record) => row.record_ids?.includes(record.id));
  const doctor: DoctorIdentity | null = row.doctor_name
    ? { name: row.doctor_name, registration: row.doctor_reg_no ?? "" }
    : null;
  return {
    id: row.id,
    code: row.code,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    duration: durationFor(row.created_at, row.expires_at),
    patientName,
    sectionIds: Array.from(new Set(shared.map(sectionFor))),
    records: shared.map(toSharedRecord),
    openedAt: row.used_at,
    openedBy: doctor,
    revokedAt: row.revoked_at,
    oneTime: row.one_time,
  };
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { user, profile: profileRow } = useAuth();
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [grantRows, setGrantRows] = useState<GrantRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [emergencyRow, setEmergencyRow] = useState<EmergencyRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setRecords([]);
      setGrantRows([]);
      setEvents([]);
      setEmergencyRow(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [nextRecords, nextGrants, nextEvents, nextEmergency] = await Promise.all([
        fetchRecords(),
        fetchGrants(),
        fetchEvents(),
        fetchEmergency(),
      ]);
      setRecords(nextRecords);
      setGrantRows(nextGrants);
      setEvents(nextEvents);
      setEmergencyRow(nextEmergency);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your data.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addRecords = useCallback(
    async (inputs: NewRecordInput[]) => {
      if (!user) return [];
      const rows = await insertRecords(user.id, inputs);
      setRecords((current) => [...rows, ...current]);
      return rows;
    },
    [user],
  );

  const updateRecord = useCallback(
    async (id: string, input: UpdateRecordInput) => {
      await updateRecordExtraction(id, input);
      await refresh();
    },
    [refresh],
  );

  const createGrant = useCallback(
    async (input: CreateGrantInput) => {
      if (!user) throw new Error("Sign in first.");
      const tokenHash = await sha256Hex(newToken());
      const code = newCode();
      const expiresAt = new Date(Date.now() + durationMs(input.duration)).toISOString();
      const recordIds = input.records.map((record) => record.id);

      // The doctor page has no login, so each shared file gets a signed link
      // that lives as long as the share plus one hour of grace.
      const linkSeconds = Math.min(
        7 * 24 * 60 * 60,
        Math.ceil(durationMs(input.duration) / 1000) + 60 * 60,
      );
      const fileUrls: Record<string, string> = {};
      await Promise.all(
        input.records.map(async (record) => {
          if (!record.storagePath) return;
          try {
            fileUrls[record.id] = await signedFileUrl(record.storagePath, linkSeconds);
          } catch {
            // A missing file must not block the share. The page shows the text.
          }
        }),
      );

      const row = await insertGrant({
        ownerId: user.id,
        tokenHash,
        code,
        recordIds,
        expiresAt,
        oneTime: input.oneTime,
        fileUrls,
      });

      await insertEvent({
        ownerId: user.id,
        grantId: row.id,
        action: "created",
        recordIds,
      });

      setGrantRows((current) => [row, ...current]);
      setEvents((current) => [
        {
          id: `local-${row.id}`,
          owner_id: user.id,
          grant_id: row.id,
          action: "created",
          doctor_name: null,
          doctor_reg_no: null,
          record_ids: recordIds,
          at: row.created_at,
        },
        ...current,
      ]);

      return {
        id: row.id,
        code,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        duration: input.duration,
        patientName: input.patientName,
        sectionIds: input.sectionIds,
        records: input.records,
        openedAt: null,
        openedBy: null,
        revokedAt: null,
        oneTime: input.oneTime,
      } satisfies AccessGrant;
    },
    [user],
  );

  const revokeGrant = useCallback(
    async (id: string) => {
      if (!user) return;
      const row = grantRows.find((item) => item.id === id);
      await markGrantRevoked(id);
      await insertEvent({
        ownerId: user.id,
        grantId: id,
        action: "removed",
        recordIds: row?.record_ids ?? [],
      });
      await refresh();
    },
    [grantRows, refresh, user],
  );

  const updateEmergency = useCallback(
    async (next: Partial<EmergencyCardView>) => {
      if (!user) return;
      const base: EmergencyRow = emergencyRow ?? {
        owner_id: user.id,
        enabled: false,
        public_id: newId(),
        blood_group: "",
        allergies: "",
        medicines: "",
        contact_name: "",
        contact_phone: "",
        updated_at: new Date().toISOString(),
      };
      const merged: EmergencyRow = {
        ...base,
        enabled: next.enabled ?? base.enabled,
        blood_group: next.bloodGroup ?? base.blood_group,
        allergies: next.allergies ?? base.allergies,
        medicines: (next.medicines ?? parseMedicines(base.medicines)).join(", "),
        contact_name: next.contactName ?? base.contact_name,
        contact_phone: next.contactPhone ?? base.contact_phone,
        public_id: base.public_id || newId(),
      };
      const saved = await upsertEmergency(merged);
      setEmergencyRow(saved);
    },
    [emergencyRow, user],
  );

  const documents = useMemo(() => records.map(toDocument), [records]);
  const extracted = useMemo(() => records.map(toExtracted), [records]);

  const patient = useMemo<PatientProfile>(() => {
    const fullName = profileRow?.full_name ?? "";
    return {
      name: fullName,
      email: user?.email ?? "",
      phone: profileRow?.phone ?? "",
      patientId: profileRow?.abha_number
        ? profileRow.abha_number
        : user
          ? `MB-${user.id.slice(0, 8).toUpperCase()}`
          : "",
      bloodGroup: emergencyRow?.blood_group ?? "",
      memberSince: profileRow?.created_at ?? "",
    };
  }, [emergencyRow, profileRow, user]);

  const grants = useMemo(
    () => grantRows.map((row) => toGrant(row, records, patient.name)),
    [grantRows, patient.name, records],
  );

  const emergency = useMemo<EmergencyCardView>(() => {
    if (!emergencyRow) return EMPTY_EMERGENCY;
    return {
      enabled: emergencyRow.enabled,
      token: emergencyRow.public_id,
      bloodGroup: emergencyRow.blood_group,
      allergies: emergencyRow.allergies,
      medicines: parseMedicines(emergencyRow.medicines),
      contactName: emergencyRow.contact_name,
      contactPhone: emergencyRow.contact_phone,
    };
  }, [emergencyRow]);

  const value = useMemo<AppDataValue>(
    () => ({
      loading,
      error,
      profile: patient,
      records,
      documents,
      extracted,
      grants,
      events,
      emergency,
      refresh,
      addRecords,
      updateRecord,
      createGrant,
      revokeGrant,
      updateEmergency,
    }),
    [
      loading,
      error,
      patient,
      records,
      documents,
      extracted,
      grants,
      events,
      emergency,
      refresh,
      addRecords,
      updateRecord,
      createGrant,
      revokeGrant,
      updateEmergency,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) throw new Error("useAppData must be used inside AppDataProvider");
  return context;
}
