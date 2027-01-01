/** Fetches ahead what may be needed without a network, once the page itself is done. */
export function whenQuiet(fetchAhead: () => Promise<unknown>): () => void {
  const go = () => void fetchAhead().catch(() => {}); // then it's fetched when it's asked for
  if ("requestIdleCallback" in window) {
    const id = requestIdleCallback(go, { timeout: 5000 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(go, 2000); // Safari
  return () => clearTimeout(id);
}
