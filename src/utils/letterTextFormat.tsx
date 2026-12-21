import React from 'react';

export interface BoldSegment {
  text: string;
  bold: boolean;
}

export function parseBoldSegments(input: string): BoldSegment[] {
  if (!input) return [{ text: '', bold: false }];
  const parts = input.split(/(\*\*[^*]+\*\*)/g);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return { text: part.slice(2, -2), bold: true };
      }
      return { text: part, bold: false };
    });
}

export function toggleBoldSelection(value: string, start: number, end: number): string {
  if (start < 0 || end < 0 || start === end) {
    if (value.startsWith('**') && value.endsWith('**') && value.length > 4) {
      return value.slice(2, -2);
    }
    return value ? `**${value}**` : value;
  }

  const before = value.slice(0, start);
  const selected = value.slice(start, end);
  const after = value.slice(end);

  if (selected.startsWith('**') && selected.endsWith('**') && selected.length > 4) {
    return before + selected.slice(2, -2) + after;
  }

  if (before.endsWith('**') && after.startsWith('**')) {
    return before.slice(0, -2) + selected + after.slice(2);
  }

  return `${before}**${selected}**${after}`;
}

export const FormattedLetterText: React.FC<{ text: string }> = ({ text }) => {
  const segments = parseBoldSegments(text);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.bold ? <strong key={idx}>{seg.text}</strong> : <React.Fragment key={idx}>{seg.text}</React.Fragment>,
      )}
    </>
  );
};
