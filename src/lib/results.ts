import { downloadUrl, getModStrings } from "@/lib/utils";
import { useGameStore } from "@/stores/gameStore";
import {
  MAX_SCORES_PER_BEATMAP,
  useHighScoresStore,
} from "@/stores/highScoresStore";
import { useSettingsStore } from "@/stores/settingsStore";
import type { PlayResults, Results } from "@/types";
import { domToPng } from "modern-screenshot";
import { idb } from "./idb";

export function getReplayFilename(
  beatmapSetId: number,
  title: string,
  version: string,
  results: Results,
) {
  const score = results.score.toLocaleString();
  const accuracy = (results.accuracy * 100).toFixed(2).replace(".", "-");
  const filename = `${beatmapSetId} ${title} ${version} Scr${score} Acc${accuracy}`;

  return filename;
}

export function downloadResults(node: HTMLDivElement, filename: string) {
  const rootStyles = getComputedStyle(document.documentElement);
  const backgroundColor = rootStyles.getPropertyValue("--background").trim();

  domToPng(node, {
    backgroundColor: `hsl(${backgroundColor})`,
    filter(el) {
      if (!(el instanceof HTMLElement)) {
        return true;
      }

      return !el.getAttribute("data-exclude");
    },
  }).then((dataUrl) => {
    downloadUrl(dataUrl, filename);
  });
}

// Checks if the play result is a new high score.
// If it is, saves and then sets playResults.highScorePosition
export async function addHighScore(playResults: PlayResults): Promise<void> {
  const { beatmapSet, beatmapId, uploadedBeatmapSet } = useGameStore.getState();
  const { mods } = useSettingsStore.getState();

  if (
    !beatmapId ||
    !beatmapSet ||
    !!uploadedBeatmapSet ||
    mods.autoplay ||
    playResults.failed ||
    playResults.viewingReplay ||
    !playResults.replayData
  ) {
    return;
  }

  const { highScores, setHighScores } = useHighScoresStore.getState();
  const beatmapSetId = beatmapSet.id;
  const currentScores = highScores[beatmapSetId]?.[beatmapId] ?? [];

  let position = 0;
  while (
    position < currentScores.length &&
    playResults.score <= currentScores[position].results.score
  ) {
    position++;
  }

  if (position >= MAX_SCORES_PER_BEATMAP) {
    return;
  }

  const replayId = `${beatmapId} ${crypto.randomUUID()}`;

  await idb.saveReplay(playResults.replayData, replayId);

  const results: Results = {
    "0": playResults["0"],
    "50": playResults["50"],
    "100": playResults["100"],
    "200": playResults["200"],
    "300": playResults["300"],
    "320": playResults["320"],
    score: playResults["score"],
    accuracy: playResults["accuracy"],
    maxCombo: playResults["maxCombo"],
  };

  setHighScores((draft) => {
    draft[beatmapSetId] ??= {};
    draft[beatmapSetId][beatmapId] ??= [];

    draft[beatmapSetId][beatmapId].splice(position, 0, {
      timestamp: playResults.replayData!.timestamp!,
      mods: getModStrings(mods),
      results,
      replayId,
    });

    if (draft[beatmapSetId][beatmapId].length > MAX_SCORES_PER_BEATMAP) {
      const replayIdToDelete = draft[beatmapSetId][beatmapId].pop()!.replayId;
      idb.deleteReplay(replayIdToDelete);
    }
  });

  playResults.highScorePosition = position + 1;
}
