/**
 * Shared responsive grid class generator so 1-item and 2-item sections
 * center cleanly instead of leaving empty trailing columns.
 */
export function getResponsiveGridClass(itemCount: number, maxCols: 2 | 3 = 3): string {
  if (itemCount <= 1) {
    return 'grid grid-cols-1 gap-5 max-w-xl mx-auto w-full';
  }
  if (itemCount === 2 || maxCols === 2) {
    return 'grid grid-cols-1 md:grid-cols-2 gap-5 max-w-3xl mx-auto w-full';
  }
  return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 w-full';
}
