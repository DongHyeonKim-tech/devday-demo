"use client";

import { createFile, MP4BoxBuffer, type Movie } from "mp4box";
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
    const mediaSource = new MediaSource();
    let objectUrl = "";
    let stopped = false;

    const restart = () => {
      if (stopped) return;
      video.currentTime = 0;
      void video.play().catch(() => {});
    };

    video.addEventListener("ended", restart);
    objectUrl = attachMediaSource(video, mediaSource);

    async function load() {
      try {
        await waitForSourceOpen(mediaSource, controller.signal);
        const response = await fetch(src, { signal: controller.signal });
        if (!response.ok) throw new Error("missing");
        const bytes = await response.arrayBuffer();
        if (stopped) return;
        await bufferFilm(mediaSource, bytes, () => stopped, () => {
          if (!stopped) setPhase("missing");
        });
        if (stopped) return;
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
      video.removeEventListener("ended", restart);
      video.srcObject = null;
      video.removeAttribute("src");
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

function attachMediaSource(video: HTMLVideoElement, mediaSource: MediaSource) {
  video.removeAttribute("src");
  try {
    video.srcObject = mediaSource;
  } catch {
    video.srcObject = null;
  }
  if (video.srcObject === mediaSource) return "";

  const objectUrl = URL.createObjectURL(mediaSource);
  video.src = objectUrl;
  return objectUrl;
}

function waitForSourceOpen(mediaSource: MediaSource, signal: AbortSignal) {
  if (mediaSource.readyState === "open") return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    const finish = (callback: () => void) => {
      mediaSource.removeEventListener("sourceopen", open);
      signal.removeEventListener("abort", abort);
      callback();
    };
    const open = () => finish(resolve);
    const abort = () =>
      finish(() => reject(new DOMException("aborted", "AbortError")));

    mediaSource.addEventListener("sourceopen", open);
    signal.addEventListener("abort", abort);
  });
}

function bufferFilm(
  mediaSource: MediaSource,
  bytes: ArrayBuffer,
  stopped: () => boolean,
  onFail: () => void,
) {
  return new Promise<void>((resolve, reject) => {
    const file = createFile(true);
    let settled = false;
    let parsed = false;

    const fail = (error: unknown) => {
      if (stopped()) return;
      onFail();
      if (settled) return;
      settled = true;
      reject(error instanceof Error ? error : new Error("missing"));
    };

    file.onError = () => fail(new Error("missing"));
    file.onReady = (info) => {
      try {
        const mime = mediaMime(info);
        if (!mime || !MediaSource.isTypeSupported(mime)) {
          fail(new Error("missing"));
          return;
        }

        const sourceBuffer = mediaSource.addSourceBuffer(mime);
        const tracks = info.tracks.filter(
          (track) => track.type === "video" || track.type === "audio",
        );
        let remaining = tracks.length;
        const appender = createAppender(sourceBuffer, mediaSource, stopped, fail);

        file.onSegment = (_id, _user, buffer, _next, last) => {
          appender.push(buffer);
          if (!last) return;
          remaining -= 1;
          if (remaining === 0) appender.finish();
        };

        for (const track of tracks) {
          file.setSegmentOptions(track.id, sourceBuffer, { nbSamples: 1000 });
        }

        appender.push(file.initializeSegmentation().buffer);
        file.start();
        parsed = true;
      } catch (error) {
        fail(error);
      }
    };

    try {
      file.appendBuffer(MP4BoxBuffer.fromArrayBuffer(bytes, 0));
      file.flush();
      if (!parsed) {
        fail(new Error("missing"));
        return;
      }
      if (!settled) {
        settled = true;
        resolve();
      }
    } catch (error) {
      fail(error);
    }
  });
}

function mediaMime(info: Movie) {
  const codecs = info.tracks
    .filter((track) => track.type === "video" || track.type === "audio")
    .map((track) => track.codec)
    .filter(Boolean);
  if (codecs.length === 0) return "";
  return `video/mp4; codecs="${codecs.join(",")}"`;
}

function createAppender(
  sourceBuffer: SourceBuffer,
  mediaSource: MediaSource,
  stopped: () => boolean,
  onFail: (error: unknown) => void,
) {
  let tail = Promise.resolve();
  let pending = 0;
  let complete = false;

  const endStream = () => {
    if (stopped() || mediaSource.readyState !== "open" || sourceBuffer.updating) {
      return;
    }
    try {
      mediaSource.endOfStream();
    } catch {
      // 이미 닫힌 버퍼는 반복 재생에 영향을 주지 않습니다.
    }
  };

  return {
    push(buffer: ArrayBuffer) {
      if (stopped()) return;
      const chunk = buffer.slice(0);
      pending += 1;
      tail = tail
        .then(() => appendChunk(sourceBuffer, mediaSource, chunk, stopped))
        .then(() => {
          pending -= 1;
          if (complete && pending === 0) endStream();
        })
        .catch((error: unknown) => {
          pending -= 1;
          onFail(error);
        });
    },
    finish() {
      complete = true;
      if (pending === 0) endStream();
    },
  };
}

function appendChunk(
  sourceBuffer: SourceBuffer,
  mediaSource: MediaSource,
  chunk: ArrayBuffer,
  stopped: () => boolean,
) {
  return new Promise<void>((resolve, reject) => {
    if (stopped() || mediaSource.readyState !== "open") {
      resolve();
      return;
    }

    const done = () => {
      sourceBuffer.removeEventListener("updateend", done);
      sourceBuffer.removeEventListener("error", fail);
      resolve();
    };
    const fail = () => {
      sourceBuffer.removeEventListener("updateend", done);
      sourceBuffer.removeEventListener("error", fail);
      reject(new Error("append"));
    };

    sourceBuffer.addEventListener("updateend", done);
    sourceBuffer.addEventListener("error", fail);
    try {
      sourceBuffer.appendBuffer(chunk);
    } catch (error) {
      sourceBuffer.removeEventListener("updateend", done);
      sourceBuffer.removeEventListener("error", fail);
      reject(error);
    }
  });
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
