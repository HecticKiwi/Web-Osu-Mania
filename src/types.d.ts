import type { TimelineDataPoint } from "./components/game/timelineGraph";
import type { HitError } from "./components/game/timingDistributionChart";
import type { JUDGEMENTS } from "./osuMania/constants";
import type { Hold } from "./osuMania/sprites/hold/hold";
import type { Tap } from "./osuMania/sprites/tap/tap";
import type { ReplayData } from "./osuMania/systems/replayRecorder";

export type GameState = "WAIT" | "PLAY" | "PAUSE" | "UNPAUSE" | "FAIL";

export type JudgementCounts = {
  320: number;
  300: number;
  200: number;
  100: number;
  50: number;
  0: number;
};

export type Results = JudgementCounts & {
  score: number;
  accuracy: number;
  maxCombo: number;
};

export type PlayResults = Results & {
  failed?: boolean;
  viewingReplay?: boolean;
  replayData?: ReplayData;
  hitErrors: HitError[];
  timelineData: TimelineDataPoint[];
  highScorePosition: number | null;
};

export type Column = (Tap | Hold)[];

export type Judgement = (typeof JUDGEMENTS)[number];

export type Grade = "Failed" | "D" | "C" | "B" | "A" | "S" | "SS";

declare global {
  interface Window {
    __PIXI_APP__: Application;
  }
}
