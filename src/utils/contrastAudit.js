function parseColorToken(raw = '') {
  const s = raw.trim();
  const hexMatch = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    let h = hexMatch[1];
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  const rgbaMatch = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (rgbaMatch) {
    return {
      r: Number(rgbaMatch[1]),
      g: Number(rgbaMatch[2]),
      b: Number(rgbaMatch[3]),
      a: rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1,
    };
  }
  return null;
}

function compositeOver(fg, bg) {
  const a = fg.a ?? 1;
  if (a >= 1) return fg;
  return {
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
    a: 1,
  };
}

function relLuminance({ r, g, b }) {
  const lin = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(fgRaw, bgRaw) {
  const bg = parseColorToken(bgRaw);
  const fgParsed = parseColorToken(fgRaw);
  if (!bg || !fgParsed) return 0;
  const fg = compositeOver(fgParsed, bg);
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

function extractThemeBlockTokens(cssText, selectorRegex) {
  const m = cssText.match(selectorRegex);
  if (!m) return null;
  const body = m[1];
  const tokens = {};
  const varRe = /(--kp-[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let vm;
  while ((vm = varRe.exec(body)) !== null) {
    tokens[vm[1].trim()] = vm[2].trim();
  }
  return tokens;
}

function resolveLightDarkSide(val = '', sideIndex = 0) {
  const m = val.match(/^light-dark\(\s*([^,]+|rgba?\([^)]+\))\s*,\s*([^)]+|rgba?\([^)]+\))\s*\)$/i);
  if (!m) return val;
  return (sideIndex === 0 ? m[1] : m[2]).trim();
}

export const EXPECTED_CONCRETE_THEMES = [
  'anime',
  'sakura',
  'midnight-neon',
  'cyber-tokyo',
  'space-academy',
  'shonen-sunrise',
  'magical-star',
  'mecha-neon',
  'moonlit-shrine',
  'meadow-breeze',
  'retro-cel',
];

/**
 * Audits WCAG AA (>= 4.5:1) contrast for body text, muted text, typing correct/incorrect,
 * and accent button contrast across all 14 themes (13 concrete + system light/dark).
 */
export function auditAllThemesFromCss(cssText) {
  const report = [];
  const rootTokens = extractThemeBlockTokens(cssText, /:root\s*\{([^}]+)\}/);

  const checkPalette = (themeName, tokens) => {
    const bg = tokens['--kp-bg'];
    const elevatedParsed = compositeOver(parseColorToken(tokens['--kp-bg-elevated']), parseColorToken(bg));
    const elevatedHex = `rgb(${elevatedParsed.r}, ${elevatedParsed.g}, ${elevatedParsed.b})`;
    const incBgParsed = compositeOver(
      parseColorToken(tokens['--kp-typing-incorrect-bg']),
      elevatedParsed
    );
    const incBgHex = `rgb(${incBgParsed.r}, ${incBgParsed.g}, ${incBgParsed.b})`;

    const pairs = [
      { pair: 'body-on-bg', fg: tokens['--kp-text'], bg },
      { pair: 'body-on-elevated', fg: tokens['--kp-text'], bg: elevatedHex },
      { pair: 'muted-on-elevated', fg: tokens['--kp-text-muted'], bg: elevatedHex },
      { pair: 'typing-correct', fg: tokens['--kp-typing-correct'], bg: elevatedHex },
      { pair: 'typing-incorrect', fg: tokens['--kp-typing-incorrect'], bg: incBgHex },
      { pair: 'accent-contrast', fg: tokens['--kp-accent-contrast'], bg: tokens['--kp-accent'] },
    ];

    const checks = pairs.map((p) => {
      const ratio = contrastRatio(p.fg, p.bg);
      return { ...p, ratio, passAA: ratio >= 4.5 };
    });

    report.push({
      theme: themeName,
      passedAllAA: checks.every((c) => c.passAA),
      checks,
    });
  };

  if (rootTokens) {
    for (const [idx, label] of ['system-light', 'system-dark'].entries()) {
      const resolved = {};
      for (const [k, v] of Object.entries(rootTokens)) {
        resolved[k] = resolveLightDarkSide(v, idx);
      }
      checkPalette(label, resolved);
    }
  }

  for (const id of EXPECTED_CONCRETE_THEMES) {
    const re = new RegExp(`:root\\[data-theme="${id}"\\]\\s*\\{([^}]+)\\}`);
    const tokens = extractThemeBlockTokens(cssText, re);
    if (!tokens) {
      report.push({ theme: id, passedAllAA: false, checks: [{ pair: 'missing', ratio: 0, passAA: false }] });
      continue;
    }
    checkPalette(id, tokens);
  }

  return report;
}
