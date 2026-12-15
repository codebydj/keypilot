export const REQUIRED_PROGRAMMER_SYMBOLS = [
  '{', '}', '[', ']', '(', ')', '<', '>',
  '=>', '->', '&&', '||', '==', '!=', '===', '!==',
  '++', '--', '::', ';', '"', "'", '`',
  '/', '\\', '|', '~', '^', '%', '$', '#', '@', '_',
];

export const SYMBOL_DRILLS = [
  // Level 1: Single Symbols
  {
    id: 'prog-sym-1-brackets',
    level: 1,
    levelLabel: 'Level 1: Single Symbols',
    title: 'Brackets, Braces & Angles',
    description: 'Build muscle memory for right-hand delimiters without looking down.',
    type: 'code',
    language: 'symbols',
    difficulty: 'Beginner',
    targetSymbols: ['{', '}', '[', ']', '(', ')', '<', '>'],
    text: '{ } [ ] ( ) < > { [ ( < > ) ] } ( ) [ ] { } < >',
  },
  {
    id: 'prog-sym-1-quotes-punct',
    level: 1,
    levelLabel: 'Level 1: Single Symbols',
    title: 'Quotes, Paths & Punctuation',
    description: 'Practice string quotes, semicolons, slashes, backslashes, and pipes cleanly.',
    type: 'code',
    language: 'symbols',
    difficulty: 'Beginner',
    targetSymbols: [';', '"', "'", '`', '/', '\\', '|'],
    text: '; " \' ` / \\ | ; " \' ` | \\ / ; \' " ` / \\ | ;',
  },
  {
    id: 'prog-sym-1-specials',
    level: 1,
    levelLabel: 'Level 1: Single Symbols',
    title: 'Number-Row & Modifier Symbols',
    description: 'Master upper-row bitwise, math, variable, and decorator prefixes.',
    type: 'code',
    language: 'symbols',
    difficulty: 'Beginner',
    targetSymbols: ['~', '^', '%', '$', '#', '@', '_'],
    text: '~ ^ % $ # @ _ ~ ^ % $ # @ _ _ @ # $ % ^ ~',
  },

  // Level 2: Pairs & Multi-Char Operators
  {
    id: 'prog-sym-2-pairs',
    level: 2,
    levelLabel: 'Level 2: Pairs & Operators',
    title: 'Delimiter & Quote Pairs',
    description: 'Type matched opening and closing pairs smoothly in rhythm.',
    type: 'code',
    language: 'symbols',
    difficulty: 'Intermediate',
    targetSymbols: ['(', ')', '[', ']', '{', '}', '<', '>', '"', "'", '`'],
    text: '() [] {} <> "" \'\' `` ([{}]) <()> [{}] "" `` ()',
  },
  {
    id: 'prog-sym-2-arrows-scope',
    level: 2,
    levelLabel: 'Level 2: Pairs & Operators',
    title: 'Arrows, Counters & Scope',
    description: 'Practice modern multi-character operators: => -> ++ -- ::',
    type: 'code',
    language: 'symbols',
    difficulty: 'Intermediate',
    targetSymbols: ['=>', '->', '++', '--', '::', ';'],
    text: '=> -> ++ -- :: ; obj->next(); std::vec => i++; j--;',
  },
  {
    id: 'prog-sym-2-comparisons',
    level: 2,
    levelLabel: 'Level 2: Pairs & Operators',
    title: 'Equality & Boolean Logic',
    description: 'Drill strict comparisons and boolean combinators accurately.',
    type: 'code',
    language: 'symbols',
    difficulty: 'Intermediate',
    targetSymbols: ['&&', '||', '==', '!=', '===', '!==', '~', '^', '%'],
    text: '&& || == != === !== a && b || c === d !== e % ~ ^',
  },

  // Level 3: Symbols in Context
  {
    id: 'prog-sym-3-js-context',
    level: 3,
    levelLabel: 'Level 3: In Context',
    title: 'JS / TypeScript Operator Context',
    description: 'Combine arrows, strict comparisons, template strings, and destructuring.',
    type: 'code',
    language: 'js',
    difficulty: 'Advanced',
    targetSymbols: ['=>', '===', '!==', '&&', '||', '`', '$', '{', '}', ';'],
    text:
      'const parseUser = ({ id, role = "guest" }) => {\n' +
      '  if (id !== null && (role === "admin" || id > 0)) {\n' +
      '    return `pilot_${id}@${role}`;\n' +
      '  }\n' +
      '  return null;\n' +
      '};',
  },
  {
    id: 'prog-sym-3-cpp-context',
    level: 3,
    levelLabel: 'Level 3: In Context',
    title: 'C++ Pointers, Templates & Bitwise Context',
    description: 'Practice :: scope, -> pointer access, references, and bitwise flags.',
    type: 'code',
    language: 'cpp',
    difficulty: 'Advanced',
    targetSymbols: ['::', '->', '<', '>', '++', '--', '==', '!=', '|', '~', '^'],
    text:
      'std::size_t scanMask(Node* head, int flags) {\n' +
      '  std::size_t count = 0;\n' +
      '  while (head != nullptr && head->val == (flags ^ ~0x0)) {\n' +
      '    count++;\n' +
      '    head = head->next;\n' +
      '  }\n' +
      '  return count-- > 0 ? count : (flags | 1);\n' +
      '}',
  },
  {
    id: 'prog-sym-3-py-shell-context',
    level: 3,
    levelLabel: 'Level 3: In Context',
    title: 'Python Decorators, Strings & Regex Escapes',
    description: 'Drill @ decorators, # comments, f-strings, backslashes, underscores, and % modulo.',
    type: 'code',
    language: 'py',
    difficulty: 'Advanced',
    targetSymbols: ['@', '#', '_', '%', '\\', "'", '"', '[', ']'],
    text:
      '# Track evenly indexed items cleanly\n' +
      '@cache_result\n' +
      'def format_path(root_dir, idx):\n' +
      '  if idx % 2 == 0:\n' +
      '    return f"{root_dir}\\\\slot_{idx}_\'ok\'"\n' +
      '  return root_dir[0:4]',
  },
];

