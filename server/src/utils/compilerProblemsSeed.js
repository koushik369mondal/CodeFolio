/**
 * Curated library of foundational LeetCode-style problems configured for the Compiler workspace.
 */

const CURATED_COMPILER_PROBLEMS = [
  {
    title: 'Two Sum',
    difficulty: 'easy',
    topics: ['Array', 'Hash Table'],
    platform: 'leetcode',
    link: 'https://leetcode.com/problems/two-sum/',
    isCompilerReady: true,
    description: `Given an array of integers \`nums\` and an integer \`target\`, return *indices of the two numbers such that they add up to \`target\`*.

You may assume that each input would have ***exactly one solution***, and you may not use the *same* element twice.

You can return the answer in any order. Format output as space-separated indices: \`i j\`.`,
    examples: [
      {
        input: '4\n2 7 11 15\n9',
        output: '0 1',
        explanation: 'Because nums[0] + nums[1] == 9, we return 0 1.',
      },
      {
        input: '3\n3 2 4\n6',
        output: '1 2',
        explanation: 'Because nums[1] + nums[2] == 6, we return 1 2.',
      },
      {
        input: '2\n3 3\n6',
        output: '0 1',
        explanation: 'Because nums[0] + nums[1] == 6, we return 0 1.',
      },
    ],
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      '-10^9 <= target <= 10^9',
      'Only one valid answer exists.',
    ],
    testCases: [
      {
        input: '4\n2 7 11 15\n9',
        expectedOutput: '0 1',
        isHidden: false,
      },
      {
        input: '3\n3 2 4\n6',
        expectedOutput: '1 2',
        isHidden: false,
      },
      {
        input: '2\n3 3\n6',
        expectedOutput: '0 1',
        isHidden: false,
      },
      {
        input: '5\n1 5 3 7 9\n12',
        expectedOutput: '1 3',
        isHidden: true,
      },
      {
        input: '4\n-1 -2 -3 -4\n-6',
        expectedOutput: '1 3',
        isHidden: true,
      },
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <unordered_map>

using namespace std;

// Read input: N, then N elements, then target
int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    int target;
    cin >> target;

    unordered_map<int, int> seen;
    for (int i = 0; i < n; i++) {
        int complement = target - nums[i];
        if (seen.find(complement) != seen.end()) {
            cout << seen[complement] << " " << i << endl;
            return 0;
        }
        seen[nums[i]] = i;
    }
    return 0;
}`,
      java: `import java.util.Scanner;
import java.util.HashMap;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();

        HashMap<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < n; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                System.out.println(map.get(complement) + " " + i);
                return;
            }
            map.put(nums[i], i);
        }
    }
}`,
      python: `import sys

def solve():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    nums = [int(x) for x in input_data[1:n+1]]
    target = int(input_data[n+1])

    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            print(f"{seen[complement]} {i}")
            return
        seen[num] = i

if __name__ == "__main__":
    solve()`,
      javascript: `const fs = require('fs');

function solve() {
    const tokens = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!tokens || tokens.length < 2) return;
    const n = parseInt(tokens[0], 10);
    const nums = tokens.slice(1, n + 1).map(Number);
    const target = parseInt(tokens[n + 1], 10);

    const map = new Map();
    for (let i = 0; i < n; i++) {
        const comp = target - nums[i];
        if (map.has(comp)) {
            console.log(map.get(comp) + " " + i);
            return;
        }
        map.set(nums[i], i);
    }
}

solve();`,
    },
  },
  {
    title: 'Valid Palindrome',
    difficulty: 'easy',
    topics: ['Two Pointers', 'String'],
    platform: 'leetcode',
    link: 'https://leetcode.com/problems/valid-palindrome/',
    isCompilerReady: true,
    description: `A phrase is a **palindrome** if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward. Alphanumeric characters include letters and numbers.

