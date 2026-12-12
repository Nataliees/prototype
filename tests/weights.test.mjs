import { test } from "node:test";
import assert from "node:assert/strict";
import { weigh, defaults } from "../src/data/field.ts";

test("Keeps the other criteria proportional, including after zeroing them", () => {
  assert.deepEqual(weigh(defaults, 1, 40), [48, 40, 12]);
  assert.deepEqual(weigh([100, 0, 0], 0, 50), [50, 25, 25]);
  assert.deepEqual(defaults, [60, 25, 15]);
});
test("All slider positions preserve 100 hundredths and exact selected value", () => {
  for (let i = 0; i < 3; i++) {
    for (let n = 0; n <= 100; n++) {
      const base = weigh(defaults, (i + 1) % 3, n);
      for (let k = 0; k <= 100; k++) {
        const result = weigh(base, i, k);
        assert.equal(result[i], k);
        assert.equal(
          result.reduce((a, b) => a + b),
          100,
        );
        assert.ok(result.every((x) => Number.isInteger(x) && x >= 0));
      }
    }
  }
});
