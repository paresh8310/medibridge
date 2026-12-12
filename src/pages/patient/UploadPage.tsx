import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  FileImage,
  FileText,
  FolderOpen,
  Info,
  Loader2,
  Lock,
  ScanLine,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card, CardHeader } from "../../components/ui/Card";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Select } from "../../components/ui/Select";
import { Progress } from "../../components/ui/Progress";
import { useAppData } from "../../context/DataContext";
import { useAuth } from "../../context/AuthContext";
import { categoryLabelKey } from "../../lib/documentMeta";
import {
  extractDocument,
  sectionLabelKey,
  sectionToCategory,
  type ExtractedDocument,
} from "../../lib/extract";
import { readDocumentsText } from "../../lib/ocr";
import { uploadRecordFile } from "../../lib/storage";
import { useI18n } from "../../i18n";
import { useToast } from "../../components/ui/Toast";
import { DOCUMENT_CATEGORIES, type DocumentCategory, type FileKind } from "../../lib/types";
import { cn, formatFileSize } from "../../lib/utils";

type QueueStatus = "queued" | "working" | "complete" | "failed";

type SmartState =
  | { status: "idle" }
  | { status: "reading"; fileName: string; progress: number }
  | { status: "done"; results: ExtractedDocument[] }
  | { status: "error" }
  | { status: "noText" };

interface QueueFile {
  id: string;
  name: string;
  sizeKb: number;
  kind: FileKind;
  progress: number;
  status: QueueStatus;
}

const MAX_SIZE_MB = 10;
const MAX_FILES = 5;

function fileKindFor(name: string): FileKind | null {
  const extension = name.split(".").pop()?.toLowerCase();
  if (extension === "pdf") return "PDF";
  if (extension === "png") return "PNG";
  if (extension === "webp") return "WEBP";
  if (extension === "jpg" || extension === "jpeg") return "JPG";
  return null;
}

