/**
 * Verification Suite: DSA Pattern Library, Progress Persistence,
 * Non-Destructive Revisions, User Isolation, Notes & 90-Day Trackers.
 */

const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-patterns-suite';

const app = require('../src/app');
const User = require('../src/models/User');
const Pattern = require('../src/models/Pattern');
const PatternProblem = require('../src/models/PatternProblem');
const { seedPatternLibrary } = require('../src/utils/seedPatterns');
const generateToken = require('../src/utils/generateToken');

function request(server, method, path, { token, body } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

(async () => {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const server = app.listen(0);

  try {
    // 1. Seed idempotency
    const s1 = await seedPatternLibrary();
    assert.strictEqual(s1.patterns, 56, 'Expected 56 patterns seeded');
    assert.strictEqual(s1.problems, 112, 'Expected 112 problems seeded');
    const s2 = await seedPatternLibrary();
    assert.strictEqual(s2.skipped, true, 'Second seed should skip');
    assert.strictEqual(await Pattern.countDocuments(), 56);
    assert.strictEqual(await PatternProblem.countDocuments(), 112);

    // 2. Verify all 112 links & metadata
    const allProbs = await PatternProblem.find({}).lean();
    assert.strictEqual(allProbs.length, 112);
    let directYt = 0;
    let searchYt = 0;
    for (const p of allProbs) {
      assert(p.leetcodeUrl.startsWith('https://leetcode.com/problems/'), `Bad LC URL: ${p.leetcodeUrl}`);
      assert(p.youtubeUrl.startsWith('https://www.youtube.com/'), `Bad YT URL: ${p.youtubeUrl}`);
      assert(['easy', 'medium', 'hard'].includes(p.difficulty), `Bad diff: ${p.difficulty}`);
      if (p.youtubeLinkType === 'direct') {
        assert(p.youtubeUrl.includes('/watch?v='), `Direct link missing watch?v=: ${p.youtubeUrl}`);
        directYt++;
      } else {
        assert.strictEqual(p.youtubeLinkType, 'search');
        assert(p.youtubeUrl.includes('/results?search_query='), `Search link malformed: ${p.youtubeUrl}`);
        searchYt++;
      }
    }
    console.log(`✅ Links verified: 112 LeetCode URLs, ${directYt} direct YouTube, ${searchYt} search fallback`);

    // 3. Auth protection
    const unauth = await request(server, 'GET', '/api/patterns');
    assert.strictEqual(unauth.status, 401, 'Unauthenticated access must return 401');

    // Create two isolated users
    const userA = await User.create({ name: 'Alice', email: 'alice@test.local', passwordHash: 'hashA' });
    const userB = await User.create({ name: 'Bob', email: 'bob@test.local', passwordHash: 'hashB' });
    const tokenA = generateToken(userA._id);
    const tokenB = generateToken(userB._id);

    // 4. GET /api/patterns
    const listRes = await request(server, 'GET', '/api/patterns', { token: tokenA });
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.json.data.patterns.length, 56);
    assert.strictEqual(listRes.json.data.overview.totalProblems, 112);

    const pat1 = listRes.json.data.patterns[0];
    const lc167 = pat1.problems.find((p) => p.leetcodeNumber === 167);
    assert(lc167, 'LC 167 must exist in pattern 1');

    // 5. Mark LC 167 solved, verify no double-counting
    const solve1 = await request(server, 'PATCH', `/api/patterns/problems/${lc167.id}/progress`, {
      token: tokenA,
      body: { status: 'solved', notes: 'Two pointer converge from ends' },
    });
    assert.strictEqual(solve1.status, 200);
    assert.strictEqual(solve1.json.data.overview.problemsSolved, 1);
    assert.strictEqual(solve1.json.data.patternStats.completionPercentage, 50);
    const firstCompletedAt = solve1.json.data.progress.completedAt;
    assert(firstCompletedAt, 'completedAt must be set when solved');

    // Re-mark solved -> still 1!
    const solve2 = await request(server, 'PATCH', `/api/patterns/problems/${lc167.id}/progress`, {
      token: tokenA,
      body: { status: 'solved' },
    });
    assert.strictEqual(solve2.json.data.overview.problemsSolved, 1, 'Must not double-count solved problem');
    assert.strictEqual(solve2.json.data.progress.completedAt, firstCompletedAt, 'completedAt must stay preserved');

    // 6. Switch solved -> needs_revision without corrupting history
    const rev = await request(server, 'PATCH', `/api/patterns/problems/${lc167.id}/progress`, {
      token: tokenA,
      body: { status: 'needs_revision' },
    });
    assert.strictEqual(rev.status, 200);
    assert.strictEqual(rev.json.data.progress.status, 'needs_revision');
    assert.strictEqual(rev.json.data.progress.everSolved, true, 'everSolved must remain true');
    assert.strictEqual(rev.json.data.progress.completedAt, firstCompletedAt, 'completedAt must remain preserved');
    assert.strictEqual(rev.json.data.progress.revisionCount, 1, 'revisionCount should increment to 1');
    assert.strictEqual(rev.json.data.overview.problemsNeedsRevision, 1);
    assert.strictEqual(rev.json.data.overview.everSolvedCount, 1);

    // 7. User isolation: Bob sees 0 solved & 0 revisions
    const bobStats = await request(server, 'GET', '/api/patterns/stats', { token: tokenB });
    assert.strictEqual(bobStats.json.data.problemsSolved, 0);
    assert.strictEqual(bobStats.json.data.problemsNeedsRevision, 0);
    assert.strictEqual(bobStats.json.data.everSolvedCount, 0);

    // 8. Pattern detail & editable notes
    const saveNote = await request(server, 'PUT', `/api/patterns/${pat1.slug}/notes`, {
      token: tokenA,
      body: {
        explanation: 'Sorted array converging pointers.',
        whenToUse: 'Pair sum / target in sorted array.',
        coreIntuition: 'Move smaller side up or larger side down.',
        commonApproaches: 'l = 0, r = n - 1',
        personalNotes: 'Watch out for duplicates in 3Sum.',
      },
    });
    assert.strictEqual(saveNote.status, 200);
    const detailA = await request(server, 'GET', `/api/patterns/${pat1.slug}`, { token: tokenA });
    assert.strictEqual(detailA.json.data.userNotes.explanation, 'Sorted array converging pointers.');
    const detailB = await request(server, 'GET', `/api/patterns/${pat1.slug}`, { token: tokenB });
    assert.strictEqual(detailB.json.data.userNotes.explanation, '', 'Notes must be isolated per user');

    // 9. Filters & Search
    const searchRes = await request(server, 'GET', '/api/patterns?search=3sum', { token: tokenA });
    assert(searchRes.json.data.patterns.some((p) => p.patternNumber === 1), 'Search by problem title failed');
    const dpRes = await request(server, 'GET', '/api/patterns?category=Dynamic%20Programming', { token: tokenA });
    assert(dpRes.json.data.patterns.length >= 8, 'DP category filter returned too few patterns');
    const hardRes = await request(server, 'GET', '/api/patterns?difficulty=hard', { token: tokenA });
    assert(hardRes.json.data.patterns.length > 0, 'Hard difficulty filter failed');

    // 10. 45-Day Trackers (Phase 1 & Phase 2)
    const trkRes = await request(server, 'GET', '/api/patterns/tracker', { token: tokenA });
    assert.strictEqual(trkRes.status, 200);
    assert.strictEqual(trkRes.json.data.phase1.days.length, 45);
    assert.strictEqual(trkRes.json.data.phase2.days.length, 45);
    assert.strictEqual(trkRes.json.data.goldenRules.length, 5);
    assert.strictEqual(trkRes.json.data.phase1.days[0].assignedPatterns.length, 2, 'Day 1 should have 2 patterns');
    assert.strictEqual(trkRes.json.data.phase1.days[28].isBuffer, true, 'Day 29 should be buffer day');

    const updP2 = await request(server, 'PATCH', '/api/patterns/tracker/2/5', {
      token: tokenA,
      body: { completed: true, completedProblems: 4, targetProblems: 4, revisionCount: 2, blindMode: true, notes: 'Solid session' },
    });
    assert.strictEqual(updP2.status, 200);
    assert.strictEqual(updP2.json.data.completed, true);
    assert.strictEqual(updP2.json.data.blindMode, true);

    const trkAfter = await request(server, 'GET', '/api/patterns/tracker', { token: tokenA });
    assert.strictEqual(trkAfter.json.data.phase2.stats.totalCompletedDays, 1);
    assert.strictEqual(trkAfter.json.data.phase2.stats.totalRevisions, 2);

    // 11. Daily Practice endpoint
    const dp = await request(server, 'GET', '/api/patterns/daily-practice', { token: tokenA });
    assert.strictEqual(dp.status, 200);
    assert.strictEqual(dp.json.data.mixedPicks.length, 4);
    assert.strictEqual(dp.json.data.goldenRules.length, 5);
    const uniqueMixedPatterns = new Set(dp.json.data.mixedPicks.map((m) => m.patternNumber));
    assert.strictEqual(uniqueMixedPatterns.size, 4, 'Mixed practice picks must come from 4 distinct patterns');

    console.log('🎉 ALL PATTERN LIBRARY & TRACKER VERIFICATION CHECKS PASSED!');
  } finally {
    server.close();
    await mongoose.disconnect();
    await mongod.stop();
  }
})().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
