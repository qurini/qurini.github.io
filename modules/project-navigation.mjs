// These destinations sit on persistent wrappers, outside changing demo contents.
export const PROJECT_CHAPTERS = Object.freeze({
  shopcart: [['Try task', 'demo'], ['Learning', 'shop-method'], ['Results', 'shopcart-results'], ['Resources', 'resources']],
  oneflow: [['Try workflow', 'demo'], ['Design', 'oneflow-design'], ['Results', 'oneflow-results'], ['Resources', 'resources']],
  'estimated-dynamic-equilibrium': [['Try auction', 'demo'], ['Update rule', 'market-update'], ['Results', 'market-results'], ['Resources', 'resources']],
  'change-the-funnel': [['Follow paper', 'demo'], ['Compare', 'funnel-results'], ['Workload', 'funnel-workload'], ['Resources', 'resources']],
  'iclr-acceptance': [['Ratings', 'review-ratings'], ['Try rerun', 'review-example'], ['Model results', 'review-results'], ['Resources', 'resources']]
});

export function projectNavigation(slug) {
  const chapters = PROJECT_CHAPTERS[slug] || [['Explore', 'demo'], ['Method', 'approach'], ['Findings', 'evidence'], ['Resources', 'resources']];
  const arrivalMarker = Object.hasOwn(PROJECT_CHAPTERS, slug) ? ' data-project-chapters' : '';
  return `<nav class="project-nav project-chapters" aria-label="On this project page"${arrivalMarker}>${chapters.map(([label, id]) => `<a href="#${id}">${label}</a>`).join('')}</nav>`;
}
