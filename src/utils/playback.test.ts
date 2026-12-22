import assert from "node:assert/strict";
import { test } from "node:test";
import { addSeekStep, IDLE_SEEK, seekLabel, seekTarget } from "./playback.ts";

test("los saltos no se salen del video", () => {
  assert.equal(seekTarget(20, 5, 100), 25);
  assert.equal(seekTarget(3, -5, 100), 0);
  assert.equal(seekTarget(98, 5, 100), 100);
  assert.equal(seekTarget(98, 5, NaN), 103);
});

test("mantener la tecla no termina la clase, pero otra pulsación sí", () => {
  assert.equal(seekTarget(93, 5, 100, true), 95);
  assert.equal(seekTarget(97, 5, 100, true), 97);
  assert.equal(seekTarget(97, 5, 100), 100);
  assert.equal(seekTarget(97, -5, 100, true), 92);
});

test("los saltos seguidos en el mismo sentido se suman", () => {
  const twice = addSeekStep(addSeekStep(IDLE_SEEK, 5), 5);
  assert.deepEqual(twice, { total: 10, visible: true });
  assert.equal(addSeekStep(twice, -5).total, -5);
  assert.equal(addSeekStep({ ...twice, visible: false }, 5).total, 5);
});

test("el total deja de crecer al llegar a un extremo", () => {
  const atStart = addSeekStep({ total: -10, visible: true }, -3);
  assert.equal(atStart.total, -13);
  assert.equal(addSeekStep(atStart, -0.1).total, -13);
  assert.equal(addSeekStep(IDLE_SEEK, 0).total, 0);
});

test("el salto se muestra con su signo", () => {
  assert.equal(seekLabel(5), "+5");
  assert.equal(seekLabel(-15), "−15");
  assert.equal(seekLabel(-2.7), "−3");
  assert.equal(seekLabel(0), "0");
});
