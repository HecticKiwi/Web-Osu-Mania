import { BitmapText, Container, Graphics } from "pixi.js";
import type { Game } from "../game";

const WINDOW_SIZE_MS = 1000;

export class Fps {
  public game: Game;

  public view: Container;
  public text: BitmapText;

  private frameTimes: number[] = [];
  private frameTimeSum = 0;
  private lastDisplayedFps = -1;

  constructor(game: Game) {
    this.game = game;

    const width = 120;
    const height = 30;

    const background = new Graphics().rect(0, 0, width, height).fill(0x000000);
    background.alpha = 0.5;

    this.text = new BitmapText({
      text: "FPS: --",
      style: {
        fill: 0xdddddd,
        fontFamily: "RobotoMono",
        fontSize: 20,
        fontWeight: "400",
      },
    });
    this.text.anchor.set(0, 0.5);
    this.text.x = 10;
    this.text.y = height / 2;

    this.view = new Container();
    this.view.addChild(background);
    this.view.addChild(this.text);
    this.view.interactiveChildren = false;
  }

  public update(elapsedMs: number) {
    if (elapsedMs <= 0) return;

    this.frameTimes.push(elapsedMs);
    this.frameTimeSum += elapsedMs;

    while (this.frameTimeSum > WINDOW_SIZE_MS && this.frameTimes.length > 1) {
      const removedFrame = this.frameTimes.shift()!;
      this.frameTimeSum -= removedFrame;
    }

    if (this.frameTimeSum <= 0) return;

    const averageFps = Math.round(
      (this.frameTimes.length * 1000) / this.frameTimeSum,
    );

    if (averageFps !== this.lastDisplayedFps) {
      this.lastDisplayedFps = averageFps;
      this.text.text = `FPS: ${averageFps}`;
    }
  }
}
