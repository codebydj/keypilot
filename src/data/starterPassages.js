export const STARTER_PROSE_PASSAGES = [
  {
    id: 'starter-prose-1',
    title: 'Morning Focus Routine',
    type: 'prose',
    tags: ['focus', 'habits'],
    difficulty: 'Beginner',
    text: 'Consistent practice for fifteen minutes every morning builds steadier finger rhythm than a rare marathon session. Relax your shoulders and let accuracy lead.',
  },
  {
    id: 'starter-prose-2',
    title: 'Look Ahead Technique',
    type: 'prose',
    tags: ['technique', 'speed'],
    difficulty: 'Beginner',
    text: 'Skilled typists rarely watch the single letter under the cursor. Instead, their eyes stay one word ahead while muscle memory finishes the current syllables.',
  },
  {
    id: 'starter-prose-3',
    title: 'Station Platform at Dusk',
    type: 'quotes',
    tags: ['story', 'anime'],
    difficulty: 'Intermediate',
    text: 'Golden light spilled across the quiet train platform as commuters checked the evening departure board. She closed her notebook, slipped her headphones on, and stepped aboard.',
  },
  {
    id: 'starter-prose-4',
    title: 'Why Rhythm Beats Rushing',
    type: 'prose',
    tags: ['accuracy', 'rhythm'],
    difficulty: 'Intermediate',
    text: 'Sprinting through easy words and stumbling on rare letters breaks your flow and costs more time than a steady cadence. Smooth transitions keep your WPM climbing reliably.',
  },
  {
    id: 'starter-prose-5',
    title: 'Clean Workspace Notes',
    type: 'notes',
    tags: ['productivity', 'notes'],
    difficulty: 'Beginner',
    text: 'Keep your desk clear, align the keyboard centered with your chest, and rest thumbs lightly over the spacebar so every reach feels balanced.',
  },
  {
    id: 'starter-prose-6',
    title: 'Algorithm Design Principle',
    type: 'notes',
    tags: ['cs', 'study'],
    difficulty: 'Intermediate',
    text: 'Before writing a single line of code, trace the edge cases on paper: empty inputs, single elements, duplicates, and boundary indices.',
  },
  {
    id: 'starter-prose-7',
    title: 'Deliberate Practice Quote',
    type: 'quotes',
    tags: ['motivation'],
    difficulty: 'Beginner',
    text: 'Repetition alone does not guarantee progress; mindful repetition paired with immediate feedback turns mistakes into lasting skill.',
  },
  {
    id: 'starter-prose-8',
    title: 'Data Structures Review',
    type: 'notes',
    tags: ['cs', 'algorithms'],
    difficulty: 'Intermediate',
    text: 'Hash tables offer average O(1) lookup, balanced binary search trees preserve sorted order in O(log n), and heaps keep the minimum element ready at the root.',
  },
  {
    id: 'starter-prose-9',
    title: 'Observatory Rooftop',
    type: 'prose',
    tags: ['story', 'space'],
    difficulty: 'Intermediate',
    text: 'High above the city glow, faint constellations drifted across the velvet sky. Every keystroke on the telemetry console logged another quiet orbital pass.',
  },
  {
    id: 'starter-prose-10',
    title: 'Debugging Mindset',
    type: 'quotes',
    tags: ['engineering', 'cs'],
    difficulty: 'Intermediate',
    text: 'Do not guess why a function fails; isolate the smallest failing input, verify each assumption in order, and confirm the fix with an automated test.',
  },
  {
    id: 'starter-prose-11',
    title: 'Punctuation Precision',
    type: 'prose',
    tags: ['punctuation', 'accuracy'],
    difficulty: 'Advanced',
    text: 'Notice how colons, semicolons, and parentheses shape technical prose: clean shift timing keeps "quoted" strings, (parenthetical notes), and numbers 100% crisp!',
  },
];

