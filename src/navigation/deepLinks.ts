export type DeepLinkRoute =
  | { screen: 'DeviceDetail'; deviceId: string }
  | { screen: 'DiagnosticReport'; runId: string; highlightMetric?: string }
  | { screen: 'Home' };

/**
 * Parses custom scheme (diag://) and universal links (https://app.diagnostics.dev/) into typed routes.
 */
export function parseDeepLink(rawUrl: string): DeepLinkRoute {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { screen: 'Home' };
  }

  const normalizedPath =
    url.protocol === 'diag:'
      ? `/${url.hostname}${url.pathname}`.replace(/\/+$/, '')
      : url.pathname.replace(/\/+$/, '');

  const segments = normalizedPath.split('/').filter(Boolean);

  if (segments[0] === 'device' && segments[1]) {
    return { screen: 'DeviceDetail', deviceId: segments[1] };
  }

  if (segments[0] === 'report' && segments[1]) {
    const metric = url.searchParams.get('metric') ?? undefined;
    return { screen: 'DiagnosticReport', runId: segments[1], highlightMetric: metric };
  }

  return { screen: 'Home' };
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: {
    deepLink?: string;
  };
}

/**
 * Maps an incoming push notification payload to a navigation target.
 */
export function resolvePushNotificationRoute(payload: PushNotificationPayload): DeepLinkRoute {
  if (payload.data?.deepLink) {
    return parseDeepLink(payload.data.deepLink);
  }
  return { screen: 'Home' };
}
