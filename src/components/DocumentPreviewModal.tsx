import { useNavigate } from "react-router-dom";
import { CalendarDays, Download, ExternalLink, FileText, MessageSquare, Share2 } from "lucide-react";
import { Modal } from "./ui/Modal";
import { Badge } from "./ui/Badge";
import { Button, buttonStyles } from "./ui/Button";
import { formatDate, formatFileSize } from "../lib/utils";
import { useFileUrl } from "../lib/storage";
import { categoryLabelKey } from "../lib/documentMeta";
import { useI18n } from "../i18n";
import { SummaryCard } from "./SummaryCard";
import { summarizeRecords, fetchCachedSummary } from "../lib/summary";
import type { MedicalDocument } from "../lib/types";

export function DocumentPreviewModal({
  document,
  onClose,
  readOnly = false,
}: {
  document: MedicalDocument | null;
  onClose: () => void;
  readOnly?: boolean;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const hospitalLabel = document ? document.hospital : "";
  const summaryLabel = document ? document.summary : "";
  const { url: fileUrl, error: fileError } = useFileUrl(document?.storagePath);

  return (
    <Modal
      open={Boolean(document)}
      onClose={onClose}
      title={document?.title ?? t("docModal.title")}
      description={
        document
          ? t("docModal.added", {
              hospital: hospitalLabel,
              date: formatDate(document.date),
            })
          : undefined
      }
      size="lg"
      footer={
        document && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] text-slate-500">
              {fileUrl
                ? t("docModal.fileReady")
                : document.storagePath
                  ? t("docModal.fileLoading")
                  : fileError ?? t("docModal.noFile")}
            </span>
            <div className="flex flex-wrap gap-2">
              {fileUrl && (
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  <ExternalLink className="h-4 w-4" /> {t("docModal.open")}
                </a>
              )}
              {fileUrl && (
                <a
                  href={fileUrl}
                  download={document.fileName}
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  <Download className="h-4 w-4" /> {t("docModal.download")}
                </a>
              )}
              {!readOnly && (
                <Button
                  size="sm"
                  onClick={() => {
                    onClose();
                    navigate(`/app/share/access?doc=${document.id}`);
                  }}
                >
                  <Share2 className="h-4 w-4" /> {t("docModal.share")}
                </Button>
              )}
            </div>
          </div>
        )
      }
    >
      {document && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{t(categoryLabelKey(document.category))}</Badge>
            <Badge tone="outline">{document.fileKind}</Badge>
            <Badge tone="slate">{t("docModal.pages", { count: document.pages })}</Badge>
            <span className="text-[12px] text-slate-400">{formatFileSize(document.sizeKb)}</span>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#fbfcfe] p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {hospitalLabel}
                </p>
                <p className="mt-1 text-sm font-semibold text-brand-800">{document.title}</p>
                <p className="mt-0.5 text-[12px] text-slate-500">
                  {t("docModal.issuedBy")}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-brand-500">
                <FileText className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-4 grid gap-2">
              <div className="flex items-center gap-2 text-[12px] text-slate-500">
                <CalendarDays className="h-3.5 w-3.5" />
                {t("docModal.reportDate", { date: formatDate(document.date) })}
              </div>
              <div className="space-y-2 pt-2">
                <div className="h-2 w-11/12 rounded bg-slate-200/70" />
                <div className="h-2 w-10/12 rounded bg-slate-200/70" />
                <div className="h-2 w-full rounded bg-slate-200/70" />
                <div className="h-2 w-8/12 rounded bg-slate-200/70" />
              </div>
              <p className="mt-2 rounded-lg border border-slate-200 bg-white p-3 text-[13px] leading-relaxed text-slate-600">
                <span className="font-semibold text-brand-800">{t("docModal.recordedNote")} </span>
                {summaryLabel}
              </p>
              <div className="space-y-2 pt-1">
                <div className="h-2 w-full rounded bg-slate-200/70" />
                <div className="h-2 w-9/12 rounded bg-slate-200/70" />
                <div className="h-2 w-10/12 rounded bg-slate-200/70" />
                <div className="h-2 w-7/12 rounded bg-slate-200/70" />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-400">
              <span>{t("docModal.representative")}</span>
              <span className="font-medium">{document.fileName}</span>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4 text-[13px] sm:grid-cols-3">
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                {t("records.fileName")}
              </dt>
              <dd className="mt-0.5 truncate font-medium text-brand-800">{document.fileName}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                {t("records.uploaded")}
              </dt>
              <dd className="mt-0.5 font-medium text-brand-800">{formatDate(document.date)}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                {t("docModal.source")}
              </dt>
              <dd className="mt-0.5 font-medium text-brand-800">{hospitalLabel}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                {t("records.orderedBy")}
              </dt>
              <dd className="mt-0.5 font-medium text-brand-800">{document.doctor}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                {t("docModal.category")}
              </dt>
              <dd className="mt-0.5 font-medium text-brand-800">
                {t(categoryLabelKey(document.category))}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                {t("docModal.pagesLabel")}
              </dt>
              <dd className="mt-0.5 font-medium text-brand-800">
                {document.pages} · {document.fileKind}
              </dd>
            </div>
          </dl>

          <p className="flex items-start gap-2 text-[12px] leading-relaxed text-slate-400">
            <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t(readOnly ? "docModal.readOnlyNote" : "docModal.note")}
          </p>

          {document && !readOnly && (
            <SummaryCard
              title={t("summary.recordTitle")}
              buttonLabel={t("summary.recordButton")}
              retryLabel={t("summary.retry")}
              loadingLabel={t("summary.loading")}
              disclaimer={t("summary.disclaimer")}
              notReady={t("summary.notReady")}
              generate={() =>
                summarizeRecords({ mode: "record", recordIds: [document.id] })
              }
              fetchCached={() => fetchCachedSummary("record", [document.id])}
            />
          )}
        </div>
      )}
    </Modal>
  );
}
