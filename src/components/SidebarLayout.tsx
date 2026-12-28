import { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Camera,
  ChevronLeft,
  ChevronRight,
  FileText,
  Globe,
  History,
  Home,
  Info,
  Link2,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  MessageSquareHeart,
  Network,
  PieChart,
  SearchCheck,
  Settings,
  Share2,
  ShieldCheck,
  TrendingUp,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { BrandMark } from './Navbar';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';

export interface NavItemConfig {
  id: AppRoute;
  label: string;
  icon: typeof Home;
}

export interface NavCategoryConfig {
  heading: string;
  accent: string;
  dotClass: string;
  items: NavItemConfig[];
}

export const SIDEBAR_CATEGORIES: NavCategoryConfig[] = [
  {
    heading: 'Main',
    accent: 'text-indigo-600',
    dotClass: 'bg-indigo-500',
    items: [
      { id: 'home', label: 'Home', icon: Home },
      { id: 'dashboard', label: 'Global Dashboard', icon: BarChart3 },
    ],
  },
  {
    heading: 'Detection',
    accent: 'text-cyan-600',
    dotClass: 'bg-cyan-500',
    items: [
      { id: 'analyze', label: 'News Verification', icon: SearchCheck },
      { id: 'url-verify', label: 'URL Verification', icon: Link2 },
      { id: 'sources', label: 'Source Verification', icon: ShieldCheck },
    ],
  },
  {
    heading: 'Social Media Monitoring',
    accent: 'text-rose-600',
    dotClass: 'bg-rose-500',
    items: [
      { id: 'social-instagram', label: 'Instagram Monitoring', icon: Camera },
      { id: 'social-facebook', label: 'Facebook Monitoring', icon: Globe },
      { id: 'social-x', label: 'X (Twitter) Monitoring', icon: Share2 },
      { id: 'social-youtube', label: 'YouTube Monitoring', icon: Youtube },
    ],
  },
  {
    heading: 'Analytics',
    accent: 'text-emerald-600',
    dotClass: 'bg-emerald-500',
    items: [
      { id: 'propagation', label: 'News Propagation', icon: TrendingUp },
      { id: 'sharing', label: 'Sharing Network', icon: Network },
      { id: 'reactions', label: 'Public Reaction', icon: MessageSquareHeart },
      { id: 'sectors', label: 'Sector Analysis', icon: PieChart },
      { id: 'geography', label: 'Geographic Analysis', icon: MapPin },
    ],
  },
  {
    heading: 'Management',
    accent: 'text-violet-600',
    dotClass: 'bg-violet-500',
    items: [
      { id: 'history', label: 'Analysis History', icon: History },
      { id: 'reports', label: 'Reports', icon: FileText },
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'about', label: 'About Project', icon: Info },
    ],
  },
];

const ROUTE_META: Record<AppRoute, { category: string; title: string }> = {
  home: { category: 'Main', title: 'Home' },
  dashboard: { category: 'Main', title: 'Global Dashboard' },
  analyze: { category: 'Detection', title: 'News Verification' },
  'url-verify': { category: 'Detection', title: 'URL Verification' },
  sources: { category: 'Detection', title: 'Source Verification' },
  'social-instagram': { category: 'Social Monitoring', title: 'Instagram Monitoring' },
  'social-facebook': { category: 'Social Monitoring', title: 'Facebook Monitoring' },
  'social-x': { category: 'Social Monitoring', title: 'X (Twitter) Monitoring' },
  'social-youtube': { category: 'Social Monitoring', title: 'YouTube Monitoring' },
  propagation: { category: 'Analytics', title: 'News Propagation Analysis' },
  sharing: { category: 'Analytics', title: 'Sharing Network' },
  reactions: { category: 'Analytics', title: 'Public Reaction Analysis' },
  sectors: { category: 'Analytics', title: 'Sector Analysis' },
  geography: { category: 'Analytics', title: 'Geographic Analysis' },
  history: { category: 'Management', title: 'Analysis History' },
  reports: { category: 'Management', title: 'Reports' },
  settings: { category: 'Management', title: 'Settings' },
  about: { category: 'Management', title: 'About Project' },
  contact: { category: 'Information', title: 'Contact' },
  profile: { category: 'Account', title: 'User Profile' },
  login: { category: 'Account', title: 'Sign In' },
  register: { category: 'Account', title: 'Create Account' },
};