Given a string \`s\`, return \`true\` if it is a **palindrome**, or \`false\` otherwise.`,
    examples: [
      {
        input: 'A man, a plan, a canal: Panama',
        output: 'true',
        explanation: '"amanaplanacanalpanama" is a palindrome.',
      },
      {
        input: 'race a car',
        output: 'false',
        explanation: '"raceacar" is not a palindrome.',
      },
      {
        input: ' ',
        output: 'true',
        explanation: 's is an empty string "" after removing non-alphanumeric characters, which is a palindrome.',
      },
    ],
    constraints: [
      '1 <= s.length <= 2 * 10^5',
      's consists only of printable ASCII characters.',
    ],
    testCases: [
      {
        input: 'A man, a plan, a canal: Panama',
        expectedOutput: 'true',
        isHidden: false,
      },
      {
        input: 'race a car',
        expectedOutput: 'false',
        isHidden: false,
      },
      {
        input: '0P',
        expectedOutput: 'false',
        isHidden: true,
      },
      {
        input: 'Was it a car or a cat I saw?',
        expectedOutput: 'true',
        isHidden: true,
      },
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <string>
#include <cctype>

using namespace std;

int main() {
    string s;
    if (!getline(cin, s)) return 0;

    int left = 0, right = (int)s.length() - 1;
    bool isPal = true;
    while (left < right) {
        while (left < right && !isalnum((unsigned char)s[left])) left++;
        while (left < right && !isalnum((unsigned char)s[right])) right--;
        if (tolower((unsigned char)s[left]) != tolower((unsigned char)s[right])) {
            isPal = false;
            break;
        }
        left++;
        right--;
    }
    cout << (isPal ? "true" : "false") << endl;
    return 0;
}`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine() : "";

        int left = 0, right = s.length() - 1;
        boolean isPal = true;
        while (left < right) {
            while (left < right && !Character.isLetterOrDigit(s.charAt(left))) left++;
            while (left < right && !Character.isLetterOrDigit(s.charAt(right))) right--;
            if (Character.toLowerCase(s.charAt(left)) != Character.toLowerCase(s.charAt(right))) {
                isPal = false;
                break;
            }
            left++;
            right--;
        }
        System.out.println(isPal ? "true" : "false");
    }
}`,
      python: `import sys

def main():
    s = sys.stdin.read().strip()
    filtered = [ch.lower() for ch in s if ch.isalnum()]
    is_palindrome = filtered == filtered[::-1]
    print("true" if is_palindrome else "false")

if __name__ == "__main__":
    main()`,
      javascript: `const fs = require('fs');

function main() {
    const s = fs.readFileSync(0, 'utf-8').trim();
    const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const reversed = clean.split('').reverse().join('');
    console.log(clean === reversed ? 'true' : 'false');
}

main();`,
    },
  },
  {
    title: 'Maximum Subarray',
    difficulty: 'medium',
    topics: ['Array', 'Dynamic Programming', 'Divide and Conquer'],
    platform: 'leetcode',
    link: 'https://leetcode.com/problems/maximum-subarray/',
    isCompilerReady: true,
    description: `Given an integer array \`nums\`, find the subarray with the largest sum, and return *its sum* (Kadane's Algorithm).

Input format: First line contains integer \`N\`, second line contains \`N\` space-separated integers.`,
    examples: [
      {
        input: '9\n-2 1 -3 4 -1 2 1 -5 4',
        output: '6',
        explanation: 'The subarray [4,-1,2,1] has the largest sum 6.',
      },
      {
        input: '1\n1',
        output: '1',
        explanation: 'The subarray [1] has the largest sum 1.',
      },
      {
        input: '5\n5 4 -1 7 8',
        output: '23',
        explanation: 'The subarray [5,4,-1,7,8] has the largest sum 23.',
      },
    ],
    constraints: [
      '1 <= nums.length <= 10^5',
      '-10^4 <= nums[i] <= 10^4',
    ],
    testCases: [
      {
        input: '9\n-2 1 -3 4 -1 2 1 -5 4',
        expectedOutput: '6',
        isHidden: false,
      },
      {
        input: '1\n1',
        expectedOutput: '1',
        isHidden: false,
      },
      {
        input: '5\n5 4 -1 7 8',
        expectedOutput: '23',
        isHidden: false,
      },
      {
        input: '4\n-5 -2 -8 -1',
        expectedOutput: '-1',
        isHidden: true,
      },
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>

using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    int current_sum = 0;
    int max_sum = -1e9;
    for (int i = 0; i < n; i++) {
        int val;
        cin >> val;
        current_sum = max(val, current_sum + val);
        max_sum = max(max_sum, current_sum);
    }
    cout << max_sum << endl;
    return 0;
}`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        long currentSum = 0;
        long maxSum = Long.MIN_VALUE;
        for (int i = 0; i < n; i++) {
            long val = sc.nextLong();
            currentSum = Math.max(val, currentSum + val);
            maxSum = Math.max(maxSum, currentSum);
        }
        System.out.println(maxSum);
    }
}`,
      python: `import sys

def main():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    n = int(tokens[0])
    nums = [int(x) for x in tokens[1:n+1]]

    max_sum = current_sum = nums[0]
    for x in nums[1:]:
        current_sum = max(x, current_sum + x)
        max_sum = max(max_sum, current_sum)
    print(max_sum)

if __name__ == "__main__":
    main()`,
      javascript: `const fs = require('fs');

function main() {
    const tokens = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/).map(Number);
    if (!tokens || tokens.length < 2) return;
    const n = tokens[0];
    const nums = tokens.slice(1, n + 1);

    let current = nums[0];
    let max = nums[0];
    for (let i = 1; i < n; i++) {
        current = Math.max(nums[i], current + nums[i]);
        max = Math.max(max, current);
    }
    console.log(max);
}

main();`,
    },
  },
  {
    title: 'Valid Parentheses',
    difficulty: 'easy',
    topics: ['String', 'Stack'],
    platform: 'leetcode',
    link: 'https://leetcode.com/problems/valid-parentheses/',
    isCompilerReady: true,
    description: `Given a string \`s\` containing just the characters \`'('\`, \`')'\`, \`'{'\`, \`'}'\`, \`'['\` and \`']'\`, determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.`,
    examples: [
      {
        input: '()',
        output: 'true',
        explanation: 'Parentheses match correctly.',
      },
      {
        input: '()[]{}',
        output: 'true',
        explanation: 'All brackets closed in order.',
      },
      {
        input: '(]',
        output: 'false',
        explanation: 'Mismatched closing bracket.',
      },
    ],
    constraints: [
      '1 <= s.length <= 10^4',
      's consists of parentheses only \'()[]{}\'.',
    ],
    testCases: [
      { input: '()', expectedOutput: 'true', isHidden: false },
      { input: '()[]{}', expectedOutput: 'true', isHidden: false },
      { input: '(]', expectedOutput: 'false', isHidden: false },
      { input: '([)]', expectedOutput: 'false', isHidden: true },
      { input: '{[]}', expectedOutput: 'true', isHidden: true },
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <string>
#include <stack>

using namespace std;

int main() {
    string s;
    if (!(cin >> s)) return 0;
    stack<char> st;
    bool valid = true;
    for (char c : s) {
        if (c == '(') st.push(')');
        else if (c == '{') st.push('}');
        else if (c == '[') st.push(']');
        else {
            if (st.empty() || st.top() != c) {
                valid = false;
                break;
            }
            st.pop();
        }
    }
    cout << (valid && st.empty() ? "true" : "false") << endl;
    return 0;
}`,
      java: `import java.util.Scanner;
import java.util.Stack;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNext() ? sc.next() : "";
        Stack<Character> st = new Stack<>();
        boolean valid = true;
        for (char c : s.toCharArray()) {
            if (c == '(') st.push(')');
            else if (c == '{') st.push('}');
            else if (c == '[') st.push(']');
            else {
                if (st.isEmpty() || st.pop() != c) {
                    valid = false;
                    break;
                }
            }
        }
        System.out.println(valid && st.isEmpty() ? "true" : "false");
    }
}`,
      python: `import sys

