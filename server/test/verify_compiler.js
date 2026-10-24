async function test() {
  try {
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo@codefolio.local', password: 'DemoPassword123!' }),
    }).then((r) => r.json());

    if (!loginRes.token) {
      console.error('Login failed:', loginRes);
      return;
    }
    const token = loginRes.token;
    const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };

    // 1. Fetch compiler problems
    const problemsRes = await fetch('http://localhost:5000/api/compiler/problems', { headers }).then((r) => r.json());
    console.log('Compiler problems count:', problemsRes.data?.length);

    // 2. Run code
    const runRes = await fetch('http://localhost:5000/api/compiler/run', {
      method: 'POST',
      headers,
      body: JSON.stringify({ code: 'import sys\nprint("Compiler execution working!")', language: 'python', stdin: '' }),
    }).then((r) => r.json());
    console.log('Run code status:', runRes.data?.status, '| stdout:', runRes.data?.stdout?.trim());

    // 3. Submit code for first problem
    if (problemsRes.data?.[0]) {
      const p = problemsRes.data[0];
      const problemDetail = await fetch('http://localhost:5000/api/compiler/problems/' + p.id, { headers }).then((r) => r.json());
      const pythonStarter = problemDetail.data?.starterCode?.python;

      const submitRes = await fetch('http://localhost:5000/api/compiler/submit', {
        method: 'POST',
        headers,
        body: JSON.stringify({ problemId: p.id, code: pythonStarter, language: 'python' }),
      }).then((r) => r.json());
      console.log('Submission status for', p.title, ':', submitRes.data?.status, '| passed:', submitRes.data?.testCasesPassed, '/', submitRes.data?.totalTestCases);
    }

    // 4. Check recent activity
    const recentRes = await fetch('http://localhost:5000/api/analytics/recent-activity', { headers }).then((r) => r.json());
    console.log('Recent activity count:', recentRes.data?.length, '| latest:', recentRes.data?.[0]?.title, '->', recentRes.data?.[0]?.status);
  } catch (err) {
    console.error('Test error:', err);
  }
}

test();