export const PROGRAMMER_SNIPPETS = [
  // C++ Snippets (Beginner, Intermediate, Advanced)
  {
    id: 'prog-cpp-beginner',
    title: 'C++ Array Sum & Loop',
    type: 'code',
    language: 'cpp',
    difficulty: 'Beginner',
    tags: ['cpp', 'loops', 'beginner'],
    text:
      'int sumPositive(const int arr[], int n) {\n' +
      '  int total = 0;\n' +
      '  for (int i = 0; i < n; i++) {\n' +
      '    if (arr[i] > 0) {\n' +
      '      total += arr[i];\n' +
      '    }\n' +
      '  }\n' +
      '  return total;\n' +
      '}',
  },
  {
    id: 'prog-cpp-intermediate',
    title: 'C++ Frequency Map with STL',
    type: 'code',
    language: 'cpp',
    difficulty: 'Intermediate',
    tags: ['cpp', 'stl', 'map'],
    text:
      'std::unordered_map<char, int> countKeys(const std::string& input) {\n' +
      '  std::unordered_map<char, int> freq;\n' +
      '  for (char ch : input) {\n' +
      '    if (ch != \' \') {\n' +
      '      freq[ch]++;\n' +
      '    }\n' +
      '  }\n' +
      '  return freq;\n' +
      '}',
  },
  {
    id: 'prog-cpp-advanced',
    title: 'C++ Template Partition & Lambda',
    type: 'code',
    language: 'cpp',
    difficulty: 'Advanced',
    tags: ['cpp', 'templates', 'lambda'],
    text:
      'template <typename T, typename Pred>\n' +
      'std::vector<T> filterCopy(const std::vector<T>& items, Pred fn) {\n' +
      '  std::vector<T> out;\n' +
      '  std::copy_if(items.begin(), items.end(), std::back_inserter(out), [&](const T& v) {\n' +
      '    return fn(v);\n' +
      '  });\n' +
      '  return out;\n' +
      '}',
  },

  // JavaScript Snippets (Beginner, Intermediate, Advanced)
  {
    id: 'prog-js-beginner',
    title: 'JS Filter & Arrow Mapping',
    type: 'code',
    language: 'js',
    difficulty: 'Beginner',
    tags: ['js', 'arrays', 'beginner'],
    text:
      'const getPassingScores = (scores, minScore = 80) => {\n' +
      '  return scores\n' +
      '    .filter((s) => s.accuracy >= minScore)\n' +
      '    .map((s) => `${s.id}:${s.wpm}`);\n' +
      '};',
  },
  {
    id: 'prog-js-intermediate',
    title: 'JS Async Retry Helper',
    type: 'code',
    language: 'js',
    difficulty: 'Intermediate',
    tags: ['js', 'async', 'error-handling'],
    text:
      'async function runWithRetry(taskFn, attempts = 3) {\n' +
      '  for (let i = 0; i < attempts; i++) {\n' +
      '    try {\n' +
      '      return await taskFn();\n' +
      '    } catch (err) {\n' +
      '      if (i === attempts - 1) throw err;\n' +
      '    }\n' +
      '  }\n' +
      '}',
  },
  {
    id: 'prog-js-advanced',
    title: 'JS Memoized Selector & Destructuring',
    type: 'code',
    language: 'js',
    difficulty: 'Advanced',
    tags: ['js', 'closures', 'map'],
    text:
      'const createCache = (compute) => {\n' +
      '  const store = new Map();\n' +
      '  return ({ key, payload = {} }) => {\n' +
      '    if (store.has(key)) return store.get(key);\n' +
      '    const next = compute(payload);\n' +
      '    store.set(key, next);\n' +
      '    return next;\n' +
      '  };\n' +
      '};',
  },

  // Python Snippets (Beginner, Intermediate, Advanced)
  {
    id: 'prog-py-beginner',
    title: 'Python List Comprehension & F-Strings',
    type: 'code',
    language: 'py',
    difficulty: 'Beginner',
    tags: ['python', 'loops', 'beginner'],
    text:
      'def format_fast_runs(runs, target=60):\n' +
      '  fast = [r for r in runs if r["wpm"] >= target]\n' +
      '  return [f"{r[\'name\']}: {r[\'wpm\']} wpm" for r in fast]',
  },
  {
    id: 'prog-py-intermediate',
    title: 'Python Dictionary Grouping',
    type: 'code',
    language: 'py',
    difficulty: 'Intermediate',
    tags: ['python', 'dict', 'functions'],
    text:
      'def group_by_key(records):\n' +
      '  grouped = {}\n' +
      '  for key, score in records:\n' +
      '    bucket = grouped.setdefault(key, [])\n' +
      '    bucket.append(score)\n' +
      '  return grouped',
  },
  {
    id: 'prog-py-advanced',
    title: 'Python Decorator & Typed Generator',
    type: 'code',
    language: 'py',
    difficulty: 'Advanced',
    tags: ['python', 'decorators', 'generators'],
    text:
      'def trace_calls(fn):\n' +
      '  def wrapper(*args, **kwargs):\n' +
      '    return fn(*args, **kwargs)\n' +
      '  return wrapper\n\n' +
      '@trace_calls\n' +
      'def chunk_stream(items: list[str], size: int):\n' +
      '  for i in range(0, len(items), size):\n' +
      '    yield items[i : i + size]',
  },
];
