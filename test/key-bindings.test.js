import assert from "node:assert/strict";
import { test } from "node:test";
import { defaults, isBindable, keyName, readBindings } from "../key-bindings.js";

test("saved controls restore independent player and pause keys", () => {
  const custom = [...defaults];
  custom[1] = "KeyF";
  custom[5] = "Numpad4";
  custom[10] = "Comma";
  assert.deepEqual(readBindings(JSON.stringify(custom)), custom);
  assert.deepEqual(custom.filter((key, index) => key !== defaults[index]).map(keyName), ["F", "Num 4", ","]);
});

test("invalid, reserved, or duplicate saved keys fall back to defaults", () => {
  for (const code of ["Escape", "Tab", "Enter", "AltLeft", "F1", "KeyP"]) {
    const saved = [...defaults];
    saved[0] = code;
    assert.deepEqual(readBindings(JSON.stringify(saved)), defaults);
  }
  assert.equal(isBindable("Space"), true);
  assert.equal(isBindable("toString"), false);
  assert.deepEqual(readBindings("{"), defaults);
  assert.deepEqual(readBindings("[]"), defaults);
});

test("Player 2 defaults to Right Shift and a saved Period binding still works", () => {
  assert.equal(readBindings(null)[9], "ShiftRight");
  assert.equal(keyName("ShiftRight"), "Right Shift");
  assert.ok(isBindable("ShiftRight"));
  const prior = [...defaults];
  prior[9] = "Period";
  assert.deepEqual(readBindings(JSON.stringify(prior)), prior);
});
