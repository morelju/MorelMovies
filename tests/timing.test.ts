import { test } from "node:test";
import assert from "node:assert/strict";
import { secondsFor } from "../lib/timing.ts";

test("chrono selon la longueur de la réponse", () => {
  assert.equal(secondsFor({ answer: "Toto" }), 20);
  assert.equal(secondsFor({ answer: "Vrai" }), 20);
  assert.equal(secondsFor({ answer: "x".repeat(20) }), 20);
  assert.equal(secondsFor({ answer: "x".repeat(21) }), 21);
  assert.equal(secondsFor({ answer: "x".repeat(30) }), 25);
  assert.equal(secondsFor({ answer: "x".repeat(200) }), 45);
  // « un titre suffit » : on compte le plus court
  assert.equal(secondsFor({ answer: "Sacré Graal, La vie de Brian, Le sens de la vie", keywords: [["a", "b"]] }), 20);
  // réglage manuel
  assert.equal(secondsFor({ answer: "Toto", time: 33 }), 33);
});
