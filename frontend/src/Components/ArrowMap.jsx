import { createCanvas, createContainer, createToolTip } from "./MapHelper";
import { GRAY_COLOR, setTeamId, TEAM_COLORS, TEAM_ID_TO_NAME } from "./MapSettings";

export function createArrowChart(passData, playerData, pitchRect, teamData, selectedPlayers) {
  const relative_height = pitchRect.height / 105;
  const relative_width = pitchRect.width / 68;
  let data = passData;

  // Filters selected players
  if (selectedPlayers.length !== 0) {
    data = data.filter(d => selectedPlayers.includes(d.player_id));
  }

  if (!data || !Array.isArray(data)) {
    console.error('createArrowChart: data must be an array');
    data = [];
  }

  // creates container + canvas + tooltip and adds it to page 
  const container = createContainer(pitchRect.width);
  const canvas = createCanvas(pitchRect.width, pitchRect.height);
  const tooltip = createToolTip();
  container.appendChild(canvas);
  document.body.appendChild(tooltip);

  setTeamId(teamData.home, teamData.away);
  // Pre-compute screen coords once
  const arrows = computeArrows(data, relative_width, relative_height); 
  const ctx = canvas.getContext("2d");
    var state = { selectedIndex: null, hoveredIndex: null, rafPending: null }

  redraw(null, ctx, canvas, arrows, state.selectedIndex);

  canvas.addEventListener("mousemove", (event) => {
    arrowMapMouseMove(event, ctx, canvas, playerData, arrows, tooltip, state);
  });
  canvas.addEventListener("mouseleave", arrowMapMouseLeave(ctx, canvas, arrows, tooltip, state));
  canvas.addEventListener("click", (event) => {
    arrowMapClick(event, ctx, canvas, arrows, playerData, tooltip, state);
  });
  document.addEventListener("click", (event) => {
    onDocumentClick(event, ctx, canvas, arrows, tooltip, state);
  });

  return { container, tooltip, cleanup: () => document.removeEventListener("click", onDocumentClick) };
}

export function computeArrows(data, relative_width, relative_height) {
  return data.map(d => ({
    d,
    x1: d.locations.start_y * relative_width,
    y1: d.locations.start_x * relative_height,
    x2: d.locations.end_y * relative_width,
    y2: d.locations.end_x * relative_height,
    color: TEAM_COLORS[d.team.team_id] ?? GRAY_COLOR,
  }));
}

// Draw an arrow from (x1,y1) to (x2,y2) on a canvas context
export function drawArrow(ctx, x1, y1, x2, y2, color, opacity, headSize = 8) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const angle = Math.atan2(dy, dx);
  const len = Math.sqrt(dx * dx + dy * dy);

  // Shorten line so arrowhead doesn't overshoot
  const shortenBy = headSize;
  const ex = x1 + Math.cos(angle) * (len - shortenBy);
  const ey = y1 + Math.sin(angle) * (len - shortenBy);

  // Line
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  // Arrowhead
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headSize * Math.cos(angle - Math.PI / 6),
    y2 - headSize * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    x2 - headSize * Math.cos(angle + Math.PI / 6),
    y2 - headSize * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// Returns true if point (px,py) is within threshold pixels of segment (x1,y1)-(x2,y2)
export function pointNearSegment(px, py, x1, y1, x2, y2, threshold = 5) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1) < threshold;
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const nx = x1 + t * dx;
  const ny = y1 + t * dy;
  return Math.hypot(px - nx, py - ny) < threshold;
}

// Hit-test: find arrow under cursor
export function getArrowAtPoint(px, py, arrows) {
    for (let i = arrows.length - 1; i >= 0; i--) {
      const { x1, y1, x2, y2 } = arrows[i];
      if (pointNearSegment(px, py, x1, y1, x2, y2, 5)) return i;
    }
    return null;
}

export function redraw(hovered, ctx, canvas, arrows, selectedIndex) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    arrows.forEach(({ x1, y1, x2, y2, color }, i) => {
      const isDimmed = (selectedIndex !== null && selectedIndex !== i) ||
                       (selectedIndex === null && hovered !== null && hovered !== i);
      drawArrow(ctx, x1, y1, x2, y2, isDimmed ? "#999" : color, isDimmed ? 0.2 : 0.8);
    });
}

