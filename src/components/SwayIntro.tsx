import React, { useEffect, useRef } from 'react';

const INTRO_SRC = '/intro/scortsway-intro.mp4?v=sway-253';
const INTRO_MS = 8000;

export function SwayIntro({ onContinue }: { onContinue: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const finished = useRef(false);
  const onContinueRef = useRef(onContinue);
  onContinueRef.current = onContinue;

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    const video = videoRef.current;
    if (video) video.pause();
    onContinueRef.current();
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.loop = false;
    video.controls = false;
    void video.play().catch(() => {
      // Autoplay can be blocked until a tap; the tap itself continues into the app.
    });
    let timer = window.setTimeout(finish, INTRO_MS + 1200);
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(finish, INTRO_MS + 400);
    };
    video.addEventListener('playing', arm, { once: true });
    return () => {
      window.clearTimeout(timer);
      video.removeEventListener('playing', arm);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex h-dvh w-full items-center justify-center overflow-hidden bg-black"
      onClick={finish}
      role="presentation"
    >
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        src={INTRO_SRC}
        muted
        playsInline
        preload="auto"
        autoPlay
        controls={false}
        loop={false}
        disablePictureInPicture
        onEnded={finish}
        onError={finish}
      />
    </div>
  );
}
