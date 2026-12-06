import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { EditDialog } from "@/components/wall/EditDialog";
import { useAdminSession } from "@/components/wall/admin-session";
import { EditBanner, HelpDialog, Toolbar } from "@/components/wall/chrome";
import { RetroRoom } from "@/components/wall/RetroRoom";
import { WallStack } from "@/components/wall/WallStack";
import { WallTable } from "@/components/wall/WallTable";
import { WALL_HEIGHT, WALL_WIDTH, type ActiveCellId, type CellConfig } from "@/lib/wall-config";
import type { ThemeId } from "@/lib/network/themes";
import { padCell } from "@/lib/utils";
import { useWallStore } from "@/lib/wall-store";

export type SixteenProps = {
  hash?: string;
  theme?: ThemeId;
  sign?: { title: string; subtitle: string; display?: string; stationHref?: string };
  configKey?: string;
  initialCells?: Record<ActiveCellId, CellConfig>;
  channel?: { station: string; slug: string; title: string; theme: ThemeId };
};

const STACK_BREAKPOINT = 900;

function fitStage(w: number, h: number) {
  let width = w;
  let height = (w * WALL_HEIGHT) / WALL_WIDTH;
  if (height > h) {
    height = h;
    width = (h * WALL_WIDTH) / WALL_HEIGHT;
  }
  if (w - width < 2) width = w;
  if (h - height < 2) height = h;
  return { width: Math.max(0, width), height: Math.max(0, height) };
}

export function Sixteen({ hash, theme = "default", sign, configKey, initialCells, channel }: SixteenProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: WALL_WIDTH, height: WALL_HEIGHT });
  const [stacked, setStacked] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [portal, setPortal] = useState<HTMLElement | null>(null);

  const storeCells = useWallStore((s) => s.cells);
  const editMode = useWallStore((s) => s.editMode);
  const setEditMode = useWallStore((s) => s.setEditMode);
  const openEditor = useWallStore((s) => s.openEditor);
  const closeEditor = useWallStore((s) => s.closeEditor);
  const hydrate = useWallStore((s) => s.hydrate);
  const setHelpOpen = useWallStore((s) => s.setHelpOpen);
  const remoteHash = useWallStore((s) => s.remoteHash);
  const storedConfigKey = useWallStore((s) => s.configKey);
  const cells = configKey && initialCells && storedConfigKey !== configKey ? initialCells : storeCells;
  const attachConfig = useWallStore((s) => s.attachConfig);
  const { admin, secret, unlock } = useAdminSession();
  const canEdit = admin;
  const liveEdit = editMode && canEdit;
  const retro = theme === "retro-1980s";

  useLayoutEffect(() => {
    if (configKey && initialCells) attachConfig(configKey, initialCells);
  }, [attachConfig, configKey, initialCells]);

  useEffect(() => {
    if (configKey) {
      setPortal(wrapRef.current);
      return;
    }
    hydrate();
    setPortal(wrapRef.current);
  }, [hydrate, configKey]);

  useEffect(() => {
    const onChange = () => {
      setFullscreen(document.fullscreenElement === wrapRef.current);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const fit = () => {
      const w = view.clientWidth;
      const h = view.clientHeight;
      const fs = document.fullscreenElement === wrapRef.current;
      setStacked(!fs && w < STACK_BREAKPOINT);
      if ((fs || w >= STACK_BREAKPOINT) && w > 0 && h > 0) {
        setBox(fitStage(w, h));
      }
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(view);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [fullscreen]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (typing) return;

      if (event.key === "e" || event.key === "E") {
        if (!canEdit) return;
        event.preventDefault();
        setEditMode(!useWallStore.getState().editMode);
      } else if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        toggleFullscreen();
      } else if (event.key === "?" || event.key === "h" || event.key === "H") {
        event.preventDefault();
        setHelpOpen(true);
      } else if (event.key === "Escape" && !document.fullscreenElement) {
        if (useWallStore.getState().editingId) closeEditor();
        else setEditMode(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canEdit, closeEditor, setEditMode, setHelpOpen]);

  function toggleFullscreen() {
    const node = wrapRef.current;
    if (!node) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void node.requestFullscreen().catch(() => {
      /* fullscreen may be blocked in embedded preview */
    });
  }

  function onEdit(id: ActiveCellId) {
    if (!canEdit) return;
    openEditor(id);
  }

  const ready = (!hash || remoteHash === hash) && (!configKey || Boolean(initialCells));

  const toolbar = (
    <Toolbar
      onFullscreen={toggleFullscreen}
      hidden={fullscreen || !ready}
      admin={admin}
      secret={secret}
      onUnlock={unlock}
      variant={retro ? "float" : "bar"}
      channel={channel}
    />
  );

  const wall = !ready ? null : stacked && !retro ? (
    <div className="h-full overflow-y-auto overflow-x-hidden">
      <WallStack cells={cells} editMode={liveEdit} onEdit={onEdit} />
    </div>
  ) : (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div className={retro ? "h-full w-full" : "bg-bg"} style={retro ? undefined : { width: box.width, height: box.height }}>
        <WallTable cells={cells} editMode={liveEdit} onEdit={onEdit} theme={theme} />
      </div>
    </div>
  );

  return (
    <div
      ref={wrapRef}
      className="sixteen-root relative flex h-full w-full min-h-0 flex-col overflow-hidden bg-bg text-fg"
    >
      {retro ? (
        <RetroRoom
          title={sign?.title ?? "Sixteen"}
          subtitle={sign?.subtitle ?? ""}
          display={sign?.display ?? `CH ${padCell(6)}`}
          stationHref={sign?.stationHref}
          controls={toolbar}
        >
          <div ref={viewRef} className="relative h-full w-full">
            {wall}
            <EditBanner />
          </div>
        </RetroRoom>
      ) : (
        <>
          {toolbar}
          <div ref={viewRef} className="relative min-h-0 flex-1">
            {wall}
            <EditBanner />
          </div>
        </>
      )}

      <EditDialog container={portal} />
      <HelpDialog container={portal} />
    </div>
  );
}
