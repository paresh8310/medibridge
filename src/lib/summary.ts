import { supabase } from "./supabase";

export interface SummaryResult {
  summary: string;
  cached: boolean;
}

export async function summarizeRecords(params: {
  mode: "record" | "history";
  recordIds?: string[];
  section?: string;
  all?: boolean;
}): Promise<SummaryResult> {
  const { data, error } = await supabase.functions.invoke("summarize", {
    body: params,
  });
  if (error) {
    let message = "The summary is not ready. Try again.";
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === "function") {
        const j = await ctx.json();
        if (j?.error) message = String(j.error);
      }
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  if (data?.error) throw new Error(String(data.error));
  if (!data?.summary) throw new Error("The summary is not ready. Try again.");
  return { summary: String(data.summary), cached: Boolean(data.cached) };
}

export async function fetchCachedSummary(
  mode: "record" | "history",
  recordIds: string[],
): Promise<string | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || recordIds.length === 0) return null;
  const { data, error } = await supabase
    .from("summaries")
    .select("summary")
    .eq("user_id", user.id)
    .eq("mode", mode)
    .eq("record_ids", `{${recordIds.join(",")}}`)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return null;
  return (data?.summary as string | null) ?? null;
}
