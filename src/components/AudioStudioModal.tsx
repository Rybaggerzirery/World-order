import { useEffect, useRef, useState } from 'react';
import { Mic, Play, Square, Trash2, Volume2, Wind, X } from 'lucide-react';
import {
  deleteCustomVoice,
  loadCustomVoices,
  narrateCue,
  NARRATION_CUES,
  natureAudio,
  saveCustomVoice,
  type NarrationCueId,
  type NatureScene,
} from '../game/audio';
import type { PlayerState } from '../game/types';

interface AudioStudioModalProps {
  state: PlayerState;
  activeScene: NatureScene;
  onUpdatePrefs: (patch: Partial<Pick<PlayerState, 'soundEnabled' | 'natureEnabled' | 'voiceEnabled' | 'natureVolume'>>) => void;
  onClose: () => void;
}

const SCENE_OPTIONS: { id: NatureScene; label: string; desc: string }[] = [
  { id: 'coastal', label: 'Coastal Breeze', desc: 'Soft ocean wind & distant birds' },
  { id: 'city', label: 'Harbor Fountain', desc: 'Warm city breeze & water shimmer' },
  { id: 'farm', label: 'Valley Farm Birds', desc: 'Gentle meadow wind & melodic chirps' },
  { id: 'puzzle', label: 'Quiet Focus Wind', desc: 'Calm filtered breeze for puzzles' },
  { id: 'arena', label: 'Dojo Hall', desc: 'Low wooden hall resonance' },
];

