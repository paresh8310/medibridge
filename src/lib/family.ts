import { supabase } from "./supabase";
import type { EmergencyRow, GrantRow, RecordRow } from "./db";
import type { DocumentCategory, FileKind, MedicalDocument } from "./types";
import { DOCUMENT_CATEGORIES } from "./types";

export type FamilyStatus = "pending" | "accepted" | "revoked";

export interface FamilyLinkRow {
  id: string;
  owner_id: string;
  caregiver_id: string;
  status: FamilyStatus;
  created_at: string;
  accepted_at: string | null;
  owner_name: string;
  owner_email: string;
  caregiver_name: string;
  caregiver_email: string;
}

export type FamilyActionStatus =
  | "ok"
  | "not_found"
  | "self"
  | "duplicate"
  | "invalid"
  | "forbidden"
  | "unauthorized";

export interface FamilyActionResult {
  status: FamilyActionStatus;
  id?: string;
}

export async function listFamilyLinks(): Promise<FamilyLinkRow[]> {
  const { data, error } = await supabase.rpc("list_family_links");
  if (error) throw error;
  return (data ?? []) as FamilyLinkRow[];
}

export async function inviteFamilyMember(email: string): Promise<FamilyActionResult> {
  const { data, error } = await supabase.rpc("create_family_link", { p_email: email });
  if (error) throw error;
  return (data ?? { status: "invalid" }) as FamilyActionResult;
}

export async function respondFamilyLink(
  id: string,
  accept: boolean,
): Promise<FamilyActionResult> {
  const { data, error } = await supabase.rpc("respond_family_link", {
    p_id: id,
    p_accept: accept,
  });
  if (error) throw error;
  return (data ?? { status: "invalid" }) as FamilyActionResult;
}

export async function revokeFamilyLink(id: string): Promise<FamilyActionResult> {
  const { data, error } = await supabase.rpc("revoke_family_link", { p_id: id });
  if (error) throw error;
  return (data ?? { status: "invalid" }) as FamilyActionResult;
}

export async function fetchFamilyRecords(ownerId: string): Promise<RecordRow[]> {
  const { data, error } = await supabase
    .from("records")
    .select("*")
    .eq("owner_id", ownerId)
    .order("record_date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as RecordRow[];
}

export async function fetchFamilyGrants(ownerId: string): Promise<GrantRow[]> {
  const { data, error } = await supabase
    .from("access_grants")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as GrantRow[];
}

export async function fetchFamilyEmergency(ownerId: string): Promise<EmergencyRow | null> {
  const { data, error } = await supabase
    .from("emergency_cards")
    .select("*")
    .eq("owner_id", ownerId)
    .maybeSingle();
  if (error) throw error;
  return (data as EmergencyRow | null) ?? null;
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

export function familyRecordToDocument(row: RecordRow): MedicalDocument {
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
