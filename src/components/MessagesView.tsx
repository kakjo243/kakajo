import { useMemo, useState } from 'react';
import { ArrowLeft, Play, Plus, Search, Send, X } from 'lucide-react';
import type { ChatMessage, Conversation, Creator, VideoPost } from '../types/kakajo';
import { formatRelativeTime } from '../utils/format';
import { AvatarBadge } from './AvatarBadge';

interface MessagesViewProps {
  conversations: Conversation[];
  messages: ChatMessage[];
  creators: Creator[];
  creatorById: Map<string, Creator>;
  videos: VideoPost[];
  onSendMessage: (conversationId: string, text: string) => void;
  onStartConversation: (creatorId: string) => string;
  onMarkRead: (conversationId: string) => void;
  onOpenVideo: (videoId: string) => void;
  onOpenCreator: (creatorId: string) => void;
}

export function MessagesView({
  conversations,
  messages,
  creators,
  creatorById,
  videos,
  onSendMessage,
  onStartConversation,
  onMarkRead,
  onOpenVideo,
  onOpenCreator,
}: MessagesViewProps) {
  const [selectedConvId, setSelectedConvId] = useState<string | null>(
    conversations[0]?.id ?? null
  );
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  const videoById = useMemo(() => {
    const map = new Map<string, VideoPost>();
    videos.forEach((v) => map.set(v.id, v));
    return map;
  }, [videos]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...conversations]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter((conv) => {
        if (!q) return true;
        const c = creatorById.get(conv.participantId);
        return (
          c?.name.toLowerCase().includes(q) || c?.handle.toLowerCase().includes(q)
        );
      });
  }, [conversations, search, creatorById]);

  const activeConversation = conversations.find((c) => c.id === selectedConvId) ?? null;
  const activeParticipant = activeConversation
    ? creatorById.get(activeConversation.participantId) ?? null
    : null;

  const threadMessages = useMemo(
    () =>
      messages
        .filter((m) => m.conversationId === selectedConvId)
        .sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        ),
    [messages, selectedConvId]
  );

  const handleSelectConversation = (convId: string) => {
    setSelectedConvId(convId);
    setMobileShowThread(true);
    onMarkRead(convId);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConvId || !draft.trim()) return;
    onSendMessage(selectedConvId, draft);
    setDraft('');
  };

  const handleNewChat = (creatorId: string) => {
    const convId = onStartConversation(creatorId);
    setSelectedConvId(convId);
    setMobileShowThread(true);
    setShowNewModal(false);
  };

  return (
    <div className="flex-1 h-[100dvh] bg-[#0A0B0E] flex flex-col lg:flex-row pb-16 lg:pb-0 overflow-hidden">
      {/* Left Inbox Column */}
      <section
        className={`w-full lg:w-80 xl:w-96 border-r border-[#1F232E] flex flex-col bg-[#0D0F14] h-full ${
          mobileShowThread ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="px-5 pt-6 pb-4 space-y-4 border-b border-[#1F232E]">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold tracking-tight text-[#F5F7FA]">
              Messages
            </h1>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              aria-label="Nouveau message"
              className="w-10 h-10 rounded-xl bg-[#1B1E27] hover:bg-[#FF5A36] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-[#8E96A4] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une conversation"
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#13151B] border border-[#252936] text-sm text-white placeholder:text-[#7E8696] focus:border-[#14C6C6] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#1A1D26]">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#8E96A4]">
              Aucune conversation trouvée.
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const participant = creatorById.get(conv.participantId);
              const lastMessage = [...messages]
                .filter((m) => m.conversationId === conv.id)
                .sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                )[0];
              const isSelected = conv.id === selectedConvId;

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => handleSelectConversation(conv.id)}
                  className={`w-full px-5 py-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#171A23]' : 'hover:bg-[#13151B]'
                  }`}
                >
                  <AvatarBadge
                    name={participant?.name ?? 'Créateur'}
                    color={participant?.avatarColor ?? '#14C6C6'}
                    accent={participant?.avatarAccent ?? '#0A0B0E'}
                    size="md"
                    verified={participant?.verified}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F5F7FA] truncate">
                        {participant?.name ?? 'Créateur'}
                      </span>
                      <span className="text-[11px] text-[#7E8696] shrink-0">
                        {formatRelativeTime(conv.updatedAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-[#8E96A4] truncate">
                        {lastMessage
                          ? lastMessage.senderId === 'me'
                            ? `Vous : ${lastMessage.text}`
                            : lastMessage.text
                          : 'Commencez la discussion'}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF5A36] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Right Active Thread Column */}
      <section
        className={`flex-1 flex flex-col h-full bg-[#0A0B0E] ${
          mobileShowThread ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {!activeConversation || !activeParticipant ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <h2 className="text-lg font-semibold text-[#F5F7FA]">
              Sélectionnez une conversation
            </h2>
            <p className="text-sm text-[#8E96A4] max-w-sm">
              Échangez avec les créateurs Kakajo et partagez vos vidéos préférées directement dans le fil.
            </p>
          </div>
        ) : (
          <>
            <header className="px-4 sm:px-6 h-16 border-b border-[#1F232E] flex items-center justify-between gap-3 bg-[#0D0F14] shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Retour aux conversations"
                  className="lg:hidden w-9 h-9 rounded-lg hover:bg-[#1B1E27] flex items-center justify-center text-[#F5F7FA] cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCreator(activeParticipant.id)}
                  className="flex items-center gap-3 min-w-0 text-left hover:opacity-90 cursor-pointer"
                >
                  <AvatarBadge
                    name={activeParticipant.name}
                    color={activeParticipant.avatarColor}
                    accent={activeParticipant.avatarAccent}
                    size="sm"
                    verified={activeParticipant.verified}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F5F7FA] truncate">
                      {activeParticipant.name}
                    </p>
                    <p className="text-xs text-[#8E96A4] truncate">
                      {activeParticipant.handle}
                    </p>
                  </div>
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
              {threadMessages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-[#8E96A4]">
                  Dites bonjour à {activeParticipant.name}.
                </div>
              ) : (
                threadMessages.map((msg) => {
                  const isMe = msg.senderId === 'me';
                  const sharedVideo = msg.sharedVideoId
                    ? videoById.get(msg.sharedVideoId)
                    : undefined;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] sm:max-w-md rounded-2xl px-4 py-2.5 text-sm leading-relaxed space-y-2.5 ${
                          isMe
                            ? 'bg-[#FF5A36] text-white rounded-br-md'
                            : 'bg-[#171A23] text-[#F5F7FA] border border-[#252936] rounded-bl-md'
                        }`}
                      >
                        <p className="break-words">{msg.text}</p>
                        {sharedVideo && (
                          <button
                            type="button"
                            onClick={() => onOpenVideo(sharedVideo.id)}
                            className="w-full flex items-center gap-3 p-2 rounded-xl bg-black/25 hover:bg-black/40 transition-colors text-left cursor-pointer"
                          >
                            <div className="relative w-12 h-16 rounded-lg overflow-hidden shrink-0 bg-[#0A0B0E]">
                              <img
                                src={sharedVideo.posterUrl}
                                alt={sharedVideo.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                                <Play className="w-4 h-4 fill-white text-white" />
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-white line-clamp-2">
                                {sharedVideo.title}
                              </p>
                              <p className="text-[11px] text-white/75 mt-0.5">
                                Ouvrir la vidéo
                              </p>
                            </div>
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] text-[#7E8696] mt-1 px-1">
                        {formatRelativeTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="px-4 sm:px-6 py-3 border-t border-[#1F232E] bg-[#0D0F14] flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Écrire à ${activeParticipant.name}…`}
                className="flex-1 h-11 px-4 rounded-xl bg-[#171A23] border border-[#252936] text-sm text-white placeholder:text-[#7E8696] focus:border-[#14C6C6] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Envoyer le message"
                className="h-11 w-11 rounded-xl bg-[#14C6C6] hover:bg-[#2CDADA] disabled:opacity-40 disabled:cursor-not-allowed text-[#0A0B0E] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </section>

      {/* New Chat Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Nouvelle conversation"
        >
          <button
            type="button"
            onClick={() => setShowNewModal(false)}
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px] cursor-pointer"
          />
          <div className="relative w-full max-w-sm rounded-2xl bg-[#13151B] border border-[#252936] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#252936]">
              <h2 className="text-base font-semibold text-white">Nouveau message</h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#1B1E27] flex items-center justify-center text-[#8E96A4] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 space-y-1 max-h-80 overflow-y-auto">
              {creators.map((creator) => (
                <button
                  key={creator.id}
                  type="button"
                  onClick={() => handleNewChat(creator.id)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#1B1E27] text-left transition-colors cursor-pointer"
                >
                  <AvatarBadge
                    name={creator.name}
                    color={creator.avatarColor}
                    accent={creator.avatarAccent}
                    size="sm"
                    verified={creator.verified}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {creator.name}
                    </p>
                    <p className="text-xs text-[#8E96A4] truncate">{creator.handle}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
