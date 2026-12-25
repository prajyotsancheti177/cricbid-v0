import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { DemoAuction, type DemoScene } from "./demoAuction";
import type { RawRoomState } from "../stage";

/**
 * Runs a DemoAuction for a preview page.
 *
 * Call `useDemoAuction` BEFORE `useBroadcastDirector(socket)` in the same
 * component, and `useStartDemo` AFTER it: effects run in declaration order, so
 * the director's listeners are attached before the first event is emitted.
 */
export const useDemoAuction = (holdMs: number) => {
  const [state, setState] = useState<RawRoomState | null>(null);
  const demoRef = useRef<DemoAuction | null>(null);
  if (!demoRef.current) demoRef.current = new DemoAuction(setState, holdMs);
  const demo = demoRef.current;
  demo.holdMs = holdMs;
  useEffect(() => () => demo.stop(), [demo]);
  return { demo, state: state ?? demo.state, socket: demo as unknown as Socket };
};

/** mode "auto": the scripted loop. "host": first player only, then the host drives. A scene: frozen there. */
export const useStartDemo = (demo: DemoAuction, mode: "auto" | "host" | DemoScene) => {
  useEffect(() => {
    if (mode === "auto") demo.run();
    else if (mode === "host") { demo.stop(); demo.next(); }
    else demo.scene(mode);
    return () => demo.stop();
  }, [demo, mode]);
};
