"use client";

import { useEffect, useRef } from "react";

// The site-wide looping background video, plus a tiny "keep alive" so it never
// stays stopped. `loop` alone isn't enough in practice: browsers (mobile ones
// especially) pause muted autoplay videos when the tab/app goes to the
// background, when the page is restored from the back/forward cache, or in
// battery-saver / Low Power Mode — and they don't resume them on their own.
// Some browsers also occasionally freeze on the last frame instead of looping.
export default function BackgroundVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const tryPlay = () => {
      if (document.hidden || !video.paused) return;
      video.play().catch(() => {
        // Autoplay blocked (e.g. Low Power Mode). The next user tap retries.
      });
    };

    // Safety net in case `loop` is ignored and the video ends.
    const onEnded = () => {
      video.currentTime = 0;
      tryPlay();
    };

    // Watchdog: restart if paused, or if it's "playing" but frozen
    // (same frame twice in a row with data available).
    let lastTime = -1;
    const watchdog = window.setInterval(() => {
      if (document.hidden) return;
      if (video.paused) {
        tryPlay();
      } else if (video.readyState >= 3 && video.currentTime === lastTime) {
        video.currentTime = 0;
      }
      lastTime = video.currentTime;
    }, 3000);

    const gestureEvents = ["pointerdown", "touchstart", "touchend", "click", "keydown"] as const;

    video.addEventListener("ended", onEnded);
    video.addEventListener("pause", tryPlay);
    document.addEventListener("visibilitychange", tryPlay);
    window.addEventListener("pageshow", tryPlay);
    window.addEventListener("focus", tryPlay);
    gestureEvents.forEach((e) => window.addEventListener(e, tryPlay, { passive: true }));
    tryPlay();

    return () => {
      window.clearInterval(watchdog);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("pause", tryPlay);
      document.removeEventListener("visibilitychange", tryPlay);
      window.removeEventListener("pageshow", tryPlay);
      window.removeEventListener("focus", tryPlay);
      gestureEvents.forEach((e) => window.removeEventListener(e, tryPlay));
    };
  }, []);

  return (
    <video
      ref={videoRef}
      className="bg-video h-full w-full object-cover"
      poster="/bg-poster.jpg"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      disableRemotePlayback
    >
      <source src="/bg.mp4" type="video/mp4" />
    </video>
  );
}
