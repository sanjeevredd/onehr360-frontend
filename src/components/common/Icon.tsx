import {
  LayoutDashboard, UsersRound, Building2, Users, Briefcase, ClipboardCheck, CalendarClock, CalendarDays, Wallet, IndianRupee,
  Landmark, Receipt, Target, TrendingUp, GraduationCap, DoorOpen, Workflow, Megaphone, Laptop, LifeBuoy, BarChart3, ShieldCheck,
  Settings, Globe, UserRound, Circle, type LucideProps,
} from "lucide-react";

const ICONS = {
  LayoutDashboard, UsersRound, Building2, Users, Briefcase, ClipboardCheck, CalendarClock, CalendarDays, Wallet, IndianRupee,
  Landmark, Receipt, Target, TrendingUp, GraduationCap, DoorOpen, Workflow, Megaphone, Laptop, LifeBuoy, BarChart3, ShieldCheck,
  Settings, Globe, UserRound,
};

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = ICONS[name as keyof typeof ICONS] ?? Circle;
  return <C size={18} strokeWidth={1.9} {...props} />;
}
