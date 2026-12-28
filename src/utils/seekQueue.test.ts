import assert from "node:assert/strict";
import { test } from "node:test";
import { SeekQueue } from "./seekQueue.ts";

/** A video whose seeks last until `finish()`. */
class FakeMedia extends EventTarget {
  seeking = false;
  readonly seeks: number[] = [];
  private time = 0;

  get currentTime() {
    return this.time;
  }
  set currentTime(seconds: number) {
    this.time = seconds;
    this.seeking = true;
    this.seeks.push(seconds);
    this.dispatchEvent(new Event("seeking"));
  }
  finish() {
    this.seeking = false;
    this.dispatchEvent(new Event("seeked"));
  }
}

function setup() {
  const media = new FakeMedia();
  const targets: (number | null)[] = [];
  const queue = new SeekQueue(media as unknown as HTMLMediaElement, (target) => targets.push(target));
  return { media, targets, queue };
}

test("mientras el video busca solo se guarda el último destino", () => {
  const { media, targets, queue } = setup();
  [5, 10, 15, 20].forEach((seconds) => queue.goTo(seconds));
  assert.deepEqual(media.seeks, [5]);
  assert.equal(queue.position, 20);

  media.finish();
  assert.deepEqual(media.seeks, [5, 20]);
  media.finish();
  assert.deepEqual(media.seeks, [5, 20]);
  assert.deepEqual(targets, [5, 10, 15, 20, null]);
});

test("con la tecla mantenida el destino no se suelta aunque el video lo alcance", () => {
  const { media, targets, queue } = setup();
  queue.hold();
  queue.goTo(5);
  media.finish();
  assert.deepEqual(targets, [5]);
  queue.goTo(6);
  queue.goTo(7);
  media.finish();
  assert.deepEqual(media.seeks, [5, 6]);

  queue.release();
  assert.deepEqual(media.seeks, [5, 6, 7]);
  media.finish();
  assert.deepEqual(targets, [5, 6, 7, null]);
});

test("un clic en la barra descarta el salto pendiente", () => {
  const { media, targets, queue } = setup();
  queue.goTo(5);
  queue.goTo(10);
  media.currentTime = 300;
  assert.equal(targets.at(-1), null);
  media.finish();
  assert.equal(media.currentTime, 300);
  assert.equal(queue.position, 300);
});

test("un salto justo después de un clic en la barra parte de ese clic", () => {
  const { media, queue } = setup();
  media.currentTime = 300;
  queue.goTo(queue.position + 5);
  assert.equal(media.currentTime, 305);
});
