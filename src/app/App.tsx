import { Feedback } from "./Feedback";
import { useMediaSession } from "../features/player/useMediaSession";
import { useRef } from "react";
import { brand } from "../shared/brand";
import { Icon } from "../shared/Icon";
import { Modal } from "../shared/Modal";
import { Header } from "../features/hero/Header";
import { Hero } from "../features/hero/Hero";
import { RoadScene } from "../features/scene/RoadScene";
import { JourneyPicker } from "../features/journey/JourneyPicker";
import { useJourney } from "../features/journey/useJourney";
import { routeCaption } from "../features/journey/labels";
import { useHorn } from "../features/scene/useHorn";
import { DriverButton, DriverPanel } from "../features/driver/Driver";
import { Chai } from "../features/driver/Chai";
import { useStation } from "../features/queue/useStation";
import { QueuePanel } from "../features/queue/QueuePanel";
import { Deck } from "../features/player/Deck";
import { usePlayback } from "../features/player/usePlayback";
import { useShortcuts } from "../features/player/useShortcuts";
import { ShareSheet } from "../features/sharing/ShareSheet";
import { Ticket } from "../features/ticket/Ticket";
import { usePanels } from "./usePanels";
import "./app.css";

export function App() {
  const { journey, change, automatic, setAutomatic, progress, travel } =
    useJourney();
  const controls = useStation();
  const { route, station, copy } = controls;
  const caption = routeCaption(journey.place, copy.locale);
  const playback = usePlayback(controls);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const horn = useHorn(titleRef);
  useMediaSession(playback, route.playlistLabel);
  const ui = usePanels(playback.playing, playback.track?.id);
  const { panel, overlay, closeModal, closePanel, openChai, ticket } = ui;
  const toggleQueue = () => ui.toggle("queue");
  const driver = {
    copy,
    open: panel === "driver",
    playing: playback.playing,
    toggle: () => ui.toggle("driver"),
  };
  const { echo, showHints } = useShortcuts({
    enabled: !overlay && !!station,
    copy,
    playback,
    openQueue: toggleQueue,
    closePanel,
    ticket,
    honk: horn.honk,
  });
  const modalLabel =
    overlay === "ticket"
      ? copy.ticket.dialog
      : overlay === "share"
        ? copy.share.dialog
        : copy.chai.dialog;
  return (
    <>
      <a className="sr-link" href={brand.url}>
        {brand.name}
      </a>
      <RoadScene
        journey={journey}
        automatic={automatic}
        travel={overlay ? undefined : travel}
        honking={horn.active}
      />
      <Header driver={driver} openChai={openChai} />
      <JourneyPicker
        automatic={automatic}
        setAutomatic={setAutomatic}
        progress={progress}
        journey={journey}
        change={change}
        locale={copy.locale}
        disabled={!!panel || !!overlay}
      />
      <main>
        <Hero
          caption={caption}
          key={route.slug}
          route={route}
          copy={copy}
          titleRef={titleRef}
          {...horn}
          openChai={openChai}
        />
        <div className="scrim" inert={!panel} onClick={closePanel} />
        <div className="deck-wrap">
          <QueuePanel
            controls={controls}
            open={panel === "queue"}
            playing={playback.playing}
            close={closePanel}
          />
          <DriverPanel
            copy={copy}
            open={panel === "driver"}
            openChai={openChai}
          />
          <section
            className="panel glass video-panel"
            aria-label="YouTube"
            inert={panel !== "video"}
          >
            <div ref={playback.mount} />
            <button
              className="control"
              onClick={closePanel}
              aria-label="Close video"
            >
              <Icon name="close" />
            </button>
          </section>
          <Feedback
            caption={caption}
            ui={ui}
            controls={controls}
            playback={playback}
            echo={echo}
          />
          <Deck
            driver={driver}
            playback={playback}
            queueOpen={panel === "queue"}
            toggleQueue={toggleQueue}
            ticket={ticket}
            showHints={showHints}
            start={station?.start ?? 0}
            openVideo={() => ui.toggle("video")}
          />
        </div>
        {playback.hasPlayed && <DriverButton {...driver} floating />}
      </main>
      {overlay && (
        <Modal label={modalLabel} close={closeModal}>
          {overlay === "ticket" && playback.track && (
            <Ticket
              journey={journey}
              track={playback.track}
              copy={copy}
              route={route}
              close={closeModal}
            />
          )}
          {overlay === "chai" && <Chai copy={copy} close={closeModal} />}
          {overlay === "share" && <ShareSheet copy={copy} close={closeModal} />}
        </Modal>
      )}
    </>
  );
}
