const moveThreshold = 0.24;
const jumpThreshold = 0.58;
const jumpReset = 0.38;
const knobTravel = 65;
export const touchHelp = "Drag sideways to move. Push up to jump. Release after moving sideways to dive. Tap Power before contact.";

const stickArt = `<span class="stick-knob" aria-hidden="true"></span>
  <svg viewBox="0 0 80 80" aria-hidden="true"><path d="m11 40 7-5v10zM69 40l-7-5v10zM40 9l-6 8h12z"/></svg>`;
const powerArt = `<svg viewBox="0 0 24 28" aria-hidden="true"><path d="m13 1-10 15h8l-1 11 11-16h-8l3-10z"/></svg>`;

export function touchLayoutPreview(side) {
  const preview = document.createElement("span");
  preview.className = "touch-preview";
  preview.dataset.stick = side;
  preview.setAttribute("aria-hidden", "true");
  preview.innerHTML = `<span class="touch-stick">${stickArt}</span><span class="touch-power">${powerArt}</span>`;
  return preview;
}

export function createTouchControls(root, interrupt) {
  const players = [0, 1].map(side => {
    const group = document.createElement("div");
    group.className = "touch-player";
    group.dataset.side = side;
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Player " + (side + 1) + " touch controls");
    group.innerHTML = `<div class="touch-stick" aria-label="Joystick" role="img">${stickArt}</div>
      <button type="button" class="touch-power" tabindex="-1" aria-label="Player ${side + 1} Power">${powerArt}<span>Power</span></button>
      <span class="touch-player-label" aria-hidden="true">P${side + 1}</span>`;
    root.append(group);
    const stick = group.querySelector(".touch-stick");
    const power = group.querySelector(".touch-power");
    const player = { group, power, move: 0, jump: false, diveDirection: 0, shot: false };
    let joystick, powerFinger;

    function center() {
      joystick = undefined;
      player.move = 0;
      stick.style.removeProperty("--stick-x");
      stick.style.removeProperty("--stick-y");
      stick.classList.remove("held");
    }
    player.clear = () => {
      const stickId = joystick?.id, powerId = powerFinger;
      center();
      powerFinger = undefined;
      power.classList.remove("held");
      player.jump = player.shot = false;
      player.diveDirection = 0;
      if (stickId !== undefined && stick.hasPointerCapture(stickId)) stick.releasePointerCapture(stickId);
      if (powerId !== undefined && power.hasPointerCapture(powerId)) power.releasePointerCapture(powerId);
    };

    stick.addEventListener("pointerdown", event => {
      event.preventDefault();
      if (event.pointerType === "mouse" || joystick) return;
      stick.setPointerCapture(event.pointerId);
      joystick = {
        id: event.pointerId, x: event.clientX, y: event.clientY,
        radius: stick.clientWidth * 0.37, direction: 0, up: false,
      };
      stick.classList.add("held");
    });
    stick.addEventListener("pointermove", event => {
      if (joystick?.id !== event.pointerId) return;
      const x = (event.clientX - joystick.x) / joystick.radius;
      const y = (event.clientY - joystick.y) / joystick.radius;
      const limit = Math.max(1, Math.hypot(x, y));
      player.move = Math.abs(x) >= moveThreshold ? Math.sign(x) : 0;
      if (player.move) joystick.direction = player.move;
      if (!joystick.up && -y / limit >= jumpThreshold) {
        player.jump = joystick.up = true;
      } else if (-y / limit < jumpReset) joystick.up = false;
      stick.style.setProperty("--stick-x", knobTravel * x / limit + "%");
      stick.style.setProperty("--stick-y", knobTravel * y / limit + "%");
    });
    stick.addEventListener("pointerup", event => {
      if (joystick?.id !== event.pointerId) return;
      player.diveDirection = joystick.direction;
      center();
    });

    power.addEventListener("pointerdown", event => {
      event.preventDefault();
      if (event.pointerType === "mouse" || powerFinger !== undefined) return;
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
      stick.addEventListener(eventName, event => { if (joystick?.id === event.pointerId) interrupt(); });
      power.addEventListener(eventName, event => { if (powerFinger === event.pointerId) interrupt(); });
    }
    return player;
  });
  root.addEventListener("contextmenu", event => event.preventDefault());

  return {
    configure(local, side) {
      root.dataset.local = local;
      root.dataset.stick = side;
      players[1].group.hidden = !local;
    },
    clear() { players.forEach(player => player.clear()); },
    read(side) {
      const player = players[side];
      const input = { move: player.move, jump: player.jump, diveDirection: player.diveDirection, power: player.shot };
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
