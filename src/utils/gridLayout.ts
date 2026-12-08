/**
 * Shared responsive grid class generator aligned flush-left across the
 * full page container width on desktop, tablet, and mobile.
 */
export function getResponsiveGridClass(_itemCount: number, maxCols: 2 | 3 = 3): string {
  if (maxCols === 2) {
    return 'grid grid-cols-1 md:grid-cols-2 gap-6 w-full';
  }
  return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full';
}
