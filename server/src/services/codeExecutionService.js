/**
 * Safe, sandboxed code execution service using Judge0 CE API.
 * Never executes untrusted code directly on the application server.
 */

const JUDGE0_BASE_URL = (process.env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/+$/, '');

// Judge0 Language ID Mapping
const LANGUAGE_IDS = {
  cpp: 54,        // C++ (GCC 9.2.0)
  java: 62,       // Java (OpenJDK 13.0.1)
  python: 71,     // Python (3.8.1)
  javascript: 63, // JavaScript (Node.js 12.14.0)
};

/**
 * Executes a single code snippet against an optional stdin.
 */
async function executeSingleRun({ code, language, stdin = '', cpuTimeLimit = 5, memoryLimit = 256000 }) {
  const langKey = String(language || '').toLowerCase().trim();
  const langId = LANGUAGE_IDS[langKey];

  if (!langId) {
    throw new Error(`Unsupported programming language: '${language}'. Supported languages are cpp, java, python, javascript.`);
  }

  if (!code || typeof code !== 'string' || !code.trim()) {
    throw new Error('Source code cannot be empty.');
  }

  // Pre-process Java code: ensure public class is Main if present
  let processedCode = code;
  if (langKey === 'java' && !processedCode.includes('public class Main')) {
    // If user wrote 'public class Solution', replace with 'public class Main'
    processedCode = processedCode.replace(/public\s+class\s+\w+/, 'public class Main');
  }

  const endpoint = `${JUDGE0_BASE_URL}/submissions?base64_encoded=false&wait=true`;

  const payload = {
    source_code: processedCode,
    language_id: langId,
    stdin: String(stdin || ''),
    cpu_time_limit: Math.min(Math.max(cpuTimeLimit, 1), 10), // clamp between 1 and 10 seconds
    memory_limit: memoryLimit,
  };

  const headers = { 'Content-Type': 'application/json' };
  if (process.env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = process.env.JUDGE0_API_KEY;
    headers['X-RapidAPI-Host'] = 'judge0-ce.p.rapidapi.com';
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Code execution service error (${response.status}): ${errorText || response.statusText}`);
  }

  const result = await response.json();

  const statusId = result.status?.id || 0;
  const statusDesc = result.status?.description || 'Unknown';

  // Format runtime in milliseconds (Judge0 returns seconds as string)
  const runtimeMs = result.time ? Math.round(parseFloat(result.time) * 1000) : 0;
  const memoryKb = result.memory ? Number(result.memory) : 0;

  let executionStatus = 'Success';
  let errorMessage = '';

  if (statusId === 6) {
    executionStatus = 'Compilation Error';
    errorMessage = result.compile_output || 'Compilation failed.';
  } else if (statusId === 5) {
    executionStatus = 'Time Limit Exceeded';
    errorMessage = 'Time Limit Exceeded: Process exceeded CPU time quota.';
  } else if (statusId >= 7 && statusId <= 12) {
    executionStatus = 'Runtime Error';
    errorMessage = result.stderr || statusDesc;
  } else if (statusId !== 3) {
    executionStatus = statusDesc;
    errorMessage = result.stderr || result.message || statusDesc;
  }

  return {
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    compileOutput: result.compile_output || '',
    status: executionStatus,
    statusId,
    statusDescription: statusDesc,
    runtime: runtimeMs,
    memory: memoryKb,
    errorMessage,
  };
}

/**
 * Normalizes string outputs for diff comparison (removes trailing whitespace / CRLF)
 */
function normalizeOutput(str) {
  if (str == null) return '';
  return String(str)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

/**
 * Evaluates full submission against a list of test cases.
 */
async function evaluateProblemSubmission({ code, language, testCases = [] }) {
  if (!Array.isArray(testCases) || testCases.length === 0) {
    // If problem has no explicit test cases, run one execution to check compilation and basic run
    const single = await executeSingleRun({ code, language, stdin: '' });
    return {
      status: single.status === 'Success' ? 'Accepted' : single.status,
      testCasesPassed: single.status === 'Success' ? 1 : 0,
      totalTestCases: 1,
      runtime: single.runtime,
      memory: single.memory,
      errorMessage: single.errorMessage,
      details: [
        {
          index: 0,
          passed: single.status === 'Success',
          input: '',
          expectedOutput: '',
          actualOutput: single.stdout,
          error: single.errorMessage,
          runtime: single.runtime,
          memory: single.memory,
          isHidden: false,
        },
      ],
    };
  }

  const results = [];
  let totalRuntime = 0;
  let maxMemory = 0;
  let allPassed = true;
  let finalStatus = 'Accepted';
  let firstErrorMessage = '';

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const input = String(tc.input || '');
    const expected = normalizeOutput(tc.expectedOutput || '');

    try {
      const exec = await executeSingleRun({
        code,
        language,
        stdin: input,
      });

      totalRuntime += exec.runtime;
      if (exec.memory > maxMemory) maxMemory = exec.memory;

      const actual = normalizeOutput(exec.stdout);

      if (exec.status === 'Compilation Error') {
        finalStatus = 'Compilation Error';
        firstErrorMessage = exec.compileOutput || exec.errorMessage;
        results.push({
          index: i,
          passed: false,
          input: tc.isHidden ? '[Hidden]' : input,
          expectedOutput: tc.isHidden ? '[Hidden]' : expected,
          actualOutput: '',
          error: exec.compileOutput,
          runtime: 0,
          memory: 0,
          isHidden: Boolean(tc.isHidden),
        });
        allPassed = false;
        // Stop on compilation error
        break;
      }

      if (exec.status === 'Time Limit Exceeded') {
        finalStatus = 'Time Limit Exceeded';
        firstErrorMessage = 'Time Limit Exceeded';
        results.push({
          index: i,
          passed: false,
          input: tc.isHidden ? '[Hidden]' : input,
          expectedOutput: tc.isHidden ? '[Hidden]' : expected,
          actualOutput: '',
          error: 'Time Limit Exceeded',
          runtime: exec.runtime,
          memory: exec.memory,
          isHidden: Boolean(tc.isHidden),
        });
        allPassed = false;
        break;
      }

      if (exec.status === 'Runtime Error') {
        finalStatus = 'Runtime Error';
        firstErrorMessage = exec.stderr || exec.errorMessage;
        results.push({
          index: i,
          passed: false,
          input: tc.isHidden ? '[Hidden]' : input,
          expectedOutput: tc.isHidden ? '[Hidden]' : expected,
          actualOutput: exec.stdout,
          error: exec.stderr,
          runtime: exec.runtime,
          memory: exec.memory,
          isHidden: Boolean(tc.isHidden),
        });
        allPassed = false;
        break;
      }

      const passed = actual === expected;
      if (!passed && allPassed) {
        allPassed = false;
        finalStatus = 'Wrong Answer';
        firstErrorMessage = `Wrong Answer on testcase ${i + 1}`;
      }

      results.push({
        index: i,
        passed,
        input: tc.isHidden ? '[Hidden Testcase]' : input,
        expectedOutput: tc.isHidden ? '[Hidden Testcase]' : expected,
        actualOutput: tc.isHidden && !passed ? '[Hidden Mismatch]' : actual,
        error: exec.stderr || '',
        runtime: exec.runtime,
        memory: exec.memory,
        isHidden: Boolean(tc.isHidden),
      });

      // If failed, stop on first wrong answer to conserve execution quotas
      if (!passed) {
        break;
      }
    } catch (err) {
      finalStatus = 'Internal Error';
      firstErrorMessage = err.message;
      results.push({
        index: i,
        passed: false,
        input: tc.isHidden ? '[Hidden]' : input,
        expectedOutput: tc.isHidden ? '[Hidden]' : expected,
        actualOutput: '',
        error: err.message,
        runtime: 0,
        memory: 0,
        isHidden: Boolean(tc.isHidden),
      });
      allPassed = false;
      break;
    }
  }

  const passedCount = results.filter((r) => r.passed).length;
  const avgRuntime = results.length > 0 ? Math.round(totalRuntime / results.length) : 0;

  return {
    status: allPassed && passedCount === testCases.length ? 'Accepted' : finalStatus,
    testCasesPassed: passedCount,
    totalTestCases: testCases.length,
    runtime: avgRuntime,
    memory: maxMemory,
    errorMessage: firstErrorMessage,
    details: results,
  };
}

module.exports = {
  LANGUAGE_IDS,
  executeSingleRun,
  evaluateProblemSubmission,
};
