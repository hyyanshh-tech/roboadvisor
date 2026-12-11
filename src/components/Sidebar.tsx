import React from 'react';
import {
  Activity,
  BarChart3,
  BrainCircuit,
  Briefcase,
  Compass,
  Download,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import type { NavSectionId } from '../types/analytics';

interface SidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  hasDataset: boolean;
  hasAnalysis: boolean;
  datasetName?: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresDataset?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Dataset', icon: Upload },
  { id: 'overview', label: 'Dataset Overview', icon: BarChart3, requiresDataset: true },
  { id: 'quality', label: 'Data Quality Analysis', icon: ShieldCheck, requiresDataset: true },
  {
    id: 'preprocessing',
    label: 'Preprocessing Recommendations',
    icon: SlidersHorizontal,
    requiresDataset: true,
  },
  { id: 'objectives', label: 'Analytical Objectives', icon: Compass, requiresDataset: true },
  {
    id: 'algorithms',
    label: 'ML Algorithm Recommendations',
    icon: BrainCircuit,
    requiresDataset: true,
  },
  { id: 'statistical', label: 'Statistical Analysis', icon: Activity, requiresDataset: true },
  { id: 'insights', label: 'Business Insights', icon: Briefcase, requiresDataset: true },
  { id: 'export', label: 'Export Report', icon: Download, requiresDataset: true },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  hasDataset,
  hasAnalysis,
  datasetName,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200 select-none">
      {/* Brand Block */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-5">
        <div className="min-w-0">
          <div className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            AI Analytics Advisor
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400 truncate">
            Decision Intelligence Platform
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation List */}
      <nav aria-label="Primary Workspace Navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const isLocked = item.requiresDataset && !hasDataset;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSection(item.id);
                    onCloseMobile();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-[12.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : isLocked
                        ? 'text-slate-500 hover:bg-slate-900 hover:text-slate-300'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-white'
                        : isLocked
                          ? 'text-slate-600'
                          : 'text-slate-400 group-hover:text-blue-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Active Dataset Summary Footer */}
      <div className="border-t border-slate-800/80 px-4 py-4 text-xs">
        {hasDataset && datasetName ? (
          <div className="space-y-1">
            <div className="text-[11px] font-medium text-slate-400">Active Dataset</div>
            <div className="truncate font-mono text-xs text-slate-100" title={datasetName}>
              {datasetName}
            </div>
            <div className="text-[11px] text-slate-400">
              {hasAnalysis ? 'Profiled · AI Report Ready' : 'Profiled Locally'}
            </div>
          </div>
        ) : (
          <div className="text-slate-400">
            No dataset loaded. Upload a CSV or Excel file to begin.
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[280px] lg:border-r lg:border-slate-800">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[272px] max-w-[85vw]">{navContent}</div>
        </div>
      )}
    </>
  );
}
