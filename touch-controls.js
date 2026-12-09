const moveThreshold = 0.24;
const jumpThreshold = 0.58;
const jumpReset = 0.38;
const knobTravel = 65;
export const touchHelp = "Press the court for the joystick. Drag sideways to move. Push up to jump or hold up to jump again on landing. Release after moving sideways to dive. Tap Power before contact.";

const stickArt = `<span class="stick-knob" aria-hidden="true"></span>
  <svg viewBox="0 0 80 80" aria-hidden="true"><path d="m11 40 7-5v10zM69 40l-7-5v10zM40 9l-6 8h12z"/></svg>`;
const powerArt = `<svg viewBox="0 0 24 28" aria-hidden="true"><path d="m13 1-10 15h8l-1 11 11-16h-8l3-10z"/></svg>`;

export function touchLayoutPreview(side) {
  const preview = document.createElement("span");
  preview.className = "touch-preview";
  preview.dataset.power = side;
  preview.setAttribute("aria-hidden", "true");
  preview.innerHTML = `<span class="touch-stick">${stickArt}</span><span class="touch-power">${powerArt}</span>`;
  return preview;
}

export function createTouchControls(root, surface, interrupt, enablePointerControls) {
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
    const player = { group, jumpHeld: false, move: 0, jump: false, diveDirection: 0, shot: false };
    let joystick, powerFinger;

    function center() {
      joystick = undefined;
      player.move = 0;
      player.jumpHeld = false;
      stick.style.removeProperty("--stick-x");
      stick.style.removeProperty("--stick-y");
      stick.hidden = true;
    }
    player.clear = () => {
      const stickId = joystick?.id, powerId = powerFinger;
      center();
      powerFinger = undefined;
      power.classList.remove("held");
      player.jump = player.shot = false;
      player.diveDirection = 0;
      if (stickId !== undefined && surface.hasPointerCapture(stickId)) surface.releasePointerCapture(stickId);
      if (powerId !== undefined && power.hasPointerCapture(powerId)) power.releasePointerCapture(powerId);
    };

    player.start = (event, bounds, local) => {
      if (joystick) return;
      event.preventDefault();
      surface.setPointerCapture(event.pointerId);
      stick.hidden = false;
      const radius = stick.getBoundingClientRect().width / 2;
      const half = bounds.width / 2;
      const minX = local ? side * half : 0;
      const maxX = local ? minX + half : bounds.width;
      // Clamp the artwork at an edge, while keeping the actual press as the neutral origin.
      const x = Math.max(minX + radius, Math.min(maxX - radius, event.clientX - bounds.left));
      const y = Math.max(radius, Math.min(bounds.height - radius, event.clientY - bounds.top));
      stick.style.left = x + "px";
      stick.style.top = y + "px";
      joystick = {
        id: event.pointerId, x: event.clientX, y: event.clientY,
        radius: stick.clientWidth * 0.37, direction: 0, up: false,
      };
    };
    surface.addEventListener("pointermove", event => {
      if (joystick?.id !== event.pointerId) return;
      const x = (event.clientX - joystick.x) / joystick.radius;
      const y = (event.clientY - joystick.y) / joystick.radius;
      const limit = Math.max(1, Math.hypot(x, y));
      player.move = Math.abs(x) >= moveThreshold ? Math.sign(x) : 0;
      if (player.move) joystick.direction = player.move;
      if (!joystick.up && -y >= jumpThreshold) {
        player.jump = joystick.up = true;
      } else if (-y < jumpReset) joystick.up = false;
      player.jumpHeld = joystick.up;
      stick.style.setProperty("--stick-x", knobTravel * x / limit + "%");
      stick.style.setProperty("--stick-y", knobTravel * y / limit + "%");
    });
    surface.addEventListener("pointerup", event => {
      if (joystick?.id !== event.pointerId) return;
      player.diveDirection = joystick.direction;
      center();
    });

    power.addEventListener("pointerdown", event => {
      if (event.button !== 0 || powerFinger !== undefined) return;
      event.preventDefault();
      powerFinger = event.pointerId;
      power.setPointerCapture(powerFinger);
      power.classList.add("held");
    });
    power.addEventListener("pointerup", event => {
      if (powerFinger !== event.pointerId) return;
      player.shot = true;
      powerFinger = undefined;
      power.classList.remove("held");
    });
    for (const eventName of ["pointercancel", "lostpointercapture"]) {
      surface.addEventListener(eventName, event => { if (joystick?.id === event.pointerId) interrupt(); });
      power.addEventListener(eventName, event => { if (powerFinger === event.pointerId) interrupt(); });
    }
    return player;
  });
  surface.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    if (root.hidden) enablePointerControls(event);
    if (root.hidden || root.inert) return;
    const bounds = surface.getBoundingClientRect();
    const local = root.dataset.local === "true";
    const side = Number(local && event.clientX >= bounds.left + bounds.width / 2);
    players[side].start(event, bounds, local);
  });
  surface.addEventListener("contextmenu", event => {
    if (!root.hidden) event.preventDefault();
  });
  root.addEventListener("contextmenu", event => event.preventDefault());

  return {
    configure(local, powerSide) {
      root.dataset.local = local;
      root.dataset.power = powerSide;
      players[1].group.hidden = !local;
    },
    clear() { players.forEach(player => player.clear()); },
    read(side) {
      const player = players[side];
      const input = { move: player.move, jump: player.jump, jumpHeld: player.jumpHeld, diveDirection: player.diveDirection, power: player.shot };
      player.jump = player.shot = false;
      player.diveDirection = 0;
      return input;
    },
    show(visible, enabled) {
      root.hidden = !visible;
      root.inert = !enabled;
    },
  };
}
