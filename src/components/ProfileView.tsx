import { useState } from 'react';
import {
  Bell,
  Bookmark,
  FileSpreadsheet,
  Film,
  Heart,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { UserProfile, VideoPost } from '../types/kakajo';
import { formatCompactCount, formatDuration } from '../utils/format';
import { AvatarBadge } from './AvatarBadge';

interface ProfileViewProps {
  profile: UserProfile;
  videos: VideoPost[];
  likedVideoIds: string[];
  bookmarkedVideoIds: string[];
  followedCount: number;
  totalLikes: number;
  topAffinityCategory: string;
  onOpenVideo: (videoId: string) => void;
  onDeleteVideo: (videoId: string) => void;
  onUpdateProfile: (
    patch: Partial<Pick<UserProfile, 'name' | 'handle' | 'bio' | 'avatarColor' | 'avatarAccent'>>
  ) => void;
  unreadActivityCount?: number;
  onOpenActivity?: () => void;
  onOpenProjectDeliverables: () => void;
  onResetDemo: () => void;
}

const AVATAR_PRESETS = [
  { color: '#FF5A36', accent: '#14C6C6' },
  { color: '#14C6C6', accent: '#0A0B0E' },
  { color: '#E86A3B', accent: '#13151B' },
  { color: '#27B8B8', accent: '#1B1E27' },
];

export function ProfileView({
  profile,
  videos,
  likedVideoIds,
  bookmarkedVideoIds,
  followedCount,
  totalLikes,
  topAffinityCategory,
  onOpenVideo,
  onDeleteVideo,
  onUpdateProfile,
  unreadActivityCount = 0,
  onOpenActivity,
  onOpenProjectDeliverables,
  onResetDemo,
}: ProfileViewProps) {
  const [activeTab, setActiveTab] = useState<'videos' | 'saved' | 'liked'>('videos');
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftHandle, setDraftHandle] = useState(profile.handle);
  const [draftBio, setDraftBio] = useState(profile.bio);
  const [draftColor, setDraftColor] = useState(profile.avatarColor);
  const [draftAccent, setDraftAccent] = useState(profile.avatarAccent);

  const myVideos = videos.filter((v) => v.creatorId === profile.id);
  const savedVideos = videos.filter((v) => bookmarkedVideoIds.includes(v.id));
  const likedVideos = videos.filter((v) => likedVideoIds.includes(v.id));

  const currentList =
    activeTab === 'videos'
      ? myVideos
      : activeTab === 'saved'
        ? savedVideos
        : likedVideos;

  const openEditor = () => {
    setDraftName(profile.name);
    setDraftHandle(profile.handle);
    setDraftBio(profile.bio);
    setDraftColor(profile.avatarColor);
    setDraftAccent(profile.avatarAccent);
    setEditing(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    const cleanHandle = draftHandle.trim().startsWith('@')
      ? draftHandle.trim()
      : `@${draftHandle.trim() || 'utilisateur'}`;
    onUpdateProfile({
      name: draftName.trim(),
      handle: cleanHandle,
      bio: draftBio.trim(),
      avatarColor: draftColor,
      avatarAccent: draftAccent,
    });
    setEditing(false);
  };

  return (
    <div className="flex-1 min-h-screen bg-[#0A0B0E] pb-24 lg:pb-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-10 space-y-8">
        {/* Profile Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <AvatarBadge
              name={profile.name}
              color={profile.avatarColor}
              accent={profile.avatarAccent}
              size="xl"
              ring
            />
            <div className="space-y-2 max-w-lg">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#F5F7FA]">
                  {profile.name}
                </h1>
                <p className="text-sm text-[#8E96A4]">{profile.handle}</p>
              </div>
              <p className="text-sm text-[#D6DCE5] leading-relaxed">
                {profile.bio}
              </p>
              <p className="text-xs text-[#8E96A4]">
                Affinité principale :{' '}
                <span className="text-[#14C6C6] font-medium">{topAffinityCategory}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenActivity && (
              <button
                type="button"
                onClick={onOpenActivity}
                className="px-4 py-2.5 rounded-xl bg-[#171A23] hover:bg-[#222634] border border-[#252936] text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Bell className="w-4 h-4 text-[#FF5A36]" />
                <span>Activité</span>
                {unreadActivityCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF5A36] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadActivityCount}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={openEditor}
              className="px-4 py-2.5 rounded-xl bg-[#171A23] hover:bg-[#222634] border border-[#252936] text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-4 h-4" />
              <span>Modifier</span>
            </button>
            <button
              type="button"
              onClick={onOpenProjectDeliverables}
              className="px-4 py-2.5 rounded-xl bg-[#14C6C6]/15 hover:bg-[#14C6C6]/25 text-sm font-medium text-[#14C6C6] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Budget &amp; Planning</span>
            </button>
          </div>
        </div>

        {/* Clean Tabular Stats Strip */}
        <div className="grid grid-cols-3 gap-4 py-5 border-y border-[#1F232E] max-w-xl">
          <div>
            <p className="text-xl sm:text-2xl font-bold font-display text-white tabular-nums">
              {formatCompactCount(profile.followingCountBase + followedCount)}
            </p>
            <p className="text-xs text-[#8E96A4] mt-0.5">Abonnements</p>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold font-display text-white tabular-nums">
              {formatCompactCount(profile.followersCount)}
            </p>
            <p className="text-xs text-[#8E96A4] mt-0.5">Abonnés</p>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold font-display text-white tabular-nums">
              {formatCompactCount(totalLikes)}
            </p>
            <p className="text-xs text-[#8E96A4] mt-0.5">J’aime</p>
          </div>
        </div>

        {/* Interactive Profile Content Tabs */}
        <div className="space-y-6">
          <div className="flex items-center gap-6 border-b border-[#1F232E]">
            <button
              type="button"
              onClick={() => setActiveTab('videos')}
              className={`pb-3 inline-flex items-center gap-2 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'videos'
                  ? 'border-[#FF5A36] text-white'
                  : 'border-transparent text-[#8E96A4] hover:text-white'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Vidéos</span>
              <span className="text-xs font-mono tabular-nums text-[#7E8696]">
                {myVideos.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`pb-3 inline-flex items-center gap-2 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'saved'
                  ? 'border-[#14C6C6] text-white'
                  : 'border-transparent text-[#8E96A4] hover:text-white'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Favoris</span>
              <span className="text-xs font-mono tabular-nums text-[#7E8696]">
                {savedVideos.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('liked')}
              className={`pb-3 inline-flex items-center gap-2 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'liked'
                  ? 'border-[#FF5A36] text-white'
                  : 'border-transparent text-[#8E96A4] hover:text-white'
              }`}
            >
              <Heart className="w-4 h-4" />
              <span>Aimées</span>
              <span className="text-xs font-mono tabular-nums text-[#7E8696]">
                {likedVideos.length}
              </span>
            </button>
          </div>

          {currentList.length === 0 ? (
            <div className="py-16 rounded-2xl bg-[#13151B] border border-[#252936] text-center space-y-2 px-4">
              <p className="text-base font-medium text-[#F5F7FA]">
                {activeTab === 'videos'
                  ? 'Vous n’avez pas encore publié de vidéo'
                  : activeTab === 'saved'
                    ? 'Aucun favori enregistré'
                    : 'Aucune vidéo aimée pour l’instant'}
              </p>
              <p className="text-sm text-[#8E96A4]">
                {activeTab === 'videos'
                  ? 'Utilisez le bouton Créer (+) pour publier votre première vidéo verticale.'
                  : 'Explorez le fil pour enregistrer ou aimer vos créations favorites.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {currentList.map((video) => (
                <div key={video.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onOpenVideo(video.id)}
                    className="w-full relative aspect-[9/14] rounded-2xl overflow-hidden bg-[#13151B] text-left cursor-pointer block"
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
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-mono text-white tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Play className="w-3 h-3 fill-white" />
                        {formatCompactCount(video.views)}
                      </span>
                      <span>{formatDuration(video.durationSec)}</span>
                    </div>
                  </button>
                  {video.isUserCreated && activeTab === 'videos' && (
                    <button
                      type="button"
                      onClick={() => onDeleteVideo(video.id)}
                      aria-label="Supprimer la vidéo"
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/60 hover:bg-[#FF5A36] text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <p className="text-xs font-medium text-[#E4E8EE] mt-2 line-clamp-1">
                    {video.title}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-6 border-t border-[#1F232E] flex justify-end">
          <button
            type="button"
            onClick={onResetDemo}
            className="text-xs text-[#8E96A4] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser le prototype</span>
          </button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Modifier le profil"
        >
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px] cursor-pointer"
          />
          <form
            onSubmit={handleSaveProfile}
            className="relative w-full max-w-md rounded-2xl bg-[#13151B] border border-[#252936] p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Modifier le profil</h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#1B1E27] flex items-center justify-center text-[#8E96A4] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <AvatarBadge
                name={draftName || 'A'}
                color={draftColor}
                accent={draftAccent}
                size="lg"
              />
              <div className="flex items-center gap-2">
                {AVATAR_PRESETS.map((preset) => {
                  const selected =
                    draftColor === preset.color && draftAccent === preset.accent;
                  return (
                    <button
                      key={preset.color + preset.accent}
                      type="button"
                      onClick={() => {
                        setDraftColor(preset.color);
                        setDraftAccent(preset.accent);
                      }}
                      className={`w-8 h-8 rounded-full cursor-pointer ring-2 transition-transform ${
                        selected ? 'ring-white scale-110' : 'ring-transparent'
                      }`}
                      style={{
                        background: `radial-gradient(circle at 30% 25%, ${preset.color}, ${preset.accent} 130%)`,
                      }}
                      aria-label="Choisir ce style d’avatar"
                    />
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="prof-name" className="text-xs font-medium text-[#8E96A4] block">
                Nom affiché
              </label>
              <input
                id="prof-name"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={40}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0A0B0E] border border-[#252936] text-sm text-white focus:border-[#14C6C6] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="prof-handle" className="text-xs font-medium text-[#8E96A4] block">
                Identifiant
              </label>
              <input
                id="prof-handle"
                type="text"
                value={draftHandle}
                onChange={(e) => setDraftHandle(e.target.value)}
                maxLength={32}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0A0B0E] border border-[#252936] text-sm text-white focus:border-[#14C6C6] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="prof-bio" className="text-xs font-medium text-[#8E96A4] block">
                Bio
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
                maxLength={160}
                className="w-full p-3.5 rounded-xl bg-[#0A0B0E] border border-[#252936] text-sm text-white focus:border-[#14C6C6] focus:outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2.5 rounded-xl bg-[#1B1E27] hover:bg-[#252936] text-sm font-medium text-white cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#FF5A36] hover:bg-[#FF704E] text-sm font-semibold text-white cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
