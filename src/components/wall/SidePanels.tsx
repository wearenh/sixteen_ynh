import { useEffect, useState } from "react";
import { Pencil, Power, Volume2, VolumeX } from "lucide-react";
import type { ActiveCellId, CellConfig } from "@/lib/wall-config";
import { commandPlayers } from "@/lib/playback";
import { padCell } from "@/lib/utils";

const GUIDE_ORDER: ActiveCellId[] = [1, 2, 3, 4, 6, 13, 14, 15, 16];

export function RemotePanel({ editMode, onEdit }: { editMode: boolean; onEdit: () => void }) {
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours = now ? now.getHours() : 0;
  const minutes = now ? now.getMinutes() : 0;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  const time = now ? `${hour}:${minutes < 10 ? "0" : ""}${minutes}` : "--:--";

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    commandPlayers(next ? "mute" : "unMute");
  }

  function togglePower() {
    const next = !playing;
    setPlaying(next);
    commandPlayers(next ? "playVideo" : "pauseVideo");
  }

  return (
    <div className="frame-inner frame-retro remote-panel">
      <div>
        <p className="remote-kicker">Remote</p>
        <p className="remote-time">
          {time}
          <small>{now ? suffix : ""}</small>
        </p>
      </div>
      <div className="remote-keys">
        <button
          type="button"
          className="remote-key"
          aria-pressed={muted}
          onClick={toggleMute}
        >
          {muted ? <VolumeX /> : <Volume2 />}
          <span>{muted ? "Unmute" : "Mute"}</span>
        </button>
        <button
          type="button"
          className={playing ? "remote-key remote-power is-on" : "remote-key remote-power"}
          aria-pressed={playing}
          aria-label={playing ? "Stop all" : "Start all"}
          onClick={togglePower}
        >
          <Power />
          <span>{playing ? "Stop" : "Start"}</span>
        </button>
      </div>
      {editMode ? <EditMark id={5} label="Remote" onEdit={onEdit} /> : null}
    </div>
  );
}

export function GuidePanel({
  cells,
  editMode,
  onEdit,
}: {
  cells: Record<ActiveCellId, CellConfig>;
  editMode: boolean;
  onEdit: () => void;
}) {
  return (
    <div className="frame-inner frame-retro guide-panel">
      <p className="remote-kicker">On the dial</p>
      <h2>Channel guide</h2>
      <ol>
        {GUIDE_ORDER.map((id) => (
          <li key={id}>
            <span>{padCell(id)}</span>
            {cells[id]?.label || "Open"}
          </li>
        ))}
      </ol>
      {editMode ? <EditMark id={8} label="Guide" onEdit={onEdit} /> : null}
    </div>
  );
}

function EditMark({ id, label, onEdit }: { id: number; label: string; onEdit: () => void }) {
  return (
    <button type="button" className="absolute inset-0 z-20" aria-label={`Edit cell ${padCell(id)} ${label}`} onClick={onEdit} />
  );
}
