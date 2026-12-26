import { useMemo, useState } from 'react';
import {
  CheckCheck,
  Heart,
  MessageCircle,
  Share2,
  UserPlus,
  X,
} from 'lucide-react';
import type { ActivityItem, ActivityType } from '../types/kakajo';
import { formatRelativeTime } from '../utils/format';
import { AvatarBadge } from './AvatarBadge';

interface ActivityDrawerProps {
  open: boolean;
  activities: ActivityItem[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenVideo: (videoId: string) => void;
  onOpenCreator: (creatorId: string) => void;
}

function getActivityIcon(type: ActivityType) {
  switch (type) {
    case 'like':
      return <Heart className="w-3.5 h-3.5 fill-[#FF5A36] text-[#FF5A36]" />;
    case 'comment':
      return <MessageCircle className="w-3.5 h-3.5 text-[#14C6C6]" />;
    case 'follow':
      return <UserPlus className="w-3.5 h-3.5 text-[#14C6C6]" />;
    case 'share':
      return <Share2 className="w-3.5 h-3.5 text-[#FF5A36]" />;
  }
}

export function ActivityDrawer({
  open,
  activities,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onOpenVideo,
  onOpenCreator,
}: ActivityDrawerProps) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const unreadCount = useMemo(
    () => activities.filter((a) => !a.read).length,
    [activities]
  );

  const visibleActivities = useMemo(
    () => (filter === 'unread' ? activities.filter((a) => !a.read) : activities),
    [activities, filter]
  );

  if (!open) return null;

  const handleItemClick = (item: ActivityItem) => {
    if (!item.read) onMarkRead(item.id);
    if (item.videoId) {
      onOpenVideo(item.videoId);
      onClose();
    } else if (item.actorId !== 'me') {
      onOpenCreator(item.actorId);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Activité et notifications"
    >
      <button
        type="button"
        aria-label="Fermer l’activité"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
      />

      <div className="relative w-full lg:w-[400px] h-[78vh] lg:h-full bg-[#13151B] border-t lg:border-t-0 lg:border-l border-[#252936] rounded-t-3xl lg:rounded-none flex flex-col animate-sheet-up lg:animate-drawer-in">
        <div className="lg:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#3A4052]" />
        </div>

        <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#252936]">
          <div>
            <h2 className="text-base font-semibold text-[#F5F7FA]">Activité</h2>
            <p className="text-xs text-[#8E96A4] tabular-nums">
              {unreadCount === 0
                ? 'Tout est à jour'
                : `${unreadCount} ${unreadCount <= 1 ? 'non lue' : 'non lues'}`}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#14C6C6] hover:bg-[#1B1E27] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Tout lire</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="min-h-[40px] min-w-[40px] rounded-full hover:bg-[#1B1E27] flex items-center justify-center text-[#8E96A4] hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="px-5 py-2.5 border-b border-[#1E222D] flex items-center gap-4 text-xs font-medium">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'all'
                ? 'border-[#14C6C6] text-white'
                : 'border-transparent text-[#8E96A4] hover:text-white'
            }`}
          >
            Tout
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              filter === 'unread'
                ? 'border-[#FF5A36] text-white'
                : 'border-transparent text-[#8E96A4] hover:text-white'
            }`}
          >
            Non lus ({unreadCount})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#1C202B]">
          {visibleActivities.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
              <p className="text-sm font-medium text-[#F5F7FA]">
                {filter === 'unread'
                  ? 'Aucune notification non lue'
                  : 'Aucune activité récente'}
              </p>
              <p className="text-xs text-[#8E96A4] mt-1">
                Vos j’aime, commentaires et nouveaux abonnés apparaîtront ici.
              </p>
            </div>
          ) : (
            visibleActivities.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleItemClick(item)}
                className={`w-full px-5 py-4 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                  item.read ? 'hover:bg-[#181B24]' : 'bg-[#171B26] hover:bg-[#1D2230]'
                }`}
              >
                <AvatarBadge
                  name={item.actorName}
                  color={item.avatarColor}
                  accent={item.avatarAccent}
                  size="sm"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-sm text-[#E4E8EE] leading-snug break-words">
                    <span className="font-semibold text-white">{item.actorName}</span>{' '}
                    {item.message}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-[#8E96A4]">
                    {getActivityIcon(item.type)}
                    <span>{formatRelativeTime(item.createdAt)}</span>
                    {!item.read && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#FF5A36] font-medium">Nouveau</span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
