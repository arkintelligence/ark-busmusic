import { useState, useEffect } from "react";
import { brand } from "../../shared/brand";
import { InstagramLink } from "../../shared/Contact";
import { DriverButton, type DriverProps } from "../driver/Driver";
import { ChaiButton } from "../driver/ChaiButton";

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const handle = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(handle);
  }, []);
  const [hours, minutes, seconds] = now.toTimeString().slice(0, 8).split(":");
  return (
    <time className="clock" dateTime={now.toISOString()}>
      {hours}
      <span>:</span>
      {minutes}
      <small>{seconds}</small>
    </time>
  );
}
export function Header({
  driver,
  openChai,
}: {
  driver: DriverProps;
  openChai: () => void;
}) {
  const copy = driver.copy;
  return (
    <header>
      <a
        href={brand.url}
        aria-label={brand.name}
        target="_blank"
        rel="noopener"
        className="brand rise"
      >
        <span className="brand-mark">
          <img src={brand.logo} alt="" />
        </span>
        <span>
          <strong>{brand.name}</strong>
          <small>
            {copy.brand.road} · {copy.brand.service}
          </small>
        </span>
      </a>
      <div className="header-controls">
        <div className="header-meta">
          <InstagramLink compact />
          <Clock />
        </div>
        <DriverButton {...driver} />
        <ChaiButton onClick={openChai} copy={copy} />
      </div>
    </header>
  );
}
