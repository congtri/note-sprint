/**
 * Test stub for vite-plugin-pwa's virtual module. The real module only exists
 * after a production build, so tests provide a no-op registration.
 */
export function useRegisterSW() {
  return {
    needRefresh: [false, () => undefined] as const,
    offlineReady: [false, () => undefined] as const,
    updateServiceWorker: async () => undefined,
  };
}
