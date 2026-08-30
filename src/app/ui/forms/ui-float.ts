export type FloatBox = { top: number; left: number; width: number; maxHeight: number };

export function placeFloat(el: HTMLElement, estimated: number): FloatBox {
  const r = el.getBoundingClientRect();
  const gap = 8;
  const below = window.innerHeight - r.bottom - gap - 8;
  const above = r.top - gap - 8;
  const openUp = below < Math.min(estimated, 200) && above > below;
  if (openUp) {
    const maxHeight = Math.min(estimated, Math.max(above, 120));
    return { top: r.top - maxHeight - gap, left: r.left, width: r.width, maxHeight };
  }
  return {
    top: r.bottom + gap,
    left: r.left,
    width: r.width,
    maxHeight: Math.min(estimated, Math.max(below, 120)),
  };
}
