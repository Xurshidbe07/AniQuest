/** Admin panel API javoblari uchun umumiy tiplar (klient va server). */

export type AdminQuestionOption = {
  id: string;
  text: string;
  isCorrect: boolean;
};

export type AdminQuestion = {
  id: string;
  text: string;
  explanation: string;
  category: string;
  difficulty: number;
  locale: "uz" | "ru" | "en";
  status: "draft" | "approved" | "rejected";
  animeId: string | null;
  animeTitle: string | null;
  source: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  options: AdminQuestionOption[];
};

export type AdminQuestionStats = {
  draft: number;
  approved: number;
  rejected: number;
  openReports: number;
};

export type AdminQuestionListResponse = {
  items: AdminQuestion[];
  total: number;
  page: number;
  limit: number;
  stats: AdminQuestionStats;
};

export type AdminReport = {
  id: string;
  targetType: "character" | "question" | "opening" | "round";
  targetId: string;
  reason: string;
  details: string | null;
  status: "open" | "resolved" | "dismissed";
  reporterName: string | null;
  reporterEmail: string | null;
  createdAt: string;
};

export type AdminReportListResponse = {
  items: AdminReport[];
  counts: { open: number; resolved: number; dismissed: number };
};

/** Klient formasidagi qiymatlar (yuborishdan oldin). */
export type QuestionFormValues = {
  text: string;
  explanation: string;
  category: "general" | "characters" | "studios" | "music" | "plot" | "classics";
  difficulty: 1 | 2 | 3 | 4 | 5;
  locale: "uz" | "ru" | "en";
  status: "draft" | "approved" | "rejected";
  animeId: string | null;
  animeTitle: string | null;
  options: Array<{ text: string; isCorrect: boolean }>;
};
