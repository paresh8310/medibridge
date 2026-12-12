import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Not signed in." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !anonKey) return json({ error: "Server not configured." }, 500);

    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData?.user) return json({ error: "Not signed in." }, 401);
    const user = userData.user;

    const body = await req.json().catch(() => ({}));
    const mode = body?.mode;
    if (mode !== "record" && mode !== "history") {
      return json({ error: "Bad mode." }, 400);
    }

    // A missing key or a busy model is an expected state, not a server fault.
    // Answer 200 so the browser logs no failed request, and let the client
    // show the same "not ready" message and a retry button.
    const model = Deno.env.get("OPENROUTER_MODEL");
    if (!model) return json({ error: "The summary is not ready. Try again." });
    const apiKey = Deno.env.get("OPENROUTER_API_KEY");
    if (!apiKey) return json({ error: "The summary is not ready. Try again." });

    // Decide which records to summarize.
    let ids: string[] = [];
    if (Array.isArray(body?.recordIds) && body.recordIds.length > 0) {
      ids = body.recordIds.map((x: unknown) => String(x));
    } else {
      const { data: rows } = await supabase
        .from("records")
        .select("id, fields, category")
        .eq("owner_id", user.id);
      const allRows = (rows ?? []) as { id: string; fields: any; category: string }[];
      if (body?.all) {
        ids = allRows.map((r) => r.id);
      } else if (body?.section) {
        ids = allRows
          .filter(
            (r) =>
              r.fields?.section === body.section || r.category === body.section,
          )
          .map((r) => r.id);
      }
    }
    ids = Array.from(new Set(ids));
    if (ids.length === 0) return json({ error: "No records to summarize." }, 400);

    const { data: recs, error: recErr } = await supabase
      .from("records")
      .select("id, title, category, hospital, doctor, record_date, text_content, fields")
      .eq("owner_id", user.id)
      .in("id", ids);
    if (recErr) return json({ error: "Could not read records." }, 500);
    const records = (recs ?? []).filter((r: any) => ids.includes(r.id));
    if (records.length === 0) return json({ error: "No records found." }, 404);

    const content = records
      .map((r: any) => `${r.id}:${r.text_content ?? ""}`)
      .sort()
      .join("\n");
    const hash = await sha256(content);

    // Cache check.
    const { data: cached } = await supabase
      .from("summaries")
      .select("summary, model, content_hash")
      .eq("user_id", user.id)
      .eq("mode", mode)
      .eq("record_ids", `{${ids.join(",")}}`)
      .eq("content_hash", hash)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (cached?.summary) {
      return json({ summary: cached.summary, cached: true, model: cached.model });
    }

    const recordsText = records
      .map(
        (r: any, i: number) =>
          `Record ${i + 1}: ${r.title} (${r.category})\n${r.text_content ?? ""}`,
      )
      .join("\n\n---\n\n");

    const systemPrompt =
      "You are a helper that explains health records in simple words. You do not diagnose. You do not advise treatment. You do not invent values. You say when the text is unclear or missing. Compare only what the record says.";

    let userPrompt = "";
    if (mode === "record") {
      userPrompt = `Summarize this record in plain words. Short sentences. Mark any value that looks out of range. No diagnosis and no treatment. Maximum about 80 words.\n\n${recordsText}`;
    } else {
      userPrompt = `Write a five-line health story from these records, newest first. Each line short. Maximum about 100 words.\n\n${recordsText}`;
    }

    const orRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://medibridge.ai",
        "X-Title": "MediBridge",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: mode === "record" ? 120 : 160,
        temperature: 0.2,
      }),
    });
    if (!orRes.ok) {
      const t = await orRes.text();
      console.error("OpenRouter error", orRes.status, t);
      return json({ error: "The summary is not ready. Try again." });
    }
    const orJson = await orRes.json();
    const summary = orJson?.choices?.[0]?.message?.content?.trim();
    if (!summary) return json({ error: "The summary is not ready. Try again." });

    await supabase.from("summaries").insert({
      user_id: user.id,
      record_ids: ids,
      mode,
      content_hash: hash,
      summary,
      model,
    });

    return json({ summary, cached: false, model });
  } catch (e) {
    console.error(e);
    return json({ error: "The summary is not ready. Try again." });
  }
});
