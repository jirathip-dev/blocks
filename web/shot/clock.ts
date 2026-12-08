/// The time a shot is drawn at when its fixture names none: one fixed moment, never the wall clock.
export const NOW = "2026-01-01T09:00:00Z";

/// Sets the page's clock before it loads: `Date` fixed at `now`, and with an `elapsed` or a `clock` step timers and frames frozen too; gives what runs after the first paint.
export async function fix(page, clock, steps) {
  const at = Date.parse(clock.now), elapsed = clock.elapsed ?? 0;
  if (!elapsed && !steps.some((s) => s.clock)) return page.clock.setFixedTime(at).then(() => async () => {});
  await page.clock.install({ time: at - 60_000 });
  await page.clock.pauseAt(at);
  return () => page.clock.runFor(elapsed);
}

/// Finishes the CSS transitions and animations under way and holds each looping one at its start.
export const still = (page) =>
  page.evaluate(() => document.getAnimations().forEach((a) => (a.effect?.getComputedTiming().iterations === Infinity ? ((a.currentTime = 0), a.pause()) : a.finish())));
