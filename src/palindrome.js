/**
 * Is Palindrome — Recursive Implementation
 *
 * Strategy:
 *   1. Compare the first and last characters.
 *      • If equal  → recurse on the substring without those two characters.
 *      • If different → not a palindrome, stop immediately.
 *   2. Base case: an empty string or a single character is always a palindrome.
 */

export function isPalindrome(word) {
  // Base case: 0 or 1 characters — it's a palindrome by definition.
  if (word.length <= 1) return true;

  // Compare the two ends.
  if (word[0] !== word[word.length - 1]) return false;

  // Strip both ends and test the inner substring.
  return isPalindrome(word.slice(1, -1));
}

// ── Demo / Tests ─────────────────────────────────

const tests = [
  ["gag", true],
  ["kayak", true],
  ["php", true],
  ["radar", true],
  ["level", true],
  ["madam", true],
  ["a", true],
  ["", true],
  ["ab", false],
  ["hello", false],
  ["javascript", false],
];

console.log("Palindrome Checker\n");

let passed = 0;

for (const [word, expected] of tests) {
  const result = isPalindrome(word);
  const ok = result === expected;
  const icon = ok ? "✅" : "❌";
  const label = word === "" ? '""' : `"${word}"`;

  console.log(`  ${icon}  isPalindrome(${label.padEnd(14)}) → ${result}`);
  if (ok) passed++;
}

console.log(`\n  ${passed}/${tests.length} passed`);

process.exit(passed === tests.length ? 0 : 1);
