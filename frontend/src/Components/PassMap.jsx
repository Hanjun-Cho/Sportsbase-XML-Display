import './Pitch.css';
import { useEffect } from "react";
import { drawArrow, pointNearSegment } from './MapHelper';

function createToolTip() {
  const tooltip = document.createElement("div");
  tooltip.style.position = "fixed";
  tooltip.style.zIndex = "9999";
  tooltip.style.whiteSpace = "nowrap";
  tooltip.style.pointerEvents = "none";
  tooltip.style.background = "rgba(0,0,0,0.7)";
  tooltip.style.color = "white";
  tooltip.style.padding = "4px 8px";
  tooltip.style.borderRadius = "4px";
  tooltip.style.fontSize = "12px";
  tooltip.style.display = "none";
  tooltip.style.whiteSpace = "nowrap";
  return tooltip;
}

function createArrowChart(passData, playerData, pitchRect, teamData, selectedPlayers) {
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

  // Container
  const container = document.createElement("div");
  container.style.position = "relative";
  container.style.width = pitchRect.width + "px";
  container.style.overflow = "visible";

  // Canvas
  const canvas = document.createElement("canvas");
  canvas.width = pitchRect.width;
  canvas.height = pitchRect.height;
  canvas.style.position = "absolute";
  canvas.style.inset = "0";
  canvas.style.cursor = "default";
  container.appendChild(canvas);

  // Tooltip — on body so fixed positioning is never broken by parent transforms
  const tooltip = createToolTip();
  document.body.appendChild(tooltip);

  const ctx = canvas.getContext("2d");

  // Get Team Names
  const TEAM_ID_TO_NAME = {
    [teamData.home.team_id]: teamData.home.name,
    [teamData.away.team_id]: teamData.away.name,
  };

  // Unselected Colors
  const GRAY_TEAM_ID = -1;

  // Arrow Team color
  const TEAM_COLORS = {
    [teamData.home.team_id]: "#291fb4ff",
    [teamData.away.team_id]: "#a2d310ff",
    [GRAY_TEAM_ID]: "#999",
  };

  // Pre-compute screen coords once
  const arrows = data.map(d => ({
    d,
    x1: d.locations.start_y * relative_width,
    y1: d.locations.start_x * relative_height,
    x2: d.locations.end_y * relative_width,
    y2: d.locations.end_x * relative_height,
    color: TEAM_COLORS[d.team.team_id] ?? "#999",
  }));

  let selectedIndex = null;
  let hoveredIndex = null;
  let rafPending = false;

  function redraw(hovered = null) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    arrows.forEach(({ x1, y1, x2, y2, color }, i) => {
      const isActive = selectedIndex === i || (selectedIndex === null && hovered === i);
      const isDimmed = (selectedIndex !== null && selectedIndex !== i) ||
                       (selectedIndex === null && hovered !== null && hovered !== i);
      drawArrow(ctx, x1, y1, x2, y2, isDimmed ? "#999" : color, isDimmed ? 0.2 : 0.8);
    });
  }

  redraw();

  // Hit-test: find arrow under cursor
  function getArrowAtPoint(px, py) {
    for (let i = arrows.length - 1; i >= 0; i--) {
      const { x1, y1, x2, y2 } = arrows[i];
      if (pointNearSegment(px, py, x1, y1, x2, y2, 5)) return i;
    }
    return null;
  }

  canvas.addEventListener("mousemove", (event) => {
    const idx = getArrowAtPoint(event.offsetX, event.offsetY);
    canvas.style.cursor = idx !== null ? "pointer" : "default";

    // Show/update tooltip on hover
    if (idx !== null && selectedIndex === null) {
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
    } else if (idx === null && selectedIndex === null) {
      tooltip.style.display = "none";
    }

    // Only redraw if hovered arrow actually changed
    if (idx === hoveredIndex) return;
    hoveredIndex = idx;

    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      if (selectedIndex !== null) return; // selection takes over, no hover redraw needed
      redraw(hoveredIndex);
    });
  });

  canvas.addEventListener("mouseleave", () => {
    hoveredIndex = null;
    if (selectedIndex !== null) return;
    redraw(null);
    tooltip.style.display = "none";
  });

  canvas.addEventListener("click", (event) => {
    const idx = getArrowAtPoint(event.offsetX, event.offsetY);

    if (idx === null) {
      selectedIndex = null;
      redraw(hoveredIndex);
      tooltip.style.display = "none";
      return;
    }

    if (selectedIndex === idx) {
      selectedIndex = null;
      redraw(hoveredIndex);
      tooltip.style.display = "none";
      return;
    }

    selectedIndex = idx;
    redraw(null);

    const { d } = arrows[idx];
    const playerName = playerData[d.player_id]?.['name'] ?? "Unknown Name";
    const teamName = TEAM_ID_TO_NAME[d.team.team_id] ?? "Unknown Team";

    console.log(d);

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
  });

  // Reset selection when clicking anywhere outside the canvas
  function onDocumentClick(event) {
    if (event.target === canvas) return; // canvas handles its own clicks
    selectedIndex = null;
    redraw(hoveredIndex);
    tooltip.style.display = "none";
  }
  document.addEventListener("click", onDocumentClick);

  return { container, tooltip, cleanup: () => document.removeEventListener("click", onDocumentClick) };
}

function PassMap(props) {
  useEffect(() => {
    console.log(props.passData);
    if (!props.passData || !props.teamData || !props.playerData || !props.pitchRect) return;

    const { container, tooltip, cleanup } = createArrowChart(props.passData, props.playerData, props.pitchRect, props.teamData, props.selectedPlayers);
    const map = document.getElementById('map');
    map.innerHTML = "";
    map.append(container);

    return () => { tooltip.remove(); cleanup(); };
  }, [props.passData, props.pitchRect, props.selectedPlayers]);

  const passMapStyle = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%"
  }

  return (
    <div id='map' style={passMapStyle} />
  );
}

export default PassMap;
