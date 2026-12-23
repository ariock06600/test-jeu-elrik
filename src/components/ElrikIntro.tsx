import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, Gamepad2 } from 'lucide-react';
import { audioEngine } from '../game/audio';

export const ELRIK_ART_URL = `${import.meta.env.BASE_URL}assets/aistudio/elrik_d72e7b64.jpg`;

interface ElrikIntroProps {
  skipTick?: number;
  onComplete: () => void;
}

const SPARKS = [
  { left: '14%', top: '76%', size: 5, delay: '0.1s', dur: '3.6s' },
  { left: '24%', top: '68%', size: 7, delay: '0.7s', dur: '4.2s' },
  { left: '32%', top: '82%', size: 4, delay: '1.3s', dur: '3.4s' },
  { left: '44%', top: '78%', size: 6, delay: '0.4s', dur: '3.9s' },
  { left: '58%', top: '80%', size: 5, delay: '1.0s', dur: '4.0s' },
  { left: '68%', top: '70%', size: 7, delay: '0.3s', dur: '3.7s' },
  { left: '77%', top: '79%', size: 5, delay: '1.5s', dur: '4.3s' },
  { left: '86%', top: '72%', size: 6, delay: '0.6s', dur: '3.8s' },
];

const AUTO_DURATION_MS = 5400;
const EXIT_DURATION_MS = 520;

