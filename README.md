# Bennett (Sisong) Bei — research you can explore

Public website: **https://qurini.github.io/**

Source repository: **https://github.com/qurini/qurini.github.io**

The homepage leads with published and accepted work. All 26 public research records have a local project page, an interactive explanation, a method narrative, source-linked findings, and citation metadata. Two additional pages introduce Telegrapher and SkillFed through controlled demonstrations and link to Bennett's documented contributions. Official project sites remain linked.

## Start here

The homepage's Space, Language, and Agents controls introduce three research questions. Strong starting points for visitors:

- **OmniCAD:** inspect real released 3D assemblies and compare component, pose, and connection evidence.
- **ShopCART:** predict the next action in an authored shopping session, then explore all 23 published Table 1 rows.
- **ViewNeXt:** choose released scenes and scrub real generated camera trajectories.
- **RippleKB:** change a source fact and see which linked statements change.
- **CCPO:** change a query history and inspect the resulting peer weights and return baseline.
- **OneFlow:** step through newly appended inputs and compare context-prefill accounting.

Other pages include constraint-aware routing, source-fidelity checks, reward-normalization calculators, classification cascades, and transparent peer-review simulations.

**Telegrapher** follows facts and relationships through a compact rewrite. **SkillFed** follows a documented task through catalogue matches and back to their publishers. Both pages offer play, step and reset controls; neither calls a live model. The homepage's three scenes are also animated on request. Animation pauses when its explanation leaves view or the tab is hidden, and reduced-motion preferences remove continuous transitions.

## Make a small edit

| What to change | File |
| --- | --- |
| Name, public email, profile links, canonical domain | `content/profile.json` |
| Publication title, author order, status, resources, BibTeX | `content/publications.json` |
| Per-paper story, source-linked findings, takeaway | `content/enrichments-spatial.json`, `enrichments-language.json`, `enrichments-systems.json` |
| Patent grants and application records | `content/patents.json` |
| Shared page structure | `build.mjs` |
| Homepage wording, selected experiences and illustrations | `modules/homepage.mjs`, `modules/project-art.mjs` |
| Telegrapher and SkillFed metadata and explanations | `content/initiatives.json`, `modules/initiatives.mjs`, `assets/initiatives.js` |
| Homepage playground | `modules/home-lab.mjs`, `assets/home-lab.js` |
| Demo HTML | `modules/render-*.mjs` |
| Demo interactions and calculations | `assets/demos-*.js` |
| Layout and colors | `assets/experience.css`, `assets/home-lab-refined.css`, `assets/initiatives*.css`, and each `assets/demos-*.css` |

The style in `assets/style.css` supplies the base components. `revamp.css` supplies the original component layout; `experience.css` refines the shared editorial layout. Each demo stylesheet is scoped to its component and loaded only on the relevant pages. Large media remain optional.

Edit sources, not `dist`: the build recreates the website from source. Adding a new paper also requires its story/demo and updating the expected catalogue counts at the top of `check.mjs`.

## Preview on your computer

Install Node.js 22 or newer if it is not already installed. No package installation is needed.

1. Open a terminal in the repository folder.
2. Run `node build.mjs`.
3. Run `node check.mjs`.
4. Run `node preview.mjs`.
5. Open http://127.0.0.1:4173/ and keep the terminal open while previewing.

Do not open `dist/index.html` directly as a file: the site uses root-relative links.

## Publish an update

Commit and push the source changes to `main`. The **Publish research homepage** GitHub Actions workflow builds the site, checks it, and deploys `dist` to GitHub Pages. No third-party API keys, database, or paid inference service are required.

If an update fails, open the repository's **Actions** tab and select the latest run. A failed build/check leaves the preceding published site in place. Fix the reported problem and push again. To undo a published change, revert its commit and push the revert.

For a custom domain, configure the domain in GitHub Pages, update `siteUrl` in `content/profile.json`, and add the appropriate `CNAME` build output. The current address is the GitHub-provided domain.

## Evidence and demonstration policy

Published numerical results link to their public paper or official project table. Authored interactions are labeled as illustrations and compute locally; they do not call a model or claim to reproduce a training run. Released videos and the OmniCAD 3D viewer load from their official project sites only when needed. ViewNeXt playback and video seeking begin on user action.

Keep method illustrations separate from empirical results when editing. Preserve exact metric names, model/training settings, source versions, and author order. For example, ShopCART action accuracy and purchase F1 answer different questions. OneFlow's toy accounting concerns newly appended input, excluding response generation costs.

The source includes public papers and preprints only. No local review files, rebuttals, hidden manuscript revisions, credentials, or private submission details are included. Publication status follows the owner's confirmed status and accessible publication records: ShopCART is published at ACL 2026; OmniCAD is accepted at AAAI 2027; The Architecture of Errors is accepted at COLM 2026 CBW. The original answer/trace paper uses the neutral Preprint label. Related earlier and later compression records are cross-linked.

Patents are grouped by title: seven granted U.S. patents and eighteen published application documents in twelve display groups. Groups without a grant are labeled “Published — pending review.” These are not asserted to be twelve legal patent families or twenty-five separate inventions.

The full Scholar and LinkedIn profiles could not be retrieved during catalogue assembly; paper metadata was checked against public papers and official projects. Current employer and job title are intentionally unspecified. Add newly accepted or missing work in the public catalogue as appropriate.

## Checks completed

- Static checks of every page, local link, image reference, unique identifier, citation, metadata field, and public catalogue export.
- Browser interactions exercised across all 26 paper explainers; source math independently checked at control boundaries.
- Desktop inspection plus all 26 pages checked at phone widths of 390 and 320 pixels.
- Official OmniCAD iframe loads; ViewNeXt media and queued seek work.
- Search/filter recovery, keyboard-accessible controls, navigation, citations, reduced-motion styling, and mobile page overflow checked.

Some official media remain hosted by their original projects; their availability can change independently. Direct official links remain available. See `ASSET_CREDITS.md` for provenance.
