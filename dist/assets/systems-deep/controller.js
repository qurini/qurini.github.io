import {SHOP_STEPS,MARKET_DEFAULTS,FUNNEL_DEFAULTS,REVIEW_DEFAULTS,reviewRankings} from '../demos-systems.js';
import {shopExperience,shopEvidence,marketScene,marketEvidence,funnelJourney,funnelFlow,funnelBudget,funnelCoverage,funnelEvidence,reviewBoards,reviewEvidence} from './deep-views.js';

export function initializeDeepSystems(scope=document) {
  scope.querySelectorAll('[data-systems-demo]').forEach(root=>{
    if(root.dataset.systemsReady)return;
    root.dataset.systemsReady='true';
    const slug=root.dataset.systemsDemo,query=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)'),mobileReview=window.matchMedia('(max-width: 760px)');
    const defaults=slug==='estimated-dynamic-equilibrium'?MARKET_DEFAULTS:slug==='change-the-funnel'?FUNNEL_DEFAULTS:REVIEW_DEFAULTS;
    let seed=defaults.seed??7,draws=64,marketStage=0,marketRegime=0,reviewYear=4,funnelCase='finalist',funnelStep=0,budgetStage='summary';
    let shop={step:0,choices:[null,null,null],revealed:[false,false,false]},timer=null,ticks=0;
    const animations=new Set();
    const announce=text=>{const out=query('[data-systems-announcement]');if(out)out.textContent=text;};
    const params=()=>{const p={...defaults,seed,draws};all('[data-param]').forEach(el=>{p[el.dataset.param]=el.type==='range'||el.type==='number'?Number(el.value):el.value;});return p;};
    const labels=()=>all('[data-param]').forEach(input=>{const out=query(`[data-value="${input.dataset.param}"]`);if(out)out.textContent=Number(input.value).toLocaleString('en-US')+(input.dataset.suffix||'');});
    const setInputs=values=>{for(const [key,value] of Object.entries(values)){const input=query(`[data-param="${key}"]`);if(input)input.value=value;}labels();};
    const swap=(selector,html)=>{
      const node=query(selector),active=document.activeElement,id=node?.contains(active)?active.id:null;
      if(!node)return;
      node.innerHTML=html;
      if(id)document.getElementById(id)?.focus({preventScroll:true});
    };
    const animate=(node,frames,options={})=>{
      if(!node?.animate||reduced.matches||document.hidden)return;
      const animation=node.animate(frames,{duration:500,easing:'cubic-bezier(.22,.7,.2,1)',...options});
      animations.add(animation);animation.finished.catch(()=>{}).finally(()=>animations.delete(animation));
    };
    const motionNote=()=>{const el=query('[data-motion-note]');if(el)el.textContent=reduced.matches?'Reduced motion: play advances one step.':'Starts only when you press play.';};
    const pause=()=>{
      if(timer!==null)clearInterval(timer);timer=null;
      const play=query('[data-systems-play]');if(play){play.setAttribute('aria-pressed','false');play.querySelector('[data-play-text]').textContent=play.dataset.playLabel;play.querySelector('.sd-play-icon').textContent='▶';}
    };
    const renderShop=()=>swap('[data-shop-experience]',shopExperience(shop));
    const renderShopEvidence=()=>swap('[data-shop-chart]',shopEvidence(query('[data-shop-model]').value,query('[data-shop-metric]').value,query('[data-shop-benchmark]').checked));
    const renderMarket=()=>{
      labels();swap('[data-market-scene-view]',marketScene(params(),marketStage));
      all('[data-market-scene]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.marketScene)===marketStage)));
      const limit=draws>=2048;query('[data-market-batch]').disabled=limit;query('[data-systems-step]').disabled=limit;
      if(limit)pause();
    };
    const renderFunnel=(motion=false)=>{
      labels();const p=params(),caseSelect=query('[data-funnel-case]');
      caseSelect.querySelector('[value="screened"]').disabled=p.gate===100;
      caseSelect.querySelector('[value="audited"]').disabled=p.gate===100||p.audit===0;
      if((p.gate===100&&funnelCase!=='finalist')||(p.audit===0&&funnelCase==='audited')){funnelCase='finalist';funnelStep=0;caseSelect.value='finalist';announce('The chosen assumptions leave no such audit path; showing the main path.');}
      const old=query('[data-flow-token]'),previous=old?[Number(old.dataset.x),Number(old.dataset.y)]:null;
      swap('[data-funnel-flow]',funnelFlow(params(),funnelCase,funnelStep,budgetStage));
      swap('[data-funnel-budget]',funnelBudget(params(),budgetStage));swap('[data-funnel-coverage]',funnelCoverage(params()));
      const token=query('[data-flow-token]');if(motion&&previous)animate(token,[{transform:`translate(${previous[0]}px, ${previous[1]}px)`},{transform:`translate(${token.dataset.x}px, ${token.dataset.y}px)`}],{duration:650});
    };
    const renderReview=(motion=false)=>{
      const old=motion&&!reduced.matches?new Map(all('[data-paper-key]').map(el=>[el.dataset.paperKey,el.getBoundingClientRect()])):null;
      const expanded=query('[data-review-full]')?.open??!mobileReview.matches;
      const focusID=query('[data-review-boards]')?.contains(document.activeElement)?document.activeElement.id:null;
      const previousRanks=motion&&!reduced.matches?new Map(all('[data-mobile-paper]').map(el=>[el.dataset.mobilePaper,Number(el.dataset.rankY)])):null;
      labels();swap('[data-review-boards]',reviewBoards(params()));
      query('[data-review-full]').open=expanded;
      if(focusID)document.getElementById(focusID)?.focus({preventScroll:true});
      if(old)all('[data-paper-key]').forEach(el=>{const before=old.get(el.dataset.paperKey),after=el.getBoundingClientRect();if(before?.width&&after.width)animate(el,[{transform:`translate(${before.left-after.left}px,${before.top-after.top}px)`},{transform:'translate(0,0)'}]);});
      if(previousRanks&&mobileReview.matches){all('[data-mobile-paper]').forEach(el=>{const previous=previousRanks.get(el.dataset.mobilePaper);if(previous!==undefined)animate(el,[{transform:`translateY(${previous-Number(el.dataset.rankY)}px)`},{transform:'translateY(0)'}]);});animate(query('[data-mobile-rank-link]'),[{opacity:.2},{opacity:1}]);}
    };
    const update=(motion=false)=>{if(slug==='estimated-dynamic-equilibrium')renderMarket();if(slug==='change-the-funnel')renderFunnel(motion);if(slug==='iclr-acceptance')renderReview(motion);};
    const step=()=>{
      if(slug==='shopcart'){
        if(!shop.revealed[shop.step])shop.revealed[shop.step]=true;
        else if(shop.step<2)shop.step++;else{pause();return;}
        renderShop();announce(`Decision ${shop.step+1}. ${shop.revealed[shop.step]?SHOP_STEPS[shop.step].choices[SHOP_STEPS[shop.step].answer].label:'Choose a prediction or reveal the fixed authored action.'}`);
        if(shop.step===2&&shop.revealed[2])pause();
      }
      if(slug==='estimated-dynamic-equilibrium'){
        if(draws>=2048){pause();return;}draws++;renderMarket();
        if(timer===null)announce(`${draws} auctions. The analytic expectation is unchanged.`);
      }
      if(slug==='change-the-funnel'){
        const journey=funnelJourney(funnelCase,funnelStep);if(funnelStep>=journey.length-1){pause();return;}
        funnelStep++;renderFunnel(true);announce(funnelJourney(funnelCase,funnelStep).current.title);
        if(funnelStep>=journey.length-1)pause();
      }
      if(slug==='iclr-acceptance'){seed++;renderReview(true);if(timer===null)announce('Fresh independent reviewers; the 80 paper signals stay fixed.');}
    };
    const start=()=>{
      if(timer!==null){pause();return;}
      if(reduced.matches){step();return;}
      if(slug==='shopcart'&&shop.step===2&&shop.revealed[2]){shop.step=0;shop.revealed=[false,false,false];renderShop();}
      if(slug==='change-the-funnel'&&funnelStep>=funnelJourney(funnelCase).length-1){funnelStep=0;renderFunnel();}
      if(slug==='estimated-dynamic-equilibrium'){if(draws>=2048)draws=1;marketStage=1;renderMarket();}
      ticks=0;const play=query('[data-systems-play]');play.setAttribute('aria-pressed','true');play.querySelector('[data-play-text]').textContent='Pause';play.querySelector('.sd-play-icon').textContent='Ⅱ';
      const interval=slug==='estimated-dynamic-equilibrium'?230:slug==='iclr-acceptance'?2200:2000;
      timer=setInterval(()=>{ticks++;step();if(slug==='iclr-acceptance'&&ticks>=8){pause();announce('Completed eight reviewer reruns. Press play to try another sequence.');}if(slug==='estimated-dynamic-equilibrium'&&ticks>=128){pause();announce(`Accumulated ${draws} auctions. Press play to continue.`);}},interval);
    };
    const reset=()=>{
      pause();animations.forEach(a=>a.cancel());seed=defaults.seed??7;draws=64;marketStage=0;funnelStep=0;funnelCase='finalist';budgetStage='summary';setInputs(defaults);
      if(slug==='shopcart'){shop={step:0,choices:[null,null,null],revealed:[false,false,false]};query('[data-shop-model]').value='Qwen2.5-7B';query('[data-shop-metric]').value='accuracy';query('[data-shop-benchmark]').checked=true;renderShop();renderShopEvidence();}
      if(slug==='change-the-funnel')query('[data-funnel-case]').value='finalist';
      if(slug==='iclr-acceptance')all('[data-review-preset]').forEach(el=>el.setAttribute('aria-pressed','false'));
      update();announce('Restored the initial example.');
    };
    root.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b||!root.contains(b))return;
      if(b.matches('[data-systems-play]')){start();return;}
      if(b.matches('[data-systems-step]')){pause();step();return;}
      if(b.matches('[data-reset-systems]')){reset();return;}
      if(b.matches('[data-shop-choose]')){pause();shop.choices[shop.step]=Number(b.dataset.shopChoose);renderShop();announce(`Your prediction: ${SHOP_STEPS[shop.step].choices[Number(b.dataset.shopChoose)].label}.`);}
      if(b.matches('[data-shop-reveal]')){pause();shop.revealed[shop.step]=!shop.revealed[shop.step];renderShop();announce(shop.revealed[shop.step]?`Example action: ${SHOP_STEPS[shop.step].choices[SHOP_STEPS[shop.step].answer].label}.`:'Example action hidden.');}
      if(b.matches('[data-shop-step]')){pause();shop.step=Number(b.dataset.shopStep);renderShop();}
      if(b.matches('[data-shop-next]')){pause();shop.step=Math.min(2,shop.step+1);renderShop();query('[data-shop-reveal]')?.focus({preventScroll:true});}
      if(b.matches('[data-market-scene]')){pause();marketStage=Number(b.dataset.marketScene);renderMarket();if(marketStage===2)query('[data-feedback-settings]').open=true;}
      if(b.matches('[data-market-batch]')){pause();draws=Math.min(2048,draws+64);marketStage=1;renderMarket();announce(`Showing ${draws} auctions and their selected values.`);}
      if(b.matches('[data-market-regime]')){marketRegime=Number(b.dataset.marketRegime);swap('[data-market-evidence]',marketEvidence(marketRegime));query(`[data-market-regime="${marketRegime}"]`)?.focus({preventScroll:true});}
      if(b.matches('[data-budget-stage]')){budgetStage=b.dataset.budgetStage;renderFunnel();query(`[data-budget-stage="${budgetStage}"]`)?.focus({preventScroll:true});}
      if(b.matches('[data-funnel-evidence]')){const mode=b.dataset.funnelEvidence;swap('[data-funnel-evidence-view]',funnelEvidence(mode));query(`[data-funnel-evidence="${mode}"]`)?.focus({preventScroll:true});}
      if(b.matches('[data-review-year]')){reviewYear=Number(b.dataset.reviewYear);swap('[data-review-evidence]',reviewEvidence(reviewYear));query(`[data-review-year="${reviewYear}"]`)?.focus({preventScroll:true});}
      if(b.matches('[data-review-paper]')){pause();setInputs({rank:Number(b.dataset.reviewPaper)});renderReview();}
      if(b.matches('[data-follow-change]')){pause();const r=reviewRankings(params()),changed=r.changed;if(changed.length){const next=changed.find(p=>p.rank>r.selected.rank)||changed[0];setInputs({rank:next.rank});renderReview();announce(`Following P${String(next.rank).padStart(2,'0')}, selected by only one committee.`);}else announce('Both committees selected the same papers in this draw.');}
      if(b.matches('[data-review-preset]')){
        pause();const presets={separated:{spread:150,noise:60,reviewers:3},crowded:{spread:35,noise:100,reviewers:3},averaged:{spread:35,noise:100,reviewers:6}};
        setInputs(presets[b.dataset.reviewPreset]);all('[data-review-preset]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));renderReview(true);announce('Scenario changed with the same paper identities and reviewer seed.');
      }
    });
    root.addEventListener('input',event=>{
      if(event.target.matches('[data-param]')){pause();if(slug==='iclr-acceptance')all('[data-review-preset]').forEach(el=>el.setAttribute('aria-pressed','false'));update();}
    });
    root.addEventListener('keydown',event=>{
      const chip=event.target.closest('[data-review-paper]');if(!chip)return;
      const board=chip.closest('.sd-committee-board'),chips=[...board.querySelectorAll('[data-review-paper]')],at=chips.indexOf(chip);
      const cols=getComputedStyle(board.querySelector('.sd-paper-grid')).gridTemplateColumns.split(' ').length;
      const moves={ArrowLeft:at-1,ArrowRight:at+1,ArrowUp:at-cols,ArrowDown:at+cols,Home:0,End:chips.length-1};
      if(!(event.key in moves))return;event.preventDefault();pause();
      const next=chips[Math.max(0,Math.min(chips.length-1,moves[event.key]))],id=next.id;
      setInputs({rank:Number(next.dataset.reviewPaper)});renderReview();document.getElementById(id)?.focus({preventScroll:true});
    });
    root.addEventListener('change',event=>{
      if(event.target.matches('[data-review-select]')){pause();setInputs({rank:Number(event.target.value)});renderReview();announce('Following the selected paper in both committee rankings.');}
      if(event.target.matches('[data-param]')){pause();update();announce('The illustration now uses the displayed assumptions.');}
      if(event.target.matches('[data-funnel-case]')){pause();funnelCase=event.target.value;funnelStep=0;renderFunnel();announce('A new authored path is ready.');}
      if(event.target.matches('[data-shop-model],[data-shop-metric],[data-shop-benchmark]')){renderShopEvidence();announce('Published comparison updated.');}
    });
    document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();animations.forEach(a=>a.cancel());}});
    if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(!entries[0]?.isIntersecting){pause();animations.forEach(a=>a.cancel());}},{threshold:0});observer.observe(root);}
    reduced.addEventListener('change',()=>{pause();animations.forEach(a=>a.cancel());motionNote();});
    if(slug==='iclr-acceptance'){
      query('[data-review-full]').open=!mobileReview.matches;
      mobileReview.addEventListener('change',()=>{pause();query('[data-review-full]').open=!mobileReview.matches;});
    }
    motionNote();
  });
}
