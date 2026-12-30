import type { Settings } from "@/stores/settingsStore";
import type { KeyModeStats, ModCounts, Stats } from "@/stores/statsStore";
import { useStatsStore } from "@/stores/statsStore";
import type { PlayResults } from "@/types";
import type { Draft } from "immer";
import { stdev } from "./math";
import type { Beatmap, BeatmapSet } from "./osuApi";
import { decodeMods } from "./replay";
import type { Genre } from "./searchParams/genreParam";
import { DEFAULT_GENRE, GENRE_ID_MAP } from "./searchParams/genreParam";
import { getLetterGrade } from "./utils";

function getDefaultKeyModeStats(): KeyModeStats {
  return {
    playCount: 0,
    playTime: 0,
    totalScore: 0,
    totalAccuracy: 0,
    totalUnstableRate: 0,
    maxCombo: 0,
    tapCount: 0,
    holdCount: 0,
    judgementCounts: {
      320: 0,
      300: 0,
      200: 0,
      100: 0,
      50: 0,
      0: 0,
    },
    letterCounts: {
      ss: 0,
      ssSilver: 0,
      s: 0,
      sSilver: 0,
      a: 0,
      b: 0,
      c: 0,
      d: 0,
    },
    modCounts: {
      noMod: 0,
      easy: 0,
      noFail: 0,
      halfTime: 0,
      doubleTime: 0,
      customRate: 0,
      hardRock: 0,
      suddenDeath: 0,
      perfect: 0,
      perfectSs: 0,
      accuracyChallenge: 0,
      autoplay: 0,
      random: 0,
      mirror: 0,
      constantSpeed: 0,
      holdOff: 0,
      odOverride: 0,
      hpOverride: 0,
      fadeIn: 0,
      fadeOut: 0,
      percy: 0,
    },
    genreCounts: {
      Any: 0,
      Unspecified: 0,
      "Video Game": 0,
      Anime: 0,
      Rock: 0,
      Pop: 0,
      Other: 0,
      Novelty: 0,
      "Hip Hop": 0,
      Electronic: 0,
      Metal: 0,
      Classical: 0,
      Folk: 0,
      Jazz: 0,
    },
  };
}

export function getEmptyStats(): Stats {
  return {
    keyModes: Array.from({ length: 18 }, () => getDefaultKeyModeStats()),
  };
}

export type UpdateStatsAdditionalData = {
  tapCount: number;
  holdCount: number;
  playTime: number;
};

export function updateStats(
  stats: Draft<Stats>,
  beatmapSet: BeatmapSet,
  beatmap: Beatmap,
  playResults: PlayResults,
  additionalData: UpdateStatsAdditionalData,
): void {
  if (!playResults.replayData) {
    return;
  }

  const keyModeStats = stats.keyModes[beatmap.cs - 1];

  const errors = playResults.hitErrors.map((timingError) => timingError.error);
  const unstableRate = stdev(errors) * 10 || 0; // https://osu.ppy.sh/wiki/en/Gameplay/Unstable_rate

  keyModeStats.playCount++;
  keyModeStats.playTime += additionalData.playTime;
  keyModeStats.totalScore += playResults.score;
  keyModeStats.totalAccuracy += playResults.accuracy;
  keyModeStats.totalUnstableRate += unstableRate;
  keyModeStats.maxCombo = Math.max(keyModeStats.maxCombo, playResults.maxCombo);
  keyModeStats.tapCount += additionalData.tapCount;
  keyModeStats.holdCount += additionalData.holdCount;

  const judgementCounts = keyModeStats.judgementCounts;
  judgementCounts[320] += playResults[320];
  judgementCounts[300] += playResults[300];
  judgementCounts[200] += playResults[200];
  judgementCounts[100] += playResults[100];
  judgementCounts[50] += playResults[50];
  judgementCounts[0] += playResults[0];

  const letterGrade = getLetterGrade(playResults);
  if (letterGrade === "SS") {
    keyModeStats.letterCounts.ss++;
  } else if (letterGrade === "S") {
    keyModeStats.letterCounts.s++;
  } else if (letterGrade === "A") {
    keyModeStats.letterCounts.a++;
  } else if (letterGrade === "B") {
    keyModeStats.letterCounts.b++;
  } else if (letterGrade === "C") {
    keyModeStats.letterCounts.c++;
  } else {
    keyModeStats.letterCounts.d++;
  }

  const mods = decodeMods(playResults.replayData.mods);
  let hasMods = false;

  (Object.keys(mods) as (keyof Settings["mods"])[]).forEach((modName) => {
    const value = mods[modName as keyof typeof mods];
    let modCountKey: keyof ModCounts | null = null;

    if (modName === "playbackRate") {
      if (value === 0.75) {
        modCountKey = "halfTime";
      } else if (value === 1.5) {
        modCountKey = "doubleTime";
      } else if (value !== 1) {
        modCountKey = "customRate";
      }
    } else if (
      modName === "cover" &&
      value &&
      typeof value === "object" &&
      "type" in value
    ) {
      modCountKey = value.type;
    } else if (value) {
      keyModeStats.modCounts[modName as keyof ModCounts]++;
    }

    if (modCountKey === null) {
      return;
    }

    keyModeStats.modCounts[modCountKey]++;
    hasMods = true;
  });

  if (!hasMods) {
    keyModeStats.modCounts.noMod++;
  }

  const genre = (Object.entries(GENRE_ID_MAP).find(
    ([_, value]) => value === beatmapSet.genre_id,
  )?.[0] || DEFAULT_GENRE) as Genre;
  keyModeStats.genreCounts[genre]++;
}

export function getCombinedKeyModeStats(): KeyModeStats {
  const stats = useStatsStore.getState().stats;

  const result = structuredClone(stats.keyModes[0]);

  for (let i = 1; i < stats.keyModes.length; i++) {
    const keyMode = stats.keyModes[i];

    addNumberProps(result, keyMode, ["maxCombo"]);
    result.maxCombo = Math.max(result.maxCombo, keyMode.maxCombo);
    addNumberProps(result.judgementCounts, keyMode.judgementCounts);
    addNumberProps(result.letterCounts, keyMode.letterCounts);
    addNumberProps(result.modCounts, keyMode.modCounts);
    addNumberProps(result.genreCounts, keyMode.genreCounts);
  }

  return result;
}

function addNumberProps(objA: any, objB: any, keysToIgnore?: string[]) {
  for (const key of Object.keys(objA)) {
    if (
      typeof objA[key] !== "number" ||
      typeof objB[key] !== "number" ||
      keysToIgnore?.includes(key)
    ) {
      continue;
    }

    objA[key] += objB[key];
  }
}
