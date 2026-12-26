import { MessageCircle, Play, X } from 'lucide-react';
import type { Creator, VideoPost } from '../types/kakajo';
import { formatCompactCount, formatDuration } from '../utils/format';
import { AvatarBadge } from './AvatarBadge';

interface CreatorProfileModalProps {
  creator: Creator | null;
  videos: VideoPost[];
  isFollowing: boolean;
  onClose: () => void;
  onToggleFollow: (creatorId: string) => void;
  onMessageCreator: (creatorId: string) => void;
  onOpenVideo: (videoId: string) => void;
}

export function CreatorProfileModal({
  creator,
  videos,
  isFollowing,
  onClose,
  onToggleFollow,
  onMessageCreator,
  onOpenVideo,
}: CreatorProfileModalProps) {
  if (!creator) return null;

  const creatorVideos = videos.filter((v) => v.creatorId === creator.id);
  const followerDisplay = creator.followers + (isFollowing ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Profil de ${creator.name}`}
    >
      <button
        type="button"
        aria-label="Fermer le profil créateur"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px] cursor-pointer"
      />

      <div className="relative w-full sm:max-w-2xl h-[88vh] sm:h-auto sm:max-h-[86vh] bg-[#13151B] border-t sm:border border-[#252936] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden animate-sheet-up">
        {/* Grab handle mobile */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#3A4052]" />
        </div>

        <header className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-[#252936] shrink-0">
          <span className="text-sm font-medium text-[#8E96A4] truncate">
            {creator.handle}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[40px] min-w-[40px] rounded-full hover:bg-[#1B1E27] flex items-center justify-center text-[#8E96A4] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <AvatarBadge
                name={creator.name}
                color={creator.avatarColor}
                accent={creator.avatarAccent}
                size="xl"
                verified={creator.verified}
                ring
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-white truncate">
                  {creator.name}
                </h2>
                <p className="text-sm text-[#8E96A4] truncate">{creator.handle}</p>
              </div>
            </div>

            {creator.id !== 'me' && (
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleFollow(creator.id)}
                  className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isFollowing
                      ? 'bg-[#1B1E27] hover:bg-[#252936] text-[#14C6C6] border border-[#2A3142]'
                      : 'bg-[#FF5A36] hover:bg-[#FF704E] text-white'
                  }`}
                >
                  {isFollowing ? 'Suivi' : 'Suivre'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMessageCreator(creator.id);
                    onClose();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#1B1E27] hover:bg-[#252936] border border-[#252936] text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#14C6C6]" />
                  <span>Message</span>
                </button>
              </div>
            )}
          </div>

          <p className="text-sm text-[#D6DCE5] leading-relaxed max-w-xl">
            {creator.bio}
          </p>

          <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#1F232E] max-w-md">
            <div>
              <p className="text-lg sm:text-xl font-bold font-display text-white tabular-nums">
                {formatCompactCount(creator.following)}
              </p>
              <p className="text-xs text-[#8E96A4] mt-0.5">Abonnements</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-bold font-display text-white tabular-nums">
                {formatCompactCount(followerDisplay)}
              </p>
              <p className="text-xs text-[#8E96A4] mt-0.5">Abonnés</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-bold font-display text-white tabular-nums">
                {formatCompactCount(creator.likes)}
              </p>
              <p className="text-xs text-[#8E96A4] mt-0.5">J’aime</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-semibold text-white">
                Vidéos publiées
              </h3>
              <span className="text-xs font-mono text-[#8E96A4] tabular-nums">
                {creatorVideos.length}
              </span>
            </div>

            {creatorVideos.length === 0 ? (
              <div className="py-10 rounded-xl bg-[#0D0F14] border border-[#1F232E] text-center text-sm text-[#8E96A4]">
                Aucune vidéo publiée pour le moment.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {creatorVideos.map((video) => (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => {
                      onOpenVideo(video.id);
                      onClose();
                    }}
                    className="group text-left space-y-2 cursor-pointer"
                  >
                    <div
                      className="relative aspect-[9/14] rounded-xl overflow-hidden bg-[#0A0B0E]"
                      style={{ background: video.fallbackGradient }}
                    >
                      <img
                        src={video.posterUrl}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"
                      />
                      <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono text-white tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Play className="w-3 h-3 fill-white" />
                          {formatCompactCount(video.views)}
                        </span>
                        <span>{formatDuration(video.durationSec)}</span>
                      </div>
                    </div>
                    <p className="text-xs font-medium text-[#E4E8EE] group-hover:text-[#14C6C6] transition-colors line-clamp-2 leading-snug">
                      {video.title}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
