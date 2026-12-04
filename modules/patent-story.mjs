// A qualitative schematic of the public localization disclosure, claims 1 and 6.
// All marks are illustrative; there are no measured positions or model outputs.
export function patentLocationStory({source, esc}) {
 if (!source) return '';
 const svg = body => `<svg viewBox="0 0 260 110" aria-hidden="true" focusable="false">${body}</svg>`;
 const inputs = svg(`<rect x="8" y="16" width="133" height="78" rx="7" fill="#fff" stroke="#b8c9be"/>
  <g fill="none" stroke="#789985" stroke-width="2"><path d="M25 35h96M25 55h96M25 75h96"/></g>
  <g fill="#285b42"><circle cx="29" cy="35" r="4"/><circle cx="67" cy="35" r="4"/><circle cx="108" cy="35" r="4"/><circle cx="42" cy="55" r="4"/><circle cx="84" cy="55" r="4"/><circle cx="116" cy="55" r="4"/><circle cx="26" cy="75" r="4"/><circle cx="62" cy="75" r="4"/><circle cx="96" cy="75" r="4"/></g>
  <path d="M161 24l27-8 28 8 29-8v72l-29 8-28-8-27 8z" fill="#edf3ee" stroke="#9fb4a6"/><path d="M188 17v70m28-63v71" stroke="#c1d0c6"/><circle cx="177" cy="48" r="4" fill="#285b42"/><circle cx="221" cy="62" r="4" fill="#285b42"/>`);
 const detect = svg(`<rect x="26" y="12" width="208" height="86" rx="7" fill="#fff" stroke="#b8c9be"/>
  <path d="M46 34h77m26 0h63M46 77h77m26 0h63" stroke="#b8c9be" stroke-width="3"/>
  <rect x="36" y="45" width="188" height="23" rx="3" fill="#f7eee1" stroke="#b58a48"/>
  <path d="M46 56h77m26 0h35" stroke="#967340" stroke-width="3"/><circle cx="206" cy="56" r="8" fill="#fff" stroke="#967340"/><path d="M206 51v6m0 3v1" stroke="#795c31" stroke-width="2"/>`);
 const estimate = svg(`<rect x="16" y="12" width="228" height="86" rx="7" fill="#fff" stroke="#b8c9be"/>
  <path d="M25 40h210M25 69h210M70 19v72m60-72v72m60-72v72" stroke="#e3eae5"/>
  <path d="M73 71Q105 74 144 48" fill="none" stroke="#6f8b79" stroke-width="2" stroke-dasharray="5 5"/>
  <circle cx="62" cy="71" r="10" fill="#fff" stroke="#967340" stroke-width="2"/>
  <circle cx="155" cy="41" r="16" fill="#e1eee4"/><circle cx="155" cy="41" r="7" fill="#285b42"/>`);
 return `<details class="patent-story" id="patent-location-story">
  <summary><span>How the cell-site localization method works</span><small>Follow a location record from network history to a revised estimate.</small></summary>
  <div class="patent-story-body"><p class="patent-story-kicker">Patent method · schematic</p>
   <ol class="patent-story-steps">
    <li>${inputs}<h3>Combine the records.</h3><p>Use multiple users’ sequences of cell connections together with the existing cell-location map.</p></li>
    <li>${detect}<h3>Flag a suspect entry.</h3><p>A learned classifier identifies location records likely to be incorrect.</p></li>
    <li>${estimate}<h3>Estimate revised coordinates.</h3><p>A second model estimates a location and updates the same cell’s record.</p><div class="patent-map-key"><span><i class="recorded"></i>Recorded location</span><span><i class="estimated"></i>Estimated location</span></div></li>
   </ol>
   <p class="patent-story-source">The schematic follows claims 1 and 6 of the <a href="${esc(source)}" target="_blank" rel="noopener noreferrer">published method disclosure</a>.</p>
  </div>
 </details>`;
}
