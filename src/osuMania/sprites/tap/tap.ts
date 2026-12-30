import type { SampleSet, TapData } from "@/lib/beatmapParser";
import type { Container, Texture } from "pixi.js";
import type { Game } from "../../game";
import { Hold } from "../hold/hold";

export abstract class Tap {
  static renderTexture: Texture | null;

  public game: Game;

  public view: Container;

  public data: TapData;
  public sampleSet: SampleSet;
  public additionSet: SampleSet;
  public sampleIndex: number;
  public volume: number;

  constructor(game: Game, tapData: TapData) {
    this.game = game;

    this.data = tapData;

    this.setSoundData();
  }

  private setSoundData() {
    const timingPoint = this.game.timingPoints.find(
      (tp) => this.data.time >= tp.time,
    );

    if (!timingPoint) {
      return new Error("No timing point for hit object");
    }

    this.sampleSet =
      this.data.hitSample.normalSet !== "default"
        ? this.data.hitSample.normalSet
        : timingPoint.sampleSet;
    this.additionSet =
      this.data.hitSample.additionSet !== "default"
        ? this.data.hitSample.additionSet
        : this.sampleSet;
    this.sampleIndex = this.data.hitSample.index
      ? this.data.hitSample.index
      : timingPoint.sampleIndex;
    this.volume = this.data.hitSample.volume || timingPoint.volume;
  }

  public playHitsounds() {
    const hitSoundFile = this.data.hitSample.filename;

    if (
      !this.game.settings.ignoreBeatmapHitsounds &&
      hitSoundFile &&
      this.game.systems.audio.sounds[hitSoundFile]
    ) {
      this.game.systems.audio.play(hitSoundFile, this.game.settings.sfxVolume);
    } else {
      if (this.data.hitSound.normal) {
        this.game.systems.audio.playHitSound(
          this.sampleSet,
          this.sampleIndex,
          "normal",
          this.volume,
        );
      }

      if (this.data.hitSound.whistle) {
        this.game.systems.audio.playHitSound(
          this.additionSet,
          this.sampleIndex,
          "whistle",
          this.volume,
        );
      }

      if (this.data.hitSound.clap) {
        this.game.systems.audio.playHitSound(
          this.additionSet,
          this.sampleIndex,
          "clap",
          this.volume,
        );
      }

      if (this.data.hitSound.finish) {
        this.game.systems.audio.playHitSound(
          this.additionSet,
          this.sampleIndex,
          "finish",
          this.volume,
        );
      }
    }
  }

  public update(timeElapsedOverride?: number) {
    const timeElapsed = timeElapsedOverride ?? this.game.timeElapsed;
    const delta = this.data.time - timeElapsed;

    this.view.visible = true;
    this.view.y =
      this.game.hitPosition +
      this.game.settings.noteOffset -
      this.game.systems.hitObject.getHitObjectOffset(
        timeElapsed,
        this.data.time,
      );

    // If this has passed the late miss point
    if (delta < -this.game.hitWindows[0]) {
      this.game.systems.score.hit(0, "late", this.data.isHoldHead);
      this.game.timelineData.push({
        time: this.data.time + this.game.hitWindows[0],
        error: -this.game.hitWindows[0],
        judgement: 0,
        health: this.game.systems.health.health,
      });

      // Since hold ends have a 1.5x hit window, there can possibly be
      // an active hold note at the same time as a tap note miss. If so, just hide it.
      const currentHitObject = this.game.systems.hitObject.getNextHitObject(
        this.data.column,
      );
      if (currentHitObject !== this) {
        currentHitObject.view.visible = false;
      }

      this.game.currentColumnIndices[this.data.column]++;
      this.game.countdown.startBreakIfNeeded(timeElapsed);
      this.view.visible = false;

      const nextHitObject = this.game.systems.hitObject.getNextHitObject(
        this.data.column,
      );
      if (nextHitObject && nextHitObject instanceof Hold) {
        nextHitObject.break();
      }
    }
  }

  public hit(timeElapsedOverride?: number) {
    const timeElapsed = timeElapsedOverride ?? this.game.timeElapsed;
    const delta = this.data.time - timeElapsed;

    const absDelta = Math.abs(delta);

    // Return if you pressed way too early...
    if (absDelta > this.game.hitWindows[0]) {
      return;
    }

    const judgement =
      absDelta <= this.game.hitWindows[320]
        ? 320
        : absDelta <= this.game.hitWindows[300]
          ? 300
          : absDelta <= this.game.hitWindows[200]
            ? 200
            : absDelta <= this.game.hitWindows[100]
              ? 100
              : absDelta <= this.game.hitWindows[50]
                ? 50
                : 0;

    const earlyOrLate = delta > 0 ? "early" : "late";

    this.game.systems.score.hitErrors.push({ error: delta, judgement });
    this.game.systems.score.hit(
      judgement,
      earlyOrLate,
      this.data.isHoldHead,
      !this.data.isHoldHead,
    );
    this.game.timelineData.push({
      time: timeElapsed,
      error: delta,
      judgement,
      health: this.game.systems.health.health,
    });

    this.game.currentColumnIndices[this.data.column]++;
    this.game.countdown.startBreakIfNeeded(timeElapsed);
    this.view.visible = false;

    this.game.errorBar?.addTimingMark(delta);
  }

  public release() {}
}
