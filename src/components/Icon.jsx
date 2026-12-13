import React from 'react';
import {
  AlertCircle, AlertTriangle, ArrowDownToLine, ArrowRight, ArrowUpFromLine, BookOpen, Briefcase,
  Calendar, CheckCircle, CheckCircle2, ChevronsDown, CreditCard, Eye, EyeOff, Flag, Flame, Gavel,
  GitCompare, Globe, GraduationCap, HeartPulse, Info, Landmark, LayoutDashboard, Lightbulb, Lock,
  LogIn, LogOut, Mail, Menu, Moon, Newspaper, PartyPopper, Pause, PiggyBank, Play, PlayCircle,
  Receipt, Rocket, RotateCcw, Scissors, Shield, ShieldCheck, SkipForward, Sprout, Sun, Target,
  TrendingDown, TrendingUp, User, Wallet, X, Zap, Pencil, Plus, Search, Trash2,
} from 'lucide-react';

// Names match the old lucide kebab-case strings, so call sites only swap the tag.
const ICONS = {
  'alert-circle': AlertCircle, 'alert-triangle': AlertTriangle, 'arrow-down-to-line': ArrowDownToLine,
  'arrow-right': ArrowRight, 'arrow-up-from-line': ArrowUpFromLine, 'book-open': BookOpen,
  briefcase: Briefcase, calendar: Calendar, 'check-circle': CheckCircle, 'check-circle-2': CheckCircle2,
  'chevrons-down': ChevronsDown, 'credit-card': CreditCard, eye: Eye, 'eye-off': EyeOff, flag: Flag,
  flame: Flame, gavel: Gavel, 'git-compare': GitCompare, globe: Globe, 'graduation-cap': GraduationCap,
  'heart-pulse': HeartPulse, info: Info, landmark: Landmark, 'layout-dashboard': LayoutDashboard,
  lightbulb: Lightbulb, lock: Lock, 'log-in': LogIn, 'log-out': LogOut, mail: Mail, menu: Menu,
  moon: Moon, newspaper: Newspaper, 'party-popper': PartyPopper, pause: Pause, 'piggy-bank': PiggyBank,
  play: Play, 'play-circle': PlayCircle, receipt: Receipt, rocket: Rocket, 'rotate-ccw': RotateCcw,
  scissors: Scissors, shield: Shield, 'shield-check': ShieldCheck, 'skip-forward': SkipForward,
  sprout: Sprout, sun: Sun, target: Target, 'trending-down': TrendingDown, 'trending-up': TrendingUp,
  user: User, wallet: Wallet, x: X, zap: Zap, pencil: Pencil, plus: Plus, search: Search, 'trash-2': Trash2,
};

const Icon = ({ name, className }) => {
  const Cmp = ICONS[name];
  return Cmp ? <Cmp className={className} aria-hidden="true" /> : null;
};

export default Icon;
