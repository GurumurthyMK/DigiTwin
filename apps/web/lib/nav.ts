import {
  Activity,
  BrainCircuit,
  Briefcase,
  Home,
  Map,
  Settings,
  Sparkles,
  BookOpen,
  User,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

export const primaryNav: NavItem[] = [
  { href: '/home', label: 'Home', icon: Home },
  { href: '/roadmap', label: 'Roadmap', icon: Map },
  { href: '/study', label: 'Study', icon: BookOpen },
  { href: '/twin', label: 'Digital Twin', icon: BrainCircuit },
  { href: '/analytics', label: 'Analytics', icon: Activity },
  { href: '/opportunities', label: 'Opportunities', icon: Briefcase },
  { href: '/ai', label: 'AI', icon: Sparkles },
];

export const secondaryNav: NavItem[] = [
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/settings', label: 'Settings', icon: Settings },
];
