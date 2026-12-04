# Asset and evidence credits

This site combines original explanations with public research outputs. Reported results link to their paper or official project table; conceptual controls and illustrations are labeled separately. The site does not run the research models or regenerate their released outputs.

## Browser library

The local 3D workbenches use **Three.js r170 (0.170.0)** and the matching `OrbitControls`, `GLTFLoader` and `BufferGeometryUtils` addons from the [Three.js project](https://github.com/mrdoob/three.js/tree/r170). Addon import paths have been adapted for the local module layout.

These files are in `assets/spatial-deep/vendor/`. Their **MIT license**, including the copyright notice for the Three.js authors, is retained in [assets/spatial-deep/vendor/LICENSE](assets/spatial-deep/vendor/LICENSE). The library is loaded on demand; the workbench interface and loading code are original site code. The Three.js license does not relicense the research assets below.

## Released research media and data

| Work | Official source used | How it appears here |
| --- | --- | --- |
| OmniCAD | [Project](https://www.omnieda.com/omnicad/), [overview image](https://www.omnieda.com/omnicad/public/media/overview.png) | The original local copy is `assets/images/omnicad-overview.png`. The homepage serves a smaller lossless WebP at the same dimensions; its decoded RGBA pixels match the original exactly. |
| OmniCAD | [Reference assembly GLB](https://www.omnieda.com/omnicad/public/media/qualitative_3d/models/case-01_ground_truth.glb), [reference rendering](https://www.omnieda.com/omnicad/public/media/qualitative_3d/reference_views/case-01_v01.png) | The local Three.js interface fetches the released geometry on request. Colors, selection and the exploded display are site presentation choices, not model predictions or inferred mates. |
| OmniCAD | [Official introduction](https://www.omnieda.com/media/omnicad-introduction.mp4) | Direct video embedding with native, user-controlled playback. |
| OmniMech | [Project](https://omnimech.dev/), [case 01 drawing](https://omnimech.dev/drawings/case-01.png), [reference solid](https://omnimech.dev/models/case-01-gt.glb) | The drawing is linked and displayed remotely; the solid loads into the local workbench on request. The lightweight loading illustration and adjustable plate are separate original examples. |
| ViewNeXt | [Official project](https://phai-lab.github.io/ViewNext/), [cow scene manifest](https://phai-lab.github.io/ViewNext/mv/cow/scene.json), its `pts.bin`, `col.bin` and referenced JPEGs | The manifest supplies camera poses and image roles; the point cloud reconstructs generated views and is not a ground-truth scan. The local explorer fetches these assets on request. |
| ViewNeXt | The project's [`v/` media collection](https://phai-lab.github.io/ViewNext/) | Direct source-image/video pairs for DL3DV, the robot lab and *The Bedroom*. Scene selection and seeking inspect existing outputs. |
| CCPO | [Official analysis](https://agent-ccpo.github.io/#analysis), [released figure data](https://agent-ccpo.github.io/static/js/figure-data.js?v=20261019a) | The `game42` location/action sequences for GiGPO, HGPO, G2PO and CCPO are parsed as data, not executed as third-party script. These are one released case, separate from the hand-authored weighting example and aggregate results. |
| OmniRouting | [Official project](https://www.omnieda.com/routing/), [reference board image](https://www.omnieda.com/routing/gifs/ground-truth.png?v=adafruit-bluefruit-uart-v18) | The reference layout is displayed remotely. The route/clearance exercise is an independent simplified example. |
| RAC | [Paper version 2](https://arxiv.org/html/2603.05925v2), [reconstruction figure](https://arxiv.org/html/2603.05925v2/rec_demo.png), [trajectory figure](https://arxiv.org/html/2603.05925v2/trajectory_perspective.png) | Figures are displayed from the public paper. The adjustable bidirectional diagram is conceptual; reported gFID comparisons retain their table source. |

These works remain credited to their original authors. Remote hosting and public availability are not a new license grant from this website. Papers, research assets, code, datasets and patent documents retain their own rights, licenses and citation instructions. Except for the identified OmniCAD overview, research media are referenced at their official hosts rather than redistributed in this repository.

The public [reviewed-asset manifest](assets/spatial-deep/reviewed-assets.js) records the identities used by three annotated views: the normalized four-model CCPO `game42` payload; OmniCAD's reference GLB and component order; and ViewNeXt's cow-scene manifest, point buffer and color buffer. The loaders check these identities and the relevant structure before displaying their annotations. ViewNeXt's displayed view counts come from its verified manifest. A mismatch preserves access to the official source. These fingerprints cover the listed data and geometry; the separately credited remote raster images and videos retain their original source links.

## Original material

The homepage assembly, source-fidelity examples, process-weight arithmetic, paper schematics, interaction interfaces and social cards were created for this site. The local ShopCART product drawings in `assets/systems-deep/` depict invented products in a fixed authored session. The OmniMech SVG loading preview in `assets/spatial-deep/omnimech-preview.svg` is a conceptual drawing-to-solid illustration, not a benchmark sample.

CCPO's peer positions and toy returns, OmniMech's adjustable plate and tolerances, routing's simplified nets, RAC's mechanism diagram, OneFlow's input-prefill blocks, and the language/system fixtures explain specific mechanisms. They are not additional training runs, model predictions or empirical measurements.

Share cards in `assets/social/` are original artwork. Paper cards use conceptual illustrations without empirical chart axes or performance claims; the homepage card summarizes the featured publications and granted-patent count in the content catalogue. Their optional generator uses Pillow and installed system fonts; no font binaries are bundled. The website itself uses system font stacks and makes no external font or analytics requests.

## Results and initiative provenance

- **ShopCART:** all 23 chart/table rows come from Table 1 of the [final ACL publication](https://aclanthology.org/2026.acl-long.2034/). Action accuracy and purchase-prediction F1 remain distinct. The interactive shopping example is authored.
- **ShopCART method views:** the authored City Pack example illustrates the rationale-synthesis, training and prediction roles described in sections 3.2–3.3 of that publication. Its example rationale is authored, not a released model response.
- **Cell-site localization:** the optional homepage schematic follows claims 1 and 6 of the [public method disclosure](https://patents.google.com/patent/US20250220456A1/en). Its connection marks, map and record positions are original qualitative drawings.
- **Estimated Dynamic Equilibrium:** the buyer-group arithmetic and original overview schematic follow the speculative variant’s [Equation 10](https://arxiv.org/html/2605.15472v1#S3.SS8). The auction view illustrates the separate seller-side analytic case; the optional expected-factor curve is an authored compounding illustration. Reported regime results retain their public table source.
- **Other paper results:** source URLs accompany findings in `content/enrichments-*.json` and the relevant demo. Citation and public-resource metadata are in `content/publications.json`. Simulated or model-derived results are identified as such.
- **Telegrapher:** the project description follows its [About page](https://telegrapher.ai/about/); Bennett's contribution links to [Sisong Bei's profile](https://telegrapher.ai/people/sisong-bei/). The refund-condition and parent-relation walkthroughs are original examples.
- **SkillFed:** the three catalogue matches follow the [public monorepo example](https://skillfed.io/) and retain links to their catalogue entries and source repositories. The contribution statement follows the [About page](https://skillfed.io/about). The animated explanation does not perform a live search.

When updating a result, check the linked version, metric and experimental condition before changing a value. When replacing a remote asset or vendored library, preserve its attribution and applicable license notice.
