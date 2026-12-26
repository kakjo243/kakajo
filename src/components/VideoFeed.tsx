import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Heart,
  ListVideo,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Plus,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Creator, VideoPost } from '../types/kakajo';
import { formatCompactCount, formatDuration } from '../utils/format';
import { AvatarBadge } from './AvatarBadge';

interface VideoFeedProps {
  videos: VideoPost[];
  creatorById: Map<string, Creator>;
  likedVideoIds: string[];
  bookmarkedVideoIds: string[];
  followedCreatorIds: string[];
  commentsCountByVideo: Record<string, number>;
  initialVideoId?: string | null;
  topAffinityCategory: string;
  onClearInitialVideo?: () => void;
  onToggleLike: (videoId: string, forceLike?: boolean) => void;
  onToggleBookmark: (videoId: string) => void;
  onToggleFollow: (creatorId: string) => void;
  onOpenComments: (video: VideoPost) => void;
  onOpenShare: (video: VideoPost) => void;
  onOpenCreator: (creatorId: string) => void;
  onWatchProgress: (videoId: string, seconds: number) => void;
  onSelectHashtag: (tag: string) => void;
}

interface HeartBurst {
  id: number;
  x: number;
  y: number;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 2] as const;

export function VideoFeed({
  videos,
  creatorById,
  likedVideoIds,
  bookmarkedVideoIds,
  followedCreatorIds,
  commentsCountByVideo,
  initialVideoId,
  topAffinityCategory,
  onClearInitialVideo,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onOpenComments,
  onOpenShare,
  onOpenCreator,
  onWatchProgress,
  onSelectHashtag,
}: VideoFeedProps) {
  const [feedMode, setFeedMode] = useState<'forYou' | 'following'>('forYou');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [progressByVideo, setProgressByVideo] = useState<Record<string, number>>({});
  const [seekTarget, setSeekTarget] = useState<{ videoId: string; sec: number; seq: number } | null>(null);
  const [openChapterVideoId, setOpenChapterVideoId] = useState<string | null>(null);
  const [expandedDescIds, setExpandedDescIds] = useState<string[]>([]);
  const [heartBursts, setHeartBursts] = useState<Array<HeartBurst & { videoId: string }>>([]);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [pauseFeedback, setPauseFeedback] = useState<'play' | 'pause' | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastTapRef = useRef<{ time: number; videoId: string }>({ time: 0, videoId: '' });
  const burstCounterRef = useRef(0);
  const isPlayingRef = useRef(isPlaying);
  const lastReportedProgressRef = useRef<Record<string, number>>({});

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const displayedVideos = useMemo(() => {
    if (feedMode === 'following') {
      return videos.filter(
        (v) => followedCreatorIds.includes(v.creatorId) || v.isUserCreated
      );
    }
    // Progressive ordering: user-published clips first, then boosted by category affinity
    const userClips = videos.filter((v) => v.isUserCreated);
    const others = videos.filter((v) => !v.isUserCreated);
    return [...userClips, ...others];
  }, [videos, feedMode, followedCreatorIds]);

  const activeVideo = displayedVideos[activeIndex] ?? null;

  // Jump to requested video from Discover / Profile / Messages
  useEffect(() => {
    if (!initialVideoId) return;
    setFeedMode('forYou');
    const idx = videos.findIndex((v) => v.id === initialVideoId);
    if (idx !== -1) {
      setActiveIndex(idx);
      setIsPlaying(true);
      const container = containerRef.current;
      if (container) {
        const slide = container.children[idx] as HTMLElement | undefined;
        slide?.scrollIntoView({ behavior: 'auto' });
      }
    }
    onClearInitialVideo?.();
  }, [initialVideoId, videos, onClearInitialVideo]);

  // Keep activeIndex in bounds when switching tabs
  useEffect(() => {
    if (activeIndex >= displayedVideos.length) {
      setActiveIndex(0);
    }
  }, [displayedVideos.length, activeIndex]);

  // Observe visible snap slide
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
              setIsPlaying(true);
            }
          }
        }
      },
      { root: container, threshold: 0.6 }
    );

    Array.from(container.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [displayedVideos.length, feedMode]);

  // Advance simulated timeline for active poster-backed video
  useEffect(() => {
    if (!activeVideo || !isPlaying || activeVideo.videoUrl) return;
    const videoId = activeVideo.id;
    const durationSec = activeVideo.durationSec;
    const tick = window.setInterval(() => {
      setProgressByVideo((prev) => {
        const current = prev[videoId] ?? 0;
        const next = current + 0.25 * playbackSpeed;
        const looped = next >= durationSec ? 0 : next;
        return { ...prev, [videoId]: looped };
      });
    }, 250);
    return () => window.clearInterval(tick);
  }, [activeVideo, isPlaying, playbackSpeed]);

  // Report watch progress to parent App outside of state updater functions
  const activeVideoId = activeVideo?.id ?? null;
  const activeElapsedSec = activeVideoId ? Math.floor(progressByVideo[activeVideoId] ?? 0) : 0;

  useEffect(() => {
    if (!activeVideoId || activeElapsedSec <= 0 || activeElapsedSec % 5 !== 0) return;
    if (lastReportedProgressRef.current[activeVideoId] === activeElapsedSec) return;
    lastReportedProgressRef.current[activeVideoId] = activeElapsedSec;
    onWatchProgress(activeVideoId, activeElapsedSec);
  }, [activeVideoId, activeElapsedSec, onWatchProgress]);

  const scrollToSlide = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(displayedVideos.length - 1, targetIdx));
      const container = containerRef.current;
      const slide = container?.children[clamped] as HTMLElement | undefined;
      slide?.scrollIntoView({ behavior: 'smooth' });
      setActiveIndex(clamped);
    },
    [displayedVideos.length]
  );

  // Keyboard navigation on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToSlide(activeIndex - 1);
      } else if (e.key === ' ' && activeVideo) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, activeVideo, scrollToSlide]);

  const triggerHeartBurst = (videoId: string, clientX: number, clientY: number, rect: DOMRect) => {
    const id = ++burstCounterRef.current;
    const x = Math.max(40, Math.min(rect.width - 40, clientX - rect.left));
    const y = Math.max(60, Math.min(rect.height - 80, clientY - rect.top));
    setHeartBursts((prev) => [...prev, { id, videoId, x, y }]);
    window.setTimeout(() => {
      setHeartBursts((prev) => prev.filter((b) => b.id !== id));
    }, 850);
    onToggleLike(videoId, true);
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>, videoId: string) => {
    const now = Date.now();
    const rect = e.currentTarget.getBoundingClientRect();
    if (
      lastTapRef.current.videoId === videoId &&
      now - lastTapRef.current.time < 280
    ) {
      triggerHeartBurst(videoId, e.clientX, e.clientY, rect);
      lastTapRef.current = { time: 0, videoId: '' };
      return;
    }
    lastTapRef.current = { time: now, videoId };
    window.setTimeout(() => {
      if (lastTapRef.current.time === now && lastTapRef.current.videoId === videoId) {
        const next = !isPlayingRef.current;
        setIsPlaying(next);
        setPauseFeedback(next ? 'play' : 'pause');
        window.setTimeout(() => setPauseFeedback(null), 500);
      }
    }, 240);
  };

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(playbackSpeed as (typeof SPEED_OPTIONS)[number]);
    setPlaybackSpeed(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
  };

  const toggleDescription = (videoId: string) => {
    setExpandedDescIds((prev) =>
      prev.includes(videoId) ? prev.filter((id) => id !== videoId) : [...prev, videoId]
    );
  };

  return (
    <div className="relative flex-1 h-[100dvh] bg-[#0A0B0E] flex items-center justify-center overflow-hidden">
      {/* Top Floating Feed Switcher */}
      <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-center pt-3 lg:pt-5 pointer-events-none">
        <div className="flex items-center gap-6 px-4 py-1.5 rounded-full bg-black/35 backdrop-blur-md pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              setFeedMode('following');
              setActiveIndex(0);
            }}
            className={`relative pb-1 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              feedMode === 'following'
                ? 'text-white'
                : 'text-white/65 hover:text-white'
            }`}
          >
            Suivis
            {feedMode === 'following' && (
              <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#14C6C6]" />
            )}
          </button>
          <span aria-hidden="true" className="w-px h-3.5 bg-white/25" />
          <button
            type="button"
            onClick={() => {
              setFeedMode('forYou');
              setActiveIndex(0);
            }}
            className={`relative pb-1 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              feedMode === 'forYou'
                ? 'text-white'
                : 'text-white/65 hover:text-white'
            }`}
          >
            Pour toi
            {feedMode === 'forYou' && (
              <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#FF5A36]" />
            )}
          </button>
        </div>
      </div>

      {/* Desktop contextual affinity hint */}
      <div className="hidden xl:flex flex-col gap-1 absolute left-6 bottom-6 z-20 max-w-[200px] text-xs text-[#8E96A4] pointer-events-none">
        <span>Affinité active</span>
        <span className="text-[#F5F7FA] font-medium">{topAffinityCategory}</span>
      </div>

      {/* Empty Following State */}
      {displayedVideos.length === 0 ? (
        <div className="max-w-sm px-6 text-center space-y-4">
          <h2 className="text-xl font-semibold text-white">
            Aucun créateur suivi pour l’instant
          </h2>
          <p className="text-sm text-[#8E96A4] leading-relaxed">
            Abonnez-vous aux créateurs dans « Pour toi » ou « Découvrir » pour retrouver leurs nouvelles vidéos ici.
          </p>
          <button
            type="button"
            onClick={() => setFeedMode('forYou')}
            className="px-5 py-2.5 rounded-xl bg-[#FF5A36] hover:bg-[#FF704E] text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            Explorer Pour toi
          </button>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
        >
          {displayedVideos.map((video, idx) => {
            const creator = creatorById.get(video.creatorId);
            const isLiked = likedVideoIds.includes(video.id);
            const isSaved = bookmarkedVideoIds.includes(video.id);
            const isFollowed = followedCreatorIds.includes(video.creatorId);
            const commentCount = commentsCountByVideo[video.id] ?? 0;
            const elapsed = progressByVideo[video.id] ?? 0;
            const progressPct = Math.min(100, (elapsed / Math.max(1, video.durationSec)) * 100);
            const isActiveSlide = idx === activeIndex;
            const isExpanded = expandedDescIds.includes(video.id);
            const videoBursts = heartBursts.filter((b) => b.videoId === video.id);
            const chapters = video.chapters ?? [];
            const activeChapter = chapters.reduce<typeof chapters[number] | null>(
              (acc, ch) => (elapsed >= ch.timeSec ? ch : acc),
              chapters[0] ?? null
            );
            const isChapterMenuOpen = openChapterVideoId === video.id;

            return (
              <section
                key={video.id}
                data-index={idx}
                className="w-full h-[100dvh] snap-start snap-always flex items-center justify-center lg:py-4 lg:px-6 relative"
              >
                <div className="relative w-full h-full lg:w-auto lg:aspect-[9/16] lg:max-h-[calc(100dvh-2rem)] lg:rounded-2xl overflow-hidden bg-[#13151B] shadow-2xl shadow-black/60 flex flex-col">
                  {/* Clickable / Double-tap video stage */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`${video.title} — toucher pour lire ou mettre en pause, double-cliquer pour aimer`}
                    onClick={(e) => handleStageClick(e, video.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setIsPlaying((p) => !p);
                    }}
                    className="relative flex-1 w-full h-full overflow-hidden cursor-pointer select-none"
                    style={{ background: video.fallbackGradient }}
                  >
                    {video.videoUrl ? (
                      <RealVideoPlayer
                        src={video.videoUrl}
                        active={isActiveSlide && isPlaying}
                        muted={isMuted}
                        speed={playbackSpeed}
                        seekRequest={
                          seekTarget && seekTarget.videoId === video.id
                            ? seekTarget
                            : null
                        }
                        onTimeUpdate={(sec) =>
                          setProgressByVideo((prev) => ({ ...prev, [video.id]: sec }))
                        }
                      />
                    ) : !imageErrors[video.id] ? (
                      <img
                        src={video.posterUrl}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setImageErrors((prev) => ({ ...prev, [video.id]: true }))
                        }
                        className={`absolute inset-0 w-full h-full object-cover ${
                          isActiveSlide && isPlaying ? 'animate-ken-burns' : ''
                        }`}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
                        <p className="text-lg font-display font-semibold text-white/80">
                          {video.title}
                        </p>
                      </div>
                    )}

                    {/* Contrast scrim for crisp readability */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/60 to-transparent pointer-events-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none"
                    />

                    {/* Subtle top-right playback utility controls */}
                    <div
                      className="absolute top-14 lg:top-4 right-3 flex items-center gap-2 z-20"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={cycleSpeed}
                        aria-label="Changer la vitesse de lecture"
                        className="h-9 px-2.5 rounded-lg bg-black/45 backdrop-blur-sm text-xs font-mono font-medium text-white hover:bg-black/65 transition-colors cursor-pointer tabular-nums"
                      >
                        {playbackSpeed}x
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsMuted((m) => !m)}
                        aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                        className="h-9 w-9 rounded-lg bg-black/45 backdrop-blur-sm text-white hover:bg-black/65 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4 text-[#14C6C6]" />
                        )}
                      </button>
                    </div>

                    {/* Paused overlay state */}
                    {isActiveSlide && (!isPlaying || pauseFeedback) && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white">
                          {pauseFeedback === 'play' ? (
                            <Play className="w-7 h-7 fill-white ml-0.5" />
                          ) : (
                            <Pause className="w-7 h-7 fill-white" />
                          )}
                        </div>
                      </div>
                    )}

                    {/* Double-tap heart burst animations */}
                    {videoBursts.map((burst) => (
                      <div
                        key={burst.id}
                        className="absolute pointer-events-none animate-heart-burst z-30"
                        style={{ left: burst.x, top: burst.y }}
                      >
                        <Heart className="w-24 h-24 fill-[#FF5A36] text-[#FF5A36] drop-shadow-lg" />
                      </div>
                    ))}
                  </div>

                  {/* Bottom Metadata Overlay */}
                  <div className="absolute bottom-[68px] lg:bottom-5 left-4 right-[76px] z-20 space-y-2.5 pointer-events-none">
                    <div className="flex items-center gap-2.5 pointer-events-auto">
                      <button
                        type="button"
                        onClick={() => onOpenCreator(video.creatorId)}
                        className="font-display font-bold text-[15px] text-white tracking-tight hover:text-[#14C6C6] transition-colors cursor-pointer truncate"
                      >
                        {creator?.handle ?? '@createur'}
                      </button>
                      <span aria-hidden="true" className="text-white/50 text-xs">
                        ·
                      </span>
                      <span className="text-xs text-white/80 font-medium">
                        {video.category}
                      </span>
                      {video.creatorId !== 'me' && (
                        <button
                          type="button"
                          onClick={() => onToggleFollow(video.creatorId)}
                          className={`ml-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            isFollowed
                              ? 'bg-white/15 text-[#14C6C6]'
                              : 'bg-[#FF5A36] hover:bg-[#FF704E] text-white'
                          }`}
                        >
                          {isFollowed ? 'Suivi' : 'Suivre'}
                        </button>
                      )}
                    </div>

                    <div className="pointer-events-auto">
                      <h2 className="text-[15px] font-semibold text-white leading-snug">
                        {video.title}
                      </h2>
                      <p
                        className={`text-[13px] text-white/85 leading-relaxed mt-0.5 ${
                          isExpanded ? '' : 'line-clamp-2'
                        }`}
                      >
                        {video.description}
                      </p>
                      {video.description.length > 90 && (
                        <button
                          type="button"
                          onClick={() => toggleDescription(video.id)}
                          className="text-xs font-medium text-white/70 hover:text-white mt-0.5 cursor-pointer"
                        >
                          {isExpanded ? 'Réduire' : 'Voir plus'}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pointer-events-auto">
                      {video.hashtags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => onSelectHashtag(tag)}
                          className="text-xs font-medium text-[#14C6C6] hover:underline cursor-pointer"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-white/80 min-w-0">
                      <Music2 className="w-3.5 h-3.5 shrink-0 text-[#FF5A36]" />
                      <span className="truncate">{video.soundLabel}</span>
                    </div>

                    {/* Seekable Long-Video Progress Scrubber + Chapters */}
                    <div className="pt-1 pointer-events-auto space-y-1.5 relative">
                      {chapters.length > 0 && (
                        <div className="relative flex items-center">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenChapterVideoId(isChapterMenuOpen ? null : video.id)
                            }
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/90 hover:text-[#14C6C6] bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-md transition-colors cursor-pointer max-w-full"
                          >
                            <ListVideo className="w-3.5 h-3.5 text-[#14C6C6] shrink-0" />
                            <span className="truncate">
                              {activeChapter?.label ?? 'Chapitres'}
                            </span>
                            <span className="font-mono text-white/60 tabular-nums shrink-0">
                              · {chapters.length}
                            </span>
                          </button>

                          {isChapterMenuOpen && (
                            <div className="absolute bottom-8 left-0 w-60 rounded-xl bg-[#13151B]/95 backdrop-blur-md border border-[#2A2F3E] p-1.5 shadow-xl z-40">
                              {chapters.map((chapter) => {
                                const isCurrent = activeChapter?.timeSec === chapter.timeSec;
                                return (
                                  <button
                                    key={chapter.timeSec}
                                    type="button"
                                    onClick={() => {
                                      setProgressByVideo((prev) => ({
                                        ...prev,
                                        [video.id]: chapter.timeSec,
                                      }));
                                      setSeekTarget((prev) => ({
                                        videoId: video.id,
                                        sec: chapter.timeSec,
                                        seq: (prev?.seq ?? 0) + 1,
                                      }));
                                      onWatchProgress(video.id, chapter.timeSec);
                                      setOpenChapterVideoId(null);
                                    }}
                                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                                      isCurrent
                                        ? 'bg-[#1F2533] text-[#14C6C6] font-semibold'
                                        : 'text-[#E4E8EE] hover:bg-[#1B1E27]'
                                    }`}
                                  >
                                    <span className="truncate">{chapter.label}</span>
                                    <span className="font-mono text-[11px] tabular-nums opacity-75 shrink-0">
                                      {formatDuration(chapter.timeSec)}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="relative flex items-center group">
                        <input
                          type="range"
                          min={0}
                          max={video.durationSec}
                          step={1}
                          value={Math.min(video.durationSec, Math.floor(elapsed))}
                          aria-label="Position dans la vidéo"
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setProgressByVideo((prev) => ({
                              ...prev,
                              [video.id]: val,
                            }));
                            setSeekTarget((prev) => ({
                              videoId: video.id,
                              sec: val,
                              seq: (prev?.seq ?? 0) + 1,
                            }));
                            onWatchProgress(video.id, val);
                          }}
                          className="w-full h-1.5 appearance-none bg-white/25 rounded-full cursor-pointer accent-[#FF5A36]"
                          style={{
                            background: `linear-gradient(to right, #FF5A36 0%, #14C6C6 ${progressPct}%, rgba(255,255,255,0.22) ${progressPct}%)`,
                          }}
                        />
                        {chapters.map((ch) => {
                          if (ch.timeSec === 0) return null;
                          const pct = Math.min(98, (ch.timeSec / Math.max(1, video.durationSec)) * 100);
                          return (
                            <span
                              key={ch.timeSec}
                              aria-hidden="true"
                              className="absolute top-1/2 -translate-y-1/2 w-1 h-2.5 rounded-full bg-white/85 pointer-events-none"
                              style={{ left: `${pct}%` }}
                            />
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-white/75 tabular-nums">
                        <span>
                          {formatDuration(elapsed)} / {formatDuration(video.durationSec)}
                        </span>
                        <span>{formatCompactCount(video.views)} vues</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Social Action Rail */}
                  <div className="absolute bottom-[74px] lg:bottom-6 right-2.5 z-20 flex flex-col items-center gap-4">
                    <div className="relative mb-1">
                      <button
                        type="button"
                        onClick={() => onOpenCreator(video.creatorId)}
                        aria-label={`Voir le profil de ${creator?.name ?? 'ce créateur'}`}
                        className="cursor-pointer block"
                      >
                        <AvatarBadge
                          name={creator?.name ?? 'Kakajo'}
                          color={creator?.avatarColor ?? '#FF5A36'}
                          accent={creator?.avatarAccent ?? '#13151B'}
                          size="md"
                          verified={creator?.verified}
                          ring
                        />
                      </button>
                      {video.creatorId !== 'me' && !isFollowed && (
                        <button
                          type="button"
                          onClick={() => onToggleFollow(video.creatorId)}
                          aria-label={`Suivre ${creator?.name ?? 'ce créateur'}`}
                          className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#FF5A36] text-white flex items-center justify-center ring-2 ring-[#0A0B0E] cursor-pointer hover:scale-105 transition-transform"
                        >
                          <Plus className="w-3 h-3 stroke-[3]" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLike(video.id)}
                      aria-label="J’aime"
                      className="flex flex-col items-center gap-1 min-w-[44px] min-h-[44px] justify-center cursor-pointer group"
                    >
                      <Heart
                        className={`w-7 h-7 transition-transform group-active:scale-90 drop-shadow ${
                          isLiked
                            ? 'fill-[#FF5A36] text-[#FF5A36]'
                            : 'text-white fill-white/10'
                        }`}
                      />
                      <span className="text-[11px] font-semibold text-white tabular-nums drop-shadow">
                        {formatCompactCount(video.likes)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenComments(video)}
                      aria-label="Commentaires"
                      className="flex flex-col items-center gap-1 min-w-[44px] min-h-[44px] justify-center cursor-pointer group"
                    >
                      <MessageCircle className="w-7 h-7 text-white fill-white/10 transition-transform group-active:scale-90 drop-shadow" />
                      <span className="text-[11px] font-semibold text-white tabular-nums drop-shadow">
                        {formatCompactCount(commentCount)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(video.id)}
                      aria-label="Enregistrer dans les favoris"
                      className="flex flex-col items-center gap-1 min-w-[44px] min-h-[44px] justify-center cursor-pointer group"
                    >
                      <Bookmark
                        className={`w-7 h-7 transition-transform group-active:scale-90 drop-shadow ${
                          isSaved
                            ? 'fill-[#14C6C6] text-[#14C6C6]'
                            : 'text-white fill-white/10'
                        }`}
                      />
                      <span className="text-[11px] font-semibold text-white tabular-nums drop-shadow">
                        {formatCompactCount(video.bookmarks)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenShare(video)}
                      aria-label="Partager"
                      className="flex flex-col items-center gap-1 min-w-[44px] min-h-[44px] justify-center cursor-pointer group"
                    >
                      <Share2 className="w-6 h-6 text-white transition-transform group-active:scale-90 drop-shadow" />
                      <span className="text-[11px] font-semibold text-white tabular-nums drop-shadow">
                        {formatCompactCount(video.shares)}
                      </span>
                    </button>

                    {/* Spinning vinyl disc indicator */}
                    <div
                      className={`w-9 h-9 rounded-full border-2 border-[#2A2F3E] flex items-center justify-center bg-[#0F1117] mt-1 ${
                        isActiveSlide && isPlaying ? 'animate-spin-slow' : ''
                      }`}
                      aria-hidden="true"
                    >
                      <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-[#FF5A36] to-[#14C6C6]" />
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Desktop vertical navigation arrows */}
      {displayedVideos.length > 1 && (
        <div className="hidden lg:flex flex-col gap-2.5 absolute right-6 top-1/2 -translate-y-1/2 z-20">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => scrollToSlide(activeIndex - 1)}
            aria-label="Vidéo précédente"
            className="w-11 h-11 rounded-full bg-[#13151B] border border-[#252936] hover:border-[#14C6C6] disabled:opacity-35 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={activeIndex === displayedVideos.length - 1}
            onClick={() => scrollToSlide(activeIndex + 1)}
            aria-label="Vidéo suivante"
            className="w-11 h-11 rounded-full bg-[#13151B] border border-[#252936] hover:border-[#FF5A36] disabled:opacity-35 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}

function RealVideoPlayer({
  src,
  active,
  muted,
  speed,
  seekRequest,
  onTimeUpdate,
}: {
  src: string;
  active: boolean;
  muted: boolean;
  speed: number;
  seekRequest: { sec: number; seq: number } | null;
  onTimeUpdate: (sec: number) => void;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !seekRequest) return;
    el.currentTime = Math.min(seekRequest.sec, el.duration || seekRequest.sec);
  }, [seekRequest]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = muted;
    el.playbackRate = speed;
    if (active) {
      el.play().catch(() => {
        // Autoplay restriction handled silently
      });
    } else {
      el.pause();
    }
  }, [active, muted, speed]);

  return (
    <video
      ref={ref}
      src={src}
      loop
      playsInline
      muted={muted}
      onTimeUpdate={(e) => onTimeUpdate(e.currentTarget.currentTime)}
      className="absolute inset-0 w-full h-full object-cover"
    />
  );
}
