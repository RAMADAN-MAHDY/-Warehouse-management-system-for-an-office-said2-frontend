
import {
  LayoutDashboard,
  BarChart2,
  ShoppingCart,
  TrendingUp,
  Wallet,
  FileSpreadsheet,
  CreditCard,
  Home,
  ShieldCheck,
  Users,
  ListRestart,
  FileText,
  Building2,
  User,
  ShoppingBag,
  MessageSquare,
  GraduationCap,
  ClipboardCheck,
  Landmark,
} from 'lucide-react';

export const navItems = [
  { name: 'الرئيسية', href: '/', icon: Home },
  { name: 'لوحة التحكم', href: '/dashboard', icon: BarChart2 },
  { name: 'الدردشة', href: '/ai', icon: MessageSquare, badge: 'جديد' },
  { name: 'المخزون', href: '/store', icon: LayoutDashboard },
  { name: 'تسوية المخزون', href: '/stock-adjustments', icon: ClipboardCheck },
  { name: 'المبيعات', href: '/sales', icon: ShoppingCart },
  { name: 'المناديب', href: '/representatives', icon: Users },
  { name: 'العملاء', href: '/clients', icon: User },
  { name: 'المرتجعات', href: '/returns', icon: ListRestart },
  { name: 'الموردين', href: '/suppliers', icon: Building2 },
  { name: 'تسويات المشتريات', href: '/purchases', icon: ShoppingBag },
  { name: 'فواتير المشتريات', href: '/purchase-invoices', icon: FileText },
  { name: 'الأرباح والتقارير', href: '/profit', icon: TrendingUp },
  { name: 'المصروفات', href: '/expenses', icon: Wallet },
  { name: 'الخزينة', href: '/treasury', icon: Landmark },
  { name: 'المستخدمون', href: '/users', icon: Users, roles: ['admin'] },
  { name: 'الاشتراك', href: '/subscription', icon: CreditCard },
  { name: 'تعلّم النظام', href: '/learn', icon: GraduationCap },
];

export const adminItems = [
  { name: 'إدارة النظام', href: '/admin/dashboard', icon: ShieldCheck },
  { name: 'المستخدمين', href: '/admin/users', icon: Users },
  { name: 'الاشتراكات', href: '/admin/plans', icon: CreditCard },
  { name: 'سجلات النظام', href: '/admin/audit', icon: ListRestart },
];

export default { navItems, adminItems };
