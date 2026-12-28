import type { Beatmap, BeatmapSet } from "@/lib/osuApi";
import type { Genre } from "@/lib/searchParams/genreParam";
import type { UpdateStatsAdditionalData } from "@/lib/stats";
import { getEmptyStats, updateStats } from "@/lib/stats";
import { createIdbStorage, createSelectors } from "@/lib/zustand";
import type { PlayResults } from "@/types";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import type { Settings } from "./settingsStore";

export interface KeyModeStats {
  playCount: number;
  playTime: number;
  totalScore: number;
  totalAccuracy: number;
  totalUnstableRate: number;
  maxCombo: number;
  tapCount: number;
  holdCount: number;
  judgementCounts: {
    320: number;
    300: number;
    200: number;
    100: number;
    50: number;
    0: number;
  };
  letterCounts: {
    ss: number;
    ssSilver: number;
    s: number;
    sSilver: number;
    a: number;
    b: number;
    c: number;
    d: number;
  };
  modCounts: ModCounts;
  genreCounts: GenreCounts;
}

export type ModCounts = {
  [key in keyof Settings["mods"]]: number;
} & {
  noMod: number;
};

export type GenreCounts = Record<Genre, number>;

// Adds computed stats, such as averages
export interface ParsedKeyModeStats extends KeyModeStats {
  averageScore: number;
  averageAccuracy: number;
  averageUnstableRate: number;
}

export interface Stats {
  keyModes: KeyModeStats[];
}

export type StatsStoreState = {
  stats: Stats;
  updateStats: (
    beatmapSet: BeatmapSet,
    beatmap: Beatmap,
    playResults: PlayResults,
    additionalData: UpdateStatsAdditionalData,
  ) => void;
  resetStats: () => void;
};

const useStatsStoreBase = create<StatsStoreState>()(
  persist(
    immer((set, get) => ({
      stats: getEmptyStats(),

      updateStats: (
        beatmapSet: BeatmapSet,
        beatmap: Beatmap,
        playResults: PlayResults,
        additionalData: UpdateStatsAdditionalData,
      ) => {
        set((s) => {
          updateStats(
            s.stats,
            beatmapSet,
            beatmap,
            playResults,
            additionalData,
          );
        });
      },

      resetStats: () => {
        set((s) => {
          s.stats = getEmptyStats();
        });
      },
    })),
    {
      name: "stats",
      storage: createIdbStorage(),
      version: 1,
    },
  ),
);

export const useStatsStore = createSelectors(useStatsStoreBase);
