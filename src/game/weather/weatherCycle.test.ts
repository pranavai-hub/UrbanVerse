import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DAY_NIGHT_HOURS_PER_SEC,
  VICE_BAY_DYNAMIC_CYCLE,
  WeatherManager,
  advanceTimeOfDay,
} from './WeatherManager';

test('advanceTimeOfDay advances smoothly and wraps cleanly at 24h', () => {
  const t1 = advanceTimeOfDay(15.5, 10, DEFAULT_DAY_NIGHT_HOURS_PER_SEC);
  assert.ok(t1 > 16.8 && t1 < 17.0, `expected ~16.9, got ${t1}`);

  const wrapped = advanceTimeOfDay(23.5, 10, 0.1);
  assert.ok(Math.abs(wrapped - 0.5) < 1e-6, `expected 0.5, got ${wrapped}`);

  assert.ok(Math.abs(advanceTimeOfDay(Number.NaN, 1, 0.1) - 12.1) < 1e-6);
  assert.equal(advanceTimeOfDay(10, -5, 0.1), 10);
});

test('Vice Bay dynamic weather cycle automatically visits fog, rain, heavy_rain, and storm', () => {
  assert.ok(VICE_BAY_DYNAMIC_CYCLE.includes('clear'));
  assert.ok(VICE_BAY_DYNAMIC_CYCLE.includes('fog'));
  assert.ok(VICE_BAY_DYNAMIC_CYCLE.includes('rain'));
  assert.ok(VICE_BAY_DYNAMIC_CYCLE.includes('heavy_rain'));
  assert.ok(VICE_BAY_DYNAMIC_CYCLE.includes('storm'));
  assert.ok(!VICE_BAY_DYNAMIC_CYCLE.includes('snow'));

  const wm = new WeatherManager();
  assert.equal(wm.useCoreThreeStateCycle, false);

  const visited = new Set<string>();
  let cur = 'clear' as const;
  for (let i = 0; i < VICE_BAY_DYNAMIC_CYCLE.length; i++) {
    visited.add(cur);
    cur = wm.getNextWeather(cur) as typeof cur;
  }
  assert.ok(visited.has('fog'));
  assert.ok(visited.has('rain'));
  assert.ok(visited.has('heavy_rain'));
  assert.ok(visited.has('storm'));
});

test('WeatherManager stepAtmosphere smoothly blends fog and rain intensity parameters', () => {
  const wm = new WeatherManager();
  const clearFog = wm.getParams('clear').fogDensity;
  const fogTarget = wm.getParams('fog').fogDensity;
  assert.ok(fogTarget > clearFog * 10);

  const frame1 = wm.stepAtmosphere(0.1, 'fog', 1);
  assert.ok(frame1.fogDensity > clearFog && frame1.fogDensity < fogTarget);

  const stormFrame = wm.stepAtmosphere(0.2, 'storm', 0);
  assert.ok(stormFrame.lightningFlash > 0);
  assert.ok(stormFrame.roadRoughness < wm.getParams('clear').roadRoughness);
});
