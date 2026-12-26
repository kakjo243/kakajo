import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Film,
  Hash,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { GENERATED_POSTERS, VIDEO_CATEGORIES } from '../data/seedData';
import type { VideoCategory } from '../types/kakajo';
import { formatDuration, sanitizeHashtag } from '../utils/format';

interface CreateViewProps {
  profileName: string;
  profileHandle: string;
  onPublish: (payload: {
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
  }) => void;
}

const COVER_TEMPLATES = [
  {
    id: 'dance',
    label: 'Toits de Paris',
    url: GENERATED_POSTERS.dance,
    gradient: 'linear-gradient(160deg, #1b2838 0%, #2c1e24 55%, #0a0b0e 100%)',
    category: 'Danse' as const,
  },
  {
    id: 'music',
    label: 'Studio live',
    url: GENERATED_POSTERS.music,
    gradient: 'linear-gradient(160deg, #102a2e 0%, #2a1d14 60%, #0a0b0e 100%)',
    category: 'Musique' as const,
  },
  {
    id: 'surf',
    label: 'Côte basque',
    url: GENERATED_POSTERS.surf,
    gradient: 'linear-gradient(160deg, #3c221d 0%, #122d34 60%, #0a0b0e 100%)',
    category: 'Sport' as const,
  },
  {
    id: 'tech',
    label: 'Bureau créateur',
    url: GENERATED_POSTERS.tech,
    gradient: 'linear-gradient(160deg, #16242d 0%, #2e1d19 65%, #0a0b0e 100%)',
    category: 'Tech' as const,
  },
];

const PUBLISH_CATEGORIES = VIDEO_CATEGORIES.filter(
  (c): c is Exclude<VideoCategory, 'Tout'> => c !== 'Tout'
);

