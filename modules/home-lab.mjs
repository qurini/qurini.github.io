export function homeLab(){return `<div class="home-lab" data-home-lab>
  <div class="lab-top"><span class="lab-label">A small research playground</span><span class="live-label">You control the idea</span></div>
  <div class="lab-tabs" role="group" aria-label="Choose a research question">
    <button data-lab-tab="spatial" aria-pressed="true">Space</button><button data-lab-tab="language" aria-pressed="false">Language</button><button data-lab-tab="agents" aria-pressed="false">Agents</button>
  </div>
  <div class="lab-panel" data-lab-panel="spatial">
    <h2>Recognizing a part is only the start.</h2><p>Understanding an assembly means knowing how its parts relate.</p>
    <div class="assembly-stage" role="img" aria-label="Illustrative three-part assembly; the slider separates its components"><div class="assembly-shadow"></div><div class="assembly-layer layer-base"><span>Base</span></div><div class="assembly-layer layer-body"><span>Housing</span></div><div class="assembly-layer layer-cap"><span>Cover</span></div></div>
    <label class="lab-slider" for="assembly-explode"><span>Assembled</span><input id="assembly-explode" type="range" min="0" max="100" value="30" aria-label="Separate the assembly parts"><span>Exploded</span></label>
    <p class="lab-caption">Illustrative assembly. Explore real CAD examples in the project.</p><a class="lab-project-link" href="/projects/omnicad/">Explore OmniCAD <span>AAAI 2027 · Accepted</span></a>
  </div>
  <div class="lab-panel" data-lab-panel="language" hidden>
    <h2>Shorter is easy. Keeping the meaning is harder.</h2><p>Watch what happens to the condition in a compressed instruction.</p>
    <div class="compression-example"><span class="example-label">Original</span><p>Refunds are available within <mark>30 days</mark>, <mark>only for unopened items</mark>.</p><span class="example-label">Compressed</span><p data-compressed-text>Refund: ≤30 days; unopened only.</p></div>
    <label class="toggle-label"><input type="checkbox" data-preserve-detail checked> Keep the qualifying condition</label><p class="lab-feedback" data-compression-feedback>The deadline and eligibility condition survive.</p><p class="lab-caption">Authored example, illustrating a source-fidelity test.</p><a class="lab-project-link" href="/projects/what-survives-learned-symbolic-compression/">Explore symbolic compression <span>Pending review</span></a>
  </div>
  <div class="lab-panel" data-lab-panel="agents" hidden>
    <h2>More reward does not always change the lesson.</h2><p>Add the same bonus to a group. Its relative differences stay the same.</p>
    <div class="reward-mini"><div><span>Rewards</span><div class="reward-values" data-mini-rewards><b>1</b><b>2</b><b>4</b></div></div><div><span>After mean-centering</span><div class="reward-values normalized"><b>−1.33</b><b>−0.33</b><b>1.67</b></div></div></div>
    <label class="bonus-control" for="reward-bonus">Shared bonus <output data-bonus-output>0</output><input id="reward-bonus" type="range" min="0" max="10" value="0"></label><p class="lab-caption">Exact arithmetic on an illustrative reward group.</p><a class="lab-project-link" href="/projects/additive-process-rewards/">Explore reward shaping <span>Pending review</span></a>
  </div>
</div>`}