interface SidebarLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onBack?: () => void;
  canGoBack?: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function SidebarLayout({
  currentRoute,
  onNavigate,
  onBack,
  canGoBack = false,
  collapsed,
  onToggleCollapse,
  children,
  footer,
}: SidebarLayoutProps) {
  const { user, profile, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const meta = ROUTE_META[currentRoute] || { category: 'Main', title: 'Home' };

  const handleNav = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    onNavigate('home');
  };

  const initials = (profile?.displayName || user?.email || 'G').slice(0, 1).toUpperCase();

  const renderSidebarBody = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-gradient-to-b from-white via-[#F9FBFF] to-[#F3F6FF] text-[#0B1633]">
        <div className="h-[3px] w-full mp-accent-bar shrink-0" />
        {/* Brand Header */}
        <div
          className={`h-16 px-4 border-b border-indigo-100/80 flex items-center shrink-0 ${
            isCollapsed ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNav('home')}
            title="Misinfo Pulse"
            className="inline-flex items-center gap-2.5 font-display font-bold text-[#0B1633] text-base tracking-tight whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md"
          >
            <BrandMark />
            {!isCollapsed && (
              <span className="mp-text-gradient font-extrabold">Misinfo Pulse</span>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0B1F3A] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0B1F3A] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {/* Expand trigger when collapsed */}
        {!isMobile && isCollapsed && (
          <div className="pt-2 flex justify-center shrink-0">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0B1F3A] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Categorized Navigation */}
        <nav
          aria-label="Sidebar navigation"
          className="flex-1 overflow-y-auto px-3 py-3 space-y-4"
        >
          {SIDEBAR_CATEGORIES.map((group) => (
            <div key={group.heading}>
              {!isCollapsed ? (
                <p className="px-3 mb-1.5 flex items-center gap-2 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  <span className={`w-1.5 h-1.5 rounded-full ${group.dotClass}`} />
                  <span>{group.heading}</span>
                </p>
              ) : (
                <div className="h-px bg-indigo-100 mx-2 mb-2" />
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = currentRoute === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNav(item.id)}
                        title={isCollapsed ? item.label : undefined}
                        className={`w-full flex items-center gap-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          isCollapsed ? 'justify-center px-2 py-2' : 'px-3 py-2'
                        } ${
                          active
                            ? 'bg-gradient-to-r from-[#4F46E5] to-[#0891B2] text-white shadow-md shadow-indigo-500/25 font-semibold'
                            : 'text-slate-600 hover:bg-indigo-50/70 hover:text-[#0B1633]'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-[#A5F3FC]' : group.accent
                          }`}
                          strokeWidth={active ? 2.15 : 1.85}
                        />
                        {!isCollapsed && (
                          <span className="truncate whitespace-nowrap">{item.label}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom User Profile & Logout */}
        <div className="border-t border-indigo-100/80 p-3 shrink-0 bg-gradient-to-r from-indigo-50/60 to-cyan-50/50">
          {user ? (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => handleNav('profile')}
                title={isCollapsed ? profile?.displayName || 'User Profile' : undefined}
                className={`w-full flex items-center gap-2.5 rounded-xl p-1.5 hover:bg-white transition-colors cursor-pointer ${
                  isCollapsed ? 'justify-center' : ''
                } ${currentRoute === 'profile' ? 'bg-white ring-1 ring-indigo-200 shadow-sm' : ''}`}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-sm">
                  {initials}
                </div>
                {!isCollapsed && (
                  <div className="min-w-0 text-left flex-1">
                    <p className="text-xs font-semibold text-[#0B1F3A] truncate">
                      {profile?.displayName || 'Analyst'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                  </div>
                )}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title={isCollapsed ? 'Logout' : undefined}
                className={`w-full flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer ${
                  isCollapsed ? 'justify-center px-2' : ''
                }`}
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                {!isCollapsed && <span>Logout</span>}
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => handleNav('login')}
                title={isCollapsed ? 'Sign In' : undefined}
                className={`w-full flex items-center justify-center gap-2 rounded-xl mp-cta-gradient text-white text-xs font-semibold py-2 transition-all cursor-pointer ${
                  isCollapsed ? 'px-2' : 'px-3'
                }`}
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                {!isCollapsed && <span>Sign In</span>}
              </button>
              {!isCollapsed && (
                <button
                  type="button"
                  onClick={() => handleNav('register')}
                  className="w-full py-1 text-xs font-medium text-slate-600 hover:text-[#0284C7] transition-colors cursor-pointer"
                >
                  Create account
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen mp-canvas-bg text-[#0B1633]">
      {/* Fixed Desktop Left Sidebar (250px expanded / 72px collapsed) */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-40 h-screen border-r border-indigo-100/90 bg-white shadow-sm transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-[250px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#070F24]/55 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[250px] max-w-[85vw] h-screen border-r border-indigo-100 bg-white shadow-2xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area immediately after the sidebar */}
      <div
        className={`min-h-screen flex flex-col transition-[padding-left] duration-200 ease-out ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[250px]'
        }`}
      >
        <div className="sticky top-0 z-30">
          <div className="h-[3px] w-full mp-accent-bar" />
          <header className="h-16 bg-white/85 backdrop-blur-xl border-b border-indigo-100/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#0B1633] hover:bg-indigo-50 shrink-0 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>

              {canGoBack && onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label="Go back"
                  title="Go back"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/80 text-xs font-semibold text-indigo-800 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Back</span>
                </button>
              )}

              <div className="min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <span className="text-indigo-500 font-semibold">Misinfo Pulse</span>
                  <span aria-hidden="true">/</span>
                  <span>{meta.category}</span>
                  <span aria-hidden="true">/</span>
                  <span className="text-slate-700">{meta.title}</span>
                </div>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#0B1633] leading-tight truncate">
                  {meta.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {user ? (
                <button
                  type="button"
                  onClick={() => handleNav('profile')}
                  className="inline-flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl border border-indigo-100 bg-white hover:bg-indigo-50/60 shadow-sm transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center text-xs font-bold shrink-0">
                    {initials}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-[#0B1633] max-w-[140px] truncate">
                    {profile?.displayName || 'Profile'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg mp-cta-gradient text-white text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" />
                  Sign In
                </button>
              )}
            </div>
          </header>
        </div>

        <main className="flex-1 min-w-0">{children}</main>

        {footer}
      </div>
    </div>
  );
}
