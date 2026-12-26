import React, { useEffect, useRef, useState } from 'react';

const INTRO_SRC = '/intro/scortsway-intro.mp4?v=sway-252';
const CONTINUE_AT = 6.7;

export function SwayIntro({ onContinue }: { onContinue: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showContinue, setShowContinue] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      const jump = () => {
        video.pause();
        if (Number.isFinite(video.duration) && video.duration > 0) video.currentTime = Math.max(0, video.duration - 0.05);
        setShowContinue(true);
      };
      if (video.readyState >= 1) jump();
      else video.addEventListener('loadedmetadata', jump, { once: true });
      return;
    }
    const play = () => {
      video.muted = true;
      void video.play().catch(() => {
        setFailed(true);
        setShowContinue(true);
      });
    };
    play();
  }, []);

  const revealContinue = () => setShowContinue(true);

  const skipToEnd = () => {
    const video = videoRef.current;
    if (!video || showContinue) return;
    video.pause();
    if (Number.isFinite(video.duration) && video.duration > 0) video.currentTime = Math.max(0, video.duration - 0.05);
    setShowContinue(true);
  };

  return (
    <div className="relative flex h-dvh w-full items-center justify-center overflow-hidden bg-black text-[#f3ebe3]">
      <div className="relative h-full max-h-dvh w-auto max-w-full overflow-hidden bg-black" style={{ aspectRatio: '416 / 752' }}>
        {!failed ? (
          <video
            ref={videoRef}
            className="h-full w-full object-contain"
            src={INTRO_SRC}
            muted
            playsInline
            preload="auto"
            autoPlay
            controls={false}
            onTimeUpdate={(event) => {
              if (event.currentTarget.currentTime >= CONTINUE_AT) revealContinue();
            }}
            onEnded={revealContinue}
            onError={() => {
              setFailed(true);
              setShowContinue(true);
            }}
            onClick={skipToEnd}
          />
        ) : (
          <div className="absolute inset-0 bg-black" />
        )}

        {failed && (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            <h1 className="font-sway text-[clamp(2.6rem,12vw,3.4rem)] font-medium leading-none tracking-[0.01em] text-[#d4b08a]">
              Scortsway
            </h1>
            <p className="mt-6 max-w-[16.5rem] text-[0.92rem] leading-relaxed text-[#f3ebe3]/88">
              Acompañantes reales.
              <br />
              Contenido exclusivo. Fotos y videos que solo ven nuestros usuarios.
              <br />
              Todo 100% anónimo y discreto.
            </p>
          </div>
        )}

        {showContinue && !failed && (
          <button
            type="button"
            onClick={onContinue}
            aria-label="Continuar"
            className="absolute left-1/2 z-10 h-[5.8%] min-h-11 w-[42%] -translate-x-1/2 -translate-y-1/2 rounded-[0.2rem] border border-transparent bg-transparent text-transparent"
            style={{ top: '75.8%' }}
          >
            Continuar
          </button>
        )}

        {showContinue && failed && (
          <button
            type="button"
            onClick={onContinue}
            className="absolute bottom-[18%] left-1/2 z-10 min-w-[7.6rem] -translate-x-1/2 rounded-[0.2rem] border border-[#d4b08a]/85 bg-black/70 px-5 py-1.5 font-sway text-[1.08rem] tracking-[0.04em] text-[#e8d3bc]"
          >
            Continuar
          </button>
        )}
      </div>
    </div>
  );
}
