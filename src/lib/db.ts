import { supabase } from "./supabase";

export interface ProfileRow {
  id: string;
  full_name: string;
  phone: string;
  abha_number: string | null;
  aadhaar_last4: string | null;
  created_at: string;
}

export interface RecordFields {
  section?: string;
  medicines?: string[];
  tests?: string[];
  diagnosis?: string;
  insuranceId?: string;
  confidence?: number;
  fileName?: string;
  fileKind?: string;
  sizeKb?: number;
  pages?: number;
  storagePath?: string;
}

export interface RecordRow {
  id: string;
  owner_id: string;
  title: string;
  category: string;
  hospital: string;
  doctor: string;
  record_date: string;
  text_content: string;
  fields: RecordFields | null;
  created_at: string;
}

export interface GrantRow {
  id: string;
  owner_id: string;
  token_hash: string;
  code: string;
  record_ids: string[];
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  one_time: boolean;
  doctor_name: string | null;
  doctor_reg_no: string | null;
  file_urls?: Record<string, string> | null;
  created_at: string;
}

export interface EventRow {
  id: string;
  owner_id: string;
  grant_id: string | null;
  action: string;
  doctor_name: string | null;
  doctor_reg_no: string | null;
  record_ids: string[] | null;
  at: string;
}

export interface EmergencyRow {
  owner_id: string;
  enabled: boolean;
  public_id: string;
  blood_group: string;
  allergies: string;
  medicines: string | null;
  contact_name: string;
  contact_phone: string;
  updated_at: string;
}

export interface NewRecordInput {
  title: string;
  category: string;
  hospital: string;
  doctor: string;
  recordDate: string;
  textContent: string;
  fields: RecordFields;
}

export interface RedeemRecord {
  id?: string;
  title?: string;
  category?: string;
  hospital?: string;
  doctor?: string;
  record_date?: string;
  text_content?: string;
  fields?: RecordFields | null;
  /** Signed link for the stored file, filled in by `redeem_access`. */
  file_url?: string | null;
}

export interface RedeemResult {
  status: "ok" | "not_found" | "used" | "expired" | "revoked";
  patient_name?: string;
  expires_at?: string;
  one_time?: boolean;
  records?: RedeemRecord[];
}

export interface PublicEmergencyCard {
  status: "ok" | "not_found" | "disabled";
  name?: string;
  blood_group?: string;
  allergies?: string;
  medicines?: string[] | string | null;
  contact_name?: string;
  contact_phone?: string;
}

export function isDuplicateError(error: { code?: string } | null) {
  return error?.code === "23505";
}

export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, phone, abha_number, aadhaar_last4, created_at")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data as ProfileRow | null) ?? null;
}

export async function upsertProfile(input: {
  id: string;
  full_name: string;
  phone: string;
  abha_number: string | null;
}): Promise<ProfileRow> {
  const { data, error } = await supabase
    .from("profiles")
    .upsert(input, { onConflict: "id" })
    .select("id, full_name, phone, abha_number, aadhaar_last4, created_at")
    .single();
  if (error) throw error;
  return data as ProfileRow;
}

export async function fetchRecords(): Promise<RecordRow[]> {
  const { data, error } = await supabase
    .from("records")
    .select("*")
    .order("record_date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as RecordRow[];
}

export async function insertRecords(
  ownerId: string,
  inputs: NewRecordInput[],
): Promise<RecordRow[]> {
  if (inputs.length === 0) return [];
  const rows = inputs.map((input) => ({
    owner_id: ownerId,
    title: input.title,
    category: input.category,
    hospital: input.hospital,
    doctor: input.doctor,
    record_date: input.recordDate,
    text_content: input.textContent,
    fields: input.fields,
  }));
  const { data, error } = await supabase.from("records").insert(rows).select("*");
  if (error) throw error;
  return (data ?? []) as RecordRow[];
}

/**
 * Fill a saved record with the text and fields that OCR read later. The file
 * is already stored, so a failed read never costs the upload.
 */
export async function updateRecordExtraction(
  id: string,
  input: {
    title: string;
    category: string;
    hospital: string;
    doctor: string;
    recordDate: string;
    textContent: string;
    fields: RecordFields;
  },
): Promise<void> {
  const { error } = await supabase
    .from("records")
    .update({
      title: input.title,
      category: input.category,
      hospital: input.hospital,
      doctor: input.doctor,
      record_date: input.recordDate,
      text_content: input.textContent,
      fields: input.fields,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function fetchGrants(): Promise<GrantRow[]> {
  const { data, error } = await supabase
    .from("access_grants")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as GrantRow[];
}

export async function insertGrant(input: {
  ownerId: string;
  tokenHash: string;
  code: string;
  recordIds: string[];
  expiresAt: string;
  oneTime: boolean;
  fileUrls: Record<string, string>;
}): Promise<GrantRow> {
  const { data, error } = await supabase
    .from("access_grants")
    .insert({
      owner_id: input.ownerId,
      token_hash: input.tokenHash,
      code: input.code,
      record_ids: input.recordIds,
      expires_at: input.expiresAt,
      one_time: input.oneTime,
      file_urls: input.fileUrls,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as GrantRow;
}

export async function markGrantRevoked(id: string): Promise<void> {
  const { error } = await supabase
    .from("access_grants")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function fetchEvents(): Promise<EventRow[]> {
  const { data, error } = await supabase
    .from("access_events")
    .select("*")
    .order("at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as EventRow[];
}

export async function insertEvent(input: {
  ownerId: string;
  grantId: string | null;
  action: string;
  recordIds: string[];
  doctorName?: string | null;
  doctorRegNo?: string | null;
}): Promise<void> {
  const { error } = await supabase.from("access_events").insert({
    owner_id: input.ownerId,
    grant_id: input.grantId,
    action: input.action,
    record_ids: input.recordIds,
    doctor_name: input.doctorName ?? null,
    doctor_reg_no: input.doctorRegNo ?? null,
  });
  if (error) throw error;
}

export async function fetchEmergency(): Promise<EmergencyRow | null> {
  const { data, error } = await supabase
    .from("emergency_cards")
    .select("*")
    .maybeSingle();
  if (error) throw error;
  return (data as EmergencyRow | null) ?? null;
}

export async function upsertEmergency(
  row: Omit<EmergencyRow, "updated_at">,
): Promise<EmergencyRow> {
  const { data, error } = await supabase
    .from("emergency_cards")
    .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: "owner_id" })
    .select("*")
    .single();
  if (error) throw error;
  return data as EmergencyRow;
}

export async function redeemAccess(
  code: string,
  doctorName: string,
  doctorReg: string,
): Promise<RedeemResult> {
  const { data, error } = await supabase.rpc("redeem_access", {
    p_code: code,
    p_doctor_name: doctorName,
    p_doctor_reg: doctorReg,
  });
  if (error) throw error;
  return (data ?? { status: "not_found" }) as RedeemResult;
}

export async function getEmergencyCard(publicId: string): Promise<PublicEmergencyCard> {
  const { data, error } = await supabase.rpc("get_emergency_card", {
    p_public_id: publicId,
  });
  if (error) throw error;
  return (data ?? { status: "not_found" }) as PublicEmergencyCard;
}
