/// <reference types="vite/client" />

declare module 'lucide-react' {
  import type { ComponentType, SVGProps } from 'react';
  export type LucideProps = SVGProps<SVGSVGElement> & { size?: string | number; strokeWidth?: string | number };
  export type LucideIcon = ComponentType<LucideProps>;
  const Icons: Record<string, LucideIcon>;
  export const AlertCircle: LucideIcon;
  export const ArrowRight: LucideIcon;
  export const Briefcase: LucideIcon;
  export const Building2: LucideIcon;
  export const Calendar: LucideIcon;
  export const CalendarCheck: LucideIcon;
  export const CalendarOff: LucideIcon;
  export const CheckCircle2: LucideIcon;
  export const ClipboardCheck: LucideIcon;
  export const Eye: LucideIcon;
  export const EyeOff: LucideIcon;
  export const FileBadge: LucideIcon;
  export const FileDown: LucideIcon;
  export const FileSignature: LucideIcon;
  export const FileSpreadsheet: LucideIcon;
  export const GraduationCap: LucideIcon;
  export const Home: LucideIcon;
  export const Lock: LucideIcon;
  export const LogOut: LucideIcon;
  export const Pencil: LucideIcon;
  export const Plus: LucideIcon;
  export const Printer: LucideIcon;
  export const RotateCcw: LucideIcon;
  export const Save: LucideIcon;
  export const Settings: LucideIcon;
  export const ShieldCheck: LucideIcon;
  export const Trash2: LucideIcon;
  export const User: LucideIcon;
  export const UserCheck: LucideIcon;
  export const UserPlus: LucideIcon;
  export const Users: LucideIcon;
  export const X: LucideIcon;
  export default Icons;
}
