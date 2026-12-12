import { useEffect, useRef, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { cn } from "../lib/utils";

export function SummaryCard({
  title,
  buttonLabel,
  retryLabel,
  loadingLabel,
  generate,
  fetchCached,
  disclaimer,
  notReady,
}: {
  title: string;
  buttonLabel: string;
  retryLabel: string;
  loadingLabel: string;
  generate: () => Promise<{ summary: string; cached: boolean }>;
  fetchCached?: () => Promise<string | null>;
  disclaimer: string;
  notReady: string;
}) {
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The caller builds this function inline, so it changes on every render.
  // Keep the first one in a ref: the cache is read once per mount.
  const fetchCachedRef = useRef(fetchCached);
  fetchCachedRef.current = fetchCached;

  useEffect(() => {
    const load = fetchCachedRef.current;
    if (!load) return;
    let active = true;
    void load()
      .then((cached) => {
        if (active && cached) setText(cached);
      })
      .catch(() => {
        // A missing cache is not an error; the button still works.
      });
    return () => {
      active = false;
    };
  }, []);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const result = await generate();
      setText(result.summary);
    } catch {
      setError(notReady);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Sparkles className="h-4 w-4" />
          </span>
          <h3 className="text-[14px] font-semibold text-brand-800">{title}</h3>
        </div>
      </div>

      {loading && (
        <div className="mt-3 flex items-center gap-2 text-[13px] text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          {loadingLabel}
        </div>
      )}

      {!loading && text && (
        <div className="mt-3 space-y-2">
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-slate-700">{text}</p>
          <p className={cn("text-[11px] leading-snug text-slate-400")}>{disclaimer}</p>
        </div>
      )}

      {!loading && error && (
        <div className="mt-3 space-y-2">
          <p className="text-[13px] text-rose-600">{error}</p>
          <Button size="sm" onClick={run}>
            {retryLabel}
          </Button>
        </div>
      )}

      {!loading && !text && !error && (
        <div className="mt-3">
          <Button size="sm" onClick={run}>
            {buttonLabel}
          </Button>
        </div>
      )}

      {!loading && text && !error && (
        <div className="mt-3">
          <Button variant="ghost" size="sm" onClick={run}>
            {buttonLabel}
          </Button>
        </div>
      )}
    </Card>
  );
}
