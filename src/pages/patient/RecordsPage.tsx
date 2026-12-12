import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Download,
  FileSearch,
  FileText,
  Plus,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card } from "../../components/ui/Card";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Select } from "../../components/ui/Select";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { DocumentPreviewModal } from "../../components/DocumentPreviewModal";
import { categoryLabelKey, categoryMeta } from "../../lib/documentMeta";
import { DOCUMENT_CATEGORIES, type DocumentCategory, type MedicalDocument } from "../../lib/types";
import { useAppData } from "../../context/DataContext";
import { useI18n } from "../../i18n";
import { cn, formatDate, formatFileSize } from "../../lib/utils";

type CategoryFilter = "All" | DocumentCategory;

export function RecordsPage() {
  const { t } = useI18n();
  const { documents, loading } = useAppData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("search") ?? "");
  const [category, setCategory] = useState<CategoryFilter>(() => {
    const value = searchParams.get("category");
    return DOCUMENT_CATEGORIES.includes(value as DocumentCategory)
      ? (value as DocumentCategory)
      : "All";
  });
  const [sort, setSort] = useState("newest");
  const [preview, setPreview] = useState<MedicalDocument | null>(null);

  useEffect(() => {
    setQuery(searchParams.get("search") ?? "");
    const nextCategory = searchParams.get("category");
    setCategory(
      DOCUMENT_CATEGORIES.includes(nextCategory as DocumentCategory)
        ? (nextCategory as DocumentCategory)
        : "All",
    );
  }, [searchParams]);

  const updateQuery = (value: string) => {
    setQuery(value);
    const next = new URLSearchParams(searchParams);
    if (value) next.set("search", value);
    else next.delete("search");
    setSearchParams(next, { replace: true });
  };

  const updateCategory = (value: CategoryFilter) => {
    setCategory(value);
    const next = new URLSearchParams(searchParams);
    if (value === "All") next.delete("category");
    else next.set("category", value);
    setSearchParams(next, { replace: true });
  };

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    documents.forEach((doc) => map.set(doc.category, (map.get(doc.category) ?? 0) + 1));
    return map;
  }, [documents]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return documents
      .filter((doc) => (category === "All" ? true : doc.category === category))
      .filter((doc) => {
        if (!term) return true;
        return [doc.title, doc.fileName, doc.hospital, doc.doctor, doc.category]
          .join(" ")
          .toLowerCase()
          .includes(term);
      })
      .sort((a, b) => {
        if (sort === "oldest") return a.date.localeCompare(b.date);
        if (sort === "name") return a.title.localeCompare(b.title);
        return b.date.localeCompare(a.date);
      });
  }, [documents, category, query, sort]);

  const resetFilters = () => {
    updateQuery("");
    updateCategory("All");
    setSort("newest");
  };

  // A real file, built from the records that are on screen.
  const exportCsv = () => {
    const esc = (value: string) => `"${(value ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Title", "Category", "Hospital", "Doctor", "Date", "File", "Summary"],
      ...filtered.map((doc) => [
        doc.title,
        doc.category,
        doc.hospital,
        doc.doctor,
        doc.date,
        doc.fileName,
        doc.summary,
      ]),
    ];
    const csv = rows.map((row) => row.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `medibridge-records-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row">
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-72" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-40" />
        </div>
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} className="h-64 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {t("records.eyebrow")}
            </span>
          </>
        }
        title={t("records.title")}
        description={t("records.description")}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
              <Download className="h-4 w-4" /> {t("records.export")}
            </Button>
            <Link to="/app/upload" className={buttonStyles({ size: "md" })}>
              <Plus className="h-4 w-4" /> {t("records.upload")}
            </Link>
          </>
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
                placeholder={t("records.searchPlaceholder")}
                aria-label={t("records.searchLabel")}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-9 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => updateQuery("")}
                  aria-label={t("records.clearSearch")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-[12px] text-slate-400">
                <SlidersHorizontal className="h-4 w-4" />
                <span className="hidden sm:inline">{t("records.sort")}</span>
              </div>
              <Select
                aria-label={t("records.sort")}
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                options={[
                  { value: "newest", label: t("records.sortNewest") },
                  { value: "oldest", label: t("records.sortOldest") },
                  { value: "name", label: t("records.sortName") },
                ]}
                containerClassName="w-[160px]"
                className="h-11"
              />
            </div>
          </div>

          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">
            {(["All", ...DOCUMENT_CATEGORIES] as CategoryFilter[]).map((item) => {
              const active = category === item;
              const count = item === "All" ? documents.length : counts.get(item) ?? 0;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => updateCategory(item)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors",
                    active
                      ? "border-brand-800 bg-brand-800 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:bg-brand-50",
                  )}
                >
                  {item === "All" ? t("categories.All") : t(categoryLabelKey(item))}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                      active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12.5px] text-slate-500">
          {t("records.showing", { count: filtered.length, total: documents.length })}
          {category !== "All" && (
            <> {t("records.inCategory", { category: t(categoryLabelKey(category)) })}</>
          )}
          {query && <> {t("records.matching", { query })}</>}
        </p>
        {(query || category !== "All") && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-600 hover:text-brand-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> {t("records.resetFilters")}
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title={t("records.emptyTitle")}
          description={t("records.emptyBody")}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={resetFilters}>
                <RotateCcw className="h-4 w-4" /> {t("records.clearFilters")}
              </Button>
              <Link to="/app/upload" className={buttonStyles({ size: "md" })}>
                <Plus className="h-4 w-4" /> {t("records.uploadDocument")}
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((doc) => {
            const meta = categoryMeta[doc.category];
            const Icon = meta.icon;
            return (
              <Card
                key={doc.id}
                className="group flex flex-col p-5 transition-colors hover:border-brand-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-xl ring-1 ring-inset",
                      meta.tint,
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge tone="outline">{doc.fileKind}</Badge>
                    <Badge tone="slate">
                      {t("records.pagesShort", { count: doc.pages })}
                    </Badge>
                  </div>
                </div>

                <h3 className="mt-4 line-clamp-2 min-h-[38px] text-[14px] font-semibold leading-snug text-brand-800">
                  {doc.title}
                </h3>
                <p className="mt-1 truncate text-[12px] text-slate-500">
                  {doc.hospital || "—"}
                </p>

                <div className="mt-3">
                  <Badge tone="blue">{t(categoryLabelKey(doc.category))}</Badge>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-[11px]">
                  <div>
                    <dt className="text-slate-400">{t("records.uploaded")}</dt>
                    <dd className="mt-0.5 font-medium text-slate-600">{formatDate(doc.date)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">{t("records.fileName")}</dt>
                    <dd className="mt-0.5 truncate font-medium text-slate-600" title={doc.fileName}>
                      {doc.fileName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">{t("records.size")}</dt>
                    <dd className="mt-0.5 font-medium text-slate-600">
                      {formatFileSize(doc.sizeKb)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">{t("records.orderedBy")}</dt>
                    <dd className="mt-0.5 truncate font-medium text-slate-600" title={doc.doctor}>
                      {doc.doctor}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setPreview(doc);
                    }}
                  >
                    <FileText className="h-3.5 w-3.5" /> {t("records.viewDocument")}
                  </Button>
                  <Link
                    to="/app/share/access"
                    className={buttonStyles({ variant: "ghost", size: "icon" })}
                    aria-label={`Share ${doc.title}`}
                    title={t("records.shareRecord")}
                  >
                    <Share2 className="h-4 w-4" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <p className="flex items-center gap-2 text-[11.5px] text-slate-400">
        <FileSearch className="h-3.5 w-3.5" />
        {t("records.footnote")}
      </p>

      <DocumentPreviewModal document={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
