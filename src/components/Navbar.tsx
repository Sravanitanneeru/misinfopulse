import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function BrandMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M14 2.5L24 6.5V13.8C24 19.6 19.7 24.4 14 26C8.3 24.4 4 19.6 4 13.8V6.5L14 2.5Z"
        fill="#0B1F3A"
        stroke="#38BDF8"
        strokeWidth="1.5"
      />
      <path
        d="M7.5 14.5H10.6L12.6 10L15.1 18.2L17.2 13L18.6 14.5H20.5"
        stroke="#38BDF8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const { user, profile } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; route: AppRoute; sectionId?: string }> = [
    { label: 'Home', route: 'home' },
    { label: 'About', route: 'about' },
    { label: 'Features', route: 'home', sectionId: 'features' },
    { label: 'How It Works', route: 'home', sectionId: 'how-it-works' },
    { label: 'Dashboard', route: 'dashboard' },
  ];

  const handleLink = (route: AppRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] rounded-md"
        >
          <BrandMark />
          <span className="font-display">Misinfo Pulse</span>
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) => {
            const isActive = !item.sectionId && currentRoute === item.route;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLink(item.route, item.sectionId)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] rounded ${
                  isActive
                    ? 'text-[#0B1F3A] font-semibold'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-0.5 bg-[#0284C7]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleLink('profile')}
              className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#132E54] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
            >
              {profile?.displayName ? profile.displayName.split(' ')[0] : 'Profile'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleLink('login')}
              className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#132E54] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
            >
              Sign In
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#0B1F3A] hover:bg-slate-100 transition-colors cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 shadow-lg">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLink(item.route, item.sectionId)}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3A] cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleLink('analyze')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#0284C7] hover:bg-sky-50 cursor-pointer"
          >
            Analyze News
          </button>
          <button
            type="button"
            onClick={() => handleLink('history')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Analysis History
          </button>
          <button
            type="button"
            onClick={() => handleLink('contact')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Contact
          </button>
          <div className="pt-2 border-t border-slate-200 mt-2">
            {user ? (
              <button
                type="button"
                onClick={() => handleLink('profile')}
                className="w-full px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold cursor-pointer"
              >
                Account Profile
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleLink('login')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-[#0B1F3A] text-sm font-semibold cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleLink('register')}
                  className="px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