export const STARTER_CODE_PASSAGES = [
  // C++ Snippets
  {
    id: 'starter-cpp-stl',
    title: 'C++ STL Frequency Map & Sort',
    type: 'code',
    language: 'cpp',
    tags: ['cpp', 'stl', 'loops'],
    difficulty: 'Advanced',
    text: `std::unordered_map<std::string, int> counts;
for (const auto& word : words) {
  counts[word]++;
}
std::sort(scores.begin(), scores.end());`,
  },
  {
    id: 'starter-cpp-class',
    title: 'C++ Class & Pointers',
    type: 'code',
    language: 'cpp',
    tags: ['cpp', 'classes', 'pointers'],
    difficulty: 'Advanced',
    text: `class Node {
public:
  int value;
  Node* next;
  Node(int v) : value(v), next(nullptr) {}
};`,
  },
  {
    id: 'starter-cpp-template',
    title: 'C++ Function Template',
    type: 'code',
    language: 'cpp',
    tags: ['cpp', 'templates'],
    difficulty: 'Advanced',
    text: `template <typename T>
T clampValue(T val, T low, T high) {
  if (val < low) return low;
  if (val > high) return high;
  return val;
}`,
  },
  {
    id: 'starter-cpp-recursion',
    title: 'C++ Recursive Binary Search',
    type: 'code',
    language: 'cpp',
    tags: ['cpp', 'recursion'],
    difficulty: 'Advanced',
    text: `int binarySearch(const vector<int>& nums, int target, int lo, int hi) {
  if (lo > hi) return -1;
  int mid = lo + (hi - lo) / 2;
  if (nums[mid] == target) return mid;
  return nums[mid] < target
    ? binarySearch(nums, target, mid + 1, hi)
    : binarySearch(nums, target, lo, mid - 1);
}`,
  },

  // JavaScript Snippets
  {
    id: 'starter-js-async',
    title: 'JS Async/Await Data Loader',
    type: 'code',
    language: 'js',
    tags: ['js', 'async'],
    difficulty: 'Advanced',
    text: `async function loadUserScores(endpoint) {
  try {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error('Request failed');
    return await res.json();
  } catch (err) {
    return [];
  }
}`,
  },
  {
    id: 'starter-js-loops',
    title: 'JS Loops & Array Pipeline',
    type: 'code',
    language: 'js',
    tags: ['js', 'loops'],
    difficulty: 'Intermediate',
    text: `const passed = results
  .filter((item) => item.accuracy >= 85)
  .map((item) => ({ id: item.id, wpm: item.wpm }));
for (const entry of passed) {
  totalWpm += entry.wpm;
}`,
  },
  {
    id: 'starter-js-class',
    title: 'JS Class & Queue Methods',
    type: 'code',
    language: 'js',
    tags: ['js', 'classes'],
    difficulty: 'Intermediate',
    text: `class TaskQueue {
  constructor() {
    this.items = [];
  }
  enqueue(task) {
    this.items.push(task);
  }
  dequeue() {
    return this.items.shift() ?? null;
  }
}`,
  },
  {
    id: 'starter-js-recursion',
    title: 'JS Tree Depth Recursion',
    type: 'code',
    language: 'js',
    tags: ['js', 'recursion'],
    difficulty: 'Intermediate',
    text: `function maxDepth(node) {
  if (!node) return 0;
  const left = maxDepth(node.left);
  const right = maxDepth(node.right);
  return 1 + Math.max(left, right);
}`,
  },

  // Python Snippets
  {
    id: 'starter-py-comp',
    title: 'Python List Comprehensions',
    type: 'code',
    language: 'py',
    tags: ['python', 'comprehensions'],
    difficulty: 'Intermediate',
    text: `squares = [n * n for n in range(1, 16) if n % 2 == 0]
word_lens = {w: len(w) for w in words if len(w) > 3}
total = sum(x for x in squares)`,
  },
  {
    id: 'starter-py-class',
    title: 'Python Class & Loop',
    type: 'code',
    language: 'py',
    tags: ['python', 'classes', 'loops'],
    difficulty: 'Intermediate',
    text: `class StudentTracker:
  def __init__(self, name):
    self.name = name
    self.scores = []

  def average(self):
    return sum(self.scores) / len(self.scores) if self.scores else 0.0`,
  },
  {
    id: 'starter-py-recursion',
    title: 'Python Memoized Recursion',
    type: 'code',
    language: 'py',
    tags: ['python', 'recursion'],
    difficulty: 'Intermediate',
    text: `def fib(n, memo={}):
  if n <= 1:
    return n
  if n not in memo:
    memo[n] = fib(n - 1, memo) + fib(n - 2, memo)
  return memo[n]`,
  },
  {
    id: 'starter-py-dict',
    title: 'Python Frequency Counter Loop',
    type: 'code',
    language: 'py',
    tags: ['python', 'loops'],
    difficulty: 'Intermediate',
    text: `def count_chars(text):
  freq = {}
  for ch in text:
    freq[ch] = freq.get(ch, 0) + 1
  return sorted(freq.items(), key=lambda x: x[1], reverse=True)`,
  },
];

export const ALL_STARTER_PASSAGES = [
  ...STARTER_PROSE_PASSAGES,
  ...STARTER_CODE_PASSAGES,
];
