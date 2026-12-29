// CSS Utility Functions
// ---------------------
// Aligned with the Pacific Northwest Twilight & Precision Cyber-Telemetry
// design tokens and component classes defined in src/style.css.

const GRID_COLS_CLASS: Record<number, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-4',
  5: 'md:grid-cols-5',
  6: 'md:grid-cols-6',
};

export const sectionContainer = (extraClasses = '') =>
  `pnw-panel max-w-5xl mx-auto my-16 p-8 md:p-10 flex flex-col items-center ${extraClasses}`.trim();

export const heading = (
  level: 'h1' | 'h2' | 'h3' | 'h4',
  extraClasses = ''
) => {
  if (level === 'h1') {
    return `font-heading text-4xl sm:text-5xl md:text-6xl font-bold text-white hero-glitch-text ${extraClasses}`.trim();
  }
  if (level === 'h2') {
    return `section-title text-white mb-6 text-center ${extraClasses}`.trim();
  }
  if (level === 'h3') {
    return `font-heading text-xl font-semibold mb-3 text-mountain-blue ${extraClasses}`.trim();
  }
  if (level === 'h4') {
    return `font-heading text-sm font-semibold uppercase tracking-wider mb-2 text-cyber-blue ${extraClasses}`.trim();
  }

  return `font-heading ${extraClasses}`.trim();
};

export const paragraph = (variation = 'default') => {
  if (variation === 'default')
    return 'font-body text-slate-300 leading-relaxed mb-4';
  if (variation === 'light')
    return 'font-body text-slate-200 leading-relaxed text-center mb-6 max-w-2xl';
  if (variation === 'small')
    return 'font-body text-sm text-slate-400 leading-relaxed mt-2';
  if (variation === 'cyber')
    return 'font-sans text-slate-200 leading-relaxed tracking-wide mb-4';

  return 'font-body text-slate-300 leading-relaxed';
};

export const list = () =>
  'list-disc list-inside font-body text-slate-300 space-y-2 leading-relaxed';

export const link = (variation = 'default') => {
  const baseClasses =
    'text-mountain-blue hover:text-cyber-pink transition-colors duration-200';

  if (variation === 'default') return baseClasses;
  if (variation === 'nav') return 'cyber-nav-link';
  if (variation === 'underline')
    return `${baseClasses} hover:underline underline-offset-4 font-medium`;
  if (variation === 'cyber') return `cyber-nav-link ${baseClasses}`;

  return baseClasses;
};

export const imageContainer = (isRightColumn = false) => {
  const baseClasses = 'photo-frame relative h-64';
  return isRightColumn ? `${baseClasses} order-2 md:order-1` : baseClasses;
};

export const responsiveImage = () =>
  'absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-105';

export const grid = (columns = 2) =>
  `grid grid-cols-1 ${GRID_COLS_CLASS[columns] ?? 'md:grid-cols-2'} gap-8`;

export const socialIcon = () =>
  'text-slate-300 hover:text-mountain-blue transition-colors duration-200';

export const badge = () => 'cyber-badge';

export const flex = (direction = 'row', extraClasses = '') => {
  const baseClasses = direction === 'row' ? 'flex' : 'flex flex-col';
  const updatedClasses = extraClasses
    .replace(/space-x-(\d+)/g, 'gap-$1')
    .replace(/space-y-(\d+)/g, 'gap-$1');
  return `${baseClasses} ${updatedClasses}`.trim();
};

export const gradientHeader = () =>
  'bg-obsidian/80 backdrop-blur-md border-b border-mountain-blue/20';

export const ossPreviewImage = () =>
  'rounded-lg object-cover w-[125px] h-[120px]';

export const previewContainer = () => 'oss-svg-frame inline-block';

export const footerStyle = () =>
  'w-full px-6 py-10 bg-obsidian/85 backdrop-blur-md border-t border-mountain-blue/20 text-slate-200 relative overflow-hidden';

export const cyberButton = (size = 'medium') => {
  let sizeClasses = 'px-6 py-2.5 text-xs';
  if (size === 'small') sizeClasses = 'px-4 py-1.5 text-[11px]';
  if (size === 'large') sizeClasses = 'px-8 py-3.5 text-sm';

  return `cyber-btn-primary ${sizeClasses}`;
};