export function CreateView({
  profileName,
  profileHandle,
  onPublish,
}: CreateViewProps) {
  const [sourceMode, setSourceMode] = useState<'template' | 'upload' | 'camera'>('template');
  const [selectedTemplate, setSelectedTemplate] = useState(COVER_TEMPLATES[0]);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | undefined>(undefined);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState<number>(135);

  // Camera recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [hashtags, setHashtags] = useState<string[]>(['Kakajo', 'FormatLong']);
  const [category, setCategory] = useState<Exclude<VideoCategory, 'Tout'>>('Danse');
  const [visibility, setVisibility] = useState<'public' | 'followers'>('public');
  const [allowComments, setAllowComments] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const stopCameraStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => setRecordingSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCameraStream();
    const url = URL.createObjectURL(file);
    setUploadedVideoUrl(url);
    setUploadedFileName(file.name);
    setSourceMode('upload');

    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setDurationSec(Math.round(probe.duration));
      }
    };
  };

  const handleStartCamera = async () => {
    setCameraError(null);
    setSourceMode('camera');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', aspectRatio: 9 / 16 },
        audio: true,
      });
      streamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        await videoPreviewRef.current.play().catch(() => {});
      }
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const blobUrl = URL.createObjectURL(blob);
        setUploadedVideoUrl(blobUrl);
        setUploadedFileName('Capture caméra');
        setDurationSec(Math.max(10, recordingSec));
        stopCameraStream();
      };
      setRecordingSec(0);
      recorder.start();
      setIsRecording(true);
    } catch {
      setCameraError(
        'Accès caméra indisponible sur cet appareil ou dans cet environnement. Vous pouvez importer un fichier vidéo ou utiliser un visuel prêt à publier.'
      );
      setIsRecording(false);
    }
  };

  const handleStopCamera = () => {
    if (recorderRef.current && isRecording) {
      recorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const addHashtag = () => {
    const clean = sanitizeHashtag(tagInput);
    if (!clean) return;
    if (!hashtags.includes(clean) && hashtags.length < 6) {
      setHashtags((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Ajoutez un titre court avant de publier.');
      return;
    }
    setFormError(null);
    onPublish({
      title,
      description:
        description.trim() ||
        'Nouvelle vidéo verticale publiée directement depuis le studio Kakajo.',
      hashtags,
      category,
      durationSec,
      posterUrl: selectedTemplate.url,
      videoUrl: uploadedVideoUrl,
      visibility,
      allowComments,
      fallbackGradient: selectedTemplate.gradient,
    });
  };

  return (
    <div className="flex-1 min-h-screen bg-[#0A0B0E] pb-24 lg:pb-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Créer une vidéo
          </h1>
          <p className="text-sm text-[#8E96A4] mt-1">
            Importez un fichier, enregistrez en direct ou publiez un modèle de test dans le fil.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Vertical Preview Stage */}
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#13151B] border border-[#252936]">
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setIsRecording(false);
                  setSourceMode('template');
                }}
                className={`py-2 px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  sourceMode === 'template'
                    ? 'bg-[#1F2430] text-white'
                    : 'text-[#8E96A4] hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Modèle</span>
              </button>
              <label className="py-2 px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap text-[#8E96A4] hover:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-[#14C6C6]">
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <Upload className="w-3.5 h-3.5" />
                <span>Importer</span>
              </label>
              <button
                type="button"
                onClick={isRecording ? handleStopCamera : handleStartCamera}
                className={`py-2 px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  sourceMode === 'camera'
                    ? 'bg-[#FF5A36] text-white'
                    : 'text-[#8E96A4] hover:text-white'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-white" />
                    <span>Arrêter</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-3.5 h-3.5" />
                    <span>Filmer</span>
                  </>
                )}
              </button>
            </div>

            {cameraError && (
              <p className="text-xs text-[#FF8A6E] leading-relaxed bg-[#1A1314] border border-[#3E2421] rounded-xl p-3">
                {cameraError}
              </p>
            )}

            {/* Vertical 9:16 Live Preview */}
            <div
              className="relative aspect-[9/14] max-w-[340px] mx-auto w-full rounded-2xl overflow-hidden bg-[#13151B] border border-[#252936]"
              style={{ background: selectedTemplate.gradient }}
            >
              {isRecording ? (
                <video
                  ref={videoPreviewRef}
                  muted
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : uploadedVideoUrl ? (
                <video
                  src={uploadedVideoUrl}
                  controls
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <img
                  src={selectedTemplate.url}
                  alt={selectedTemplate.label}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}

              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none"
              />

              <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-xs font-mono text-white pointer-events-none">
                <span className="px-2 py-1 rounded-md bg-black/50 backdrop-blur-sm tabular-nums">
                  {isRecording
                    ? `REC ${formatDuration(recordingSec)}`
                    : formatDuration(durationSec)}
                </span>
                {uploadedFileName && !isRecording && (
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedVideoUrl(undefined);
                      setUploadedFileName(null);
                      setSourceMode('template');
                    }}
                    className="pointer-events-auto px-2 py-1 rounded-md bg-black/60 hover:bg-black/80 text-white text-[11px] font-sans cursor-pointer"
                  >
                    Retirer
                  </button>
                )}
              </div>

              <div className="absolute bottom-4 left-4 right-4 space-y-1.5 pointer-events-none">
                <p className="text-xs font-semibold text-white">
                  {profileHandle} · {category}
                </p>
                <p className="text-sm font-semibold text-white leading-snug line-clamp-2">
                  {title.trim() || `Aperçu de ${profileName}`}
                </p>
                <p className="text-xs text-white/80 line-clamp-2">
                  {description.trim() || 'Votre description s’affichera ici dans le fil vertical.'}
                </p>
                <p className="text-xs text-[#14C6C6] font-medium truncate">
                  {hashtags.map((t) => `#${t}`).join(' ')}
                </p>
              </div>
            </div>

            {/* Template Cover Selector */}
            {!uploadedVideoUrl && !isRecording && (
              <div className="grid grid-cols-4 gap-2 max-w-[340px] mx-auto">
                {COVER_TEMPLATES.map((tpl) => {
                  const active = selectedTemplate.id === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setSelectedTemplate(tpl);
                        setCategory(tpl.category);
                      }}
                      className={`relative aspect-[3/4] rounded-xl overflow-hidden cursor-pointer border-2 transition-colors ${
                        active ? 'border-[#FF5A36]' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={tpl.url}
                        alt={tpl.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {active && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#FF5A36] text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Publishing Details */}
          <div className="lg:col-span-7 space-y-6 bg-[#13151B] border border-[#252936] rounded-2xl p-5 sm:p-6">
            <div className="space-y-2">
              <label htmlFor="video-title" className="text-sm font-medium text-[#F5F7FA] block">
                Titre de la vidéo
              </label>
              <input
                id="video-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError(null);
                }}
                maxLength={80}
                placeholder="Ex. Session guitare acoustique au coucher du soleil"
                className="w-full h-11 px-4 rounded-xl bg-[#0A0B0E] border border-[#252936] text-sm text-white placeholder:text-[#7E8696] focus:border-[#14C6C6] focus:outline-none"
              />
              {formError && <p className="text-xs text-[#FF5A36]">{formError}</p>}
            </div>

            <div className="space-y-2">
              <label htmlFor="video-desc" className="text-sm font-medium text-[#F5F7FA] block">
                Description
              </label>
              <textarea
                id="video-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={280}
                placeholder="Racontez le contexte, le matériel utilisé ou posez une question à votre audience…"
                className="w-full p-3.5 rounded-xl bg-[#0A0B0E] border border-[#252936] text-sm text-white placeholder:text-[#7E8696] focus:border-[#14C6C6] focus:outline-none resize-none"
              />
              <p className="text-xs text-[#8E96A4] text-right font-mono tabular-nums">
                {description.length} / 280
              </p>
            </div>

            {/* Hashtags */}
            <div className="space-y-2">
              <label htmlFor="hashtag-input" className="text-sm font-medium text-[#F5F7FA] block">
                Hashtags ({hashtags.length}/6)
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Hash className="w-4 h-4 text-[#8E96A4] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="hashtag-input"
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addHashtag();
                      }
                    }}
                    placeholder="Ajouter un mot-clé"
                    className="w-full h-11 pl-9 pr-3 rounded-xl bg-[#0A0B0E] border border-[#252936] text-sm text-white placeholder:text-[#7E8696] focus:border-[#14C6C6] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={addHashtag}
                  className="h-11 px-4 rounded-xl bg-[#1B1E27] hover:bg-[#252936] text-sm font-medium text-white cursor-pointer whitespace-nowrap"
                >
                  Ajouter
                </button>
              </div>
              {hashtags.length > 0 && (
                <div className="flex flex-wrap gap-3 pt-1">
                  {hashtags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setHashtags((prev) => prev.filter((item) => item !== tag))
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#14C6C6] hover:text-white cursor-pointer"
                    >
                      <span>#{tag}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Category & Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="video-category" className="text-sm font-medium text-[#F5F7FA] block">
                  Catégorie
                </label>
                <select
                  id="video-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as Exclude<VideoCategory, 'Tout'>)
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-[#0A0B0E] border border-[#252936] text-sm text-white focus:border-[#14C6C6] focus:outline-none"
                >
                  {PUBLISH_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="video-duration" className="text-sm font-medium text-[#F5F7FA] flex justify-between">
                  <span>Durée estimée</span>
                  <span className="font-mono text-[#14C6C6] tabular-nums">
                    {formatDuration(durationSec)}
                  </span>
                </label>
                <input
                  id="video-duration"
                  type="range"
                  min={15}
                  max={600}
                  step={5}
                  value={durationSec}
                  onChange={(e) => setDurationSec(Number(e.target.value))}
                  className="w-full h-11 accent-[#FF5A36] cursor-pointer"
                />
              </div>
            </div>

            {/* Visibility & Comments */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#252936]">
              <div className="flex items-center gap-2 p-1 rounded-xl bg-[#0A0B0E] border border-[#252936]">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                    visibility === 'public'
                      ? 'bg-[#1B1E27] text-white'
                      : 'text-[#8E96A4] hover:text-white'
                  }`}
                >
                  Public
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('followers')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                    visibility === 'followers'
                      ? 'bg-[#1B1E27] text-white'
                      : 'text-[#8E96A4] hover:text-white'
                  }`}
                >
                  Abonnés
                </button>
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm text-[#D6DCE5] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allowComments}
                  onChange={(e) => setAllowComments(e.target.checked)}
                  className="w-4 h-4 accent-[#14C6C6] rounded cursor-pointer"
                />
                <span>Autoriser les commentaires</span>
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#FF5A36] hover:bg-[#FF704E] text-white text-sm font-semibold transition-colors cursor-pointer active:scale-[0.99]"
              >
                Publier dans le fil Kakajo
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
