export function pluralize(count, singular, plural = `${singular}s`) {
  const num = Number(count) || 0;
  return `${num} ${num === 1 ? singular : plural}`;
}
