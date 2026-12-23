import { useDisc } from "./useDisc";
import type { Copy } from "../../catalog";
import { showArtworkFallback, trackArtwork } from "../../shared/artwork";
import { brand } from "../../shared/brand";
import { Icon, SwitchingIcon } from "../../shared/Icon";
import { DriverButton, type DriverProps } from "../driver/Driver";
import { SeekBar, Slider } from "./SeekBar";
import type { Playback } from "./usePlayback";
import "./deck.css";

function RecordArt({
  playback,
  openVideo,
}: {
  playback: Playback;
  openVideo: () => void;
}) {
  const disc = useDisc(playback.playing);
  const id = playback.track?.id;
  return (
    <button className="disc" aria-label="YouTube" onClick={openVideo}>
      {id && (
        <img
          ref={disc}
          src={trackArtwork(id)}
          alt=""
          onError={showArtworkFallback}
        />
      )}
    </button>
  );
}

function Hints({ hints, visible }: { hints: Copy["hints"]; visible: boolean }) {
  const bindings = {
    play: ["Space"],
    seek: ["←", "→"],
    track: ["N", "P"],
    queue: ["Q"],
    ticket: ["T"],
    horn: ["H"],
  };
  return (
    <div className="hints" aria-hidden={!visible}>
      {Object.entries(bindings).map(([label, keys]) => (
        <p key={label}>
          {keys.map((key) => (
            <kbd key={key}>{key}</kbd>
          ))}
          {hints[label as keyof typeof hints]}
        </p>
      ))}
    </div>
  );
}

type Props = {
  playback: Playback;
  driver: DriverProps;
  queueOpen: boolean;
  toggleQueue: () => void;
  ticket: () => void;
  showHints: boolean;
  openVideo: () => void;
  start: number;
};
export function Deck({
  playback: p,
  driver,
  queueOpen,
  toggleQueue,
  ticket,
  showHints,
  openVideo,
  start,
}: Props) {
  const { copy } = driver;
  const labels = copy.player;
  const busy = p.status === "loading";
  return (
    <>
      <div className="deck glass rise">
        <div className="now-playing">
          <RecordArt playback={p} openVideo={openVideo} />
          <div className="song">
            <div key={p.track?.id} aria-live="polite" className="metadata">
              <p className="truncate" title={p.track?.title}>
                {p.track?.title ?? labels.tuning}
              </p>
              <p className="truncate">{p.track?.artist ?? brand.name}</p>
            </div>
            <SeekBar
              key={"seek-" + p.track?.id}
              player={p.player}
              seek={p.seek}
              label={labels.seek}
              start={start}
            />
          </div>
        </div>
        <div className="controls">
          <DriverButton {...driver} />
          <div className="transport">
            <button
              className="control"
              onClick={p.previous}
              aria-label={labels.previous}
            >
              <Icon name="previous" />
            </button>
            <button
              className="control play"
              onClick={p.toggle}
              aria-label={p.playing || busy ? labels.pause : labels.play}
              aria-busy={busy}
            >
              <SwitchingIcon active={p.playing || busy} off="play" on="pause" />
            </button>
            <button
              className="control"
              onClick={p.next}
              aria-label={labels.next}
            >
              <Icon name="next" />
            </button>
          </div>
          <div className="tools">
            <div className="volume">
              <button
                className="control"
                onClick={p.toggleMute}
                aria-pressed={p.muted}
                aria-label={p.muted ? labels.unmute : labels.mute}
              >
                <SwitchingIcon active={p.muted} off="volume" on="muted" />
              </button>
              <div>
                <Slider
                  label={labels.volume}
                  value={p.muted ? 0 : p.volume}
                  max={100}
                  onChange={p.changeVolume}
                />
              </div>
            </div>
            <button
              className="control ticket-button"
              aria-label={labels.ticket}
              onClick={ticket}
            >
              <Icon name="ticket" />
            </button>
            <button
              className="control"
              aria-expanded={queueOpen}
              aria-controls="queue"
              aria-label={labels.queue}
              onClick={toggleQueue}
            >
              <SwitchingIcon active={queueOpen} off="queue" on="close" />
            </button>
          </div>
        </div>
      </div>
      <Hints visible={showHints} hints={copy.hints} />
    </>
  );
}