export function AudioStudioModal({
  state,
  activeScene,
  onUpdatePrefs,
  onClose,
}: AudioStudioModalProps) {
  const [customVoices, setCustomVoices] = useState<Record<string, string>>(() =>
    loadCustomVoices()
  );
  const [recordingId, setRecordingId] = useState<NarrationCueId | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!recordingId) return;
    const t = window.setInterval(() => {
      setRecordSeconds((s) => {
        if (s >= 9) {
          stopRecording();
          return 0;
        }
        return s + 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [recordingId]);

  useEffect(() => {
    return () => {
      try {
        recorderRef.current?.stop();
      } catch {
        // ignore
      }
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecordingId(null);
    setRecordSeconds(0);
  };

  const startRecording = async (cueId: NarrationCueId) => {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Microphone recording is not supported in this browser. Built-in voice narration will still play automatically.');
      return;
    }

    try {
      stopRecording();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size === 0) return;
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : null;
          if (!result) return;
          const ok = saveCustomVoice(cueId, result);
          if (!ok) {
            setMicError('Clip was too large to save locally. Try a shorter recording (under 6 seconds).');
            return;
          }
          setCustomVoices(loadCustomVoices());
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setRecordingId(cueId);
      setRecordSeconds(0);
    } catch {
      setMicError('Microphone access was blocked. Allow microphone permission to record your own voice.');
    }
  };

  const handleDelete = (cueId: NarrationCueId) => {
    deleteCustomVoice(cueId);
    setCustomVoices(loadCustomVoices());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17212E]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Nature Sounds and My Voice Narration"
    >
      <div className="animate-panel-in flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E0DBD0] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E0DBD0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF6F2] text-[#176649]">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#17212E]">
                Nature Audio &amp; My Voice Studio
              </h2>
              <p className="text-xs text-[#5A6472]">
                Ambient nature sounds + record your own voice for every level instruction.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg text-[#5A6472] hover:bg-[#EFECE4]"
            aria-label="Close audio studio"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Quick Toggles */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onUpdatePrefs({ soundEnabled: !state.soundEnabled })}
              className={`btn-tactile flex items-center justify-between rounded-xl border p-3 text-left text-xs font-medium ${
                state.soundEnabled
                  ? 'border-[#17212E] bg-[#17212E] text-white'
                  : 'border-[#E0DBD0] bg-[#F6F5F0] text-[#5A6472]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Volume2 className="h-4 w-4" />
                Sound FX
              </span>
              <span>{state.soundEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ natureEnabled: !state.natureEnabled })}
              className={`btn-tactile flex items-center justify-between rounded-xl border p-3 text-left text-xs font-medium ${
                state.natureEnabled
                  ? 'border-[#176649] bg-[#176649] text-white'
                  : 'border-[#E0DBD0] bg-[#F6F5F0] text-[#5A6472]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Wind className="h-4 w-4" />
                Nature Audio
              </span>
              <span>{state.natureEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ voiceEnabled: !state.voiceEnabled })}
              className={`btn-tactile flex items-center justify-between rounded-xl border p-3 text-left text-xs font-medium ${
                state.voiceEnabled
                  ? 'border-[#C9821E] bg-[#C9821E] text-white'
                  : 'border-[#E0DBD0] bg-[#F6F5F0] text-[#5A6472]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Mic className="h-4 w-4" />
                Narration
              </span>
              <span>{state.voiceEnabled ? 'On' : 'Off'}</span>
            </button>
          </div>

          {/* Nature Ambience Volume & Previews */}
          <div className="space-y-3 rounded-xl border border-[#E0DBD0] bg-[#F6F5F0] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#17212E]">Nature Ambience Volume</span>
              <span className="font-mono text-[#5A6472] tabular-nums">
                {Math.round(state.natureVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={state.natureVolume}
              onChange={(e) => {
                const v = Number(e.target.value);
                onUpdatePrefs({ natureVolume: v, natureEnabled: v > 0 });
                natureAudio.update(activeScene, v > 0, v);
              }}
              className="w-full accent-[#176649]"
              aria-label="Nature ambience volume"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SCENE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdatePrefs({ natureEnabled: true });
                    natureAudio.preview(opt.id, state.natureVolume || 0.35);
                  }}
                  title={opt.desc}
                  className={`btn-tactile rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    activeScene === opt.id
                      ? 'border-[#176649] bg-[#EEF6F2] text-[#176649]'
                      : 'border-[#E0DBD0] bg-white text-[#17212E] hover:bg-[#EFECE4]'
                  }`}
                >
                  Preview: {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* My Voice Recordings List */}
          <div className="space-y-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#17212E]">
                Record Your Own Voice Instructions
              </h3>
              <p className="text-xs text-[#5A6472]">
                Tap Record to capture your voice (up to 10s). Whenever you enter a level, Wayfare plays your saved voice—or built-in spoken narration if no recording is saved yet.
              </p>
            </div>

            {micError && (
              <div className="rounded-lg border border-[#B83630]/35 bg-[#FDF5F4] px-3.5 py-2.5 text-xs text-[#B83630]">
                {micError}
              </div>
            )}

            <div className="space-y-2.5">
              {NARRATION_CUES.map((cue) => {
                const hasCustom = Boolean(customVoices[cue.id]);
                const isRec = recordingId === cue.id;

                return (
                  <div
                    key={cue.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#E0DBD0] bg-white p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#17212E]">
                        <span>{cue.label}</span>
                        <span className="text-[11px] font-medium text-[#5A6472]">
                          · {hasCustom ? 'Your Voice Saved' : 'Default Narrator'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#5A6472]">
                        “{cue.defaultScript}”
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => narrateCue(cue.id, true)}
                        className="btn-tactile flex h-9 items-center gap-1 rounded-lg border border-[#E0DBD0] bg-[#F6F5F0] px-2.5 text-xs font-medium text-[#17212E] hover:bg-[#EFECE4]"
                        title="Play instruction"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Play
                      </button>

                      {isRec ? (
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="btn-tactile flex h-9 items-center gap-1 rounded-lg bg-[#B83630] px-3 text-xs font-medium text-white hover:bg-[#962A25]"
                        >
                          <Square className="h-3.5 w-3.5" />
                          Stop ({recordSeconds}s)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startRecording(cue.id)}
                          className="btn-tactile flex h-9 items-center gap-1 rounded-lg bg-[#17212E] px-3 text-xs font-medium text-white hover:bg-[#263547]"
                        >
                          <Mic className="h-3.5 w-3.5" />
                          {hasCustom ? 'Re-record' : 'Record'}
                        </button>
                      )}

                      {hasCustom && (
                        <button
                          type="button"
                          onClick={() => handleDelete(cue.id)}
                          className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg border border-[#E0DBD0] text-[#5A6472] hover:border-[#B83630] hover:text-[#B83630]"
                          title="Delete custom voice"
                          aria-label={`Delete recording for ${cue.label}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[#E0DBD0] bg-[#F6F5F0] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile rounded-lg bg-[#17212E] px-5 py-2 text-xs font-medium text-white hover:bg-[#263547]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
