export const HOME_IMAGE_WIDTHS = [360, 640, 880] as const;
export const GALLERY_SINGLE_WIDTHS = [480, 760, 1080] as const;
export const GALLERY_GRID_WIDTHS = [360, 640, 960] as const;
export const GALLERY_TRIPLE_WIDTHS = [360, 640, 880] as const;

export function clampWidths(nativeWidth: number, candidates: readonly number[]): number[] {
  const filtered = candidates.filter((w) => w > 0 && w <= nativeWidth);
  const maxCandidate = Math.max(...candidates);
  const largestFiltered = filtered.length > 0 ? Math.max(...filtered) : 0;
  if (nativeWidth < maxCandidate && largestFiltered < Math.round(nativeWidth * 0.9)) {
    filtered.push(nativeWidth);
  }
  if (filtered.length === 0) {
    filtered.push(nativeWidth);
  }
  return Array.from(new Set(filtered)).sort((a, b) => a - b);
}