function titleFromFileName(name: string) {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function UploadPage() {
  const { addRecords, updateRecord } = useAppData();
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const [queue, setQueue] = useState<QueueFile[]>([]);
  const [category, setCategory] = useState<DocumentCategory>("Other Documents");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [rejections, setRejections] = useState<string[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [smart, setSmart] = useState<SmartState>({ status: "idle" });
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const fileRefs = useRef<Map<string, File>>(new Map());

  const addFiles = (incoming: FileList | File[]) => {
    if (uploading) {
      toast({
        title: t("upload.toastInProgress"),
        description: t("upload.toastInProgressBody"),
      });
      return;
    }

    const list = Array.from(incoming);
    const accepted: QueueFile[] = [];
    const rejected: string[] = [];

    list.forEach((file) => {
      const kind = fileKindFor(file.name);
      if (!kind) {
        rejected.push(t("upload.rejectFormat", { name: file.name }));
        return;
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        rejected.push(t("upload.rejectSize", { name: file.name, size: MAX_SIZE_MB }));
        return;
      }
      const id = `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`;
      fileRefs.current.set(id, file);
      accepted.push({
        id,
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        kind,
        progress: 0,
        status: "queued",
      });
    });

    setQueue((current) => {
      const combined = [...current, ...accepted];
      if (combined.length > MAX_FILES) {
        rejected.push(t("upload.rejectBatch", { count: MAX_FILES }));
      }
      return combined.slice(0, MAX_FILES);
    });

    setRejections(rejected);
    if (accepted.length > 0) {
      setCompletedCount(0);
      toast({
        title: t(accepted.length > 1 ? "upload.toastReady" : "upload.toastReadyOne", {
          count: accepted.length,
        }),
        description: t("upload.toastReadyBody"),
      });
    }
  };

  const setFile = (id: string, next: Partial<QueueFile>) => {
    setQueue((current) =>
      current.map((file) => (file.id === id ? { ...file, ...next } : file)),
    );
  };

  const startUpload = async () => {
    if (uploading || !user) return;
    const batch = queue.filter((file) => file.status !== "complete");
    if (batch.length === 0) return;

    setUploading(true);
    setCompletedCount(0);
    setSmart({ status: "idle" });
    setQueue((current) =>
      current.map((file) =>
        file.status === "complete" ? file : { ...file, status: "working", progress: 4 },
      ),
    );

    const files = batch
      .map((file) => ({ item: file, file: fileRefs.current.get(file.id) }))
      .filter((entry): entry is { item: QueueFile; file: File } => Boolean(entry.file));

    // Step 1: store the file and save the record. This is quick, so the file
    // is in the app and can be shared before the slower text reading starts.
    const saved: Array<{ item: QueueFile; file: File; storagePath: string; recordId: string }> = [];
    let failed = 0;

    for (const entry of files) {
      try {
        setFile(entry.item.id, { progress: 20 });
        const storagePath = await uploadRecordFile(user.id, entry.file);
        setFile(entry.item.id, { progress: 55 });
        const rows = await addRecords([
          {
            title: titleFromFileName(entry.item.name),
            category,
            hospital: "",
            doctor: "",
            recordDate: new Date().toISOString().slice(0, 10),
            textContent: "",
            fields: {
              fileName: entry.item.name,
              fileKind: entry.item.kind,
              sizeKb: entry.item.sizeKb,
              pages: 1,
              storagePath,
            },
          },
        ]);
        const row = rows[0];
        if (!row) throw new Error("The record was not saved.");
        saved.push({ ...entry, storagePath, recordId: row.id });
        setFile(entry.item.id, { status: "complete", progress: 100 });
        setCompletedCount((count) => count + 1);
      } catch {
        failed += 1;
        setFile(entry.item.id, { status: "failed", progress: 0 });
        toast({
          title: t("upload.failedTitle", { name: entry.item.name }),
          description: t("upload.failedBody"),
          tone: "error",
        });
      }
    }

    // Step 2: read the text. If this is slow or fails, the files stay saved.
    const extracted: ExtractedDocument[] = [];
    if (saved.length > 0) {
      setSmart({ status: "reading", fileName: saved[0].item.name, progress: 0 });
      let reads: Awaited<ReturnType<typeof readDocumentsText>> = [];
      try {
        reads = await readDocumentsText(
          saved.map((entry) => ({ name: entry.item.name, file: entry.file })),
          (state) =>
            setSmart({
              status: "reading",
              fileName: state.fileName,
              progress: state.progress,
            }),
        );
      } catch {
        setSmart({ status: "error" });
      }

      for (const entry of saved) {
        const read = reads.find((item) => item.name === entry.item.name);
        if (!read?.text) continue;
        try {
          const matched = extractDocument({
            text: read.text,
            fileName: entry.item.name,
            fileKind: entry.item.kind,
          });
          extracted.push(matched);
          await updateRecord(entry.recordId, {
            title: matched.title || titleFromFileName(entry.item.name),
            category: sectionToCategory(matched.section),
            hospital: matched.hospital,
            doctor: matched.doctor,
            recordDate: matched.date || new Date().toISOString().slice(0, 10),
            textContent: read.text,
            fields: {
              section: matched.section,
              medicines: matched.medicines,
              tests: matched.tests,
              diagnosis: matched.diagnosis,
              insuranceId: matched.insuranceId,
              confidence: matched.confidence,
              fileName: entry.item.name,
              fileKind: entry.item.kind,
              sizeKb: entry.item.sizeKb,
              pages: read.pages,
              storagePath: entry.storagePath,
            },
          });
        } catch {
          // The record and file are saved; only the text is missing.
        }
      }

      setSmart(
        extracted.length > 0
          ? { status: "done", results: extracted }
          : failed > 0
            ? { status: "error" }
            : { status: "noText" },
      );
    }

    setUploading(false);

    if (saved.length > 0) {
      toast({
        title: t(saved.length > 1 ? "upload.toastAdded" : "upload.toastAddedOne", {
          count: saved.length,
        }),
        description: t("upload.toastAddedBody"),
        tone: "success",
      });
    }
  };

  const clearQueue = () => {
    if (uploading) return;
    setQueue([]);
    setRejections([]);
    setCompletedCount(0);
    setSmart({ status: "idle" });
    fileRefs.current.clear();
    if (inputRef.current) inputRef.current.value = "";
  };

  const allComplete = queue.length > 0 && queue.every((file) => file.status === "complete");
  const pending = queue.filter(
    (file) => file.status !== "complete" && file.status !== "failed",
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {t("upload.eyebrow")}
            </span>
          </>
        }
        title={t("upload.title")}
        description={t("upload.description")}
        actions={
          <Link to="/app/records" className={buttonStyles({ variant: "outline", size: "md" })}>
            {t("upload.viewAll")} <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t("upload.cardTitle")} description={t("upload.cardBody")} />

          <div className="p-5 sm:p-6">
            <div
              onDragEnter={(event) => {
                event.preventDefault();
                dragDepth.current += 1;
                setDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                event.preventDefault();
                dragDepth.current = Math.max(0, dragDepth.current - 1);
                if (dragDepth.current === 0) setDragging(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                dragDepth.current = 0;
                setDragging(false);
                if (event.dataTransfer.files?.length) addFiles(event.dataTransfer.files);
              }}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-10 text-center transition-colors sm:py-12",
                dragging
                  ? "border-accent-400 bg-accent-50/70"
                  : "border-slate-300 bg-slate-50/60 hover:border-brand-300 hover:bg-brand-50/40",
              )}
            >
              <div
                className={cn(
                  "flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 transition-colors",
                  dragging ? "text-accent-600 ring-accent-200" : "text-brand-500 ring-slate-200",
                )}
              >
                <UploadCloud className="h-6 w-6" aria-hidden />
              </div>
              <p className="mt-4 text-[15px] font-semibold text-brand-800">
                {dragging ? t("upload.dropActive") : t("upload.dropIdle")}
              </p>
              <p className="mt-1 text-[12.5px] text-slate-500">{t("upload.orBrowse")}</p>
              <Button className="mt-4" onClick={() => inputRef.current?.click()}>
                <FolderOpen className="h-4 w-4" /> {t("upload.browse")}
              </Button>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label={t("upload.chooseLabel")}
                onChange={(event) => {
                  if (event.target.files?.length) addFiles(event.target.files);
                  event.target.value = "";
                }}
              />
              <p className="mt-3.5 text-[11px] text-slate-400">
                {t("upload.formatsNote", { size: MAX_SIZE_MB, count: MAX_FILES })}
              </p>
            </div>

            {rejections.length > 0 && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-semibold text-rose-700">
                      {t("upload.rejectedTitle")}
                    </p>
                    <ul className="mt-1 space-y-0.5 text-[11.5px] text-rose-600">
                      {rejections.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRejections([])}
                    aria-label={t("upload.dismissErrors")}
                    className="rounded p-1 text-rose-400 hover:bg-rose-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  {t("upload.selectedFiles")}
                </p>
                {queue.length > 0 && (
                  <span className="text-[11.5px] text-slate-400">
                    {queue.length} / {MAX_FILES}
                  </span>
                )}
              </div>

              {queue.length === 0 ? (
                <div className="mt-3 rounded-xl border border-dashed border-slate-200 bg-white px-4 py-7 text-center">
                  <FileText className="mx-auto h-5 w-5 text-slate-300" />
                  <p className="mt-2 text-[12.5px] font-medium text-slate-500">
                    {t("upload.noFiles")}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-slate-400">
                    {t("upload.noFilesBody")}
                  </p>
                </div>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {queue.map((file) => (
                    <li key={file.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                      <div className="flex items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                          {file.kind === "PDF" ? (
                            <FileText className="h-4.5 w-4.5" />
                          ) : (
                            <FileImage className="h-4.5 w-4.5" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-[12.5px] font-semibold text-brand-800">
                              {file.name}
                            </p>
                            <Badge tone="outline">{file.kind}</Badge>
                            {file.status === "complete" ? (
                              <Badge tone="green">
                                <CheckCircle2 className="h-3 w-3" /> {t("upload.complete")}
                              </Badge>
                            ) : file.status === "working" ? (
                              <Badge tone="blue">
                                <Loader2 className="h-3 w-3 animate-spin" /> {t("upload.working")}
                              </Badge>
                            ) : file.status === "failed" ? (
                              <Badge tone="rose">{t("upload.failed")}</Badge>
                            ) : (
                              <Badge tone="slate">{t("upload.ready")}</Badge>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {formatFileSize(file.sizeKb)} · {file.kind}
                          </p>
                          <div className="mt-2">
                            <Progress
                              value={file.progress}
                              tone={file.status === "complete" ? "success" : "brand"}
                              showValue
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setQueue((current) => current.filter((item) => item.id !== file.id))
                          }
                          disabled={uploading}
                          aria-label={t("upload.remove", { name: file.name })}
                          className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <Select
                  label={t("upload.category")}
                  hint={t("upload.categoryHint")}
                  value={category}
                  onChange={(event) => setCategory(event.target.value as DocumentCategory)}
                  options={DOCUMENT_CATEGORIES.map((item) => ({
                    value: item,
                    label: t(categoryLabelKey(item)),
                  }))}
                  disabled={uploading}
                />
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={clearQueue}
                    disabled={uploading || queue.length === 0}
                  >
                    {t("common.clear")}
                  </Button>
                  <Button
                    onClick={() => void startUpload()}
                    disabled={uploading || queue.length === 0 || allComplete}
                    className="flex-1 sm:flex-none"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> {t("upload.uploading")}
                      </>
                    ) : allComplete ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> {t("upload.uploaded")}
                      </>
                    ) : (
                      <>
                        <UploadCloud className="h-4 w-4" />
                        {t(
                          (pending > 0 ? pending : queue.length) === 1
                            ? "upload.uploadFile"
                            : "upload.uploadFiles",
                          { count: pending > 0 ? pending : queue.length },
                        )}
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {completedCount > 0 && (
                <div className="animate-fade mt-4 flex flex-col items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 sm:flex-row sm:items-center">
                  <p className="flex items-start gap-2 text-[12px] leading-relaxed text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    {t("upload.success", { count: completedCount })}
                  </p>
                  <Link
                    to="/app/records"
                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-emerald-800 underline-offset-2 hover:underline"
                  >
                    {t("upload.viewRecords")} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </Card>

        <div className="space-y-5">
          {smart.status !== "idle" && (
            <Card>
              <CardHeader
                title={t("upload.smartTitle")}
                description={t("upload.smartBody")}
                icon={
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                    <ScanLine className="h-4 w-4" />
                  </span>
                }
              />
              <div className="p-5">
                {smart.status === "reading" && (
                  <>
                    <p className="text-[12.5px] font-medium text-brand-800">
                      {t("upload.smartReading", { name: smart.fileName })}
                    </p>
                    <div className="mt-2">
                      <Progress value={smart.progress * 100} showValue />
                    </div>
                  </>
                )}

                {smart.status === "done" && (
                  <>
                    <p className="text-[12.5px] font-semibold text-emerald-700">
                      {t("upload.smartDone")}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-slate-500">
                      {t("upload.smartDoneBody", { count: smart.results.length })}
                    </p>
                    <ul className="mt-3 space-y-1.5">
                      {smart.results.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-2"
                        >
                          <span className="min-w-0 flex-1 truncate text-[11.5px] text-slate-600">
                            {item.fileName}
                          </span>
                          <Badge tone="navy">{t(sectionLabelKey(item.section))}</Badge>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to="/app/sections"
                      className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-600 hover:text-brand-800"
                    >
                      {t("upload.smartOpen")} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </>
                )}

                {smart.status === "error" && (
                  <p className="text-[11.5px] leading-relaxed text-rose-600">
                    {t("upload.smartFailed")}
                  </p>
                )}

                {smart.status === "noText" && (
                  <p className="text-[11.5px] leading-relaxed text-slate-500">
                    {t("upload.smartNoImage")}
                  </p>
                )}

                <p className="mt-3 text-[10.5px] leading-relaxed text-slate-400">
                  {t("upload.smartNote")}
                </p>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title={t("upload.guidelines")} description={t("upload.guidelinesBody")} />
            <div className="space-y-4 p-5 text-[12.5px]">
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <FileText className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="font-medium text-brand-800">{t("upload.guideFormats")}</p>
                  <p className="mt-0.5 text-slate-500">{t("upload.guideFormatsBody")}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Eye className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="font-medium text-brand-800">{t("upload.guideReadable")}</p>
                  <p className="mt-0.5 text-slate-500">{t("upload.guideReadableBody")}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <FolderOpen className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="font-medium text-brand-800">{t("upload.guidePlace")}</p>
                  <p className="mt-0.5 text-slate-500">{t("upload.guidePlaceBody")}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Lock className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="font-medium text-brand-800">{t("upload.guidePrivate")}</p>
                  <p className="mt-0.5 text-slate-500">{t("upload.guidePrivateBody")}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t("upload.afterTitle")}
              description={t("upload.afterBody")}
              icon={
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                  <Sparkles className="h-4 w-4" />
                </span>
              }
            />
            <ol className="space-y-3 p-5 text-[12.5px]">
              {[
                { title: t("upload.after1"), detail: t("upload.after1Body") },
                { title: t("upload.after2"), detail: t("upload.after2Body") },
                { title: t("upload.after3"), detail: t("upload.after3Body") },
              ].map((item, index) => (
                <li key={item.title} className="flex gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-500">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-medium text-brand-800">{item.title}</p>
                    <p className="mt-0.5 text-slate-500">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <p className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t("upload.warning")}
          </p>
        </div>
      </div>
    </div>
  );
}
