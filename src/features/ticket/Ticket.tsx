import { useEffect, useState } from "react";
import type { Copy, Route, Track } from "../../catalog";
import type { Journey } from "../journey/journey";
import { journeyLabels } from "../journey/labels";
import { renderTicket } from "./renderTicket";
import "./ticket.css";

type TicketProps = {
  track: Track;
  route: Route;
  journey: Journey;
  copy: Copy;
  close: () => void;
};

type PrintedTicket = { status: "ready"; file: File; url: string };
type Preview = PrintedTicket | { status: "printing" | "failed" };

function useTicketPreview(
  track: Track,
  route: Route,
  displayName: string,
  journey: Journey,
) {
  const [attempt, setAttempt] = useState(0);
  const [preview, setPreview] = useState<Preview>({ status: "printing" });

  useEffect(() => {
    let active = true;
    let url: string | undefined;
    setPreview({ status: "printing" });

    async function print() {
      const blob = await renderTicket({ track, route, displayName, journey });
      if (!active) return;
      const file = new File([blob], "ark-intelligence-ticket.png", {
        type: "image/png",
      });
      url = URL.createObjectURL(file);
      const image = new Image();
      image.src = url;
      await image.decode();
      if (active) setPreview({ status: "ready", file, url });
    }

    print().catch(() => {
      if (active) setPreview({ status: "failed" });
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [attempt, track, route, displayName, journey]);

  return { preview, retry: () => setAttempt((value) => value + 1) };
}

async function sendTicket({ file, url }: PrintedTicket, text: string) {
  const files = [file];
  try {
    if (navigator.share && navigator.canShare?.({ files })) {
      await navigator.share({ files, text });
      return;
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
  }
  const download = document.createElement("a");
  download.href = url;
  download.download = file.name;
  download.click();
}

export function Ticket({ track, route, journey, copy, close }: TicketProps) {
  const { ticket } = copy;
  const { preview, retry } = useTicketPreview(
    track,
    route,
    copy.brand.display,
    journey,
  );
  const labels = journeyLabels(route.locale);
  const imageAlt = [
    ticket.imageAlt,
    track.title.trim() || track.rawTitle,
    labels[journey.place],
    labels[journey.light],
    labels[journey.weather],
  ].join(" · ");
  const [sharing, setSharing] = useState(false);

  async function share() {
    if (sharing || preview.status !== "ready") return;
    setSharing(true);
    try {
      await sendTicket(preview, ticket.shareText);
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="ticket">
      <div className="ticket__card" aria-busy={preview.status === "printing"}>
        {preview.status === "printing" && (
          <p role="status">{ticket.printing}</p>
        )}
        {preview.status === "failed" && (
          <button type="button" onClick={retry}>
            {ticket.retry}
          </button>
        )}
        {preview.status === "ready" && <img src={preview.url} alt={imageAlt} />}
      </div>
      <div className="ticket__actions">
        <button
          type="button"
          className="ticket__share"
          onClick={share}
          disabled={sharing || preview.status !== "ready"}
        >
          {sharing ? ticket.sharing : ticket.share}
        </button>
        <button
          type="button"
          data-autofocus
          className="ticket__dismiss"
          onClick={close}
        >
          {ticket.dismiss}
        </button>
      </div>
    </div>
  );
}
