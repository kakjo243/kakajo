import { useCallback, useEffect, useMemo, useState } from 'react';
import { INITIAL_STATE, SEED_CREATORS } from '../data/seedData';
import type {
  ActivityItem,
  ChatMessage,
  CommentItem,
  Creator,
  KakajoState,
  UserProfile,
  VideoCategory,
  VideoPost,
} from '../types/kakajo';

const STORAGE_KEY = 'kakajo_app_state_v1';

function loadInitialState(): KakajoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<KakajoState>;
    if (!parsed || !Array.isArray(parsed.videos) || !parsed.profile) {
      return INITIAL_STATE;
    }
    return {
      ...INITIAL_STATE,
      ...parsed,
      profile: { ...INITIAL_STATE.profile, ...parsed.profile },
      videos: parsed.videos.filter((v) => !v.videoUrl?.startsWith('blob:')).length
        ? parsed.videos.map((v) =>
            v.videoUrl?.startsWith('blob:') ? { ...v, videoUrl: undefined } : v
          )
        : INITIAL_STATE.videos,
      activities: Array.isArray(parsed.activities) ? parsed.activities : INITIAL_STATE.activities,
      categoryAffinity: parsed.categoryAffinity ?? INITIAL_STATE.categoryAffinity,
      watchHistorySec: parsed.watchHistorySec ?? {},
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function useKakajoStore() {
  const [state, setState] = useState<KakajoState>(loadInitialState);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const serializable: KakajoState = {
        ...state,
        // Never persist ephemeral object URLs into localStorage.
        videos: state.videos.map((video) =>
          video.videoUrl?.startsWith('blob:')
            ? { ...video, videoUrl: undefined }
            : video
        ),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota issues safely.
    }
  }, [state]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const creatorById = useMemo(() => {
    const map = new Map<string, Creator>();
    for (const c of SEED_CREATORS) {
      map.set(c.id, c);
    }
    // Include current user as a creator lookup for user-published videos.
    map.set(state.profile.id, {
      id: state.profile.id,
      name: state.profile.name,
      handle: state.profile.handle,
      bio: state.profile.bio,
      avatarColor: state.profile.avatarColor,
      avatarAccent: state.profile.avatarAccent,
      verified: false,
      followers: state.profile.followersCount,
      following: state.profile.followingCountBase + state.followedCreatorIds.length,
      likes: state.videos
        .filter((v) => v.creatorId === state.profile.id)
        .reduce((acc, v) => acc + v.likes, 0),
    });
    return map;
  }, [state.profile, state.followedCreatorIds.length, state.videos]);

  const toggleLike = useCallback((videoId: string, forceLike = false) => {
    setState((prev) => {
      const alreadyLiked = prev.likedVideoIds.includes(videoId);
      if (forceLike && alreadyLiked) return prev;
      const target = prev.videos.find((v) => v.id === videoId);
      const nextLikedIds = alreadyLiked
        ? prev.likedVideoIds.filter((id) => id !== videoId)
        : [...prev.likedVideoIds, videoId];
      const delta = alreadyLiked ? -1 : 1;

      const nextAffinity = { ...prev.categoryAffinity };
      if (target && !alreadyLiked) {
        nextAffinity[target.category] = (nextAffinity[target.category] ?? 0) + 2;
      }

      return {
        ...prev,
        likedVideoIds: nextLikedIds,
        categoryAffinity: nextAffinity,
        videos: prev.videos.map((v) =>
          v.id === videoId ? { ...v, likes: Math.max(0, v.likes + delta) } : v
        ),
      };
    });
  }, []);

  const toggleBookmark = useCallback(
    (videoId: string) => {
      setState((prev) => {
        const alreadySaved = prev.bookmarkedVideoIds.includes(videoId);
        const target = prev.videos.find((v) => v.id === videoId);
        const nextAffinity = { ...prev.categoryAffinity };
        if (target && !alreadySaved) {
          nextAffinity[target.category] = (nextAffinity[target.category] ?? 0) + 3;
        }
        return {
          ...prev,
          bookmarkedVideoIds: alreadySaved
            ? prev.bookmarkedVideoIds.filter((id) => id !== videoId)
            : [...prev.bookmarkedVideoIds, videoId],
          categoryAffinity: nextAffinity,
          videos: prev.videos.map((v) =>
            v.id === videoId
              ? { ...v, bookmarks: Math.max(0, v.bookmarks + (alreadySaved ? -1 : 1)) }
              : v
          ),
        };
      });
    },
    []
  );

  const toggleFollow = useCallback((creatorId: string) => {
    if (creatorId === 'me') return;
    const creator = SEED_CREATORS.find((c) => c.id === creatorId);
    setState((prev) => {
      const isFollowing = prev.followedCreatorIds.includes(creatorId);
      const nextActivities: ActivityItem[] =
        !isFollowing && creator
          ? [
              {
                id: `act-${Date.now()}`,
                type: 'follow',
                actorId: prev.profile.id,
                actorName: prev.profile.name,
                actorHandle: prev.profile.handle,
                avatarColor: prev.profile.avatarColor,
                avatarAccent: prev.profile.avatarAccent,
                message: `Vous suivez désormais ${creator.name}.`,
                createdAt: new Date().toISOString(),
                read: true,
              },
              ...prev.activities.slice(0, 39),
            ]
          : prev.activities;
      return {
        ...prev,
        followedCreatorIds: isFollowing
          ? prev.followedCreatorIds.filter((id) => id !== creatorId)
          : [...prev.followedCreatorIds, creatorId],
        activities: nextActivities,
      };
    });
  }, []);

  const recordWatchProgress = useCallback((videoId: string, seconds: number) => {
    setState((prev) => {
      const current = prev.watchHistorySec[videoId] ?? 0;
      if (seconds <= current + 5) return prev;
      const target = prev.videos.find((v) => v.id === videoId);
      const nextAffinity = { ...prev.categoryAffinity };
      if (target) {
        nextAffinity[target.category] = (nextAffinity[target.category] ?? 0) + 0.5;
      }
      return {
        ...prev,
        watchHistorySec: { ...prev.watchHistorySec, [videoId]: seconds },
        categoryAffinity: nextAffinity,
      };
    });
  }, []);

  const incrementShareCount = useCallback((videoId: string) => {
    setState((prev) => ({
      ...prev,
      videos: prev.videos.map((v) =>
        v.id === videoId ? { ...v, shares: v.shares + 1 } : v
      ),
    }));
  }, []);

  const addComment = useCallback(
    (videoId: string, text: string, replyToName?: string) => {
      const clean = text.trim();
      if (!clean) return;
      setState((prev) => {
        const newComment: CommentItem = {
          id: `c-${Date.now()}`,
          videoId,
          authorId: prev.profile.id,
          authorName: prev.profile.name,
          authorHandle: prev.profile.handle,
          avatarColor: prev.profile.avatarColor,
          avatarAccent: prev.profile.avatarAccent,
          text: clean,
          createdAt: new Date().toISOString(),
          likes: 0,
          replyToName,
          isMine: true,
        };
        const targetVideo = prev.videos.find((v) => v.id === videoId);
        const newActivity: ActivityItem = {
          id: `act-${Date.now()}`,
          type: 'comment',
          actorId: prev.profile.id,
          actorName: prev.profile.name,
          actorHandle: prev.profile.handle,
          avatarColor: prev.profile.avatarColor,
          avatarAccent: prev.profile.avatarAccent,
          message: targetVideo
            ? `Vous avez commenté « ${targetVideo.title} ».`
            : 'Vous avez publié un commentaire.',
          createdAt: new Date().toISOString(),
          read: true,
          videoId,
        };
        return {
          ...prev,
          comments: [newComment, ...prev.comments],
          activities: [newActivity, ...prev.activities.slice(0, 39)],
        };
      });
      showToast('Commentaire publié');
    },
    [showToast]
  );

  const toggleCommentLike = useCallback((commentId: string) => {
    setState((prev) => ({
      ...prev,
      comments: prev.comments.map((c) => {
        if (c.id !== commentId) return c;
        const liked = Boolean(c.likedByMe);
        return {
          ...c,
          likedByMe: !liked,
          likes: Math.max(0, c.likes + (liked ? -1 : 1)),
        };
      }),
    }));
  }, []);

  const deleteComment = useCallback((commentId: string) => {
    setState((prev) => ({
      ...prev,
      comments: prev.comments.filter((c) => c.id !== commentId),
    }));
  }, []);

  const publishVideo = useCallback(
    (payload: {
      title: string;
      description: string;
      hashtags: string[];
      category: Exclude<VideoCategory, 'Tout'>;
      durationSec: number;
      posterUrl: string;
      videoUrl?: string;
      visibility: 'public' | 'followers';
      allowComments: boolean;
      fallbackGradient: string;
    }): VideoPost => {
      const newVideo: VideoPost = {
        id: `vid-user-${Date.now()}`,
        creatorId: state.profile.id,
        title: payload.title.trim(),
        description: payload.description.trim(),
        hashtags: payload.hashtags,
        category: payload.category,
        durationSec: payload.durationSec,
        soundLabel: `Son original — ${state.profile.name}`,
        posterUrl: payload.posterUrl,
        videoUrl: payload.videoUrl,
        createdAt: new Date().toISOString(),
        views: 1,
        likes: 0,
        shares: 0,
        bookmarks: 0,
        isLongForm: payload.durationSec >= 90,
        visibility: payload.visibility,
        allowComments: payload.allowComments,
        fallbackGradient: payload.fallbackGradient,
        isUserCreated: true,
      };
      setState((prev) => ({
        ...prev,
        videos: [newVideo, ...prev.videos],
      }));
      showToast('Vidéo publiée dans votre fil et votre profil');
      return newVideo;
    },
    [state.profile.id, state.profile.name, showToast]
  );

  const deleteUserVideo = useCallback(
    (videoId: string) => {
      setState((prev) => ({
        ...prev,
        videos: prev.videos.filter((v) => v.id !== videoId),
        likedVideoIds: prev.likedVideoIds.filter((id) => id !== videoId),
        bookmarkedVideoIds: prev.bookmarkedVideoIds.filter((id) => id !== videoId),
      }));
      showToast('Publication supprimée');
    },
    [showToast]
  );

  const startOrGetConversation = useCallback((participantId: string): string => {
    const existingId = `conv-${participantId}`;
    setState((prev) => {
      if (prev.conversations.some((c) => c.participantId === participantId)) {
        return prev;
      }
      return {
        ...prev,
        conversations: [
          {
            id: existingId,
            participantId,
            unreadCount: 0,
            updatedAt: new Date().toISOString(),
          },
          ...prev.conversations,
        ],
      };
    });
    return existingId;
  }, []);

  const markConversationRead = useCallback((conversationId: string) => {
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      ),
    }));
  }, []);

  const sendMessage = useCallback(
    (conversationId: string, text: string, sharedVideoId?: string) => {
      const clean = text.trim();
      if (!clean && !sharedVideoId) return;
      const now = new Date().toISOString();
      const newMessage: ChatMessage = {
        id: `m-${Date.now()}`,
        conversationId,
        senderId: 'me',
        text: clean || 'Regarde cette vidéo sur Kakajo',
        createdAt: now,
        sharedVideoId,
      };
      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, newMessage],
        conversations: prev.conversations
          .map((c) =>
            c.id === conversationId ? { ...c, updatedAt: now, unreadCount: 0 } : c
          )
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
      }));
    },
    []
  );

  const shareVideoToCreator = useCallback(
    (creatorId: string, videoId: string) => {
      const convId = `conv-${creatorId}`;
      const now = new Date().toISOString();
      const newMessage: ChatMessage = {
        id: `m-${Date.now()}`,
        conversationId: convId,
        senderId: 'me',
        text: 'Je te partage cette vidéo 👇',
        createdAt: now,
        sharedVideoId: videoId,
      };
      setState((prev) => {
        const exists = prev.conversations.some((c) => c.id === convId);
        const nextConversations = exists
          ? prev.conversations.map((c) =>
              c.id === convId ? { ...c, updatedAt: now } : c
            )
          : [
              {
                id: convId,
                participantId: creatorId,
                unreadCount: 0,
                updatedAt: now,
              },
              ...prev.conversations,
            ];
        return {
          ...prev,
          conversations: nextConversations.sort(
            (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          ),
          messages: [...prev.messages, newMessage],
          videos: prev.videos.map((v) =>
            v.id === videoId ? { ...v, shares: v.shares + 1 } : v
          ),
        };
      });
      const creator = SEED_CREATORS.find((c) => c.id === creatorId);
      showToast(`Envoyé à ${creator?.name ?? 'ce créateur'}`);
    },
    [showToast]
  );

  const updateProfile = useCallback(
    (patch: Partial<Pick<UserProfile, 'name' | 'handle' | 'bio' | 'avatarColor' | 'avatarAccent'>>) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
        },
      }));
      showToast('Profil mis à jour');
    },
    [showToast]
  );

  const markActivityRead = useCallback((activityId: string) => {
    setState((prev) => ({
      ...prev,
      activities: prev.activities.map((a) =>
        a.id === activityId ? { ...a, read: true } : a
      ),
    }));
  }, []);

  const markAllActivitiesRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activities: prev.activities.map((a) => ({ ...a, read: true })),
    }));
    showToast('Toutes les notifications sont marquées comme lues');
  }, [showToast]);

  const unreadActivityCount = useMemo(
    () => state.activities.filter((a) => !a.read).length,
    [state.activities]
  );

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    showToast('Données de démonstration réinitialisées');
  }, [showToast]);

  const totalUnreadMessages = useMemo(
    () => state.conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [state.conversations]
  );

  const totalMyLikes = useMemo(
    () =>
      state.videos
        .filter((v) => v.creatorId === state.profile.id)
        .reduce((sum, v) => sum + v.likes, 0) + 8640,
    [state.videos, state.profile.id]
  );

  const topAffinityCategory = useMemo(() => {
    const entries = Object.entries(state.categoryAffinity);
    if (!entries.length) return 'Danse';
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  }, [state.categoryAffinity]);

  return {
    state,
    creators: SEED_CREATORS,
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
  };
}
