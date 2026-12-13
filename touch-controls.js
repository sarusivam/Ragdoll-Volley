const moveThreshold = 0.24;
const actionThreshold = 0.58;
const actionReset = 0.38;
const verticalSlope = 0.65;
const verticalResetSlope = 0.48;
const shadowClearance = 5;
export const touchHelp = "Drag sideways to move. Let go while steering to dive in that direction. Hold up to jump again on landing. Tap Power just before contact.";

const stickArt = '<span class="stick-knob"></span>';
const powerArt = `<svg viewBox="0 0 24 28" aria-hidden="true"><path d="m13 1-10 15h8l-1 11 11-16h-8l3-10z"/></svg>`;

export function touchLayoutPreview(side, shirt) {
  const preview = document.createElement("span");
  preview.className = "touch-preview";
  preview.dataset.power = side;
  preview.setAttribute("aria-hidden", "true");
  preview.style.setProperty("--stick-shirt", shirt ?? "");
  preview.innerHTML = `<span class="touch-stick">${stickArt}</span>
    <span class="touch-power">${powerArt}</span>`;
  return preview;
}

export function touchFrameFits(width, height, local) {
  return width > height && width >= (local ? 640 : 500) && height >= (local ? 330 : 300);
}

export function createTouchControls(root, surface) {
  const enabled = () => !root.hidden && !root.inert;
  const canStart = event => enabled() && event.pointerType !== "mouse" && event.button === 0;
  const players = [0, 1].map(side => {
    const group = document.createElement("div");
    group.className = "touch-player";
    group.dataset.side = side;
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Player " + (side + 1) + " touch controls");
    group.innerHTML = `<div class="touch-stick" aria-hidden="true" hidden>${stickArt}</div>
      <button type="button" class="touch-power" tabindex="-1" aria-label="Player ${side + 1} Power">
        ${powerArt}<span>Power</span><span class="touch-player-label" aria-hidden="true">P${side + 1}</span>
      </button>`;
    root.append(group);
    const stick = group.querySelector(".touch-stick");
    const power = group.querySelector(".touch-power");
    let pad, powerFinger, move = 0, jump = false, diveDirection, shot = false;

    function endPad() {
      const id = pad?.id;
      pad = undefined;
      move = 0;
      stick.style.removeProperty("--stick-x");
      stick.style.removeProperty("--stick-y");
      stick.hidden = true;
      if (id !== undefined && surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
    }
    function endPower() {
      const id = powerFinger;
      powerFinger = undefined;
      power.classList.remove("held");
      if (id !== undefined && power.hasPointerCapture(id)) power.releasePointerCapture(id);
    }

    function start(event, bounds, local) {
      if (pad) return;
      event.preventDefault();
      surface.setPointerCapture(event.pointerId);
      stick.hidden = false;
      const radius = stick.getBoundingClientRect().width / 2;
      const half = bounds.width / 2;
      const minX = local ? side * half : 0;
      const maxX = local ? minX + half : bounds.width;
      // Artwork can shift at an edge. Drag distances still start at the press.
      const x = Math.max(minX + radius, Math.min(maxX - radius, event.clientX - bounds.left));
      const y = Math.max(radius, Math.min(bounds.height - radius - shadowClearance, event.clientY - bounds.top));
      stick.style.left = x + "px";
      stick.style.top = y + "px";
      pad = { id: event.pointerId, x: event.clientX, y: event.clientY, radius: radius * 0.74, up: false };
    }
    surface.addEventListener("pointermove", event => {
      if (pad?.id !== event.pointerId) return;
      const x = (event.clientX - pad.x) / pad.radius;
      const y = (event.clientY - pad.y) / pad.radius;
      const horizontal = Math.abs(x);
      const up = -y;
      move = horizontal >= moveThreshold ? Math.sign(x) : 0;
      const jumpHeld = up >= (pad.up ? actionReset : actionThreshold) &&
        up >= horizontal * (pad.up ? verticalResetSlope : verticalSlope);
      if (jumpHeld && !pad.up) jump = true;
      pad.up = jumpHeld;
      const travel = pad.radius * 0.8 / Math.max(1, Math.hypot(x, y));
      stick.style.setProperty("--stick-x", x * travel + "px");
      stick.style.setProperty("--stick-y", y * travel + "px");
    });
    surface.addEventListener("pointerup", event => {
      if (pad?.id !== event.pointerId) return;
      if (move) diveDirection ??= move;
      endPad();
    });

    power.addEventListener("pointerdown", event => {
      if (!canStart(event) || powerFinger !== undefined) return;
      event.preventDefault();
      power.setPointerCapture(event.pointerId);
      powerFinger = event.pointerId;
      power.classList.add("held");
      shot = true;
    });
    power.addEventListener("pointerup", event => {
      if (powerFinger === event.pointerId) endPower();
    });

    for (const eventName of ["pointercancel", "lostpointercapture"]) {
      surface.addEventListener(eventName, event => {
        if (pad?.id !== event.pointerId) return;
        jump = false;
        diveDirection = undefined;
        endPad();
      });
      power.addEventListener(eventName, event => {
        if (powerFinger !== event.pointerId) return;
        shot = false;
        endPower();
      });
    }

    return {
      group, start,
      clear() {
        endPad();
        endPower();
        jump = shot = false;
        diveDirection = undefined;
      },
      read() {
        const input = { move, jump, jumpHeld: pad?.up === true, dive: diveDirection !== undefined, diveDirection, power: shot };
        jump = shot = false;
        diveDirection = undefined;
        return input;
      },
    };
  });

  surface.addEventListener("pointerdown", event => {
    if (!canStart(event)) return;
    const bounds = root.getBoundingClientRect();
    const local = root.dataset.local === "true";
    const side = Number(local && event.clientX >= bounds.left + bounds.width / 2);
    players[side].start(event, bounds, local);
  });
  surface.addEventListener("contextmenu", event => {
    if (!root.hidden) event.preventDefault();
  });
  root.addEventListener("contextmenu", event => event.preventDefault());

  function clear() { players.forEach(player => player.clear()); }
  return {
    configure(local, powerSide, kits = []) {
      if (root.dataset.local !== String(local)) clear();
      root.dataset.local = String(local);
      root.dataset.power = powerSide;
      players[1].group.hidden = !local;
      players.forEach(({group}, side) => group.style.setProperty("--stick-shirt", kits[side]?.shirt ?? ""));
    },
    clear,
    read(side) { return players[side].read(); },
    show(visible, enabled) {
      if (!enabled && !root.inert) clear();
      root.hidden = !visible;
      root.inert = !enabled;
    },
  };
}
