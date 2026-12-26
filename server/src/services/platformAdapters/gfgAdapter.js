/**
 * GeeksforGeeks Platform Adapter
 * Retrieves verified user statistics from GeeksforGeeks' public profile JSON endpoint.
 *
 * Security & Data Integrity Guarantees:
 * - Never substitutes a different handle (e.g. mentor cards in HTML/RSC payloads).
 * - Never generates fabricated/sample problem records when the problem list mirror is unavailable.
 * - Never confuses coding score, institute rank, or POTD streaks with total_problems_solved.
 */

const GFG_BASE_URL = 'https://www.geeksforgeeks.org';
const GFG_PROFILE_API = 'https://authapi.geeksforgeeks.org/api-get/user-profile-info/';
const GFG_COMMUNITY_API = 'https://geeks-for-geeks-api.vercel.app';

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
};

// In-memory cache to prevent redundant HTTP queries and rate limits (TTL: 10 minutes)
const userCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Normalizes GFG difficulty into standard 'easy' | 'medium' | 'hard'.
 */
function normalizeGfgDifficulty(rawDiff) {
  const d = String(rawDiff || '').toLowerCase().trim();
  if (['school', 'basic', 'easy'].includes(d)) return 'easy';
  if (['medium'].includes(d)) return 'medium';
  if (['hard'].includes(d)) return 'hard';
  return 'medium';
}

/**
 * Safely parses a non-negative integer field, returning null when absent/invalid.
 */
function toNonNegativeIntOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.floor(num);
}

/**
 * Verifies if a GeeksforGeeks username exists and retrieves exact profile stats
 * from the official profile JSON endpoint scoped strictly to the requested handle.
 * @param {string} username
 * @returns {Promise<{ isValid: boolean, username?: string, profileUrl?: string, stats?: object, error?: string }>}
 */
async function verifyUser(username) {
  try {
    const cleanUsername = String(username || '').trim().replace(/^@+/, '');
    if (!cleanUsername || /\s/.test(cleanUsername)) {
      return { isValid: false, error: 'Valid GeeksforGeeks username is required' };
    }

    const cacheKey = cleanUsername.toLowerCase();
    const cached = userCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return {
        isValid: true,
        username: cached.username,
        profileUrl: cached.profileUrl,
        stats: cached.stats,
      };
    }

    const apiUrl = `${GFG_PROFILE_API}?handle=${encodeURIComponent(cleanUsername)}`;
    let response = null;
    let payload = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);

        response = await fetch(apiUrl, {
          headers: DEFAULT_HEADERS,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.status === 400 || response.status === 404) {
          return { isValid: false, error: `GeeksforGeeks user '${cleanUsername}' not found` };
        }

        if (response.status === 429) {
          return { isValid: false, error: 'GeeksforGeeks is rate limiting requests. Please retry shortly.' };
        }

        if (!response.ok) {
          return { isValid: false, error: `GeeksforGeeks responded with HTTP ${response.status}` };
        }

        payload = await response.json();
        break;
      } catch (networkErr) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }
        throw networkErr;
      }
    }

    const data = payload?.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { isValid: false, error: payload?.message || `GeeksforGeeks user '${cleanUsername}' not found` };
    }

    const totalSolved = toNonNegativeIntOrNull(data.total_problems_solved);
    if (totalSolved === null) {
      return { isValid: false, error: 'GeeksforGeeks profile statistics are unavailable' };
    }

    const stats = {
      totalSolved,
      score: toNonNegativeIntOrNull(data.score),
      monthlyScore: toNonNegativeIntOrNull(data.monthly_score),
      instituteRank: toNonNegativeIntOrNull(data.institute_rank),
      instituteName: data.institute_name || null,
      streak: toNonNegativeIntOrNull(data.pod_solved_current_streak) ?? 0,
      longestStreak: toNonNegativeIntOrNull(data.pod_solved_longest_streak) ?? 0,
      potdCorrectSubmissions: toNonNegativeIntOrNull(data.pod_correct_submissions_count),
      articlesPublished: toNonNegativeIntOrNull(data.total_articles_published),
      avatar: data.profile_image_url || null,
      name: data.name || cleanUsername,
      // Explicitly null so callers never confuse unavailable ratings with real data
      rating: null,
      maxRating: null,
      rank: null,
      contestsParticipated: 0,
      source: 'authapi.geeksforgeeks.org',
    };

    const profileUrl = `${GFG_BASE_URL}/profile/${encodeURIComponent(cleanUsername)}/`;

    // Strictly preserve the verified requested username — NEVER substitute a mentor/unrelated handle
    userCache.set(cacheKey, {
      username: cleanUsername,
      profileUrl,
      stats,
      timestamp: Date.now(),
    });

    return {
      isValid: true,
      username: cleanUsername,
      profileUrl,
      stats,
    };
  } catch (err) {
    const isTimeout = err.name === 'AbortError';
    return {
      isValid: false,
      error: isTimeout ? 'GeeksforGeeks connection timed out. Please retry.' : err.message,
    };
  }
}

/**
 * Fetches verified profile statistics and (when available) real solved problems for a GFG user.
 * Never fabricates placeholder/sample problems when the third-party problem list mirror is unavailable.
 * @param {string} username
 * @param {number} limit
 * @returns {Promise<{ success: boolean, problems: Array, stats: object, problemListAvailable?: boolean, error?: string }>}
 */
async function fetchSolvedProblems(username, limit = 50) {
  try {
    const verification = await verifyUser(username);
    if (!verification.isValid) {
      return { success: false, problems: [], stats: {}, error: verification.error };
    }

    const cleanUsername = verification.username;
    const problems = [];
    let problemListAvailable = false;

    // Best-effort real problem list lookup from community mirror (never substitutes fake problems if unavailable)
    try {
      const mirrorUrl = `${GFG_COMMUNITY_API}/${encodeURIComponent(cleanUsername)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const mirrorRes = await fetch(mirrorUrl, {
        headers: { 'User-Agent': 'CodeFolio-Sync/1.0' },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (mirrorRes.ok) {
        const mirrorData = await mirrorRes.json();
        const solvedStats = mirrorData?.solvedStats;

        if (solvedStats && typeof solvedStats === 'object' && !mirrorData.error) {
          problemListAvailable = true;

          for (const [category, catObj] of Object.entries(solvedStats)) {
            const rawQuestions = Array.isArray(catObj?.questions) ? catObj.questions : [];
            const difficulty = normalizeGfgDifficulty(category);

            for (const q of rawQuestions) {
              const title = String(q.question || q.name || '').trim();
              if (!title) continue;
              const link = q.questionUrl || `https://www.geeksforgeeks.org/problems/${encodeURIComponent(title.toLowerCase().replace(/\s+/g, '-'))}/1`;

              problems.push({
                title,
                platform: 'gfg',
                link,
                difficulty,
                topics: ['Data Structures', 'Algorithms', 'GeeksforGeeks'],
                submittedAt: new Date(),
                rawSlug: title.toLowerCase().replace(/[^a-z0-9]/g, '-'),
              });

              if (problems.length >= limit) break;
            }
            if (problems.length >= limit) break;
          }
        }
      }
    } catch {
      // Mirror unavailable or timed out; keep real verified stats and return empty problem list
    }

    return {
      success: true,
      problems,
      problemListAvailable,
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
function clearCache(username) {
  if (username) {
    userCache.delete(String(username).trim().toLowerCase());
  } else {
    userCache.clear();
  }
}

module.exports = {
  verifyUser,
  fetchSolvedProblems,
  normalizeGfgDifficulty,
  clearCache,
};
