/**
 * CodeChef Platform Adapter
 * Retrieves verified public statistics from CodeChef user profile pages.
 *
 * Security & Data Integrity Guarantees:
 * - Verifies that the final URL stays under /users/ and contains a real profile container
 *   (CodeChef redirects non-existent handles to https://www.codechef.com/ with HTTP 200).
 * - Never fabricates a '1★' rank when a user is unrated (returns null).
 * - Never generates hardcoded/fallback solved problems when HTML problem extraction is unavailable.
 */

const CODECHEF_BASE_URL = 'https://www.codechef.com';

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

// In-memory cache to prevent 429 rate limits from CodeChef (TTL: 10 minutes)
const codechefCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Maps a real positive CodeChef numerical rating to standard star representation.
 * Returns null if the user has no valid rating (unrated).
 */
function computeStars(rating) {
  if (typeof rating !== 'number' || !Number.isFinite(rating) || rating <= 0) return null;
  if (rating < 1400) return '1★';
  if (rating < 1600) return '2★';
  if (rating < 1800) return '3★';
  if (rating < 2000) return '4★';
  if (rating < 2200) return '5★';
  if (rating < 2500) return '6★';
  return '7★';
}

/**
 * Maps CodeChef problem rating to difficulty.
 */
function mapCodechefDifficulty(rating) {
  if (typeof rating === 'number' && rating > 0) {
    if (rating < 1400) return 'easy';
    if (rating < 1800) return 'medium';
    return 'hard';
  }
  return 'medium';
}