export function ElrikIntro({ skipTick = 0, onComplete }: ElrikIntroProps) {
  const [exiting, setExiting] = useState(false);
  const [imgError, setImgError] = useState(false);
  const doneRef = useRef(false);
  const mountedAtRef = useRef<number>(Date.now());
  const prevSkipTickRef = useRef(skipTick);

  const triggerExit = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, EXIT_DURATION_MS);
  }, [onComplete]);

  // Play studio intro jingle on mount (succeeds immediately if audio is unlocked)
  useEffect(() => {
    mountedAtRef.current = Date.now();
    audioEngine.playIntroJingle();
    const timer = window.setTimeout(triggerExit, AUTO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [triggerExit]);

  // Support keyboard skip (Enter / Space / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        audioEngine.unlock();
        audioEngine.playUiSelect();
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerExit]);

  // Support gamepad confirm / skip signal
  useEffect(() => {
    if (skipTick !== prevSkipTickRef.current) {
      prevSkipTickRef.current = skipTick;
      audioEngine.unlock();
      audioEngine.playUiSelect();
      triggerExit();
    }
  }, [skipTick, triggerExit]);

  const handleBackdropClick = () => {
    // Allow immediate audio unlock, and skip after initial entrance settles
    audioEngine.unlock();
    if (Date.now() - mountedAtRef.current > 650) {
      audioEngine.playUiSelect();
      triggerExit();
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Présentation de La Chaîne d'Elrik"
      onClick={handleBackdropClick}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#070b14] text-white transition-all duration-500 ease-out select-none ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Warm Nordic Midnight Backdrop & Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(245, 180, 65, 0.22) 0%, rgba(30, 58, 138, 0.24) 36%, rgba(7, 11, 20, 0.98) 76%)',
        }}
      />

      {/* Slowly Rotating Golden Sunburst Rays */}
      <div
        className="absolute left-1/2 top-[42%] w-[150vmax] h-[150vmax] pointer-events-none opacity-25 animate-elrik-rays"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(251, 191, 36, 0.16) 0deg 10deg, transparent 10deg 24deg)',
          maskImage: 'radial-gradient(circle at center, black 0%, transparent 56%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 0%, transparent 56%)',
        }}
      />

      {/* Subtle Halftone Texture matching the game's comic visual language */}
      <div className="absolute inset-0 halftone-overlay pointer-events-none opacity-75" />

      {/* Rising Golden Sparks */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {SPARKS.map((spark, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-amber-300/80 animate-elrik-spark"
            style={{
              left: spark.left,
              top: spark.top,
              width: `${spark.size}px`,
              height: `${spark.size}px`,
              boxShadow: '0 0 12px rgba(251, 191, 36, 0.8)',
              ['--spark-delay' as string]: spark.delay,
              ['--spark-dur' as string]: spark.dur,
            }}
          />
        ))}
      </div>

      {/* Central Focal Presentation */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-2xl">
        {/* Animated Chibi Portrait Medallion */}
        <div className="relative mb-7 animate-elrik-medallion-in">
          {/* Soft Expanding Golden Aura Wave */}
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-full border-2 border-amber-300/60 pointer-events-none animate-elrik-halo"
          />

          {/* Warm Ambient Back-Glow */}
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-full bg-amber-400/20 blur-2xl pointer-events-none"
          />

          {/* Floating Portrait Frame */}
          <div className="relative animate-elrik-float">
            <div className="relative w-44 h-44 sm:w-52 sm:h-52 md:w-56 md:h-56 rounded-full p-1.5 bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 shadow-[0_18px_50px_rgba(0,0,0,0.65),0_0_40px_rgba(251,191,36,0.28)]">
              <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center ring-2 ring-slate-900/20">
                {!imgError ? (
                  <img
                    src={ELRIK_ART_URL}
                    alt="Mascotte de La Chaîne d'Elrik tenant sa manette"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-contain scale-[1.03] p-1"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-amber-300">
                    <Gamepad2 className="w-12 h-12" />
                    <span className="font-display text-xl font-bold mt-2">Elrik</span>
                  </div>
                )}
              </div>
            </div>

            {/* Subtle Nordic Diamond Crown Accent matching Elrik's headband */}
            <svg
              aria-hidden="true"
              viewBox="0 0 36 20"
              className="absolute -top-3 left-1/2 -translate-x-1/2 w-9 h-5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
            >
              <polygon
                points="18,1 26,10 18,19 10,10"
                fill="#fbbf24"
                stroke="#0f172a"
                strokeWidth="1.8"
              />
              <polygon points="18,5 22,10 18,15 14,10" fill="#fef3c7" />
            </svg>
          </div>
        </div>

        {/* Eyebrow Lead-in */}
        <p className="animate-elrik-rise-1 text-base sm:text-lg md:text-xl font-medium tracking-wide text-slate-200">
          Ce jeu vous est offert par
        </p>

        {/* Channel Title */}
        <h1 className="animate-elrik-rise-2 mt-1.5 font-display text-5xl sm:text-6xl md:text-7xl font-extrabold italic tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-100 to-amber-400 drop-shadow-[0_4px_0_rgba(7,11,18,0.85)] leading-[1.04] px-2 [text-wrap:balance]">
          La Chaîne d’Elrik
        </h1>

        {/* Expanding Golden Nordic Hairline Divider */}
        <div
          aria-hidden="true"
          className="animate-elrik-divider mt-5 mb-4 flex items-center justify-center gap-3 w-56 sm:w-72"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-400/70 to-amber-300" />
          <span className="w-2 h-2 rotate-45 bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-400/70 to-amber-300" />
        </div>

        {/* YouTube Channel URL */}
        <div className="animate-elrik-rise-3">
          <a
            href="https://youtube.com/@LachainedElrik"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="group inline-flex items-center gap-2.5 px-4 py-2 rounded-lg text-sm sm:text-base font-mono font-semibold text-slate-100 hover:text-white bg-slate-900/70 hover:bg-slate-800/90 border border-white/15 hover:border-amber-300/50 transition-all duration-200 whitespace-nowrap"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="w-5 h-5 shrink-0 text-rose-500 group-hover:scale-110 transition-transform"
              fill="currentColor"
            >
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <span>youtube.com/@LachainedElrik</span>
          </a>
        </div>
      </div>

      {/* Bottom Controls: Clean Skip Action + Subtle Auto-Advance Progress Line */}
      <div className="fixed bottom-6 right-6 z-20">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            audioEngine.unlock();
            audioEngine.playUiSelect();
            triggerExit();
          }}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-slate-900/75 hover:bg-slate-800 border border-white/15 text-slate-200 hover:text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <span>Passer</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div
        aria-hidden="true"
        className="fixed bottom-0 inset-x-0 h-1 bg-white/10 overflow-hidden pointer-events-none"
      >
        <div className="h-full w-full origin-left bg-gradient-to-r from-amber-400 via-amber-300 to-rose-500 animate-elrik-progress" />
      </div>
    </div>
  );
}
