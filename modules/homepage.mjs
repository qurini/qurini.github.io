import {projectArt} from './project-art.mjs';
import {initiativeCards} from './initiatives.mjs';
import {projectHref} from './project-destinations.mjs';
import {patentLocationStory} from './patent-story.mjs';

export function homeContents({profile,papers,patents,initiatives,esc,ext,feature,row,patentGroup,status,short,topicNames}){
 const accepted=papers.filter(p=>['Published','Accepted'].includes(p.status));
 const experiences=[
  ['oneflow','Follow a customer reply through planning, drafting and revision. See how one continuing conversation can execute the workflow and reuse its context.'],
  ['estimated-dynamic-equilibrium','See why recording only winning bids changes the observed price distribution, then follow the model’s value-update rule.'],
  ['change-the-funnel','Explore a review process that starts with short summaries and reserves full reads for finalists. Compare its reading workload and capacity.'],
  ['iclr-acceptance','Give the same papers to two simulated committees. Explore how paper separation and reviewer variation affect which papers are selected.']
 ];
 const highlightedPatents=['wireless-localization','network-interaction-embedding','bandwidth-prediction'].map(id=>patents.groups.find(p=>p.id===id)).filter(Boolean);
 const patentHighlights=highlightedPatents.map(p=>{const headlineGrant=p.grants.find(g=>g.id===p.highlight_grant)||p.grants[0];return `<article class="patent-highlight"><p class="patent-highlight-status">${p.grants.length===1?'Granted U.S. patent':p.grants.length+' granted U.S. patents'}</p><h3>${ext(headlineGrant.url,esc(p.short_title))}</h3><p>${esc(p.summary)}</p><div class="patent-highlight-records">${p.grants.map(g=>ext(g.url,esc(g.id))).join('')}${p.summary_source?ext(p.summary_source,'Method disclosure'):''}</div></article>`;}).join('');
 const patentStory=patentLocationStory({source:highlightedPatents.find(p=>p.id==='wireless-localization')?.summary_source,esc});
 return `<noscript><style>
 .home-page .menu-toggle,.home-page .toolbar,.home-page [data-cite]{display:none!important}
 .home-page .header{position:static!important}
 .home-page .header-inner{height:auto!important;min-height:68px;flex-wrap:wrap;padding-block:12px;row-gap:8px}
 .home-page .nav{display:flex!important;position:static!important;flex:0 0 100%;width:100%;flex-wrap:wrap;gap:4px 22px;padding:0;border:0;background:transparent}
 </style></noscript><main id="main"><div class="wrap">
 <section class="home-intro" aria-labelledby="name">
  <div class="home-identity"><p class="home-kicker">Researcher & inventor</p><h1 id="name">Bennett <span>(Sisong) Bei</span></h1><div class="social">${ext(profile.scholar,'Google Scholar')}${ext(profile.github,'GitHub')}${ext(profile.linkedin,'LinkedIn')}${ext('mailto:'+profile.email,'Email')}</div></div>
  <div class="home-intro-copy"><p class="home-lead">AI research, from language and agents to spatial reasoning.</p><p>I develop AI methods and benchmarks, alongside patented technologies for wireless networks.</p><div class="home-actions"><a class="home-action-primary" href="#publications">Explore publications</a><a class="home-action-secondary" href="#patents">View ${patents.counts.granted_us_patents} granted U.S. patents</a></div></div>
 </section>

 <section class="section published" id="publications"><div class="section-title"><div><p class="home-kicker">Peer-reviewed research</p><h2>Published & accepted work.</h2></div></div><div class="featured-grid accepted-work">${accepted.map(feature).join('')}</div></section>

 <section class="section home-patents" id="patents"><div class="section-title"><div><p class="home-kicker">Applied inventions</p><h2>Patents for connected systems.</h2><p>Cell-site localization, network intelligence, and machine learning for mobile services.</p></div><div class="patent-number"><strong>${patents.counts.granted_us_patents}</strong><span>granted U.S. patents<br>as a co-inventor</span></div></div><div class="patent-highlight-grid">${patentHighlights}</div>${patentStory}<details class="patent-archive"><summary><span>Browse all patents and published applications</span><span>${patents.counts.granted_us_patents} grants · ${patents.counts.published_us_application_documents} application documents</span></summary><div class="patent-list">${patents.groups.map(patentGroup).join('')}</div><p class="year-note">Records are grouped by title. Expand an entry for its inventors and individual grant and application records.</p></details></section>

 <section class="section" id="projects"><div class="section-title"><div><p class="home-kicker">Interactive paper explanations</p><h2>Research you can get your hands on.</h2><p>Start with a paper’s question, explore its mechanism, and connect the example to the evidence.</p></div></div><div class="experience-grid">${experiences.map(([slug,copy])=>{const p=papers.find(x=>x.slug===slug);return `<article class="experience-card topic-${p.topic}" data-custom-paper="${p.slug}"><a class="experience-art" href="${esc(projectHref(p))}" tabindex="-1" aria-hidden="true">${projectArt(slug,{decorative:true})}</a><div class="experience-copy"><div class="experience-meta"><span>${esc(short(p))}</span>${status(p)}</div><h3>${ext(projectHref(p),esc(p.title))}</h3><p>${esc(copy)}</p><div class="experience-resources">${ext(projectHref(p),'Explore the paper','experience-link')}${ext(p.paper,'Read paper','experience-paper-link')}</div></div></article>`}).join('')}</div></section>

 ${initiativeCards(initiatives)}

 <section class="section" id="preprints"><div class="section-title"><div><p class="home-kicker">Public research archive</p><h2>The full research library.</h2><p>Published and accepted work appears first. Public preprints follow with their current status.</p></div></div><div class="toolbar"><div class="filters" role="group" aria-label="Filter papers by research area"><button class="filter" data-filter="all" aria-pressed="true">All research</button>${Object.entries(topicNames).map(([key,label])=>`<button class="filter" data-filter="${key}" aria-pressed="false">${label}</button>`).join('')}</div><label class="search"><span class="sr-only">Search research</span><input id="paper-search" type="search" name="q" autocomplete="off" placeholder="Search papers, authors, venues…" aria-label="Search research"></label></div><div class="library-feedback"><p class="count-line" id="result-count" aria-live="polite">${papers.length} of ${papers.length} records</p><button class="text-button" data-clear-search hidden>Clear filters</button></div><div class="research-library">${[...accepted,...papers.filter(p=>!accepted.includes(p))].map(row).join('')}</div><div id="empty-papers" class="empty-state" hidden><p>No papers match this search.</p></div></section>

 <section class="section" id="about"><div class="about-grid"><div><p class="home-kicker">About my work</p><h2>Research that connects ideas to systems.</h2><p>I’m Bennett (Sisong) Bei. My papers are published under <strong>Sisong Bei</strong>.</p><p>Across language models, learning agents, and connected systems, I’m interested in the details that change what a system can do—and the evidence that tells us whether it works.</p><p>I contribute to <a href="https://telegrapher.ai/">Telegrapher’s research</a> and <a href="https://skillfed.io/">SkillFed’s search and research</a>.</p></div><div class="about-aside"><h3>Let’s compare notes.</h3><p>For research conversations and collaborations:</p><p>${ext('mailto:'+profile.email,esc(profile.email),'contact-email')}</p><div class="social">${ext(profile.github,'GitHub')}${ext(profile.linkedin,'LinkedIn')}${ext(profile.scholar,'Google Scholar')}</div></div></div></section>
 </div></main>`;
}
