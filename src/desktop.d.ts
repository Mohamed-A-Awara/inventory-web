/** Injected by desktop/preload.cjs when the app runs inside Electron. */
interface Window {
  makhzan?: {
    apiUrl: string;
    desktop: boolean;
  };
}
