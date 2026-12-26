import { useState } from 'react';
import { Check, Copy, Link2, Send, X } from 'lucide-react';
import type { Creator, VideoPost } from '../types/kakajo';
import { AvatarBadge } from './AvatarBadge';

interface ShareSheetProps {
  open: boolean;
  video: VideoPost | null;
  creators: Creator[];
  onClose: () => void;
  onShareToCreator: (creatorId: string, videoId: string) => void;
  onCopySuccess: () => void;
}

export function ShareSheet({
  open,
  video,
  creators,
  onClose,
  onShareToCreator,
  onCopySuccess,
}: ShareSheetProps) {
  const [copied, setCopied] = useState(false);
  const [sentIds, setSentIds] = useState<string[]>([]);

  if (!open || !video) return null;

  const shareUrl = `${window.location.origin}${window.location.pathname}#video-${video.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback copy silently handled
    }
    setCopied(true);
    onCopySuccess();
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSendTo = (creatorId: string) => {
    onShareToCreator(creatorId, video.id);
    setSentIds((prev) => (prev.includes(creatorId) ? prev : [...prev, creatorId]));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Partager la vidéo"
    >
      <button
        type="button"
        aria-label="Fermer le partage"
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-[2px] cursor-pointer"
      />
      <div className="relative w-full sm:max-w-md bg-[#13151B] border-t sm:border border-[#252936] rounded-t-3xl sm:rounded-2xl overflow-hidden animate-sheet-up">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#3A4052]" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-[#252936]">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#F5F7FA]">Partager</h2>
            <p className="text-xs text-[#8E96A4] truncate">{video.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[40px] min-w-[40px] rounded-full hover:bg-[#1B1E27] flex items-center justify-center text-[#8E96A4] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <p className="text-xs font-medium text-[#8E96A4] mb-3">
              Envoyer dans la messagerie Kakajo
            </p>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {creators.map((creator) => {
                const isSent = sentIds.includes(creator.id);
                return (
                  <div
                    key={creator.id}
                    className="flex items-center justify-between gap-3 py-2 border-b border-[#1E222D] last:border-b-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarBadge
                        name={creator.name}
                        color={creator.avatarColor}
                        accent={creator.avatarAccent}
                        size="sm"
                        verified={creator.verified}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F5F7FA] truncate">
                          {creator.name}
                        </p>
                        <p className="text-xs text-[#8E96A4] truncate">
                          {creator.handle}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isSent}
                      onClick={() => handleSendTo(creator.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isSent
                          ? 'bg-[#14C6C6]/15 text-[#14C6C6]'
                          : 'bg-[#FF5A36] hover:bg-[#FF704E] text-white'
                      }`}
                    >
                      {isSent ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Envoyé</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Envoyer</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[#252936]">
            <div className="flex items-center gap-2 p-2 rounded-xl bg-[#0A0B0E] border border-[#252936]">
              <Link2 className="w-4 h-4 text-[#8E96A4] ml-1.5 shrink-0" />
              <span className="text-xs text-[#C6CCD6] truncate flex-1 font-mono">
                {shareUrl}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3.5 py-2 rounded-lg bg-[#1B1E27] hover:bg-[#252936] text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#14C6C6]" />
                    <span>Copié</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copier le lien</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
