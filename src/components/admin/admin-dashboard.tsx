"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileQuestion,
  Flag,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminQuestionForm } from "@/components/admin/admin-question-form";
import { parseApiError, readJsonSafe } from "@/lib/client/api";
import { difficultyMultiplier } from "@/lib/game/scoring";
import type {
  AdminQuestion,
  AdminQuestionListResponse,
  AdminQuestionStats,
  AdminReport,
  AdminReportListResponse,
} from "@/lib/admin/types";
import { cn } from "@/lib/utils";

type AdminTab = "pending" | "questions" | "new" | "reports";
type QuestionStatusFilter = "all" | "draft" | "approved" | "rejected";
type ReportStatusFilter = "open" | "resolved" | "dismissed" | "all";

const PAGE_SIZE = 10;

const STATUS_BADGE: Record<AdminQuestion["status"], "warning" | "success" | "destructive"> = {
  draft: "warning",
  approved: "success",
  rejected: "destructive",
};

const DIFFICULTY_KEYS = ["1", "2", "3", "4", "5"] as const;
const QUESTION_CATEGORY_KEYS = [
  "general",
  "characters",
  "studios",
  "music",
  "plot",
  "classics",
] as const;

function formatDate(value: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value.slice(0, 16).replace("T", " ");
  }
}

