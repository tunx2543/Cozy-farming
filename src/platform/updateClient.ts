export const CURRENT_ANDROID_APP_VERSION = '1.0.0';

export interface AppUpdateManifest {
  schemaVersion: number;
  latestAppVersion: string;
  minimumSupportedAppVersion: string;
  apkDownloadUrl: string | null;
  releaseNotes: string[];
}

export interface LiveGameContent {
  schemaVersion: number;
  contentVersion: string;
  publishedAt: string;
  announcement: null | {
    id: string;
    titleTh: string;
    messageTh: string;
    level?: 'info' | 'warning';
  };
  patchNotes: string[];
  featureFlags: Record<string, boolean>;
}

export interface LiveUpdateState {
  manifest: AppUpdateManifest | null;
  content: LiveGameContent | null;
  updateAvailable: boolean;
  updateRequired: boolean;
}

function compareVersions(left: string, right: string): number {
  const a = left.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const b = right.split('.').map((part) => Number.parseInt(part, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const difference = (a[i] || 0) - (b[i] || 0);
    if (difference !== 0) return difference > 0 ? 1 : -1;
  }
  return 0;
}

export async function fetchLiveUpdates(): Promise<LiveUpdateState> {
  const [manifestResponse, contentResponse] = await Promise.all([
    fetch('/api/app-update/manifest', { cache: 'no-store' }),
    fetch('/api/game-content', { cache: 'no-store' }),
  ]);

  if (!manifestResponse.ok || !contentResponse.ok) {
    throw new Error('Live update service is temporarily unavailable');
  }

  const manifest = (await manifestResponse.json()) as AppUpdateManifest;
  const content = (await contentResponse.json()) as LiveGameContent;
  const appVersion = CURRENT_ANDROID_APP_VERSION;

  return {
    manifest,
    content,
    updateAvailable: compareVersions(manifest.latestAppVersion, appVersion) > 0,
    updateRequired: compareVersions(manifest.minimumSupportedAppVersion, appVersion) > 0,
  };
}
