import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Fullscreen, KeyRound, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { adminPost, UnlockDialog, useAdminSession } from "@/components/wall/admin-session";
import { RetroRoom } from "@/components/wall/RetroRoom";
import { StationBoard } from "@/components/station/StationBoard";
import { getStationPage } from "@/lib/network/page-api";
import { PERMANENT_REDIRECT, redirectForTrailingSlash } from "@/lib/network/routes";
import { THEMES, type ThemeId } from "@/lib/network/themes";
import { padCell } from "@/lib/utils";

export const Route = createFileRoute("/$station/")({
  loader: async ({ params, location }) => {
    const slash = redirectForTrailingSlash(location.pathname);
    if (slash && slash !== location.pathname) {
      throw redirect({ href: slash, statusCode: PERMANENT_REDIRECT });
    }
    const page = await getStationPage({ data: { station: params.station } });
    if (!page.ok) throw new Error(page.error);
    if (page.redirect) throw redirect({ href: page.redirect, statusCode: PERMANENT_REDIRECT });
    if (page.notFound || !page.station || !page.channels) throw notFound();
    return page;
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.station
      ? [
          { title: loaderData.station.title },
          { name: "description", content: loaderData.station.description || loaderData.station.subtitle },
        ]
      : [],
  }),
  notFoundComponent: MissingStation,
  component: StationPage,
});

function MissingStation() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-mono text-xs tracking-widest text-subtle uppercase">Sixteen</p>
      <h1 className="text-lg font-medium">This station is not on the network</h1>
      <p className="max-w-sm text-sm text-muted">Check the address, or open the station from the network config.</p>
    </main>
  );
}

function StationPage() {
  const page = Route.useLoaderData();
  const station = page.station!;
  const channels = page.channels!;
  const wrapRef = useRef<HTMLDivElement>(null);
  const { admin, secret, unlock } = useAdminSession();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const retro = station.theme === "retro-1980s";

  function toggleFullscreen() {
    const node = wrapRef.current;
    if (!node) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void node.requestFullscreen().catch(() => undefined);
  }

  const controls = (
    <div className={retro ? "retro-controls" : "flex gap-1"}>
      {admin ? (
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Edit station" title="Edit station" onClick={() => setEditOpen(true)}>
          <Pencil />
        </Button>
      ) : (
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Admin unlock" title="Admin unlock" onClick={() => setUnlockOpen(true)}>
          <KeyRound />
        </Button>
      )}
      <Button type="button" size="icon-sm" variant="ghost" aria-label="Fullscreen" title="Fullscreen" onClick={toggleFullscreen}>
        <Fullscreen />
      </Button>
    </div>
  );

  const board = <StationBoard station={station} channels={channels} />;

  return (
    <div ref={wrapRef} className="relative h-full overflow-hidden bg-bg text-fg">
      {retro ? (
        <RetroRoom title={station.title} subtitle={station.subtitle} display={`CH ${padCell(6)}`} controls={controls}>
          {board}
        </RetroRoom>
      ) : (
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div>
              <h1 className="text-sm font-medium tracking-widest uppercase">{station.title}</h1>
              {station.subtitle ? <p className="font-mono text-xs text-subtle">{station.subtitle}</p> : null}
            </div>
            {controls}
          </header>
          <div className="min-h-0 flex-1 p-3">{board}</div>
        </div>
      )}
      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} onUnlock={unlock} />
      <StationEditor
        open={editOpen}
        onOpenChange={setEditOpen}
        secret={secret}
        station={station}
      />
    </div>
  );
}

function StationEditor({
  open,
  onOpenChange,
  secret,
  station,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  secret: string;
  station: { slug: string; title: string; subtitle: string; description: string; theme: ThemeId; channels: string[] };
}) {
  const [title, setTitle] = useState(station.title);
  const [subtitle, setSubtitle] = useState(station.subtitle);
  const [description, setDescription] = useState(station.description);
  const [theme, setTheme] = useState<ThemeId>(station.theme);
  const [channels, setChannels] = useState(station.channels.join("\n"));
  const [nextStation, setNextStation] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      await adminPost("/api/admin/stations", secret, {
        slug: station.slug,
        title,
        subtitle,
        description,
        theme,
        channels: channels.split(/\s+/).filter(Boolean),
      });
      if (nextStation.trim()) {
        await adminPost("/api/admin/stations", secret, {
          slug: nextStation.trim(),
          title: nextStation.trim(),
          subtitle: "",
          description: "",
          theme: "default",
          channels: [],
        });
      }
      window.location.assign(`/${station.slug}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save.");
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit station</DialogTitle>
          <DialogDescription>
            One slug per line. A new slug gets an empty channel file. The first channel is the center tile.
            Themes are per station, so another station can stay on the plain wall.
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-3" onSubmit={(event) => void save(event)}>
          <label className="flex flex-col gap-1 text-sm">
            Title
            <Input value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Subtitle
            <Input value={subtitle} onChange={(event) => setSubtitle(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Description
            <Input value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Theme
            <select
              className="h-10 rounded-sm bg-surface-2 px-3 text-sm"
              value={theme}
              onChange={(event) => setTheme(event.target.value as ThemeId)}
            >
              {THEMES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Channels
            <textarea
              className="min-h-24 rounded-sm bg-surface-2 px-3 py-2 font-mono text-sm"
              value={channels}
              onChange={(event) => setChannels(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Add another station
            <Input
              value={nextStation}
              placeholder="slug, optional"
              onChange={(event) => setNextStation(event.target.value)}
            />
          </label>
          {message ? <p className="text-sm text-danger">{message}</p> : null}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving" : "Save station"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