export function AdminDashboard() {
  const t = useTranslations("admin");
  const tQuestion = useTranslations("admin.question");
  const tStatus = useTranslations("admin.status");
  const tReports = useTranslations("admin.reports");
  const tPagination = useTranslations("admin.pagination");
  const tTrivia = useTranslations("play.trivia");
  const tDifficulty = useTranslations("difficulty");
  const tErrors = useTranslations("errors");
  const tReport = useTranslations("report");
  const reportReasonLabels: Record<string, string> = {
    wrongImage: tReport("reasons.wrongImage"),
    wrongQuestion: tReport("reasons.wrongQuestion"),
    wrongAnswer: tReport("reasons.wrongAnswer"),
    audioIssue: tReport("reasons.audioIssue"),
    other: tReport("reasons.other"),
  };
  const locale = useLocale();

  const [tab, setTab] = React.useState<AdminTab>("pending");

  /* ───────────── Savollar ro‘yxati ───────────── */
  const [items, setItems] = React.useState<AdminQuestion[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [stats, setStats] = React.useState<AdminQuestionStats>({
    draft: 0,
    approved: 0,
    rejected: 0,
    openReports: 0,
  });
  const [listLoading, setListLoading] = React.useState(true);
  const [listError, setListError] = React.useState<string | null>(null);
  const [reloadToken, setReloadToken] = React.useState(0);
  const [statusFilter, setStatusFilter] = React.useState<QuestionStatusFilter>("all");
  const [searchInput, setSearchInput] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");

  /* ───────────── Tahrirlash ───────────── */
  const [editing, setEditing] = React.useState<AdminQuestion | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  /* ───────────── Hisobotlar ───────────── */
  const [reports, setReports] = React.useState<AdminReport[]>([]);
  const [reportCounts, setReportCounts] = React.useState({ open: 0, resolved: 0, dismissed: 0 });
  const [reportStatus, setReportStatus] = React.useState<ReportStatusFilter>("open");
  const [reportsLoading, setReportsLoading] = React.useState(false);
  const [reportsError, setReportsError] = React.useState<string | null>(null);
  const [reportBusyId, setReportBusyId] = React.useState<string | null>(null);
  const [reportsToken, setReportsToken] = React.useState(0);

  const isListTab = tab === "pending" || tab === "questions";

  const refresh = React.useCallback(() => {
    setReloadToken((value) => value + 1);
  }, []);

  /* Qidiruvni kechiktirish (debounce) */
  React.useEffect(() => {
    const handle = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  /* Tab almashganda sahifani 1 ga qaytarish */
  React.useEffect(() => {
    setPage(1);
  }, [tab, statusFilter]);

  /* Savollar ro‘yxatini yuklash */
  React.useEffect(() => {
    if (!isListTab) return;
    const controller = new AbortController();
    let active = true;
    const effectiveStatus = tab === "pending" ? "pending" : statusFilter;
    const params = new URLSearchParams({
      status: effectiveStatus,
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (tab === "questions" && searchQuery.length > 0) params.set("q", searchQuery);

    setListLoading(true);
    setListError(null);
    (async () => {
      try {
        const response = await fetch(`/api/admin/questions?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await readJsonSafe(response);
        if (!active) return;
        if (!response.ok) {
          setListError(tErrors(parseApiError(data).code));
          return;
        }
        const payload = data as AdminQuestionListResponse;
        setItems(Array.isArray(payload.items) ? payload.items : []);
        setTotal(typeof payload.total === "number" ? payload.total : 0);
        if (payload.stats) setStats(payload.stats);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (!active) return;
        setListError(tErrors("network"));
      } finally {
        if (active) setListLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [isListTab, tab, statusFilter, searchQuery, page, reloadToken, tErrors]);

  /* Hisobotlarni yuklash */
  React.useEffect(() => {
    if (tab !== "reports") return;
    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({ status: reportStatus, limit: "50" });

    setReportsLoading(true);
    setReportsError(null);
    (async () => {
      try {
        const response = await fetch(`/api/admin/reports?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await readJsonSafe(response);
        if (!active) return;
        if (!response.ok) {
          setReportsError(tErrors(parseApiError(data).code));
          return;
        }
        const payload = data as AdminReportListResponse;
        setReports(Array.isArray(payload.items) ? payload.items : []);
        if (payload.counts) {
          setReportCounts(payload.counts);
          setStats((previous) => ({ ...previous, openReports: payload.counts.open }));
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (!active) return;
        setReportsError(tErrors("network"));
      } finally {
        if (active) setReportsLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [tab, reportStatus, reportsToken, tErrors]);

  /* ───────────── Amallar ───────────── */

  async function changeStatus(question: AdminQuestion, status: AdminQuestion["status"]) {
    if (busyId) return;
    setBusyId(question.id);
    try {
      const response = await fetch(`/api/admin/questions/${question.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        toast.error(tErrors(parseApiError(data).code));
        return;
      }
      toast.success(tQuestion("updated"));
      if (editing?.id === question.id) {
        const updated = (data as { question?: AdminQuestion }).question ?? null;
        if (updated) setEditing(updated);
      }
      refresh();
    } catch {
      toast.error(tErrors("network"));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteQuestion(question: AdminQuestion) {
    if (busyId) return;
    if (!window.confirm(tQuestion("deleteConfirm"))) return;
    setBusyId(question.id);
    try {
      const response = await fetch(`/api/admin/questions/${question.id}`, {
        method: "DELETE",
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        toast.error(tErrors(parseApiError(data).code));
        return;
      }
      toast.success(tQuestion("deleted"));
      if (editing?.id === question.id) {
        setEditing(null);
        setTab("questions");
      }
      refresh();
    } catch {
      toast.error(tErrors("network"));
    } finally {
      setBusyId(null);
    }
  }

  async function updateReport(report: AdminReport, status: "resolved" | "dismissed") {
    if (reportBusyId) return;
    setReportBusyId(report.id);
    try {
      const response = await fetch(`/api/admin/reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await readJsonSafe(response);
      if (!response.ok) {
        toast.error(tErrors(parseApiError(data).code));
        return;
      }
      setReportsToken((value) => value + 1);
      setReloadToken((value) => value + 1);
    } catch {
      toast.error(tErrors("network"));
    } finally {
      setReportBusyId(null);
    }
  }

  function handleSaved({ wasEdit }: { question: AdminQuestion; wasEdit: boolean }) {
    setEditing(null);
    setTab("questions");
    if (wasEdit) {
      setStatusFilter("all");
      setPage(1);
    }
    refresh();
  }

  function openCreate() {
    setEditing(null);
    setTab("new");
  }

  function openEdit(question: AdminQuestion) {
    setEditing(question);
    setTab("new");
  }

  function handleTabChange(value: string) {
    const next = value as AdminTab;
    if (next !== "new") setEditing(null);
    setTab(next);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const showPendingTab = tab === "pending";

  /* ───────────── Render ───────────── */

  return (
    <div className="space-y-6">
      {/* Statistika */}
      <div className="grid grid-cols-2 gap-3 max-sm:[&>*:last-child]:col-span-2 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label={t("stats.pending")}
          value={stats.draft}
          icon={<Clock className="size-5 text-brand-amber" />}
        />
        <StatCard
          label={t("stats.approved")}
          value={stats.approved}
          icon={<CheckCircle2 className="size-5 text-emerald-500" />}
        />
        <StatCard
          label={t("stats.draft")}
          value={stats.draft}
          icon={<FileQuestion className="size-5 text-brand-violet" />}
        />
        <StatCard
          label={t("stats.rejected")}
          value={stats.rejected}
          icon={<XCircle className="size-5 text-destructive" />}
        />
        <StatCard
          label={t("stats.reports")}
          value={stats.openReports}
          icon={<Flag className="size-5 text-brand-pink" />}
        />
      </div>

      <Tabs value={tab} onValueChange={handleTabChange} className="gap-5">
        <TabsList className="grid h-auto w-full grid-cols-2 max-sm:[&>button]:px-2 max-sm:[&>button]:text-[13px] sm:inline-flex sm:h-11 sm:w-fit [&_svg]:shrink-0">
          <TabsTrigger value="pending" data-testid="admin-tab-pending">
            <Clock className="size-3.5" /> {t("tabs.pending")}
            {stats.draft > 0 ? (
              <span className="ml-0.5 rounded-full bg-brand-amber/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-amber dark:text-amber-300">
                {stats.draft}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="questions" data-testid="admin-tab-questions">
            <Eye className="size-3.5" /> {t("tabs.questions")}
          </TabsTrigger>
          <TabsTrigger value="new" data-testid="admin-tab-new">
            <Plus className="size-3.5" /> {t("tabs.new")}
          </TabsTrigger>
          <TabsTrigger value="reports" data-testid="admin-tab-reports">
            <Flag className="size-3.5" /> {t("tabs.reports")}
            {reportCounts.open > 0 ? (
              <span className="ml-0.5 rounded-full bg-brand-pink/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-pink">
                {reportCounts.open}
              </span>
            ) : null}
          </TabsTrigger>
        </TabsList>

        {/* ── Kutilayotgan / Barcha savollar ── */}
        {(["pending", "questions"] as const).map((listTab) => (
          <TabsContent key={listTab} value={listTab} className="space-y-4">
            {listTab === "questions" ? (
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder={tQuestion("searchPlaceholder")}
                    aria-label={tQuestion("searchPlaceholder")}
                    className="pl-10"
                  />
                </div>
                <div className="sm:w-52">
                  <Select
                    value={statusFilter}
                    onValueChange={(value) => setStatusFilter(value as QuestionStatusFilter)}
                  >
                    <SelectTrigger className="w-full" aria-label={tQuestion("filterStatus")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{tQuestion("allStatuses")}</SelectItem>
                      <SelectItem value="draft">{tStatus("draft")}</SelectItem>
                      <SelectItem value="approved">{tStatus("approved")}</SelectItem>
                      <SelectItem value="rejected">{tStatus("rejected")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="button" variant="outline" size="icon" onClick={refresh} aria-label={t("refresh")}>
                  <RefreshCw className="size-4" />
                </Button>
                <Button type="button" variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" /> {tQuestion("create")}
                </Button>
              </div>
            ) : (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={refresh}
                  aria-label={t("refresh")}
                >
                  <RefreshCw className="size-3.5" /> {t("refresh")}
                </Button>
              </div>
            )}

            {listError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{listError}</span>
              </div>
            ) : null}

            {listLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-36 w-full rounded-2xl" />
                ))}
              </div>
            ) : items.length === 0 && !listError ? (
              <Card className="bg-card/80">
                <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-muted">
                    {showPendingTab ? (
                      <CheckCircle2 className="size-6 text-emerald-500" />
                    ) : (
                      <FileQuestion className="size-6 text-muted-foreground" />
                    )}
                  </span>
                  <p className="text-sm text-muted-foreground">{tQuestion("empty")}</p>
                  {listTab === "pending" ? (
                    <Button type="button" variant="outline" size="sm" onClick={openCreate}>
                      <Plus className="size-3.5" /> {tQuestion("create")}
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {items.map((question) => (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    busy={busyId === question.id}
                    labels={{
                      category: tTrivia(
                        `categories.${((QUESTION_CATEGORY_KEYS as readonly string[]).includes(question.category)
                          ? question.category
                          : "general") as (typeof QUESTION_CATEGORY_KEYS)[number]}`,
                      ),
                      difficulty: `${question.difficulty} — ${tDifficulty(
                        DIFFICULTY_KEYS[Math.min(4, Math.max(0, question.difficulty - 1))]!,
                      )} · ×${difficultyMultiplier(question.difficulty)}`,
                      status: tStatus(question.status),
                      explanation: tQuestion("explanation"),
                      approve: tQuestion("approve"),
                      reject: tQuestion("reject"),
                      edit: tQuestion("edit"),
                      delete: tQuestion("delete"),
                    }}
                    onApprove={() => void changeStatus(question, "approved")}
                    onReject={() => void changeStatus(question, "rejected")}
                    onEdit={() => openEdit(question)}
                    onDelete={() => void deleteQuestion(question)}
                  />
                ))}
              </div>
            )}

            {!listLoading && total > PAGE_SIZE ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/70 px-4 py-3">
                <span className="text-xs text-muted-foreground">
                  {tPagination("total", { count: total })}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                  >
                    {tPagination("prev")}
                  </Button>
                  <span className="px-1 text-xs font-semibold tabular-nums">
                    {tPagination("page", { page, pages: totalPages })}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  >
                    {tPagination("next")}
                  </Button>
                </div>
              </div>
            ) : null}
          </TabsContent>
        ))}

        {/* ── Yangi savol / tahrirlash ── */}
        <TabsContent value="new">
          <Card className="bg-card/85">
            <CardContent className="p-5 sm:p-7">
              <AdminQuestionForm
                key={editing?.id ?? "new"}
                editing={editing}
                onSaved={handleSaved}
                onCancelEdit={() => {
                  setEditing(null);
                  setTab("questions");
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Hisobotlar ── */}
        <TabsContent value="reports" className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="sm:w-52">
              <Select
                value={reportStatus}
                onValueChange={(value) => setReportStatus(value as ReportStatusFilter)}
              >
                <SelectTrigger className="w-full" aria-label={tReports("status")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">{tReports("open")}</SelectItem>
                  <SelectItem value="resolved">{tReports("resolved")}</SelectItem>
                  <SelectItem value="dismissed">{tReports("dismissed")}</SelectItem>
                  <SelectItem value="all">{tReports("all")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReportsToken((value) => value + 1)}
              aria-label={t("refresh")}
            >
              <RefreshCw className="size-3.5" /> {t("refresh")}
            </Button>
          </div>

          {reportsError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{reportsError}</span>
            </div>
          ) : null}

          {reportsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-2xl" />
              ))}
            </div>
          ) : reports.length === 0 && !reportsError ? (
            <Card className="bg-card/80">
              <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-muted">
                  <Flag className="size-6 text-muted-foreground" />
                </span>
                <p className="text-sm text-muted-foreground">{tReports("empty")}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <Card key={report.id} className="bg-card/85">
                  <CardContent className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{tReports(`targetTypes.${report.targetType}`)}</Badge>
                      <code className="max-w-[14rem] truncate rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                        {report.targetId}
                      </code>
                      <Badge
                        variant={
                          report.status === "open"
                            ? "warning"
                            : report.status === "resolved"
                              ? "success"
                              : "destructive"
                        }
                      >
                        {tReports(report.status)}
                      </Badge>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {formatDate(report.createdAt, locale)}
                      </span>
                    </div>
                    <div className="grid gap-2 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-muted-foreground">{tReports("reason")}</p>
                        <p className="pretty font-medium">
                          {reportReasonLabels[report.reason] ?? report.reason}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">{tReports("reporter")}</p>
                        <p className="truncate">
                          {report.reporterName ?? "—"}
                          {report.reporterEmail ? (
                            <span className="text-muted-foreground"> · {report.reporterEmail}</span>
                          ) : null}
                        </p>
                      </div>
                      {report.details ? (
                        <div className="sm:col-span-2">
                          <p className="text-xs text-muted-foreground">{tReports("details")}</p>
                          <p className="pretty text-muted-foreground">{report.details}</p>
                        </div>
                      ) : null}
                    </div>
                    {report.status === "open" ? (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          disabled={reportBusyId === report.id}
                          onClick={() => void updateReport(report, "resolved")}
                        >
                          {reportBusyId === report.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Check className="size-3.5" />
                          )}
                          {tReports("resolve")}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={reportBusyId === report.id}
                          onClick={() => void updateReport(report, "dismissed")}
                        >
                          <XCircle className="size-3.5" /> {tReports("dismiss")}
                        </Button>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <Card className="bg-card/80">
      <CardContent className="flex items-center gap-3 p-3.5 sm:p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
          <p className="font-display text-2xl font-bold tabular-nums">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function QuestionCard({
  question,
  busy,
  labels,
  onApprove,
  onReject,
  onEdit,
  onDelete,
}: {
  question: AdminQuestion;
  busy: boolean;
  labels: {
    category: string;
    difficulty: string;
    status: string;
    explanation: string;
    approve: string;
    reject: string;
    edit: string;
    delete: string;
  };
  onApprove: () => void;
  onReject: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Card className="bg-card/85 transition-colors hover:border-brand-violet/35">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={STATUS_BADGE[question.status]}>{labels.status}</Badge>
          <Badge variant="secondary">{labels.category}</Badge>
          <Badge variant="outline" className="font-mono">
            {labels.difficulty}
          </Badge>
          <Badge variant="outline" className="font-mono uppercase">
            {question.locale}
          </Badge>
          {question.source ? (
            <Badge variant="outline" className="font-mono text-muted-foreground">
              {question.source}
            </Badge>
          ) : null}
          {question.animeTitle ? (
            <Badge variant="outline" className="max-w-[16rem] truncate">
              {question.animeTitle}
            </Badge>
          ) : null}
        </div>

        <p className="pretty font-display text-base leading-snug font-bold sm:text-lg">
          {question.text}
        </p>

        <ul className="grid gap-1.5 sm:grid-cols-2">
          {question.options.map((option, index) => (
            <li
              key={option.id}
              className={cn(
                "flex items-start gap-2 rounded-xl border px-3 py-2 text-sm",
                option.isCorrect
                  ? "border-emerald-500/40 bg-emerald-500/10 font-semibold text-emerald-900 dark:text-emerald-100"
                  : "border-border/70 bg-background/50 text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold",
                  option.isCorrect
                    ? "bg-emerald-500 text-white"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {option.isCorrect ? <Check className="size-3" /> : index + 1}
              </span>
              <span className="pretty min-w-0 flex-1">{option.text}</span>
            </li>
          ))}
        </ul>

        {question.explanation ? (
          <p className="pretty text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium">{labels.explanation}:</span> {question.explanation}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3">
          {question.status !== "approved" ? (
            <Button type="button" variant="default" size="sm" disabled={busy} onClick={onApprove}>
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
              {labels.approve}
            </Button>
          ) : null}
          {question.status !== "rejected" ? (
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onReject}>
              <XCircle className="size-3.5" /> {labels.reject}
            </Button>
          ) : null}
          <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={onEdit}>
            <Pencil className="size-3.5" /> {labels.edit}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={onDelete}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" /> {labels.delete}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/** Admin sahifasidagi kichik sarlavha (server komponentdan foydalanish uchun). */
export function AdminAccessDenied({ loggedIn }: { loggedIn: boolean }) {
  const t = useTranslations("admin");
  const tNav = useTranslations("nav");
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <Shield className="size-8" />
      </span>
      <h1 className="font-display text-2xl font-bold">{t("title")}</h1>
      <p className="text-sm text-muted-foreground">{t("accessDenied")}</p>
      {!loggedIn ? (
        <Link
          href="/login"
          className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          {tNav("login")}
        </Link>
      ) : null}
    </div>
  );
}
