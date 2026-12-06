import { useRef, useState } from "react";
import { useLoaderData, useNavigate } from "@tanstack/react-router";
import { Download, Fullscreen, HelpCircle, KeyRound, Link2, Palette, Pencil, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { adminPost, UnlockDialog } from "@/components/wall/admin-session";
import { parseWallFile, useWallStore } from "@/lib/wall-store";
import { renderWallHtml } from "@/lib/wall-html";
import type { ThemeId } from "@/lib/network/themes";

type ToolbarProps = {
  onFullscreen: () => void;
  hidden?: boolean;
  admin: boolean;
  secret: string;
  onUnlock: (secret: string) => Promise<boolean>;
  variant?: "bar" | "float";
  channel?: { station: string; slug: string; title: string; theme: ThemeId };
};

export function Toolbar({
  onFullscreen,
  hidden,
  admin,
  secret,
  onUnlock,
  variant = "bar",
  channel,
}: ToolbarProps) {
  const editMode = useWallStore((s) => s.editMode);
  const setEditMode = useWallStore((s) => s.setEditMode);
  const setHelpOpen = useWallStore((s) => s.setHelpOpen);
  const reset = useWallStore((s) => s.reset);
  const cells = useWallStore((s) => s.cells);
  const replaceCells = useWallStore((s) => s.replaceCells);
  const remoteHash = useWallStore((s) => s.remoteHash);
  const editToken = useWallStore((s) => s.editToken);
  const publicUrl = useWallStore((s) => s.publicUrl);
  const attachRemote = useWallStore((s) => s.attachRemote);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const brand = useLoaderData({ from: "__root__" });
  const [saving, setSaving] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const canEdit = admin;

  function exportWall() {
    const blob = new Blob([renderWallHtml(cells)], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sixteen-wall.html";
    link.click();
    URL.revokeObjectURL(url);
  }

  function importWall(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        replaceCells(parseWallFile(String(reader.result ?? "")));
      } catch (error) {
        window.alert(error instanceof Error ? error.message : "Could not import that file.");
      }
    };
    reader.readAsText(file);
  }

  async function saveLink() {
    if (!canEdit) return;
    setSaving(true);
    try {
      if (channel) {
        await adminPost("/api/admin/channels", secret, {
          station: channel.station,
          slug: channel.slug,
          title: channel.title,
          theme: channel.theme,
          cells,
        });
        window.alert("Saved to the channel file.");
        return;
      }
      const saved = (await adminPost("/api/admin/walls", secret, {
        cells,
        hash: remoteHash ?? undefined,
      })) as { hash?: string; path?: string; url?: string; created?: boolean };
      if (saved.hash && saved.url && saved.path) {
        attachRemote(saved.hash, cells, editToken, saved.url);
        if (saved.created) window.alert(`Saved.\n\n${saved.url}`);
        if (window.location.pathname !== saved.path) {
          void navigate({ to: "/tv/$hash", params: { hash: saved.hash } });
        }
      }
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Could not save this wall.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <header
      className={
        hidden
          ? "hidden"
          : variant === "float"
            ? "retro-controls"
            : "z-30 flex shrink-0 items-center justify-between gap-3 border-b border-border bg-bg px-3 py-2"
      }
    >
      {variant === "float" ? null : (
        <div className="flex items-baseline gap-3">
          <p className="text-sm font-medium tracking-widest text-fg uppercase">Sixteen</p>
          <p className="hidden max-w-xs truncate font-mono text-xs tracking-wide text-subtle sm:block">
            {channel ? `/${channel.station}/${channel.slug}` : publicUrl ? publicUrl.replace(/^https?:\/\/[^/]+/, "") : "1920 × 1080"}
          </p>
        </div>
      )}
      <div className="flex items-center gap-1">
        {canEdit ? (
          <Button
            type="button"
            size="icon-sm"
            variant={editMode ? "default" : "ghost"}
            onClick={() => setEditMode(!editMode)}
            aria-pressed={editMode}
            aria-label={editMode ? "Exit edit mode" : "Enter edit mode"}
            title="Edit frames (E)"
          >
            <Pencil />
          </Button>
        ) : null}
        {canEdit ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => void saveLink()}
            disabled={saving}
            aria-label={channel ? "Save channel" : "Save a public link"}
            title={channel ? "Save channel" : "Save a public link"}
          >
            <Link2 />
          </Button>
        ) : (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => setUnlockOpen(true)}
            aria-label="Admin unlock"
            title="Admin unlock"
          >
            <KeyRound />
          </Button>
        )}
        {brand.yunohost || !canEdit ? null : (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => void navigate({ to: "/admin" })}
            aria-label="Site style"
            title="Site style"
          >
            <Palette />
          </Button>
        )}
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={onFullscreen}
          aria-label="Fullscreen"
          title="Fullscreen (F)"
        >
          <Fullscreen />
        </Button>
        {canEdit ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={exportWall}
            aria-label="Download HTML"
            title="Download HTML"
          >
            <Download />
          </Button>
        ) : null}
        {canEdit ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => fileRef.current?.click()}
            aria-label="Import wall"
            title="Import wall"
          >
            <Upload />
          </Button>
        ) : null}
        <input
          ref={fileRef}
          type="file"
          accept=".html,.json,text/html,application/json"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) importWall(file);
          }}
        />
        {canEdit && !channel ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => {
              if (window.confirm("Reset every frame to the default wall?")) reset();
            }}
            aria-label="Reset wall"
            title="Reset wall"
          >
            <RotateCcw />
          </Button>
        ) : null}
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={() => setHelpOpen(true)}
          aria-label="Help"
          title="Help"
        >
          <HelpCircle />
        </Button>
      </div>
      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} onUnlock={onUnlock} />
    </header>
  );
}

