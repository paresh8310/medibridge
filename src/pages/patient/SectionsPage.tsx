import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  FileOutput,
  FileText,
  FlaskConical,
  FolderOpen,
  Pill,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UploadCloud,
} from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card } from "../../components/ui/Card";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Modal } from "../../components/ui/Modal";
import { useAppData } from "../../context/DataContext";
import { useI18n, type TranslationKey } from "../../i18n";
import { SECTION_IDS, type ExtractedDocument, type SectionId } from "../../lib/extract";
import { formatDate } from "../../lib/utils";

const SECTION_META: Record<
  SectionId,
  { labelKey: TranslationKey; icon: typeof Pill; tint: string }
> = {
  prescriptions: {
    labelKey: "sections.prescriptions",
    icon: Pill,
    tint: "bg-brand-50 text-brand-600 ring-brand-100",
  },
  diagnosis: {
    labelKey: "sections.diagnosis",
    icon: Stethoscope,
    tint: "bg-accent-50 text-accent-700 ring-accent-100",
  },
  labs: {
    labelKey: "sections.labs",
    icon: FlaskConical,
    tint: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  },
  ayushman: {
    labelKey: "sections.ayushman",
    icon: ShieldCheck,
    tint: "bg-amber-50 text-amber-700 ring-amber-100",
  },
  discharge: {
    labelKey: "sections.discharge",
    icon: FileOutput,
    tint: "bg-slate-100 text-slate-600 ring-slate-200",
  },
  other: {
    labelKey: "sections.other",
    icon: FolderOpen,
    tint: "bg-slate-100 text-slate-600 ring-slate-200",
  },
};

function confidenceTone(value: number) {
  if (value >= 0.85) return "green" as const;
  if (value >= 0.7) return "amber" as const;
  return "rose" as const;
}

function confidenceKey(value: number): TranslationKey {
  if (value >= 0.85) return "sections.high";
  if (value >= 0.7) return "sections.medium";
  return "sections.low";
}

function SectionCard({
  doc,
  onOpen,
}: {
  doc: ExtractedDocument;
  onOpen: (doc: ExtractedDocument) => void;
}) {
  const { t } = useI18n();

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12.5px] font-semibold leading-snug text-brand-800">{doc.title}</p>
        <Badge tone={confidenceTone(doc.confidence)}>
          {Math.round(doc.confidence * 100)}%
        </Badge>
      </div>

      <p className="mt-1 text-[11px] text-slate-400">
        {doc.hospital || t("sections.unknownHospital")} ·{" "}
        {doc.date ? formatDate(doc.date) : t("sections.noDate")}
      </p>

      {doc.doctor && <p className="mt-0.5 text-[11px] text-slate-500">{doc.doctor}</p>}

      {doc.medicines.length > 0 && (
        <div className="mt-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            {t("sections.medicines")}
          </p>
          <ul className="mt-1 space-y-0.5">
            {doc.medicines.slice(0, 3).map((item) => (
              <li key={item} className="truncate text-[11.5px] text-slate-600">
                · {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {doc.tests.length > 0 && (
        <div className="mt-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            {t("sections.tests")}
          </p>
          <div className="mt-1 flex flex-wrap gap-1">
            {doc.tests.slice(0, 4).map((item) => (
              <span
                key={item}
                className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      )}

      {doc.diagnosis && (
        <p className="mt-2 text-[11.5px] leading-snug text-slate-600">
          <span className="font-semibold text-brand-800">{t("sections.diagnosisLabel")}: </span>
          {doc.diagnosis}
        </p>
      )}

      {doc.insuranceId && (
        <p className="mt-2 text-[11.5px] text-slate-600">
          <span className="font-semibold text-brand-800">{t("sections.insuranceId")}: </span>
          <span className="font-mono">{doc.insuranceId}</span>
        </p>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
        <span className="truncate text-[10px] text-slate-400">{doc.fileName}</span>
        <button
          type="button"
          onClick={() => onOpen(doc)}
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-brand-600 hover:text-brand-800"
        >
          <ScanLine className="h-3 w-3" /> {t("sections.viewText")}
        </button>
      </div>
    </li>
  );
}

export function SectionsPage() {
  const { extracted } = useAppData();
  const { t } = useI18n();
  const [open, setOpen] = useState<ExtractedDocument | null>(null);

  const steps = [
    { title: t("sections.step1"), body: t("sections.step1Body") },
    { title: t("sections.step2"), body: t("sections.step2Body") },
    { title: t("sections.step3"), body: t("sections.step3Body") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {t("sections.eyebrow")}
            </span>
          </>
        }
        title={t("sections.title")}
        description={t("sections.description")}
        actions={
          <Link to="/app/upload" className={buttonStyles({ variant: "outline", size: "md" })}>
            <UploadCloud className="h-4 w-4" /> {t("sections.uploadCta")}
          </Link>
        }
      />

      <Card className="p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent-600" />
          <p className="text-[13px] font-semibold text-brand-800">{t("sections.stepsTitle")}</p>
        </div>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-800 text-[10px] font-semibold text-white">
                {index + 1}
              </span>
              <div>
                <p className="text-[12px] font-semibold text-brand-800">{step.title}</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SECTION_IDS.map((id) => {
          const meta = SECTION_META[id];
          const Icon = meta.icon;
          const items = extracted.filter((doc) => doc.section === id);

          return (
            <Card key={id} className="flex flex-col">
              <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ring-1 ring-inset ${meta.tint}`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-brand-800">
                  {t(meta.labelKey)}
                </p>
                <Badge tone={items.length > 0 ? "blue" : "slate"}>
                  {t("sections.count", { count: items.length })}
                </Badge>
              </div>

              <div className="flex-1 p-3">
                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center">
                    <FileText className="mx-auto h-4 w-4 text-slate-300" />
                    <p className="mt-1.5 text-[11.5px] font-medium text-slate-500">
                      {t("sections.empty")}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-slate-400">
                      {t("sections.emptyBody")}
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {items.map((doc) => (
                      <SectionCard key={doc.id} doc={doc} onOpen={setOpen} />
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-5">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-[13px] font-semibold text-brand-800">{t("sections.uploadCta")}</p>
            <p className="mt-0.5 text-[11.5px] text-slate-500">{t("sections.uploadCtaBody")}</p>
          </div>
          <Link to="/app/upload" className={buttonStyles({ size: "md" })}>
            {t("sections.uploadCta")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Card>

      <Modal
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        title={t("sections.rawTitle")}
        description={t("sections.rawBody")}
        size="lg"
        footer={
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={() => setOpen(null)}>
              {t("sections.close")}
            </Button>
          </div>
        }
      >
        {open && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">{t(SECTION_META[open.section].labelKey)}</Badge>
              <Badge tone={confidenceTone(open.confidence)}>
                {t("sections.confidence")}: {t(confidenceKey(open.confidence))}
              </Badge>
              <span className="text-[11px] text-slate-400">{open.fileName}</span>
            </div>
            <pre className="max-h-[50vh] overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/70 p-4 font-mono text-[11.5px] leading-relaxed text-slate-700">
              {open.text}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
}
