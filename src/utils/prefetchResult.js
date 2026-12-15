export const loadResultPage = () =>
  import('../pages/ResultPage').then((m) => ({ default: m.ResultPage }));
