import { useEffect, useEffectEvent, useRef, useState } from "react";
import { storage } from "../shared/storage";

type Panel = "queue" | "driver" | "video";
type Overlay = "ticket" | "chai" | "share";

function visits() {
  let n = Number(storage.read("visits")) || 0;
  try {
    if (!sessionStorage.getItem("ark-bus:visited")) {
      sessionStorage.setItem("ark-bus:visited", "1");
      storage.write("visits", ++n);
    }
  } catch {
    /* Keep prompts optional in private browsing. */
  }
  return n;
}

export function usePanels(playing: boolean, trackId?: string) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [overlay, open] = useState<Overlay | null>(null);
  const [invite, setInvite] = useState(false);
  const listening = useRef({
    seconds: 0,
    songs: 0,
    last: "",
    offered: false,
    shareAt: 0,
  });
  const offerTicket = useEffectEvent(() => {
    const session = listening.current;
    if (session.offered || storage.read("ticket-taken")) return;
    const count = Number(storage.read("ticket-offers")) || 0;
    if (count >= 2) return;
    session.offered = true;
    storage.write("ticket-offers", count + 1);
    setInvite(true);
  });
  const tick = useEffectEvent(() => {
    const session = listening.current;
    session.seconds++;
    if (session.seconds >= 360 && !session.offered) offerTicket();
    if (
      session.seconds === session.shareAt &&
      !panel &&
      !overlay &&
      !storage.read("shared")
    ) {
      const offers = Number(storage.read("share-offers")) || 0;
      if (offers < 2) {
        storage.write("share-offers", offers + 1);
        open("share");
      }
    }
  });
  useEffect(() => {
    if (!playing || !trackId) return;
    const session = listening.current;
    if (!session.shareAt)
      session.shareAt =
        visits() >= 2 && Math.random() < 0.6
          ? 420 + Math.floor(Math.random() * 300)
          : -1;
    if (session.last !== trackId) {
      session.last = trackId;
      if (++session.songs >= 3) offerTicket();
    }
    const timer = setInterval(() => tick(), 1000);
    return () => clearInterval(timer);
  }, [playing, trackId]);
  useEffect(() => {
    if (!invite) return;
    const timer = setTimeout(() => setInvite(false), 9000);
    return () => clearTimeout(timer);
  }, [invite]);
  const toggle = (name: Panel) =>
    setPanel((prev) => (prev === name ? null : name));
  return {
    panel,
    overlay,
    invite,
    toggle,
    closePanel: () => setPanel(null),
    closeModal: () => open(null),
    ticket: () => {
      setInvite(false);
      storage.write("ticket-taken", true);
      open("ticket");
    },
    openChai: () => open("chai"),
  };
}
