export function generateId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `hc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
