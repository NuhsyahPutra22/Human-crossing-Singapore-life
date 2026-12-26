/** Calls `f` eight times a second until stopped. */
export function heartbeat(f: () => void) { const t = setInterval(f, 125); return () => clearInterval(t) }
