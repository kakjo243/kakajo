import { useMemo, useState } from 'react';
import { Bookmark, Heart, Play, Search, TrendingUp, X } from 'lucide-react';
import { TRENDING_HASHTAGS, VIDEO_CATEGORIES } from '../data/seedData';
import type { Creator, VideoCategory, VideoPost } from '../types/kakajo';
import { formatCompactCount, formatDuration } from '../utils/format';

interface DiscoverViewProps {
  videos: VideoPost[];
  creatorById: Map<string, Creator>;
  bookmarkedVideoIds: string[];
  initialSearchQuery?: string;
  onClearInitialSearch?: () => void;
  onOpenVideo: (videoId: string) => void;
  onOpenCreator: (creatorId: string) => void;
  onToggleBookmark: (videoId: string) => void;
}

export function DiscoverView({
  videos,
  creatorById,
  bookmarkedVideoIds,
  initialSearchQuery = '',
  onClearInitialSearch,
  onOpenVideo,
  onOpenCreator,
  onToggleBookmark,
}: DiscoverViewProps) {
  const [query, setQuery] = useState(initialSearchQuery);
  const [category, setCategory] = useState<VideoCategory>('Tout');
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  // Sync incoming hashtag click from feed
  const activeQuery = query;

  const filteredVideos = useMemo(() => {
    const q = activeQuery.trim().toLowerCase().replace(/^#/, '');
    return videos.filter((video) => {
      if (category !== 'Tout' && video.category !== category) return false;
      if (!q) return true;
      const creator = creatorById.get(video.creatorId);
      const haystack = [
        video.title,
        video.description,
        video.category,
        creator?.name ?? '',
        creator?.handle ?? '',
        ...video.hashtags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [videos, activeQuery, category, creatorById]);

  const topTrending = useMemo(
    () => [...videos].sort((a, b) => b.views - a.views).slice(0, 3),
    [videos]
  );

  const handleClearSearch = () => {
    setQuery('');
    onClearInitialSearch?.();
  };

  return (
    <div className="flex-1 min-h-screen bg-[#0A0B0E] pb-24 lg:pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 space-y-8">
        {/* Header & Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
              Découvrir
            </h1>
            <p className="text-sm text-[#8E96A4] mt-1">
              Tendances, formats longs et nouveaux créateurs à suivre
            </p>
          </div>

          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-[#8E96A4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher une vidéo, un créateur ou #hashtag"
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#13151B] border border-[#252936] text-sm text-[#F5F7FA] placeholder:text-[#7E8696] focus:border-[#14C6C6] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Effacer la recherche"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg hover:bg-[#1B1E27] flex items-center justify-center text-[#8E96A4] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-[#1F232E]">
          {VIDEO_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 -mb-px cursor-pointer ${
                  active
                    ? 'border-[#FF5A36] text-white'
                    : 'border-transparent text-[#8E96A4] hover:text-[#F5F7FA]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Trending Hashtags */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7FA]">
            <TrendingUp className="w-4 h-4 text-[#14C6C6]" />
            <h2>Hashtags en hausse</h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
            {TRENDING_HASHTAGS.map((item) => {
              const selected = query.toLowerCase() === item.tag.toLowerCase();
              return (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => setQuery(selected ? '' : item.tag)}
                  className={`inline-flex items-baseline gap-1.5 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'text-[#FF5A36] font-semibold'
                      : 'text-[#C8D0DC] hover:text-[#14C6C6]'
                  }`}
                >
                  <span>#{item.tag}</span>
                  <span className="text-xs font-mono text-[#7C8594] tabular-nums">
                    {item.views}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editorial Top 3 Strip when no active search */}
        {!query.trim() && category === 'Tout' && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[#F5F7FA]">
              À la une cette semaine
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {topTrending.map((video, index) => {
                const creator = creatorById.get(video.creatorId);
                return (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => onOpenVideo(video.id)}
                    className="group relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-[4/3] rounded-2xl overflow-hidden bg-[#13151B] text-left cursor-pointer"
                    style={{ background: video.fallbackGradient }}
                  >
                    {!imageErrors[video.id] && (
                      <img
                        src={video.posterUrl}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setImageErrors((prev) => ({ ...prev, [video.id]: true }))
                        }
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-transparent"
                    />
                    <div className="relative h-full p-4 flex flex-col justify-between">
                      <span className="font-mono text-xs text-white/80 tabular-nums">
                        0{index + 1} · {formatDuration(video.durationSec)}
                      </span>
                      <div>
                        <p className="text-xs text-[#14C6C6] font-medium">
                          {creator?.name ?? 'Créateur'} · {formatCompactCount(video.views)} vues
                        </p>
                        <h3 className="text-base font-semibold text-white leading-snug mt-1 line-clamp-2">
                          {video.title}
                        </h3>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Main Video Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#F5F7FA]">
              {query.trim()
                ? `Résultats pour « ${query} »`
                : category === 'Tout'
                  ? 'Toutes les vidéos'
                  : category}
            </h2>
            <span className="text-xs font-mono text-[#8E96A4] tabular-nums">
              {filteredVideos.length} {filteredVideos.length <= 1 ? 'vidéo' : 'vidéos'}
            </span>
          </div>

          {filteredVideos.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-[#13151B] border border-[#252936] space-y-3 px-4">
              <p className="text-base font-medium text-[#F5F7FA]">
                Aucune vidéo ne correspond à cette recherche
              </p>
              <p className="text-sm text-[#8E96A4]">
                Essayez un autre mot-clé ou réinitialisez les filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('Tout');
                }}
                className="px-4 py-2 rounded-xl bg-[#1B1E27] hover:bg-[#252936] text-sm font-medium text-white cursor-pointer"
              >
                Tout afficher
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredVideos.map((video) => {
                const creator = creatorById.get(video.creatorId);
                const saved = bookmarkedVideoIds.includes(video.id);
                return (
                  <article key={video.id} className="group flex flex-col gap-2.5">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onOpenVideo(video.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onOpenVideo(video.id);
                      }}
                      className="relative aspect-[9/14] rounded-2xl overflow-hidden bg-[#13151B] cursor-pointer"
                      style={{ background: video.fallbackGradient }}
                    >
                      {!imageErrors[video.id] && (
                        <img
                          src={video.posterUrl}
                          alt={video.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImageErrors((prev) => ({ ...prev, [video.id]: true }))
                          }
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25"
                      />
                      <button
                        type="button"
                        aria-label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleBookmark(video.id);
                        }}
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-colors cursor-pointer"
                      >
                        <Bookmark
                          className={`w-4 h-4 ${
                            saved ? 'fill-[#14C6C6] text-[#14C6C6]' : 'text-white'
                          }`}
                        />
                      </button>

                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-mono text-white tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Play className="w-3 h-3 fill-white" />
                          {formatCompactCount(video.views)}
                        </span>
                        <span>{formatDuration(video.durationSec)}</span>
                      </div>
                    </div>

                    <div className="px-0.5 space-y-1">
                      <button
                        type="button"
                        onClick={() => onOpenVideo(video.id)}
                        className="text-sm font-medium text-[#F5F7FA] hover:text-[#14C6C6] transition-colors line-clamp-2 text-left leading-snug cursor-pointer"
                      >
                        {video.title}
                      </button>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#8E96A4]">
                        <button
                          type="button"
                          onClick={() => onOpenCreator(video.creatorId)}
                          className="truncate hover:text-[#14C6C6] transition-colors cursor-pointer text-left"
                        >
                          {creator?.handle ?? '@createur'}
                        </button>
                        <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                          <Heart className="w-3 h-3" />
                          {formatCompactCount(video.likes)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
