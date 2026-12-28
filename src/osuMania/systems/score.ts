import type { HitError } from "@/components/game/timingDistributionChart";
import { clamp } from "@/lib/math";
import { getScoreMultiplier } from "@/lib/utils";
import type { Judgement } from "@/types";
import type { Game } from "../game";
import { MIN_HEALTH } from "./health";

const MAX_SCORE = 1_000_000;

const hitBonusValue: { [key in Judgement]: number } = {
  320: 32,
  300: 32,
  200: 16,
  100: 8,
  50: 4,
  0: 0,
};

const hitBonusChange: { [key in Judgement]: number } = {
  320: 2,
  300: 1,
  200: -8,
  100: -24,
  50: -44,
  0: -100,
};

export class ScoreSystem {
  private game: Game;

  private bonus = 100;
  private readonly totalHitObjects: number;

  public hitErrors: HitError[] = [];

  // Judgement counts
  public 320 = 0;
  public 300 = 0;
  public 200 = 0;
  public 100 = 0;
  public 50 = 0;
  public 0 = 0;

  public score = 0;
  public combo = 0;
  public maxCombo = 0;
  public accuracy = 1;
  public multiplier: number;

  public tapCount = 0;
  public holdCount = 0;

  constructor(game: Game, totalHitObjects: number) {
    this.game = game;
    this.totalHitObjects = totalHitObjects;
    this.multiplier = getScoreMultiplier(game.mods);
  }

  public hit(
    judgement: Judgement,
    earlyOrLate?: "early" | "late",
    isForHold?: boolean,
    isCountable?: boolean,
  ) {
    // Ignore if health is at 0
    if (
      this.game.systems.health?.health === MIN_HEALTH &&
      !this.game.mods.noFail
    ) {
      return;
    }

    this.score += this.getScoreToAdd(judgement);

    const oldHealth = this.game.systems.health?.health ?? 0;
    this.game.systems.health?.hit(judgement, isForHold);
    if (
      this.game.systems.health &&
      this.game.healthBar &&
      this.game.systems.health.health !== oldHealth
    ) {
      const lostHealth = this.game.systems.health.health < oldHealth;
      this.game.healthBar.setHealth(
        this.game.systems.health.health,
        lostHealth,
      );
    }

    this[judgement]++;

    if (this.game.judgementCounter) {
      this.game.judgementCounter.countTexts[judgement].text = this[judgement];
    }

    if (
      this.game.judgement &&
      (judgement !== 320 || this.game.settings.show300g)
    ) {
      this.game.judgement.judgementToShow = judgement;
      this.game.judgement.earlyOrLateToShow = earlyOrLate ?? null;
    }

    if (judgement === 0) {
      this.combo = 0;

      if (this.game.comboText) {
        this.game.comboText.text = this.combo;
        this.game.comboText.visible = false;
      }
    } else {
      this.combo++;
      if (this.combo > this.maxCombo) {
        this.maxCombo = this.combo;
      }

      if (this.game.comboText && this.game.showHud) {
        this.game.comboText.visible = true;
        this.game.comboText.text = this.combo;
      }

      if (this.game.scoreText) {
        this.game.scoreText.text = Math.round(this.score);
      }
    }

    // Calculate new accuracy
    // https://osu.ppy.sh/wiki/en/Gameplay/Accuracy#osu!mania
    const accuracyWeight =
      305 * this[320] +
      300 * this[300] +
      200 * this[200] +
      100 * this[100] +
      50 * this[50];

    const highestPossibleAccuracyWeight =
      305 *
      (this[320] + this[300] + this[200] + this[100] + this[50] + this[0]);

    this.accuracy = accuracyWeight / highestPossibleAccuracyWeight;

    if (
      this.game.systems.health &&
      this.game.mods.accuracyChallenge?.mode === "standard" &&
      this.accuracy < this.game.mods.accuracyChallenge.minAccuracy
    ) {
      this.game.systems.health.health = MIN_HEALTH; // Instant fail
    }

    if (this.game.accuracyText) {
      this.game.accuracyText.text = `${(this.accuracy * 100).toFixed(2)}%`;
    }

    if (isCountable) {
      if (isForHold) {
        this.holdCount++;
      } else {
        this.tapCount++;
      }
    }
  }

  // https://osu.ppy.sh/wiki/en/Gameplay/Score/ScoreV1/osu%21mania
  private getScoreToAdd(judgement: Judgement) {
    const baseScore =
      ((MAX_SCORE / 2 / this.totalHitObjects) * judgement) / 320;

    this.bonus = clamp(this.bonus + hitBonusChange[judgement], 0, 100);

    const bonusScore =
      ((MAX_SCORE / 2 / this.totalHitObjects) *
        hitBonusValue[judgement] *
        Math.sqrt(this.bonus)) /
      320;

    return (baseScore + bonusScore) * this.multiplier;
  }
}
