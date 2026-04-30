import { EventEmitter } from "node:events";

declare global {
  var __urnaBus: EventEmitter | undefined;
}

export const bus: EventEmitter = globalThis.__urnaBus ?? new EventEmitter();
bus.setMaxListeners(200);
if (process.env.NODE_ENV !== "production") {
  globalThis.__urnaBus = bus;
}

export type ElectionEvent =
  | { type: "vote"; at: number }
  | { type: "status"; status: string; at: number }
  | { type: "candidate"; at: number };

function channel(electionId: string) {
  return `election:${electionId}`;
}

export function emitElection(electionId: string, event: ElectionEvent) {
  bus.emit(channel(electionId), event);
}

export function subscribeElection(
  electionId: string,
  handler: (event: ElectionEvent) => void,
): () => void {
  const ch = channel(electionId);
  bus.on(ch, handler);
  return () => {
    bus.off(ch, handler);
  };
}
