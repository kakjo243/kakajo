/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { ActivityDrawer } from './components/ActivityDrawer';
import { CommentsDrawer } from './components/CommentsDrawer';
import { CreateView } from './components/CreateView';
import { CreatorProfileModal } from './components/CreatorProfileModal';
import { DiscoverView } from './components/DiscoverView';
import { MessagesView } from './components/MessagesView';
import { DesktopSidebar, MobileBottomNav } from './components/NavBar';
import { ProfileView } from './components/ProfileView';
import { ProjectDeliverablesView } from './components/ProjectDeliverablesView';
import { ShareSheet } from './components/ShareSheet';
import { VideoFeed } from './components/VideoFeed';
import { useKakajoStore } from './hooks/useKakajoStore';
import type { AppTab, VideoPost } from './types/kakajo';

export default function App() {
  const {
    state,
    creators,
    creatorById,
    toast,
    showToast,
    totalUnreadMessages,
    unreadActivityCount,
    totalMyLikes,
    topAffinityCategory,
    toggleLike,
    toggleBookmark,
    toggleFollow,
    recordWatchProgress,
    incrementShareCount,
    addComment,
    toggleCommentLike,
    deleteComment,
    publishVideo,
    deleteUserVideo,
    startOrGetConversation,
    markConversationRead,
    sendMessage,
    shareVideoToCreator,
    updateProfile,
    markActivityRead,
    markAllActivitiesRead,
    resetDemoData,
  } = useKakajoStore();

  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [discoverQuery, setDiscoverQuery] = useState('');
  const [commentsVideo, setCommentsVideo] = useState<VideoPost | null>(null);
  const [shareVideo, setShareVideo] = useState<VideoPost | null>(null);
  const [selectedCreatorId, setSelectedCreatorId] = useState<string | null>(null);
  const [activityOpen, setActivityOpen] = useState(false);

  const commentsCountByVideo = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of state.comments) {
      counts[c.videoId] = (counts[c.videoId] ?? 0) + 1;
    }
    return counts;
  }, [state.comments]);

  const activeComments = useMemo(
    () =>
      commentsVideo
        ? state.comments.filter((c) => c.videoId === commentsVideo.id)
        : [],
    [state.comments, commentsVideo]
  );

  const selectedCreator = selectedCreatorId
    ? creatorById.get(selectedCreatorId) ?? null
    : null;

  const openVideoInFeed = (videoId: string) => {
    setSelectedVideoId(videoId);
    setActiveTab('feed');
  };

  const openCreatorProfile = (creatorId: string) => {
    if (creatorId === 'me') {
      setActiveTab('profile');
      return;
    }
    setSelectedCreatorId(creatorId);
  };

  const handleMessageCreator = (creatorId: string) => {
    startOrGetConversation(creatorId);
    setActiveTab('messages');
  };

  const handleSelectHashtag = (tag: string) => {
    setDiscoverQuery(tag);
    setActiveTab('discover');
  };

  const handlePublish = (payload: Parameters<typeof publishVideo>[0]) => {
    const created = publishVideo(payload);
    setSelectedVideoId(created.id);
    setActiveTab('feed');
  };

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-[#F5F7FA] flex">
      {/* Desktop Left Navigation Rail */}
      <DesktopSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadCount={totalUnreadMessages}
        unreadActivityCount={unreadActivityCount}
        onOpenActivity={() => setActivityOpen(true)}
      />

      {/* Primary Workspace Viewport */}
      <main className="flex-1 min-w-0 flex flex-col">
        {activeTab === 'feed' && (
          <VideoFeed
            videos={state.videos}
            creatorById={creatorById}
            likedVideoIds={state.likedVideoIds}
            bookmarkedVideoIds={state.bookmarkedVideoIds}
            followedCreatorIds={state.followedCreatorIds}
            commentsCountByVideo={commentsCountByVideo}
            initialVideoId={selectedVideoId}
            topAffinityCategory={topAffinityCategory}
            onClearInitialVideo={() => setSelectedVideoId(null)}
            onToggleLike={toggleLike}
            onToggleBookmark={toggleBookmark}
            onToggleFollow={toggleFollow}
            onOpenComments={(video) => setCommentsVideo(video)}
            onOpenShare={(video) => setShareVideo(video)}
            onOpenCreator={openCreatorProfile}
            onWatchProgress={recordWatchProgress}
            onSelectHashtag={handleSelectHashtag}
          />
        )}

        {activeTab === 'discover' && (
          <DiscoverView
            key={discoverQuery || 'all'}
            videos={state.videos}
            creatorById={creatorById}
            bookmarkedVideoIds={state.bookmarkedVideoIds}
            initialSearchQuery={discoverQuery}
            onClearInitialSearch={() => setDiscoverQuery('')}
            onOpenVideo={openVideoInFeed}
            onOpenCreator={openCreatorProfile}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === 'create' && (
          <CreateView
            profileName={state.profile.name}
            profileHandle={state.profile.handle}
            onPublish={handlePublish}
          />
        )}

        {activeTab === 'messages' && (
          <MessagesView
            conversations={state.conversations}
            messages={state.messages}
            creators={creators}
            creatorById={creatorById}
            videos={state.videos}
            onSendMessage={sendMessage}
            onStartConversation={startOrGetConversation}
            onMarkRead={markConversationRead}
            onOpenVideo={openVideoInFeed}
            onOpenCreator={openCreatorProfile}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={state.profile}
            videos={state.videos}
            likedVideoIds={state.likedVideoIds}
            bookmarkedVideoIds={state.bookmarkedVideoIds}
            followedCount={state.followedCreatorIds.length}
            totalLikes={totalMyLikes}
            topAffinityCategory={topAffinityCategory}
            unreadActivityCount={unreadActivityCount}
            onOpenActivity={() => setActivityOpen(true)}
            onOpenVideo={openVideoInFeed}
            onDeleteVideo={deleteUserVideo}
            onUpdateProfile={updateProfile}
            onOpenProjectDeliverables={() => setActiveTab('project')}
            onResetDemo={resetDemoData}
          />
        )}

        {activeTab === 'project' && (
          <ProjectDeliverablesView
            onBackToFeed={() => setActiveTab('feed')}
            onExportSuccess={() => showToast('Export CSV téléchargé')}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadCount={totalUnreadMessages}
      />

      {/* Comments Bottom Sheet / Side Drawer */}
      <CommentsDrawer
        open={Boolean(commentsVideo)}
        videoTitle={commentsVideo?.title ?? ''}
        allowComments={commentsVideo?.allowComments ?? true}
        comments={activeComments}
        onClose={() => setCommentsVideo(null)}
        onAddComment={(text, replyToName) => {
          if (commentsVideo) addComment(commentsVideo.id, text, replyToName);
        }}
        onToggleLike={toggleCommentLike}
        onDelete={deleteComment}
        onOpenCreator={(creatorId) => {
          setCommentsVideo(null);
          openCreatorProfile(creatorId);
        }}
      />

      {/* Share Sheet */}
      <ShareSheet
        open={Boolean(shareVideo)}
        video={shareVideo}
        creators={creators}
        onClose={() => setShareVideo(null)}
        onShareToCreator={shareVideoToCreator}
        onCopySuccess={() => {
          if (shareVideo) incrementShareCount(shareVideo.id);
          showToast('Lien copié dans le presse-papiers');
        }}
      />

      {/* Consultable Creator Profile Modal */}
      <CreatorProfileModal
        creator={selectedCreator}
        videos={state.videos}
        isFollowing={
          selectedCreator
            ? state.followedCreatorIds.includes(selectedCreator.id)
            : false
        }
        onClose={() => setSelectedCreatorId(null)}
        onToggleFollow={toggleFollow}
        onMessageCreator={handleMessageCreator}
        onOpenVideo={openVideoInFeed}
      />

      {/* Activity & Notifications Drawer */}
      <ActivityDrawer
        open={activityOpen}
        activities={state.activities}
        onClose={() => setActivityOpen(false)}
        onMarkRead={markActivityRead}
        onMarkAllRead={markAllActivitiesRead}
        onOpenVideo={openVideoInFeed}
        onOpenCreator={openCreatorProfile}
      />

      {/* Subtle Transient Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-[#1B1E27]/95 backdrop-blur-md border border-[#2D3344] text-sm font-medium text-white shadow-xl animate-toast whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
