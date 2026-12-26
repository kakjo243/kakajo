import { useMemo, useState } from 'react';
import { Heart, Send, Trash2, X } from 'lucide-react';
import type { CommentItem } from '../types/kakajo';
import { formatCompactCount, formatRelativeTime } from '../utils/format';
import { AvatarBadge } from './AvatarBadge';

interface CommentsDrawerProps {
  open: boolean;
  videoTitle: string;
  allowComments: boolean;
  comments: CommentItem[];
  onClose: () => void;
  onAddComment: (text: string, replyToName?: string) => void;
  onToggleLike: (commentId: string) => void;
  onDelete: (commentId: string) => void;
  onOpenCreator?: (creatorId: string) => void;
}

export function CommentsDrawer({
  open,
  videoTitle,
  allowComments,
  comments,
  onClose,
  onAddComment,
  onToggleLike,
  onDelete,
  onOpenCreator,
}: CommentsDrawerProps) {
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent');
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);

  const sortedComments = useMemo(() => {
    const copy = [...comments];
    if (sortBy === 'popular') {
      copy.sort((a, b) => b.likes - a.likes);
    } else {
      copy.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return copy;
  }, [comments, sortBy]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddComment(draft, replyTo ?? undefined);
    setDraft('');
    setReplyTo(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Commentaires"
    >
      <button
        type="button"
        aria-label="Fermer les commentaires"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
      />

      <div className="relative w-full lg:w-[400px] h-[72vh] lg:h-full bg-[#13151B] border-t lg:border-t-0 lg:border-l border-[#252936] rounded-t-3xl lg:rounded-none flex flex-col animate-sheet-up lg:animate-drawer-in">
        {/* Grab handle mobile */}
        <div className="lg:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#3A4052]" />
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#252936]">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#F5F7FA] tabular-nums">
              {comments.length} {comments.length <= 1 ? 'commentaire' : 'commentaires'}
            </h2>
            <p className="text-xs text-[#8E96A4] truncate">{videoTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[40px] min-w-[40px] rounded-full hover:bg-[#1B1E27] flex items-center justify-center text-[#8E96A4] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-[#1E222D] flex items-center gap-4 text-xs font-medium">
          <button
            type="button"
            onClick={() => setSortBy('recent')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              sortBy === 'recent'
                ? 'border-[#14C6C6] text-white'
                : 'border-transparent text-[#8E96A4] hover:text-white'
            }`}
          >
            Récents
          </button>
          <button
            type="button"
            onClick={() => setSortBy('popular')}
            className={`pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              sortBy === 'popular'
                ? 'border-[#14C6C6] text-white'
                : 'border-transparent text-[#8E96A4] hover:text-white'
            }`}
          >
            Populaires
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {sortedComments.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10">
              <p className="text-sm font-medium text-[#F5F7FA]">
                Aucun commentaire pour le moment
              </p>
              <p className="text-xs text-[#8E96A4] mt-1">
                Lancez la discussion sous cette vidéo.
              </p>
            </div>
          ) : (
            sortedComments.map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <button
                  type="button"
                  disabled={!onOpenCreator || comment.authorId === 'me'}
                  onClick={() => onOpenCreator?.(comment.authorId)}
                  className={
                    onOpenCreator && comment.authorId !== 'me'
                      ? 'cursor-pointer shrink-0 self-start'
                      : 'shrink-0 self-start cursor-default'
                  }
                >
                  <AvatarBadge
                    name={comment.authorName}
                    color={comment.avatarColor}
                    accent={comment.avatarAccent}
                    size="sm"
                  />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      disabled={!onOpenCreator || comment.authorId === 'me'}
                      onClick={() => onOpenCreator?.(comment.authorId)}
                      className={`font-semibold text-[#F5F7FA] truncate ${
                        onOpenCreator && comment.authorId !== 'me'
                          ? 'hover:text-[#14C6C6] cursor-pointer'
                          : 'cursor-default'
                      }`}
                    >
                      {comment.authorName}
                    </button>
                    <span aria-hidden="true" className="text-[#565E6E]">
                      ·
                    </span>
                    <span className="text-[#8E96A4] shrink-0">
                      {formatRelativeTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-[#E4E8EE] leading-relaxed mt-1 break-words">
                    {comment.replyToName && (
                      <span className="text-[#14C6C6] font-medium mr-1.5">
                        @{comment.replyToName.replace(/\s+/g, '').toLowerCase()}
                      </span>
                    )}
                    {comment.text}
                  </p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-[#8E96A4]">
                    <button
                      type="button"
                      onClick={() => setReplyTo(comment.authorName)}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      Répondre
                    </button>
                    {comment.isMine && (
                      <button
                        type="button"
                        onClick={() => onDelete(comment.id)}
                        className="inline-flex items-center gap-1 hover:text-[#FF5A36] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Supprimer</span>
                      </button>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleLike(comment.id)}
                  aria-label="Aimer ce commentaire"
                  className="flex flex-col items-center justify-start gap-0.5 min-w-[36px] pt-1 cursor-pointer shrink-0"
                >
                  <Heart
                    className={`w-4 h-4 transition-transform active:scale-90 ${
                      comment.likedByMe
                        ? 'fill-[#FF5A36] text-[#FF5A36]'
                        : 'text-[#8E96A4] hover:text-white'
                    }`}
                  />
                  <span
                    className={`text-[11px] tabular-nums ${
                      comment.likedByMe ? 'text-[#FF5A36]' : 'text-[#8E96A4]'
                    }`}
                  >
                    {comment.likes > 0 ? formatCompactCount(comment.likes) : ''}
                  </span>
                </button>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-[#252936] px-4 py-3 pb-safe bg-[#0F1117]">
          {!allowComments ? (
            <p className="text-xs text-[#8E96A4] text-center py-2">
              Les commentaires sont désactivés pour cette publication.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2">
              {replyTo && (
                <div className="flex items-center justify-between text-xs text-[#14C6C6] px-1">
                  <span>Réponse à {replyTo}</span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="text-[#8E96A4] hover:text-white cursor-pointer"
                  >
                    Annuler
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Ajouter un commentaire…"
                  maxLength={320}
                  className="flex-1 h-11 px-4 rounded-xl bg-[#1B1E27] border border-[#2A2F3E] text-sm text-white placeholder:text-[#7E8696] focus:border-[#14C6C6] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Envoyer le commentaire"
                  className="h-11 w-11 rounded-xl bg-[#FF5A36] hover:bg-[#FF704E] disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