export function HelpDialog({ container }: { container?: HTMLElement | null }) {
  const helpOpen = useWallStore((s) => s.helpOpen);
  const setHelpOpen = useWallStore((s) => s.setHelpOpen);

  return (
    <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
      <DialogContent container={container}>
        <DialogHeader>
          <DialogTitle>Sixteen</DialogTitle>
          <DialogDescription>
            A 16-cell wall locked to 1920×1080 fullscreen. Four cameras on top, four on the
            bottom, a program window the size of four cells in the center, and two custom frames
            on the sides.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-3 text-sm leading-normal text-muted">
          <li>
            <span className="font-medium text-fg">E</span> — admins toggle edit mode, then click a
            frame to change its source, label, or HTML. Visitors watch only.
          </li>
          <li>
            <span className="font-medium text-fg">F</span> — fullscreen. The wall fills the
            screen and the bar hides. Press F again or Escape to leave.
          </li>
          <li>
            <span className="font-medium text-fg">Stations</span> live at{" "}
            <span className="font-mono text-fg">/1980</span>. A channel is{" "}
            <span className="font-mono text-fg">/1980/retro-flashback</span>. Saving writes the
            server file. Every video starts muted and playing. YouTube's own controls sit on
            each player. The left panel mutes or pauses all of them.
          </li>
          <li>
            Video cells take an MP4, a YouTube video or playlist, Vimeo, or a PeerTube video or
            playlist. Iframe cells take any embed URL. Prices cells take tickers such as{" "}
            <span className="font-mono text-fg">AAPL, BTC, ETH</span>.
          </li>
          <li>
            Site style — title, feature image, favicon, HTML, and CSS — is the YunoHost
            application config panel: webadmin, Applications, Sixteen, Site style. It is not a
            page in this app. Shared links use that title and image on X, Telegram, Signal, and
            Nextcloud Collectives.
          </li>
          <li>
            Download saves an HTML file that opens the wall in any browser. Upload reads that file
            back. Reset restores the sample wall.
          </li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function EditBanner() {
  const editMode = useWallStore((s) => s.editMode);
  if (!editMode) return null;
  return (
    <p className="pointer-events-none absolute inset-x-0 bottom-3 z-30 text-center font-mono text-xs tracking-widest text-muted uppercase">
      Edit mode — click a frame
    </p>
  );
}
