import { lazy, Suspense, useEffect, useState, type ComponentType, type LazyExoticComponent } from "react";
import { useParams } from "react-router-dom";
import { resolveAuctionRoomConfig, type ResolvedRoomConfig } from "@/lib/auctionRoomConfig";
import type { BroadcastSettings } from "@/lib/auctionRoomConfig";

/**
 * Picks the look of an OBS overlay from the tournament's auction-room choice,
 * the same setting the boss uses for the room: a Broadcast tournament gets the
 * Broadcast overlay where one exists, everything else the classic overlay,
 * imported as it is.
 *
 * Only the fullscreen and strip layouts change. Under a cinematic theme the
 * strip route shows the theme's Stream overlay (the transparent YouTube / OBS
 * layer). Camera HUD, split screen and the countdown card stay classic in
 * every configuration, so this switch is used only on those two routes.
 *
 * Read once, on load: an overlay that changed look mid-stream would jump on
 * air. A changed choice reaches an open overlay when the browser source is
 * refreshed. Any failure to resolve falls back to classic. Nothing renders
 * until the choice is known, so the stream never flashes the wrong look.
 */

type Layout = "fullscreen" | "strip";

const CLASSIC: Record<Layout, LazyExoticComponent<ComponentType>> = {
  fullscreen: lazy(() => import("./overlays/FullscreenOverlay")),
  strip: lazy(() => import("./overlays/BroadcastOverlay")),
};

const BROADCAST: Record<Layout, LazyExoticComponent<ComponentType<{ settings: BroadcastSettings }>>> = {
  fullscreen: lazy(() => import("./auction-broadcast/overlays/BroadcastFullscreenOverlay")),
  strip: lazy(() => import("./auction-broadcast/overlays/BroadcastStripOverlay")),
};

const ThemedOverlayShell = lazy(() => import("./auction-themes/ThemedOverlayShell"));

const OverlayLookSwitch = ({ layout }: { layout: Layout }) => {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const [config, setConfig] = useState<ResolvedRoomConfig | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!tournamentId) return;
    resolveAuctionRoomConfig(tournamentId).then((c) => { if (!cancelled) setConfig(c); });
    return () => { cancelled = true; };
  }, [tournamentId]);

  if (!config) return null;

  const Classic = CLASSIC[layout];
  const Broadcast = BROADCAST[layout];
  return (
    <Suspense fallback={null}>
      {config.configId === "classic" ? (
        <Classic />
      ) : config.configId === "broadcast" ? (
        <Broadcast settings={config.broadcast} />
      ) : (
        <ThemedOverlayShell themeId={config.configId} variant={layout === "fullscreen" ? "fullscreen" : "stream"} settings={config.broadcast} />
      )}
    </Suspense>
  );
};

export default OverlayLookSwitch;
