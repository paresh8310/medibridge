import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  FileText,
  History,
  RotateCcw,
  Stethoscope,
} from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button, buttonStyles } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Select } from "../../components/ui/Select";
import { DocumentPreviewModal } from "../../components/DocumentPreviewModal";
import { categoryLabelKey, categoryMeta } from "../../lib/documentMeta";
import { useAppData } from "../../context/DataContext";
import { useI18n } from "../../i18n";
import {
  DOCUMENT_CATEGORIES,
  type DocumentCategory,
  type MedicalDocument,
} from "../../lib/types";
import { cn, formatDate } from "../../lib/utils";

type CategoryFilter = "All" | DocumentCategory;

export function HistoryPage() {
  const { documents } = useAppData();
  const { t } = useI18n();
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [year, setYear] = useState("All");
  const [preview, setPreview] = useState<MedicalDocument | null>(null);

  const years = useMemo(
    () =>
      Array.from(new Set(documents.map((doc) => doc.date.slice(0, 4)).filter(Boolean)))
        .sort()
        .reverse(),
    [documents],
  );

  const filtered = useMemo(() => {
    return documents
      .filter((doc) => {
        if (year !== "All" && !doc.date.startsWith(year)) return false;
        if (category === "All") return true;
        return doc.category === category;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [category, documents, year]);

  const grouped = useMemo(() => {
    const map = new Map<string, MedicalDocument[]>();
    filtered.forEach((doc) => {
      const key = doc.date.slice(0, 4) || "—";
      map.set(key, [...(map.get(key) ?? []), doc]);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const hospitals = new Set(documents.map((doc) => doc.hospital).filter(Boolean)).size;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {t("history.eyebrow")}
          </span>
        }
        title={t("history.title")}
        description={t("history.description")}
        actions={
          <Link to="/app/share/access" className={buttonStyles({ variant: "outline", size: "md" })}>
            {t("history.shareVisit")} <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: t("history.careEvents"), value: documents.length, icon: History },
          { label: t("history.hospitals"), value: hospitals, icon: Building2 },
          { label: t("history.linkedDocs"), value: documents.length, icon: FileText },
        ].map((stat) => (
          <Card key={stat.label} className="flex items-center gap-3.5 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <stat.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-lg font-semibold leading-none text-brand-800">{stat.value}</p>
              <p className="mt-1 text-[11.5px] text-slate-500">{stat.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {["All", ...years].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setYear(item)}
              aria-pressed={year === item}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors",
                year === item
                  ? "border-brand-800 bg-brand-800 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:bg-brand-50",
              )}
            >
              {item === "All" ? t("history.allYears") : item}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 sm:justify-end">
          <Select
            aria-label={t("history.categoryLabel")}
            value={category}
            onChange={(event) => setCategory(event.target.value as CategoryFilter)}
            options={[
              { value: "All", label: t("categories.allCategories") },
              ...DOCUMENT_CATEGORIES.map((item) => ({
                value: item,
                label: t(categoryLabelKey(item)),
              })),
            ]}
            containerClassName="w-[190px]"
          />
          {(category !== "All" || year !== "All") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCategory("All");
                setYear("All");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> {t("records.resetFilters")}
            </Button>
          )}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title={t("history.emptyTitle")}
          description={t("history.emptyBody")}
          action={
            <Link to="/app/upload" className={buttonStyles({ size: "md" })}>
              {t("records.uploadDocument")} <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([groupYear, items]) => (
            <div key={groupYear}>
              <div className="mb-3 flex items-center gap-3">
                <p className="text-[13px] font-semibold text-brand-800">{groupYear}</p>
                <span className="h-px flex-1 bg-slate-200" />
                <Badge tone="outline">{items.length}</Badge>
              </div>

              <ol className="relative space-y-3">
                {items.map((doc) => {
                  const meta = categoryMeta[doc.category];
                  const Icon = meta.icon;
                  return (
                    <li key={doc.id}>
                      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                        <span
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
                            meta.tint,
                          )}
                        >
                          <Icon className="h-4.5 w-4.5" aria-hidden />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[13.5px] font-semibold text-brand-800">
                              {doc.title}
                            </p>
                            <Badge tone="blue">{t(categoryLabelKey(doc.category))}</Badge>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-3 w-3 text-slate-400" />
                              {doc.date ? formatDate(doc.date) : "—"}
                            </span>
                            {doc.hospital && (
                              <span className="inline-flex items-center gap-1">
                                <Building2 className="h-3 w-3 text-slate-400" /> {doc.hospital}
                              </span>
                            )}
                            {doc.doctor && (
                              <span className="inline-flex items-center gap-1">
                                <Stethoscope className="h-3 w-3 text-slate-400" /> {doc.doctor}
                              </span>
                            )}
                          </div>
                        </div>

                        <Button variant="outline" size="sm" onClick={() => setPreview(doc)}>
                          <FileText className="h-3.5 w-3.5" /> {t("common.view")}
                        </Button>
                      </Card>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}

      <DocumentPreviewModal document={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
