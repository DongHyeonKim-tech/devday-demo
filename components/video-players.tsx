"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type PlayerProps = {
  src: string;
  poster?: string;
  available: boolean;
};

export function PlainPlayer(props: PlayerProps) {
  return (
    <VideoShell
      {...props}
      label="기본 재생"
      player="plain"
    >
      {(videoProps) => (
        <video
          {...videoProps}
          src={props.src}
        />
      )}
    </VideoShell>
  );
}

export function GuardedPlayer(props: PlayerProps) {
  return (
    <div
      onContextMenu={blockMenu}
      data-player="guard"
    >
      <VideoShell
        {...props}
        label="우클릭 방지 재생"
        player="guard"
      >
        {(videoProps) => (
          <video
            {...videoProps}
            src={props.src}
            controlsList="nodownload"
            onContextMenu={blockMenu}
          />
        )}
      </VideoShell>
    </div>
  );
}

export function BlobPlayer({ src, poster, available }: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "missing">(
    available ? "loading" : "missing"
  );

  useEffect(() => {
    if (!available) return;
    if (!videoRef.current) return;
    const video = videoRef.current;

    const controller = new AbortController();
    let objectUrl = "";
    let stopped = false;

    async function load() {
      try {
        const response = await fetch(src, { signal: controller.signal });
        if (!response.ok) throw new Error("missing");
        const blob = await response.blob();
        if (stopped) return;
        objectUrl = URL.createObjectURL(blob);
        video.src = objectUrl;
        setPhase("ready");
        try {
          await video.play();
        } catch {
          // 자동 재생이 막혀도 파일 로드 실패로 보지 않습니다.
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        if (!stopped) setPhase("missing");
      }
    }

    void load();

    return () => {
      stopped = true;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [available, src]);

  return (
    <div
      className="screen relative"
      data-player="blob"
      onContextMenu={blockMenu}
    >
      {phase === "missing" ? (
        <Empty message="영상 자리" />
      ) : (
        <video
          ref={videoRef}
          className="aspect-video w-full bg-black"
          poster={poster}
          controls
          controlsList="nodownload"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-label="Blob 재생"
          onContextMenu={blockMenu}
          onError={() => setPhase("missing")}
        />
      )}
      {phase === "loading" ? (
        <p className="absolute inset-0 flex items-center justify-center text-sm text-zinc-300">
          영상을 읽는 중
        </p>
      ) : null}
    </div>
  );
}

function VideoShell({
  poster,
  available,
  label,
  player,
  children,
}: PlayerProps & {
  label: string;
  player: string;
  children: (props: {
    className: string;
    poster?: string;
    controls: true;
    autoPlay: true;
    loop: true;
    muted: true;
    playsInline: true;
    preload: "auto";
    "aria-label": string;
    onError: () => void;
  }) => ReactNode;
}) {
  const [missing, setMissing] = useState(!available);

  if (missing) {
    return (
      <div
        className="screen"
        data-player={player}
      >
        <Empty message="영상 자리" />
      </div>
    );
  }

  return (
    <div
      className="screen"
      data-player={player}
    >
      {children({
        className: "aspect-video w-full bg-black",
        poster,
        controls: true,
        autoPlay: true,
        loop: true,
        muted: true,
        playsInline: true,
        preload: "auto",
        "aria-label": label,
        onError: () => setMissing(true),
      })}
    </div>
  );
}

function blockMenu(event: { preventDefault: () => void }) {
  event.preventDefault();
}

function Empty({ message }: { message: string }) {
  return (
    <div className="relative flex aspect-video items-center justify-center">
      <span className="absolute top-3 left-3 h-3 w-3 border-t border-l border-white/35" />
      <span className="absolute top-3 right-3 h-3 w-3 border-t border-r border-white/35" />
      <span className="absolute bottom-3 left-3 h-3 w-3 border-b border-l border-white/35" />
      <span className="absolute right-3 bottom-3 h-3 w-3 border-r border-b border-white/35" />
      <p className="text-xs tracking-[0.18em] text-white/55">{message}</p>
    </div>
  );
}
