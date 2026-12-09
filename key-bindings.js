export const actions = ["Move left", "Move right", "Jump", "Dive", "Power shot"];
export const defaults = Object.freeze([
  "KeyA", "KeyD", "KeyW", "KeyS", "Space",
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "ShiftRight", "KeyP",
]);

const specialKeys = {
  ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Space: "Space", ShiftRight: "Right Shift",
  Backquote: "`", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]",
  Backslash: "\\", Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/",
};

export function isBindable(code) {
  return typeof code === "string" &&
    (/^Key[A-Z]$|^Digit[0-9]$|^Numpad[0-9]$/.test(code) || Object.hasOwn(specialKeys, code));
}

export function keyName(code) {
  return specialKeys[code] ?? code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "Num ");
}

export function readBindings(saved) {
  try {
    const keys = JSON.parse(saved);
    if (Array.isArray(keys) && keys.length === defaults.length && keys.every(isBindable) &&
        new Set(keys).size === defaults.length) return keys;
  } catch {}
  return [...defaults];
}