def main():
    s = sys.stdin.read().strip()
    pairs = {')': '(', '}': '{', ']': '['}
    stack = []
    for char in s:
        if char in '({[':
            stack.append(char)
        elif char in pairs:
            if not stack or stack.pop() != pairs[char]:
                print("false")
                return
    print("true" if not stack else "false")

if __name__ == "__main__":
    main()`,
      javascript: `const fs = require('fs');

function main() {
    const s = fs.readFileSync(0, 'utf-8').trim();
    const pairs = { ')': '(', '}': '{', ']': '[' };
    const stack = [];
    for (const c of s) {
        if (c === '(' || c === '{' || c === '[') {
            stack.push(c);
        } else if (pairs[c]) {
            if (stack.length === 0 || stack.pop() !== pairs[c]) {
                console.log('false');
                return;
            }
        }
    }
    console.log(stack.length === 0 ? 'true' : 'false');
}

main();`,
    },
  },
  {
    title: 'Binary Search',
    difficulty: 'easy',
    topics: ['Array', 'Binary Search'],
    platform: 'leetcode',
    link: 'https://leetcode.com/problems/binary-search/',
    isCompilerReady: true,
    description: `Given an array of integers \`nums\` which is sorted in ascending order, and an integer \`target\`, write a function to search \`target\` in \`nums\`. If \`target\` exists, then return its index. Otherwise, return \`-1\`.

You must write an algorithm with \`O(log n)\` runtime complexity.

Input format:
Line 1: \`N\` (number of elements)
Line 2: \`N\` space-separated integers in ascending order
Line 3: \`target\``,
    examples: [
      {
        input: '6\n-1 0 3 5 9 12\n9',
        output: '4',
        explanation: '9 exists in nums and its index is 4',
      },
      {
        input: '6\n-1 0 3 5 9 12\n2',
        output: '-1',
        explanation: '2 does not exist in nums so return -1',
      },
    ],
    constraints: [
      '1 <= nums.length <= 10^4',
      '-10^4 < nums[i], target < 10^4',
      'All the integers in nums are unique.',
      'nums is sorted in ascending order.',
    ],
    testCases: [
      { input: '6\n-1 0 3 5 9 12\n9', expectedOutput: '4', isHidden: false },
      { input: '6\n-1 0 3 5 9 12\n2', expectedOutput: '-1', isHidden: false },
      { input: '1\n5\n5', expectedOutput: '0', isHidden: true },
      { input: '3\n1 3 5\n0', expectedOutput: '-1', isHidden: true },
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    int target;
    cin >> target;

    int left = 0, right = n - 1;
    int ans = -1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) {
            ans = mid;
            break;
        } else if (nums[mid] < target) {
            left = mid + 1;
        } else {
            right = mid - 1;
        }
    }
    cout << ans << endl;
    return 0;
}`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();

        int left = 0, right = n - 1;
        int ans = -1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) {
                ans = mid;
                break;
            } else if (nums[mid] < target) {
                left = mid + 1;
            } else {
                right = mid - 1;
            }
        }
        System.out.println(ans);
    }
}`,
      python: `import sys

def main():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    n = int(tokens[0])
    nums = [int(x) for x in tokens[1:n+1]]
    target = int(tokens[n+1])

    left, right = 0, n - 1
    ans = -1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            ans = mid
            break
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    print(ans)

if __name__ == "__main__":
    main()`,
      javascript: `const fs = require('fs');

function main() {
    const tokens = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/).map(Number);
    if (!tokens || tokens.length < 3) return;
    const n = tokens[0];
    const nums = tokens.slice(1, n + 1);
    const target = tokens[n + 1];

    let left = 0, right = n - 1;
    let ans = -1;
    while (left <= right) {
        const mid = Math.floor((left + right) / 2);
        if (nums[mid] === target) {
            ans = mid;
            break;
        } else if (nums[mid] < target) {
            left = mid + 1;
        } else {
            right = mid - 1;
        }
    }
    console.log(ans);
}

main();`,
    },
  },
  {
    title: 'Container With Most Water',
    difficulty: 'medium',
    topics: ['Array', 'Two Pointers', 'Greedy'],
    platform: 'leetcode',
    link: 'https://leetcode.com/problems/container-with-most-water/',
    isCompilerReady: true,
    description: `You are given an integer array \`height\` of length \`n\`. There are \`n\` vertical lines drawn such that the two endpoints of the \`i-th\` line are \`(i, 0)\` and \`(i, height[i])\`.

Find two lines that together with the x-axis form a container, such that the container contains the most water.

Return *the maximum amount of water a container can store*.`,
    examples: [
      {
        input: '9\n1 8 6 2 5 4 8 3 7',
        output: '49',
        explanation: 'Max container formed between height 8 and 7 with distance 7: area = 7 * 7 = 49.',
      },
      {
        input: '2\n1 1',
        output: '1',
        explanation: 'Area is min(1, 1) * (1 - 0) = 1.',
      },
    ],
    constraints: [
      'n == height.length',
      '2 <= n <= 10^5',
      '0 <= height[i] <= 10^4',
    ],
    testCases: [
      { input: '9\n1 8 6 2 5 4 8 3 7', expectedOutput: '49', isHidden: false },
      { input: '2\n1 1', expectedOutput: '1', isHidden: false },
      { input: '5\n4 3 2 1 4', expectedOutput: '16', isHidden: true },
      { input: '3\n1 2 1', expectedOutput: '2', isHidden: true },
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>

using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> h(n);
    for (int i = 0; i < n; i++) cin >> h[i];

    int left = 0, right = n - 1;
    long long max_area = 0;
    while (left < right) {
        long long area = (long long)min(h[left], h[right]) * (right - left);
        max_area = max(max_area, area);
        if (h[left] < h[right]) left++;
        else right--;
    }
    cout << max_area << endl;
    return 0;
}`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] h = new int[n];
        for (int i = 0; i < n; i++) h[i] = sc.nextInt();

        int left = 0, right = n - 1;
        long maxArea = 0;
        while (left < right) {
            long area = (long)Math.min(h[left], h[right]) * (right - left);
            maxArea = Math.max(maxArea, area);
            if (h[left] < h[right]) left++;
            else right--;
        }
        System.out.println(maxArea);
    }
}`,
      python: `import sys

def main():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    n = int(tokens[0])
    h = [int(x) for x in tokens[1:n+1]]

    left, right = 0, n - 1
    max_area = 0
    while left < right:
        area = min(h[left], h[right]) * (right - left)
        if area > max_area:
            max_area = area
        if h[left] < h[right]:
            left += 1
        else:
            right -= 1
    print(max_area)

if __name__ == "__main__":
    main()`,
      javascript: `const fs = require('fs');

function main() {
    const tokens = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/).map(Number);
    if (!tokens || tokens.length < 2) return;
    const n = tokens[0];
    const h = tokens.slice(1, n + 1);

    let left = 0, right = n - 1;
    let maxArea = 0;
    while (left < right) {
        const area = Math.min(h[left], h[right]) * (right - left);
        if (area > maxArea) maxArea = area;
        if (h[left] < h[right]) left++;
        else right--;
    }
    console.log(maxArea);
}

main();`,
    },
  },
];

module.exports = {
  CURATED_COMPILER_PROBLEMS,
};
