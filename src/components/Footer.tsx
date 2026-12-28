import type { AppRoute } from '../types';

interface FooterProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <p>© {new Date().getFullYear()} Misinfo Pulse</p>
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="hover:text-[#0B1F3A] transition-colors cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="hover:text-[#0B1F3A] transition-colors cursor-pointer"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="hover:text-[#0B1F3A] transition-colors cursor-pointer"
          >
            Reports
          </button>
        </div>
      </div>
    </footer>
  );
}
