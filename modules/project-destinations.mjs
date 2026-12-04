// Prefer the established public project; local explanations fill genuine gaps.
export const projectHref = paper => paper.project || '/projects/' + paper.slug + '/';
export const hasLocalProject = paper => !paper.project;
