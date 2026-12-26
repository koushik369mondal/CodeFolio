/**
 * Honest Competitive Programming Platform Discovery Service.
 *
 * Security & Verification Guarantee:
 * - Never assumes a platform account belongs to a user because its email matches their Google email.
 * - Never requests or stores platform passwords.
 * - Reports `manual_connection_required` whenever a platform does not offer official third-party
 *   OAuth identity verification mapped to a Google account.
 */

const PLATFORM_CATALOG = {
  leetcode: {
    platform: 'leetcode',
    displayName: 'LeetCode',
    autoDiscoverySupported: false,
    oauthSupported: false,
    connectionStatus: 'manual_connection_required',
    apiType: 'Public GraphQL API',
    apiCapability: 'Public profile solved counts (Easy/Medium/Hard), ranking, and recent accepted submissions.',
    limitations: 'No third-party OAuth discovery; public sync is limited to recent accepted submissions without private session cookies.',
    placeholder: 'e.g. lee215 or leetcode.com/u/lee215',
    buildProfileUrl: (username) => `https://leetcode.com/u/${encodeURIComponent(username)}/`,
  },
  codeforces: {
    platform: 'codeforces',
    displayName: 'Codeforces',
    autoDiscoverySupported: false,
    oauthSupported: false,
    connectionStatus: 'manual_connection_required',
    apiType: 'Official REST API',
    apiCapability: 'Official user info, current/max rating, rank title, contest participation count, and accepted submissions.',
    limitations: 'No OAuth linking from a Google email; enter your public handle to verify and sync.',
    placeholder: 'e.g. tourist or codeforces.com/profile/tourist',
    buildProfileUrl: (username) => `https://codeforces.com/profile/${encodeURIComponent(username)}`,
  },
  gfg: {
    platform: 'gfg',
    displayName: 'GeeksforGeeks',
    autoDiscoverySupported: false,
    oauthSupported: false,
    connectionStatus: 'manual_connection_required',
    apiType: 'Public Profile (Limited)',
    apiCapability: 'Publicly accessible solved count, coding score, and institute rank where permitted.',
    limitations: 'No official OAuth discovery or public submissions API; manual profile URL/username required.',
    placeholder: 'e.g. username or geeksforgeeks.org/profile/username',
    buildProfileUrl: (username) => `https://www.geeksforgeeks.org/profile/${encodeURIComponent(username)}/`,
  },
  codechef: {
    platform: 'codechef',
    displayName: 'CodeChef',
    autoDiscoverySupported: false,
    oauthSupported: false,
    connectionStatus: 'manual_connection_required',
    apiType: 'Public Profile (Rate-Limited)',
    apiCapability: 'Publicly accessible rating, stars, and global/country rank where permitted.',
    limitations: 'No official open OAuth discovery API; strictly rate-limited. Supports manual profile linking if sync is unavailable.',
    placeholder: 'e.g. handle or codechef.com/users/handle',
    buildProfileUrl: (username) => `https://www.codechef.com/users/${encodeURIComponent(username)}`,
  },
};

function getProfileUrl(platform, username) {
  const meta = PLATFORM_CATALOG[platform];
  if (!meta || !username) return '';
  return meta.buildProfileUrl(username);
}

/**
 * Runs honest discovery for an authenticated user (never fabricates connections).
 */
function runPlatformDiscovery(existingConnections = []) {
  const connectedMap = new Map(existingConnections.map((c) => [c.platform, c]));

  return Object.values(PLATFORM_CATALOG).map((meta) => {
    const existing = connectedMap.get(meta.platform);
    const isConnected = existing && existing.connectionStatus !== 'not_connected' && existing.username;

    return {
      platform: meta.platform,
      displayName: meta.displayName,
      autoDiscoverySupported: meta.autoDiscoverySupported,
      oauthSupported: meta.oauthSupported,
      connectionStatus: isConnected ? existing.connectionStatus : meta.connectionStatus,
      apiType: meta.apiType,
      apiCapability: meta.apiCapability,
      limitations: meta.limitations,
      placeholder: meta.placeholder,
      username: isConnected ? existing.username : null,
      profileUrl: isConnected ? existing.profileUrl || meta.buildProfileUrl(existing.username) : '',
      lastSyncedAt: existing?.lastSyncedAt || null,
      verifiedAt: existing?.verifiedAt || null,
    };
  });
}

module.exports = {
  PLATFORM_CATALOG,
  getProfileUrl,
  runPlatformDiscovery,
};
