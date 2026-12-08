/**
 * Shared responsive grid/flex layout helper that horizontally centers
 * card groups (including single cards and partial rows) while keeping card
 * contents left-aligned across desktop, tablet, and mobile.
 */
export function getResponsiveGridClass(itemCount: number, maxCols: 2 | 3 = 3): string {
  if (itemCount <= 1) {
    return maxCols === 2
      ? 'grid grid-cols-1 gap-6 w-full max-w-[480px] mx-auto text-left'
      : 'grid grid-cols-1 gap-6 w-full max-w-[380px] mx-auto text-left';
  }
  if (maxCols === 2) {
    if (itemCount % 2 === 0) {
      return 'grid grid-cols-1 md:grid-cols-2 gap-6 w-full text-left';
    }
    return 'flex flex-wrap justify-center gap-6 w-full text-left [&>*]:w-full [&>*]:md:w-[calc(50%-12px)] [&>*]:h-auto';
  }
  if (itemCount === 2) {
    return 'grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-[740px] mx-auto text-left';
  }
  return 'flex flex-wrap justify-center gap-6 w-full text-left [&>*]:w-full [&>*]:md:w-[calc(50%-12px)] [&>*]:lg:w-[calc(33.333%-16px)] [&>*]:h-auto';
}
