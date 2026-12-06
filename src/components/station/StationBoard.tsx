import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import type { ChannelSummary } from "@/lib/network/page-api";
import { assignStationSlots, STATION_SLOT_ORDER } from "@/lib/network/slots";
import type { ActiveCellId } from "@/lib/wall-config";
import { padCell } from "@/lib/utils";

function posterStyle(poster: string): { backgroundImage: string } | undefined {
  if (!/^https?:\/\//i.test(poster)) return undefined;
  const safe = poster.replace(/["\\\n\r()]/g, "");
  return safe ? { backgroundImage: `url("${safe}")` } : undefined;
}

const AREA: Record<ActiveCellId, string> = {
  1: "c1",
  2: "c2",
  3: "c3",
  4: "c4",
  5: "c5",
  6: "c6",
  8: "c8",
  13: "c13",
  14: "c14",
  15: "c15",
  16: "c16",
};

type StationInfo = {
  slug: string;
  title: string;
  subtitle: string;
  channels: string[];
};

export function StationBoard({
  station,
  channels,
}: {
  station: StationInfo;
  channels: ChannelSummary[];
}) {
  const assignment = assignStationSlots(station.channels);
  const bySlug = new Map(channels.map((channel) => [channel.slug, channel]));
  const guide = STATION_SLOT_ORDER.flatMap((id) => {
    const slug = assignment.slots[id];
    if (!slug) return [];
    const channel = bySlug.get(slug);
    return [{ id, title: channel?.title ?? slug, on: id === 6 }];
  });

  return (
    <div className="station-grid">
      {STATION_SLOT_ORDER.map((id) => {
        const slug = assignment.slots[id];
        const channel = slug ? bySlug.get(slug) : undefined;
        const area = AREA[id];
        if (channel) {
          return (
            <Link
              key={id}
              to="/$station/$channel"
              params={{ station: station.slug, channel: channel.slug }}
              className={id === 6 ? `station-tile is-center area-${area}` : `station-tile area-${area}`}
              data-channel={channel.slug}
            >
              <span
                className="station-poster"
                style={posterStyle(channel.poster)}
              />
              <span className="retro-chip">
                <b>{padCell(channel.featured)}</b>
                <span>{channel.featuredLabel || channel.title}</span>
              </span>
              <span className="station-play" aria-hidden="true">
                <Play />
              </span>
              <span className="sr-only">Open {channel.title}</span>
            </Link>
          );
        }
        if (id === 5) {
          return <StationClock key={id} title={station.title} subtitle={station.subtitle} />;
        }
        if (id === 8) {
          return <StationGuide key={id} items={guide} overflow={assignment.overflow.length} />;
        }
        return (
          <div key={id} className={`station-off area-${area}`}>
            <b>{padCell(id)}</b>
            <span>Off air</span>
          </div>
        );
      })}
    </div>
  );
}

function StationClock({ title, subtitle }: { title: string; subtitle: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const hours = now ? now.getHours() : 0;
  const minutes = now ? now.getMinutes() : 0;
  const ap = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 || 12;
  const time = now ? `${h12}:${minutes < 10 ? "0" : ""}${minutes}` : "--:--";
  const day = now ? now.toLocaleDateString(undefined, { weekday: "long" }) : "";
  return (
    <div className="station-side station-clock area-c5">
      <p className="station-kicker">{title}</p>
      <h2>
        Saturday <em>Morning</em>
      </h2>
      <div className="station-clock-face">
        <p className="station-time">
          {time}
          <small>{now ? ap : ""}</small>
        </p>
        <p className="station-day">{day}</p>
      </div>
      <p className="station-note">{subtitle || "Pick a channel on the big screen."}</p>
    </div>
  );
}

function StationGuide({
  items,
  overflow,
}: {
  items: Array<{ id: number; title: string; on: boolean }>;
  overflow: number;
}) {
  return (
    <div className="station-side station-guide area-c8">
      <p className="station-kicker station-kicker-teal">On the dial</p>
      <h2>Channel Guide</h2>
      <ul>
        {items.map((item) => (
          <li key={item.id} className={item.on ? "is-on" : undefined}>
            <span>{padCell(item.id)}</span>
            {item.title}
            {item.on ? <b>NOW</b> : null}
          </li>
        ))}
        {overflow > 0 ? (
          <li>
            <span>+</span>
            {overflow} more
          </li>
        ) : null}
      </ul>
    </div>
  );
}
