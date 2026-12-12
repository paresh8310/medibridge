import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { newId } from "./access";

/**
 * Files live in a private Supabase Storage bucket. The owner can read them
 * with their own session. A doctor gets a signed link inside the share code,
 * so no key or login is needed on the doctor page.
 */
const BUCKET = "records";

export function safeFileName(name: string) {
  return name.replace(/[^\w.\-]+/g, "_").slice(-90);
}

export function storagePathFor(userId: string, fileName: string) {
  return `${userId}/${newId()}-${safeFileName(fileName)}`;
}

export async function uploadRecordFile(userId: string, file: File) {
  const path = storagePathFor(userId, file.name);
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function signedFileUrl(
  path: string,
  seconds: number,
  downloadName?: string,
) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, seconds, downloadName ? { download: downloadName } : undefined);
  if (error) throw error;
  return data.signedUrl;
}

export async function removeRecordFile(path: string) {
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) throw error;
}

/** Load a temporary link for one stored file, for the signed-in owner. */
export function useFileUrl(path: string | undefined, seconds = 600) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setUrl(null);
    setError(null);
    if (!path) return;
    signedFileUrl(path, seconds)
      .then((next) => {
        if (active) setUrl(next);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not open this file.");
      });
    return () => {
      active = false;
    };
  }, [path, seconds]);

  return { url, error };
}
