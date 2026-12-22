export type LeaderboardScope = "daily" | "weekly" | "all";

export type LeaderboardItem = {
  rank: number;
  userId: string;
  name: string;
  image: string | null;
  score: number;
  level: number;
  xp: number;
  isMe: boolean;
};

export type LeaderboardMe = {
  rank: number;
  score: number;
  level: number;
  xp: number;
};

export type LeaderboardResponse = {
  scope: LeaderboardScope;
  period: {
    date: string;
    startDate: string;
    endDate: string;
    start: string;
    end: string;
  };
  items: LeaderboardItem[];
  me: LeaderboardMe | null;
  total: number;
  limit: number;
  updatedAt: string;
  backend: "redis" | "memory" | "db";
};
