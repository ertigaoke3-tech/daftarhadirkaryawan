import React, { useEffect } from 'react';
import { PrintPageConfig, setActivePrintConfig } from '../utils/printConfig';

interface PrintOptionsSelectorProps {
  value: PrintPageConfig;
  onChange: (next: PrintPageConfig) => void;
}

export const PrintOptionsSelector: React.FC<PrintOptionsSelectorProps> = ({ value, onChange }) => {
  useEffect(() => {
    setActivePrintConfig(value);
  }, [value]);

  return (
    <div className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 rounded-xl px-2 py-1 text-xs">
      <select
        aria-label="Ukuran Kertas"
        value={value.paperSize}
        onChange={(e) =>
          onChange({ ...value, paperSize: e.target.value as PrintPageConfig['paperSize'] })
        }
        className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
        title="Pilih ukuran kertas cetak"
      >
        <option value="a4">Kertas A4</option>
        <option value="f4">Kertas F4</option>
      </select>
      <select
        aria-label="Orientasi Cetak"
        value={value.orientation}
        onChange={(e) =>
          onChange({ ...value, orientation: e.target.value as PrintPageConfig['orientation'] })
        }
        className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
        title="Pilih orientasi halaman"
      >
        <option value="portrait">Portrait</option>
        <option value="landscape">Landscape</option>
      </select>
    </div>
  );
};
