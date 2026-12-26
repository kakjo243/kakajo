import {
  Bell,
  Compass,
  FileSpreadsheet,
  Home,
  MessageCircle,
  Plus,
  User,
} from 'lucide-react';
import type { AppTab } from '../types/kakajo';

interface NavBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  unreadCount: number;
  unreadActivityCount?: number;
  onOpenActivity?: () => void;
}

export function KakajoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="9" fill="#13151B" />
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8"
        stroke="#252936"
        strokeWidth="1.5"
      />
      <path d="M10 8V24" stroke="#F5F7FA" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M14 16L22.5 8.5"
        stroke="#FF5A36"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M14 16L22.5 23.5"
        stroke="#14C6C6"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DesktopSidebar({
  activeTab,
  onSelectTab,
  unreadCount,
  unreadActivityCount = 0,
  onOpenActivity,
}: NavBarProps) {
  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { id: 'feed', label: 'Accueil', icon: Home },
    { id: 'discover', label: 'Découvrir', icon: Compass },
    { id: 'create', label: 'Créer', icon: Plus },
    { id: 'messages', label: 'Messages', icon: MessageCircle, badge: unreadCount },
    { id: 'profile', label: 'Profil', icon: User },
  ];

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-60 xl:w-64 shrink-0 h-screen sticky top-0 bg-[#0A0B0E] border-r border-[#1F232E] px-5 py-6 justify-between z-30">
      <div className="space-y-8">
        <button
          type="button"
          onClick={() => onSelectTab('feed')}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <KakajoMark size={32} />
          <span className="font-display text-2xl font-extrabold tracking-tight text-[#F5F7FA] whitespace-nowrap">
            Kakajo
          </span>
        </button>

        <nav className="space-y-1.5" aria-label="Navigation principale">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isCreate = item.id === 'create';

            if (isCreate) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab('create')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer whitespace-nowrap mt-3 mb-3 ${
                    isActive
                      ? 'bg-[#FF704E] text-white'
                      : 'bg-[#FF5A36] hover:bg-[#FF704E] text-white'
                  }`}
                >
                  <Icon className="w-5 h-5 stroke-[2.4]" />
                  <span>Publier une vidéo</span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#171A22] text-white'
                    : 'text-[#8E96A4] hover:text-[#F5F7FA] hover:bg-[#13151B]'
                }`}
              >
                <span className="flex items-center gap-3.5">
                  <Icon
                    className={`w-5 h-5 ${
                      isActive ? 'text-[#14C6C6] stroke-[2.4]' : 'stroke-[1.9]'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF5A36] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {onOpenActivity && (
          <button
            type="button"
            onClick={onOpenActivity}
            className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium text-[#8E96A4] hover:text-[#F5F7FA] hover:bg-[#13151B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-3.5">
              <Bell className="w-5 h-5 stroke-[1.9]" />
              <span>Activité</span>
            </span>
            {unreadActivityCount > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF5A36] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                {unreadActivityCount}
              </span>
            )}
          </button>
        )}
      </div>

      <div className="pt-5 border-t border-[#1F232E] space-y-2">
        <button
          type="button"
          onClick={() => onSelectTab('project')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'project'
              ? 'bg-[#171A22] text-[#14C6C6]'
              : 'text-[#8E96A4] hover:text-[#F5F7FA] hover:bg-[#13151B]'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 shrink-0" />
          <span>Budget &amp; Planning</span>
        </button>
        <p className="px-3.5 text-xs text-[#677080]">
          Prototype interactif · Données locales
        </p>
      </div>
    </aside>
  );
}

export function MobileBottomNav({ activeTab, onSelectTab, unreadCount }: NavBarProps) {
  const isFeed = activeTab === 'feed';

  return (
    <nav
      aria-label="Navigation mobile"
      className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t pb-safe ${
        isFeed
          ? 'bg-[#0A0B0E]/92 backdrop-blur-md border-white/10'
          : 'bg-[#0D0F14]/95 backdrop-blur-md border-[#252936]'
      }`}
    >
      <div className="grid grid-cols-5 items-center h-14 max-w-lg mx-auto px-1">
        <button
          type="button"
          onClick={() => onSelectTab('feed')}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
        >
          <Home
            className={`w-5 h-5 ${
              activeTab === 'feed'
                ? 'text-white stroke-[2.5]'
                : 'text-[#8E96A4] stroke-[1.8]'
            }`}
          />
          <span
            className={`text-[10px] font-medium tracking-tight whitespace-nowrap ${
              activeTab === 'feed' ? 'text-white' : 'text-[#8E96A4]'
            }`}
          >
            Accueil
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('discover')}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
        >
          <Compass
            className={`w-5 h-5 ${
              activeTab === 'discover'
                ? 'text-[#14C6C6] stroke-[2.5]'
                : 'text-[#8E96A4] stroke-[1.8]'
            }`}
          />
          <span
            className={`text-[10px] font-medium tracking-tight whitespace-nowrap ${
              activeTab === 'discover' ? 'text-[#14C6C6]' : 'text-[#8E96A4]'
            }`}
          >
            Découvrir
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('create')}
          aria-label="Créer une vidéo"
          className="min-h-[44px] flex items-center justify-center cursor-pointer"
        >
          <span className="relative inline-flex items-center justify-center w-12 h-8 rounded-xl bg-[#FF5A36] text-white active:scale-95 transition-transform shadow-sm shadow-[#FF5A36]/25">
            <span
              aria-hidden="true"
              className="absolute -left-1 top-1 bottom-1 w-1.5 rounded-l-md bg-[#14C6C6] -z-10"
            />
            <Plus className="w-5 h-5 stroke-[2.8]" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('messages')}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer relative"
        >
          <span className="relative">
            <MessageCircle
              className={`w-5 h-5 ${
                activeTab === 'messages'
                  ? 'text-[#14C6C6] stroke-[2.5]'
                  : 'text-[#8E96A4] stroke-[1.8]'
              }`}
            />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#FF5A36] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </span>
          <span
            className={`text-[10px] font-medium tracking-tight whitespace-nowrap ${
              activeTab === 'messages' ? 'text-[#14C6C6]' : 'text-[#8E96A4]'
            }`}
          >
            Messages
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
        >
          <User
            className={`w-5 h-5 ${
              activeTab === 'profile' || activeTab === 'project'
                ? 'text-[#14C6C6] stroke-[2.5]'
                : 'text-[#8E96A4] stroke-[1.8]'
            }`}
          />
          <span
            className={`text-[10px] font-medium tracking-tight whitespace-nowrap ${
              activeTab === 'profile' || activeTab === 'project'
                ? 'text-[#14C6C6]'
                : 'text-[#8E96A4]'
            }`}
          >
            Profil
          </span>
        </button>
      </div>
    </nav>
  );
}
