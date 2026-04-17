import {
  Briefcase,
  CalendarRange,
  Code2,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  NotebookPen,
  Phone,
  UserCircle2
} from 'lucide-react';

/**
 * 图标视觉配置。
 */
export const iconToken = {
  /** 图标默认尺寸 */
  size: 16,
  /** 线条宽度 */
  strokeWidth: 1.8,
  /** 主题颜色 */
  color: '#0f172a'
};

/**
 * 简历图标映射。
 */
export const iconMap = {
  profile: UserCircle2,
  intention: Briefcase,
  summary: NotebookPen,
  skill: Code2,
  experience: Briefcase,
  project: Link2,
  education: GraduationCap,
  email: Mail,
  phone: Phone,
  location: MapPin,
  date: CalendarRange,
  website: Link2,
  github: Link2
};

/**
 * 获取图标组件。
 * @param {keyof typeof iconMap} key 图标键。
 * @returns {import('react').ComponentType<any> | null} 图标组件。
 */
export const getResumeIcon = (key) => iconMap[key] ?? null;
