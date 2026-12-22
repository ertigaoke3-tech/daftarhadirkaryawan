export type PaperSizeOption = 'a4' | 'f4';
export type OrientationOption = 'portrait' | 'landscape';

export interface PrintPageConfig {
  paperSize: PaperSizeOption;
  orientation: OrientationOption;
  marginCss?: string;
}

let activePrintConfig: PrintPageConfig = {
  paperSize: 'a4',
  orientation: 'portrait',
};

export function getActivePrintConfig(): PrintPageConfig {
  return activePrintConfig;
}

export function setActivePrintConfig(config: PrintPageConfig): void {
  activePrintConfig = config;
  applyPrintPageStyle(config);
}

export function getJsPdfFormat(paperSize: PaperSizeOption): 'a4' | [number, number] {
  return paperSize === 'f4' ? [215, 330] : 'a4';
}

export function applyPrintPageStyle(config: PrintPageConfig): void {
  if (typeof document === 'undefined') return;
  const styleId = 'dynamic-print-page';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  const sizeCss =
    config.paperSize === 'f4'
      ? config.orientation === 'landscape'
        ? '330mm 215mm'
        : '215mm 330mm'
      : `A4 ${config.orientation}`;

  const marginCss =
    config.marginCss || (config.orientation === 'landscape' ? '8mm 10mm' : '12mm 16mm');
  styleEl.textContent = `@media print { @page { size: ${sizeCss}; margin: ${marginCss}; } }`;
}

export function triggerBrowserPrint(config: PrintPageConfig): void {
  setActivePrintConfig(config);
  window.print();
}
