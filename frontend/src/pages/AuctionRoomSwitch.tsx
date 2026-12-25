import { lazy, Suspense, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { resolveAuctionRoomConfig, type ResolvedRoomConfig } from "@/lib/auctionRoomConfig";

/**
 * Picks the auction room for this tournament.
 *
 * Classic is the original page, rendered exactly as before — it is imported,
 * not copied or wrapped, so choosing classic changes nothing about it.
 * Broadcast is the newer room. Each is its own lazy chunk, so a classic room
 * never downloads the broadcast code and the other way round.
 *
 * The choice is read once, on load. An open room keeps its room until it is
 * reloaded: swapping rooms under an auctioneer mid-lot would be worse than a
 * stale choice. Any failure to resolve falls back to classic.
 */
const ClassicAuction = lazy(() => import("./Auction"));
const BroadcastAuction = lazy(() => import("./auction-broadcast/BroadcastAuction"));
const ThemedAuctionShell = lazy(() => import("./auction-themes/ThemedAuctionShell"));

const AuctionRoomSwitch = () => {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const [config, setConfig] = useState<ResolvedRoomConfig | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!tournamentId) return;
    resolveAuctionRoomConfig(tournamentId).then((c) => { if (!cancelled) setConfig(c); });
    return () => { cancelled = true; };
  }, [tournamentId]);

  if (!config) return null;

  return (
    <Suspense fallback={null}>
      {config.configId === "classic" ? (
        <ClassicAuction />
      ) : config.configId === "broadcast" ? (
        <BroadcastAuction settings={config.broadcast} />
      ) : (
        <ThemedAuctionShell themeId={config.configId} settings={config.broadcast} />
      )}
    </Suspense>
  );
};

export default AuctionRoomSwitch;