function parseIntMatch(regex, html) {
  const m = html.match(regex);
  if (!m || m[1] === undefined) return null;
  const n = parseInt(String(m[1]).replace(/,/g, ''), 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/**
 * Verifies if a CodeChef handle exists and retrieves verified rating, rank, stars,
 * contests participated, and total solved count.
 * @param {string} handle
 * @returns {Promise<{ isValid: boolean, username?: string, profileUrl?: string, stats?: object, error?: string }>}
 */
async function verifyUser(handle) {
  try {
    const cleanHandle = String(handle || '').trim().replace(/^@+/, '');
    if (!cleanHandle || /\s/.test(cleanHandle)) {
      return { isValid: false, error: 'Valid CodeChef handle is required' };
    }

    const cacheKey = cleanHandle.toLowerCase();
    const cached = codechefCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return {
        isValid: true,
        username: cached.username,
        profileUrl: cached.profileUrl,
        stats: cached.stats,
      };
    }

    const profileUrl = `${CODECHEF_BASE_URL}/users/${encodeURIComponent(cleanHandle)}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(profileUrl, {
      headers: DEFAULT_HEADERS,
      signal: controller.signal,
      redirect: 'follow',
    });

    clearTimeout(timeoutId);

    if (response.status === 404) {
      return { isValid: false, error: `CodeChef user '${cleanHandle}' not found` };
    }

    if (response.status === 429) {
      return {
        isValid: false,
        error: 'CodeChef is currently rate limiting requests. Please wait 1-2 minutes and retry.',
      };
    }

    if (!response.ok) {
      return { isValid: false, error: `CodeChef responded with HTTP ${response.status}` };
    }

    // Reject redirects to homepage/login/other non-profile pages
    const finalUrl = String(response.url || '');
    if (!finalUrl.toLowerCase().includes('/users/')) {
      return { isValid: false, error: `CodeChef user '${cleanHandle}' not found` };
    }

    const html = await response.text();

    if (
      !html.includes('user-details-container') ||
      html.includes('Could not find page') ||
      html.includes('User does not exist')
    ) {
      return { isValid: false, error: `CodeChef user '${cleanHandle}' not found` };
    }

    // Guard against unexpected handle substitution
    const pageHandleMatch = html.match(/class=['"]m-username--link['"][^>]*>([^<]+)<\/span>/i);
    const pageHandle = pageHandleMatch ? pageHandleMatch[1].trim() : null;
    if (pageHandle && pageHandle.toLowerCase() !== cleanHandle.toLowerCase()) {
      return { isValid: false, error: `CodeChef returned unexpected profile '${pageHandle}'` };
    }

    // 1. Current Rating (null when unrated)
    const currentRating =
      parseIntMatch(/class=['"]rating-number['"][^>]*>\s*(\d+)/i, html);

    // 2. Highest Rating
    const highestRating =
      parseIntMatch(/\(Highest Rating\s*(\d+)\)/i, html) ??
      parseIntMatch(/Highest Rating[^\d]+(\d+)/i, html) ??
      currentRating;

    // 3. Stars (only when genuinely rated — never fabricate '1★' for unrated profiles)
    const starBadgeMatch = html.match(/class=['"]rating['"][^>]*>\s*(\d+)\s*(?:&#9733;|★)/i);
    const stars = starBadgeMatch
      ? `${starBadgeMatch[1]}★`
      : computeStars(currentRating);

    // 4. Global & Country Rank (null when Inactive / unranked)
    const globalRank =
      parseIntMatch(/class=['"]global-rank['"][^>]*>\s*(\d+)/i, html) ??
      parseIntMatch(/href=['"]\/ratings\/all['"][^>]*>\s*<strong>\s*(\d+)\s*<\/strong>/i, html);

    const countryRank =
      parseIntMatch(/class=['"]country-rank['"][^>]*>\s*(\d+)/i, html) ??
      parseIntMatch(/href=['"]\/ratings\/all\?filterBy=Country[^'"]*['"][^>]*>\s*<strong>\s*(\d+)\s*<\/strong>/i, html);

    // 5. Contests Participated
    const contestsParticipated =
      parseIntMatch(/No\.\s*of\s*Contests\s*Participated:\s*<b>\s*(\d+)\s*<\/b>/i, html) ?? 0;

    // 6. Total Problems Solved (authoritative header on CodeChef profile)
    const totalSolved = parseIntMatch(/Total Problems Solved:\s*(\d+)/i, html);

    // 7. Display Name
    const nameMatch = html.match(/<h1[^>]*class=['"]h2-style['"][^>]*>([^<]+)<\/h1>/i);
    const displayName = nameMatch ? nameMatch[1].trim() : cleanHandle;

    const stats = {
      name: displayName,
      rating: currentRating,
      maxRating: highestRating,
      highestRating,
      stars,
      rank: stars,
      globalRank,
      countryRank,
      contestsParticipated,
      totalSolved, // number when explicitly present on profile, otherwise null (never guessed)
      source: profileUrl,
    };

    const resolvedHandle = pageHandle || cleanHandle;
    const resolvedUrl = `${CODECHEF_BASE_URL}/users/${encodeURIComponent(resolvedHandle)}`;

    codechefCache.set(cacheKey, {
      username: resolvedHandle,
      profileUrl: resolvedUrl,
      stats,
      html,
      timestamp: Date.now(),
    });

    return {
      isValid: true,
      username: resolvedHandle,
      profileUrl: resolvedUrl,
      stats,
    };
  } catch (err) {
    const isTimeout = err.name === 'AbortError';
    return {
      isValid: false,
      error: isTimeout ? 'CodeChef connection timed out. Please retry.' : err.message,
    };
  }
}

/**
 * Fetches verified CodeChef profile stats and any real problem titles listed on the profile HTML.
 * Never fabricates fallback problem records or overwrites verified totalSolved with an array length.
 * @param {string} handle
 * @param {number} limit
 * @returns {Promise<{ success: boolean, problems: Array, stats: object, problemListAvailable?: boolean, error?: string }>}
 */
async function fetchSolvedProblems(handle, limit = 100) {
  try {
    const cleanHandle = String(handle || '').trim().replace(/^@+/, '');
    const verification = await verifyUser(cleanHandle);
    if (!verification.isValid) {
      return { success: false, problems: [], stats: {}, error: verification.error };
    }

    const cached = codechefCache.get(cleanHandle.toLowerCase());
    const html = cached?.html || '';
    const problems = [];
    const seen = new Set();

    // Only extract real problem rows when present in the profile's problems-solved section
    if (html) {
      const probSolvedIdx = html.indexOf('problems-solved');
      if (probSolvedIdx !== -1) {
        const section = html.slice(probSolvedIdx, probSolvedIdx + 60000);
        const probMatches = [...section.matchAll(/<span[^>]*style=['"]font-size:\s*12px['"][^>]*>([^<]+)<\/span>/gi)];

        for (let i = 0; i < probMatches.length && problems.length < limit; i++) {
          const name = probMatches[i][1].trim();
          const cleanKey = name.toLowerCase();

          if (name && !seen.has(cleanKey)) {
            seen.add(cleanKey);
            const slug = name.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase();
            problems.push({
              title: name,
              platform: 'codechef',
              link: `https://www.codechef.com/problems/${encodeURIComponent(slug)}`,
              difficulty: mapCodechefDifficulty(verification.stats?.rating),
              topics: ['Competitive Programming', 'CodeChef'],
              submittedAt: new Date(),
              rawSlug: slug,
            });
          }
        }
      }
    }

    return {
      success: true,
      problems,
      problemListAvailable: problems.length > 0,
      stats: verification.stats,
    };
  } catch (err) {
    return {
      success: false,
      problems: [],
      stats: {},
      error: err.message,
    };
  }
}

/**
 * Clears in-memory cache (useful when verifying fresh profile corrections).
 */
function clearCache(handle) {
  if (handle) {
    codechefCache.delete(String(handle).trim().toLowerCase());
  } else {
    codechefCache.clear();
  }
}

module.exports = {
  verifyUser,
  fetchSolvedProblems,
  computeStars,
  mapCodechefDifficulty,
  clearCache,
};
