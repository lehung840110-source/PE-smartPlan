import React from 'react';
import {
  Printer,
  Wand2,
  Images,
  Presentation,
  Users,
  FileText,
  Menu,
} from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  canUsePresentation: boolean;
  canUseStudentPicker: boolean;
  onOpenStudentPicker: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  sidebarOpen,
  onToggleSidebar,
  canUsePresentation,
  canUseStudentPicker,
  onOpenStudentPicker,
}) => {
  const fourthItem = canUsePresentation
    ? {
        id: 'tab-presentation',
        label: 'Trình chiếu',
        icon: Presentation,
        isActive: !sidebarOpen && activeTab === 'tab-presentation',
        onClick: () => setActiveTab('tab-presentation'),
      }
    : canUseStudentPicker
    ? {
        id: 'student-picker',
        label: 'Gọi tên HS',
        icon: Users,
        isActive: false,
        onClick: onOpenStudentPicker,
      }
    : {
        id: 'tab-extract',
        label: 'Mẫu GA',
        icon: FileText,
        isActive: !sidebarOpen && activeTab === 'tab-extract',
        onClick: () => setActiveTab('tab-extract'),
      };

  const navItems = [
    {
      id: 'tab-export',
      label: 'Xem & In',
      icon: Printer,
      isActive: !sidebarOpen && activeTab === 'tab-export',
      onClick: () => setActiveTab('tab-export'),
    },
    {
      id: 'tab-generator',
      label: 'Soạn GA',
      icon: Wand2,
      isActive: !sidebarOpen && activeTab === 'tab-generator',
      onClick: () => setActiveTab('tab-generator'),
    },
    {
      id: 'tab-img-library',
      label: 'Ảnh SGK',
      icon: Images,
      isActive: !sidebarOpen && (activeTab === 'tab-img-library' || activeTab === 'tab-scan'),
      onClick: () => setActiveTab('tab-img-library'),
    },
    fourthItem,
    {
      id: 'menu',
      label: 'Danh mục',
      icon: Menu,
      isActive: sidebarOpen,
      onClick: onToggleSidebar,
    },
  ];

  return (
    <nav
      aria-label="Điều hướng nhanh điện thoại"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-safe no-print"
    >
      <div className="grid grid-cols-5 items-stretch">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`relative min-h-[54px] pt-2 pb-1.5 px-1 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer active:scale-95 ${
                item.isActive
                  ? 'text-emerald-700 font-extrabold'
                  : 'text-slate-500 hover:text-slate-800 font-semibold'
              }`}
            >
              {item.isActive && (
                <span className="absolute top-0 left-3 right-3 h-0.5 bg-emerald-600 rounded-b-full" />
              )}
              <Icon className={`w-5 h-5 shrink-0 ${item.isActive ? 'text-emerald-600' : 'text-slate-500'}`} />
              <span className="text-[10px] leading-tight tracking-tight truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
