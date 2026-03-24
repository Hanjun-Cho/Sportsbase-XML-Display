export function createToolTip() {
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

export function createContainer(pitchWidth) {
    const container = document.createElement('div');
    container.style.position = 'relative';
    container.style.widows = pitchWidth + 'px';
    container.style.overflow = 'visible';
    return container;
}

export function createCanvas(pitchWidth, pitchHeight) {
    const canvas = document.createElement('canvas');
    canvas.width = pitchWidth;
    canvas.height = pitchHeight;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.cursor = 'default';
    return canvas;
}

