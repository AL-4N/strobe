/**
 * Runs physics in equal steps whatever the frame rate, so a run gives the same
 * result on a slow Chromebook and a 144 Hz monitor.
 */
export class FixedClock {
  private spare = 0;
  readonly step: number;

  constructor(step = 1 / 480) {
    this.step = step;
  }

  /** `tick` returns false to stop early, for example when a run ends mid-frame. */
  advance(dt: number, tick: (step: number) => boolean | void) {
    // A tab that was in the background can report a huge dt. Don't replay it.
    this.spare += Math.min(dt, 0.1);
    while (this.spare >= this.step) {
      this.spare -= this.step;
      if (tick(this.step) === false) {
        this.spare = 0;
        return;
      }
    }
  }

  reset() {
    this.spare = 0;
  }
}
