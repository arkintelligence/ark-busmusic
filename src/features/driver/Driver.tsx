import { useEffect, useRef } from "react";
import { brand } from "../../shared/brand";
import { Icon } from "../../shared/Icon";
import type { Copy } from "../../catalog";
import "./driver.css";

export type DriverProps = {
  copy: Copy;
  open: boolean;
  toggle: () => void;
  playing: boolean;
};

function Avatar({ playing = false }: { playing?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (playing && !matchMedia("(prefers-reduced-motion:reduce)").matches)
      void video.play().catch(() => {});
    else video.pause();
  }, [playing]);
  return (
    <span className="avatar">
      <img src="/media/driver.svg" alt="" />
      <video
        ref={ref}
        playsInline
        muted
        loop
        preload="none"
        src="/media/dancing-cat.webm"
        aria-hidden
        onPlaying={(event) => event.currentTarget.classList.add("dancing")}
        onPause={(event) => event.currentTarget.classList.remove("dancing")}
      />
    </span>
  );
}

export function DriverButton({
  copy,
  open,
  toggle,
  playing,
  floating = false,
}: DriverProps & { floating?: boolean }) {
  return (
    <button
      aria-label={copy.driver.who}
      aria-controls="driver-card"
      aria-expanded={open}
      className={`driver-button lift ${floating ? "floating-driver" : "glint"}`}
      onClick={toggle}
    >
      <Avatar playing={playing} />
      <span className="driver-label">{copy.driver.who}</span>
    </button>
  );
}

export function DriverPanel({
  copy,
  open,
  openChai,
}: {
  copy: Copy;
  open: boolean;
  openChai: () => void;
}) {
  return (
    <div id="driver-card" className="panel glass driver-panel" inert={!open}>
      <div className="driver-bio">
        <Avatar />
        <div>
          <strong>{brand.name}</strong>
          <p>{copy.brand.description}</p>
        </div>
      </div>
      <a
        className="ark-follow glint"
        href={brand.url}
        target="_blank"
        rel="noopener"
      >
        <img alt="" src={brand.logo} />
        {brand.domain}
      </a>
      <p className="driver-caption">
        {copy.brand.display} · {copy.brand.name}
      </p>
      <button className="driver-chai" onClick={openChai}>
        <Icon name="cup" size={16} />
        {copy.chai.dialog}
      </button>
    </div>
  );
}