// mousemove functionality
export function arrowMapMouseMove(event, ctx, canvas, playerData, arrows, tooltip, state) {
    const idx = getArrowAtPoint(event.offsetX, event.offsetY, arrows);
    canvas.style.cursor = idx !== null ? "pointer" : "default";

    // Show/update tooltip on hover
    if (idx !== null && state.selectedIndex === null) {
      const { d } = arrows[idx];
      const playerName = playerData[d.player_id]?.["name"] ?? "Unknown Name";
      const teamName = TEAM_ID_TO_NAME[d.team.team_id] ?? "Unknown Team";
      tooltip.style.display = "block";
      tooltip.innerHTML = `<strong>Player:</strong> ${playerName}<br/><strong>Team:</strong> ${teamName}<br/><strong>Result:</strong> ${d.codes}`;
      const pad = 12;
      const tw = tooltip.offsetWidth;
      const th = tooltip.offsetHeight;
      tooltip.style.left = (event.clientX + pad + tw > window.innerWidth ? event.clientX - tw - pad : event.clientX + pad) + "px";
      tooltip.style.top  = (event.clientY + pad + th > window.innerHeight ? event.clientY - th - pad : event.clientY + pad) + "px";
    } else if (idx === null && state.selectedIndex === null) {
      tooltip.style.display = "none";
    }

    // Only redraw if hovered arrow actually changed
    if (idx === state.hoveredIndex) return;
    state.hoveredIndex = idx;

    if (state.rafPending) return;
    state.rafPending = true;
    requestAnimationFrame(() => {
      state.rafPending = false;
      if (state.selectedIndex !== null) return; // selection takes over, no hover redraw needed
      redraw(state.hoveredIndex, ctx, canvas, arrows, state.selectedIndex);
    });
}

export function arrowMapMouseLeave(ctx, canvas, arrows, tooltip, state) {
    state.hoveredIndex = null;
    if (state.selectedIndex !== null) return;
    redraw(null, ctx, canvas, arrows, state.selectedIndex);
    tooltip.style.display = "none";
}

export function arrowMapClick(event, ctx, canvas, arrows, playerData, tooltip, state) {
    const idx = getArrowAtPoint(event.offsetX, event.offsetY, arrows);

    if (idx === null) {
      state.selectedIndex = null;
      redraw(state.hoveredIndex, ctx, canvas, arrows, state.selectedIndex);
      tooltip.style.display = "none";
      return;
    }

    if (state.selectedIndex === idx) {
      state.selectedIndex = null;
      redraw(state.hoveredIndex, ctx, canvas, arrows, state.selectedIndex);
      tooltip.style.display = "none";
      return;
    }

    state.selectedIndex = idx;
    redraw(null, ctx, canvas, arrows, state.selectedIndex);

    const { d } = arrows[idx];
    const playerName = playerData[d.player_id]?.['name'] ?? "Unknown Name";
    const teamName = TEAM_ID_TO_NAME[d.team.team_id] ?? "Unknown Team";

    tooltip.style.display = "block";
    tooltip.innerHTML = `
      <strong>Player:</strong> ${playerName}<br/>
      <strong>Team:</strong> ${teamName}<br/>
      <strong>Result:</strong> ${d.codes}
    `;
    const pad = 12;
    const tw = tooltip.offsetWidth;
    const th = tooltip.offsetHeight;
    const left = event.clientX + pad + tw > window.innerWidth
      ? event.clientX - tw - pad
      : event.clientX + pad;
    const top = event.clientY + pad + th > window.innerHeight
      ? event.clientY - th - pad
      : event.clientY + pad;
    tooltip.style.left = left + "px";
    tooltip.style.top  = top  + "px";
}

export function onDocumentClick(event, ctx, canvas, arrows, tooltip, state) {
    if (event.target === canvas) return; // canvas handles its own clicks
    state.selectedIndex = null;
    redraw(state.hoveredIndex, ctx, canvas, arrows, state.selectedIndex);
    tooltip.style.display = "none";
}
