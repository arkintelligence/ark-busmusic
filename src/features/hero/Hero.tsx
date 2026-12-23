import { Fragment, useMemo, type RefObject, type CSSProperties } from "react";
import { withCount, type Copy, type Route } from "../../catalog";
import { Icon } from "../../shared/Icon";
import { ChaiButton } from "../driver/ChaiButton";
import "./hero.css";

function splitTitle(label: string, locale: string) {
  const segmenter = new Intl.Segmenter(locale, { granularity: "grapheme" });
  const words = label
    .split(" ")
    .map((word) => Array.from(segmenter.segment(word), (s) => s.segment));
  const total = words.flat().length;
  let nextIndex = 0;
  return words.map((word) =>
    word.map((text) => {
      const i = nextIndex++;
      return {
        text,
        style: {
          "--fan": (2 * i) / (total - 1) - 1,
          "--lean": i % 2 ? -1 : 1,
        } as CSSProperties,
      };
    }),
  );
}

type Props = {
  caption: string;
  copy: Copy;
  route: Route;
  titleRef: RefObject<HTMLHeadingElement | null>;
  honk: () => void;
  active: boolean;
  pulse: number;
  openChai: () => void;
};
export function Hero({
  caption,
  route,
  copy,
  titleRef,
  honk,
  active,
  pulse,
  openChai,
}: Props) {
  const words = useMemo(
    () => splitTitle(copy.brand.display, copy.locale),
    [copy],
  );
  return (
    <section className="hero">
      <div className="hero-content">
        <p className="track-count rise">
          {withCount(copy.hero.tracks, route.count)}
        </p>
        <h1
          ref={titleRef}
          className={
            "rise " + (route.slug === "desh-bhakti-songs" ? "tricolor" : "")
          }
          aria-label={copy.brand.display}
        >
          <span aria-hidden="true">
            {words.map((word, i) => (
              <Fragment key={i}>
                {i > 0 ? " " : null}
                <span className="word">
                  {word.map(({ text, style }, n) => (
                    <span key={n} style={style} data-letter="">
                      {text}
                    </span>
                  ))}
                </span>
              </Fragment>
            ))}
          </span>
        </h1>
        <div className="route-line rise">
          <h2 key={caption}>
            {route.href === "/" || route.href === "/bn" || route.href === "/mr"
              ? caption
              : route.heroLine}
          </h2>
        </div>
        <div className="hero-actions">
          <div className="rise">
            <button className="horn" data-active={active} onClick={honk}>
              <span
                key={pulse}
                className={pulse ? "horn-body honk" : "horn-body"}
              >
                <span className="horn-icon">
                  <Icon name="horn" />
                </span>
                <span>
                  <strong>{copy.horn.title}</strong>
                  <small>{copy.horn.subtitle}</small>
                </span>
              </span>
            </button>
          </div>
          <div className="rise">
            <ChaiButton onClick={openChai} copy={copy} />
          </div>
        </div>
      </div>
    </section>
  );
}
