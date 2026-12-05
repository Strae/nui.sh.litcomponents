// Unit tests of the spring motion (toasts, new items of the lists): `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SPRINGS, solveSpring, springEasing } from "../../src/core/spring.ts";

test("a spring starts at 0, rests at 1 and overshoots when it is lively", () => {
  const samples = solveSpring(SPRINGS.enter);
  assert.equal(samples[0], 0);
  assert.equal(samples.at(-1), 1);
  assert.ok(Math.max(...samples) > 1, "the enter spring overshoots a little");
  assert.ok(Math.max(...samples) < 1.1, "but not much");
});

test("a stiffer, more damped spring rests sooner", () => {
  assert.ok(
    springEasing(SPRINGS.stack).duration <
      springEasing({ stiffness: 170, damping: 18 }).duration,
  );
});

test("the easing is a CSS linear() with at most the requested stops, from 0 to 1", () => {
  const { easing, duration } = springEasing(SPRINGS.morph, 30);
  assert.match(easing, /^linear\(0, .*, 1\)$/);
  assert.ok(easing.split(",").length <= 30);
  assert.ok(duration > 200 && duration < 2000, `duration ${duration}`);
});

test("a heavily damped spring never overshoots", () => {
  const samples = solveSpring({ stiffness: 200, damping: 60 });
  assert.ok(Math.max(...samples) <= 1);
});
