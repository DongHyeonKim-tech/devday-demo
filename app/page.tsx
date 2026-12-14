import fs from "node:fs";
import path from "node:path";
import {
  BlobPlayer,
  GuardedPlayer,
  PlainPlayer,
} from "@/components/video-players";
import { project } from "@/content/project";

function hasPublicFile(file: string) {
  return fs.existsSync(path.join(process.cwd(), "public", file));
}

export default function Home() {
  const posterFile = project.posterCandidates.find((file) => hasPublicFile(file));
  const poster = posterFile ? `/${posterFile}` : undefined;
  const videoReady = hasPublicFile(project.videoSrc.replace(/^\//, ""));
  const [front, hall, night] = project.films;

  return (
    <div id="top" className="text-ink">
      <header className="fixed inset-x-0 top-0 z-30 bg-gradient-to-b from-[#0e0e0c] via-[#0e0e0c]/85 to-transparent pb-6">
        <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between px-5 py-5 md:px-8">
          <a href="#top" className="text-sm font-medium tracking-tight">
            {project.title}
          </a>
          <nav aria-label="페이지 목차" className="flex gap-6 text-sm text-ink/70">
            <a href="#about" className="transition-colors hover:text-ink">
              개요
            </a>
            <a href="#space" className="transition-colors hover:text-ink">
              공간
            </a>
            <a href="#night" className="transition-colors hover:text-ink">
              야간
            </a>
          </nav>
        </div>
      </header>

      <section className="mx-auto w-full max-w-[1400px] px-5 pt-28 pb-16 md:px-8 md:pt-32 md:pb-20">
        <p className="text-xs tracking-[0.28em] text-accent uppercase">
          {project.kicker}
        </p>
        <div className="mt-5 flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <h1 className="text-[clamp(4.2rem,11vw,8rem)] leading-[0.9] font-medium tracking-[-0.05em]">
            {project.title}
          </h1>
          <p className="max-w-sm text-base leading-7 text-pretty text-muted md:pb-3">
            {project.lead}
          </p>
        </div>

        <figure className="mt-10">
          <div className="overflow-hidden ring-1 ring-white/12">
            <PlainPlayer
              src={project.videoSrc}
              poster={poster}
              available={videoReady}
            />
          </div>
          <figcaption className="mt-4 flex items-baseline justify-between gap-4 text-sm">
            <span>
              {front.title}
              <span className="ml-3 text-muted">{front.caption}</span>
            </span>
            <span className="font-mono text-xs text-muted">{front.method}</span>
          </figcaption>
        </figure>
      </section>

      <section id="about" className="scroll-mt-24 border-t border-line">
        <div className="mx-auto grid w-full max-w-[1400px] gap-12 px-5 py-16 md:grid-cols-12 md:px-8 md:py-24">
          <p className="text-2xl leading-snug font-medium tracking-tight md:col-span-7 md:text-4xl md:leading-[1.35]">
            {project.summary}
          </p>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 md:col-span-5">
            {project.facts.map((fact) => (
              <div key={fact.label} className="border-t border-line pt-3">
                <dt className="text-xs text-muted">{fact.label}</dt>
                <dd className="mt-2 text-lg font-medium">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="space" className="scroll-mt-24 border-t border-line">
        <div className="mx-auto grid w-full max-w-[1400px] items-center gap-10 px-5 py-16 md:grid-cols-12 md:px-8 md:py-24">
          <div className="md:col-span-4">
            <p className="text-xs tracking-[0.22em] text-accent">공간</p>
            <h2 className="mt-3 text-3xl font-medium tracking-tight md:text-4xl">
              {hall.title}
            </h2>
            <p className="mt-5 text-base leading-7 text-pretty text-muted">
              {project.interior}
            </p>
          </div>
          <figure className="md:col-span-8">
            <div className="overflow-hidden ring-1 ring-white/12">
              <GuardedPlayer
                src={project.videoSrc}
                poster={poster}
                available={videoReady}
              />
            </div>
            <figcaption className="mt-4 flex items-baseline justify-between gap-4 text-sm">
              <span className="text-muted">{hall.caption}</span>
              <span className="font-mono text-xs text-muted">{hall.method}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="night" className="scroll-mt-24 border-t border-line">
        <div className="mx-auto w-full max-w-[1400px] px-5 py-16 md:px-8 md:py-24">
          <div className="max-w-xl">
            <p className="text-xs tracking-[0.22em] text-accent">야간</p>
            <h2 className="mt-3 text-3xl font-medium tracking-tight md:text-4xl">
              {night.title}
            </h2>
            <p className="mt-5 text-base leading-7 text-pretty text-muted">
              {project.night}
            </p>
          </div>
          <figure className="mt-10">
            <div className="overflow-hidden ring-1 ring-white/12">
              <BlobPlayer
                src={project.videoSrc}
                poster={poster}
                available={videoReady}
              />
            </div>
            <figcaption className="mt-4 flex items-baseline justify-between gap-4 text-sm">
              <span className="text-muted">{night.caption}</span>
              <span className="font-mono text-xs text-muted">{night.method}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-3 px-5 py-8 text-sm text-muted md:flex-row md:items-center md:justify-between md:px-8">
          <p>
            {project.title}
            <span className="mx-2 text-white/20">/</span>
            {project.location}
            <span className="mx-2 text-white/20">/</span>
            {project.year}
          </p>
          <p className="font-mono text-xs">public/media/demo.mp4</p>
        </div>
      </footer>
    </div>
  );
}
