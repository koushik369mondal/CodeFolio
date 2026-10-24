const Problem = require('../models/Problem');

/**
 * Default Google Sheet export URL for Sunstone PRIME 150 DSA Sheet
 */
const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1nMz5S_8qkF6Ww6Bnc9jp-BY7P0-lkP-qU22cBgE6sUE/export?format=csv&gid=1831291724';

/**
 * Generate clean URL slug for LeetCode problem links
 */
function titleToSlug(title) {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/[()]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Standard robust CSV Parser handling commas inside quotes and multiline cells
 */
function parseCSV(text) {
  if (!text || typeof text !== 'string') return [];

  const lines = text.split(/\r?\n/);
  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let insideQuotes = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    for (let c = 0; c < line.length; c++) {
      const char = line[c];

      if (char === '"') {
        if (insideQuotes && line[c + 1] === '"') {
          currentCell += '"';
          c++; // skip escaped quote
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else {
        currentCell += char;
      }
    }

    if (!insideQuotes) {
      currentRow.push(currentCell.trim());
      currentCell = '';
      if (currentRow.some((val) => val.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentCell += '\n';
    }
  }

  if (currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((val) => val.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Generate starter template code for a given problem title and difficulty
 */
function generateStarterCodes(title) {
  const funcName = titleToSlug(title).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

  return {
    python: `# Solution for: ${title}
import sys

def ${funcName}():
    # Read standard input
    input_data = sys.stdin.read().strip()
    if not input_data:
        return
    # TODO: Implement your solution
    print("Solution for ${title}")

if __name__ == "__main__":
    ${funcName}()
`,
    cpp: `// Solution for: ${title}
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    // TODO: Implement your solution
    cout << "Solution for ${title}\\n";
    return 0;
}
`,
    java: `// Solution for: ${title}
import java.util.*;
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        // TODO: Implement your solution
        System.out.println("Solution for ${title}");
    }
}
`,
    javascript: `// Solution for: ${title}
const fs = require('fs');

function solve() {
    const input = fs.readFileSync(0, 'utf-8').trim();
    // TODO: Implement your solution
    console.log("Solution for ${title}");
}

solve();
`,
  };
}

/**
 * Fetch CSV data directly from a Google Sheet export URL
 */
async function fetchGoogleSheetCSV(customUrl) {
  const url = customUrl || DEFAULT_SHEET_URL;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) CodeFolio/2.4',
        Accept: 'text/csv,text/plain,*/*',
      },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch Google Sheet: HTTP ${res.status} ${res.statusText}`);
    }

    return await res.text();
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Import DSA Placement problems from CSV text into MongoDB
 * Handles field mapping, duplicate prevention, and starter codes
 */
async function importPlacementCSV({ userId, csvContent, overwriteStatus = false }) {
  if (!userId) {
    throw new Error('User ID is required for placement problem import');
  }

  const rawRows = parseCSV(csvContent);
  if (!rawRows || rawRows.length === 0) {
    throw new Error('CSV content is empty or could not be parsed');
  }

  // Find header row containing "Problem Name" or "Sequence"
  let headerIndex = -1;
  for (let i = 0; i < Math.min(rawRows.length, 10); i++) {
    const row = rawRows[i].map((c) => c.toLowerCase());
    if (row.includes('problem name') || row.includes('sequence') || row.includes('difficulty')) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex === -1) {
    throw new Error('Invalid CSV structure: Could not locate column header (Problem Name, Difficulty)');
  }

  const headers = rawRows[headerIndex].map((h) => h.toLowerCase().trim());
  const colIdx = {
    sequence: headers.findIndex((h) => h.includes('sequence') || h === '#' || h === 'no'),
    title: headers.findIndex((h) => h.includes('problem name') || h === 'title' || h === 'name'),
    difficulty: headers.findIndex((h) => h.includes('difficulty')),
    companies: headers.findIndex((h) => h.includes('top companies') || h.includes('companies')),
    article: headers.findIndex((h) => h.includes('article') || h.includes('editorial')),
    video: headers.findIndex((h) => h.includes('video') || h.includes('solution')),
    status: headers.findIndex((h) => h.includes('status')),
    bookmark: headers.findIndex((h) => h.includes('bookmark')),
    chapter: headers.findIndex((h) => h.includes('chapter')),
    pattern: headers.findIndex((h) => h.includes('pattern') || h.includes('topic')),
  };

  if (colIdx.title === -1) {
    throw new Error('Missing "Problem Name" column in CSV');
  }

  let importedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const processedProblems = [];

  for (let i = headerIndex + 1; i < rawRows.length; i++) {
    const row = rawRows[i];
    const title = (row[colIdx.title] || '').trim();

    // Skip section separator rows (e.g., "FOUNDATIONS", "Arrays", empty titles)
    if (!title || title.length < 2) {
      skippedCount++;
      continue;
    }

    // Parse Sequence number
    const seqStr = colIdx.sequence !== -1 ? row[colIdx.sequence] : '';
    const sequenceNum = parseInt(seqStr, 10);
    // If sequence is not a number and row is a section divider header (e.g. "FOUNDATIONS", "Arrays")
    if (isNaN(sequenceNum) && row.filter((c) => c.length > 0).length <= 2) {
      skippedCount++;
      continue;
    }

    // Parse Difficulty
    let difficulty = 'medium';
    if (colIdx.difficulty !== -1 && row[colIdx.difficulty]) {
      const diffLower = row[colIdx.difficulty].toLowerCase().trim();
      if (['easy', 'medium', 'hard'].includes(diffLower)) {
        difficulty = diffLower;
      }
    }

    // Parse Top Companies
    let companyTags = [];
    if (colIdx.companies !== -1 && row[colIdx.companies]) {
      companyTags = row[colIdx.companies]
        .split(/[,;|]/)
        .map((c) => c.trim().replace(/^"+|"+$/g, ''))
        .filter((c) => c.length > 0);
    }

    // Parse Chapter and Pattern
    const chapter = colIdx.chapter !== -1 ? (row[colIdx.chapter] || '').trim() : '';
    const pattern = colIdx.pattern !== -1 ? (row[colIdx.pattern] || '').trim() : '';
    const topics = Array.from(new Set([pattern, chapter].filter(Boolean)));

    // Parse Article URL
    let articleUrl = '';
    const rawArticle = colIdx.article !== -1 ? (row[colIdx.article] || '').trim() : '';
    if (rawArticle.startsWith('http')) {
      articleUrl = rawArticle;
    } else {
      const slug = titleToSlug(title);
      articleUrl = `https://leetcode.com/problems/${slug}/`;
    }

    // Parse Video URL
    let videoUrl = '';
    const rawVideo = colIdx.video !== -1 ? (row[colIdx.video] || '').trim() : '';
    if (rawVideo.startsWith('http')) {
      videoUrl = rawVideo;
    } else {
      videoUrl = `https://www.youtube.com/results?search_query=leetcode+${encodeURIComponent(title)}+solution`;
    }

    // Parse Status
    let status = 'Not Attempted';
    if (colIdx.status !== -1 && row[colIdx.status]) {
      const st = row[colIdx.status].trim();
      if (['Solved', 'In Progress', 'Revisit', 'Not Attempted'].includes(st)) {
        status = st;
      } else if (st.toLowerCase() === 'done' || st.toLowerCase() === 'completed') {
        status = 'Solved';
      }
    }

    // Parse Bookmark
    let bookmarked = false;
    if (colIdx.bookmark !== -1 && row[colIdx.bookmark]) {
      const bm = row[colIdx.bookmark].trim().toLowerCase();
      bookmarked = bm === 'true' || bm === 'yes' || bm === '1';
    }

    const slug = titleToSlug(title);
    const link = `https://leetcode.com/problems/${slug}/`;

    // Duplicate Check: Match problem by title for this user (case-insensitive)
    const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existingProblem = await Problem.findOne({
      userId,
      title: { $regex: new RegExp(`^${escapedTitle}$`, 'i') },
    });

    if (existingProblem) {
      // Update existing problem with placement metadata without wiping user notes or attempts
      existingProblem.companyTags = companyTags.length > 0 ? companyTags : existingProblem.companyTags;
      existingProblem.articleUrl = articleUrl || existingProblem.articleUrl;
      existingProblem.videoUrl = videoUrl || existingProblem.videoUrl;
      existingProblem.chapter = chapter || existingProblem.chapter;
      existingProblem.pattern = pattern || existingProblem.pattern;
      existingProblem.isPlacementSheet = true;
      existingProblem.isCompilerReady = true;
      if (!isNaN(sequenceNum)) existingProblem.sequence = sequenceNum;
      if (bookmarked) existingProblem.bookmarked = true;

      // Update topics if empty
      if (!existingProblem.topics || existingProblem.topics.length === 0) {
        existingProblem.topics = topics;
      }

      // Update status if user requested overwrite or current status is not attempted
      if (overwriteStatus || existingProblem.status === 'Not Attempted' || !existingProblem.status) {
        existingProblem.status = status;
      }

      // Ensure problem has sample test cases & starter code if missing
      if (!existingProblem.starterCode?.cpp && !existingProblem.starterCode?.python) {
        existingProblem.starterCode = generateStarterCodes(title);
      }
      if (!existingProblem.description) {
        existingProblem.description = `Problem: ${title}\nCategory: ${chapter} - ${pattern}\nDifficulty: ${difficulty.toUpperCase()}\n\nSolve this standard DSA problem in the compiler. You can write your solution, test against custom standard input, and submit your code.`;
      }
      if (!existingProblem.examples || existingProblem.examples.length === 0) {
        existingProblem.examples = [
          {
            input: 'Sample input',
            output: 'Sample output',
            explanation: `Standard testcase for ${title}.`,
          },
        ];
      }
      if (!existingProblem.testCases || existingProblem.testCases.length === 0) {
        existingProblem.testCases = [
          {
            input: 'Sample input',
            expectedOutput: 'Sample output',
            isHidden: false,
          },
        ];
      }

      await existingProblem.save();
      updatedCount++;
      processedProblems.push(existingProblem);
    } else {
      // Create new Placement Problem record
      const newProblem = new Problem({
        userId,
        title,
        difficulty,
        platform: 'leetcode',
        link,
        topics: topics.length > 0 ? topics : ['DSA'],
        companyTags,
        articleUrl,
        videoUrl,
        status,
        chapter,
        pattern,
        sequence: isNaN(sequenceNum) ? i : sequenceNum,
        bookmarked,
        isPlacementSheet: true,
        isCompilerReady: true,
        description: `Problem: ${title}\nCategory: ${chapter} - ${pattern}\nDifficulty: ${difficulty.toUpperCase()}\n\nSolve this standard DSA problem in the compiler. You can write your solution, test against custom standard input, and submit your code.`,
        examples: [
          {
            input: 'Sample input',
            output: 'Sample output',
            explanation: `Standard testcase for ${title}.`,
          },
        ],
        constraints: ['Follow standard algorithmic constraints for this LeetCode problem.'],
        testCases: [
          {
            input: 'Sample input',
            expectedOutput: 'Sample output',
            isHidden: false,
          },
        ],
        starterCode: generateStarterCodes(title),
      });

      await newProblem.save();
      importedCount++;
      processedProblems.push(newProblem);
    }
  }

  return {
    success: true,
    totalRows: rawRows.length,
    imported: importedCount,
    updated: updatedCount,
    skipped: skippedCount,
    totalProcessed: processedProblems.length,
  };
}

module.exports = {
  DEFAULT_SHEET_URL,
  parseCSV,
  fetchGoogleSheetCSV,
  importPlacementCSV,
  titleToSlug,
};
