import {SHOP_STEPS,MARKET_DEFAULTS,FUNNEL_DEFAULTS,REVIEW_DEFAULTS,reviewRankings} from '../demos-systems.js?v=39fa33bc1fb5c1cba8ef';
import {shopExperience,shopEvidence,marketScene,marketFeedback,marketEvidence,funnelJourney,funnelFlow,funnelBudget,funnelCoverage,funnelEvidence,reviewBoards,reviewEvidence} from './deep-views.js?v=39fa33bc1fb5c1cba8ef';
import {marketUpdateBridge} from './story-views.js?v=39fa33bc1fb5c1cba8ef';
import {initializeShopReported} from './shop-reported.js?v=39fa33bc1fb5c1cba8ef';
import {releasePendingControls} from '../demo-readiness.js?v=39fa33bc1fb5c1cba8ef';

const SCENE_TOP=140;

export function systemsReadingDelayMs(text) {
  const words=String(text).trim().split(/\s+/).filter(Boolean).length;
  return Math.min(12000,Math.max(6500,1200+words*220));
}

export function reviewOutcomeMessage(result, includeOverlap=true) {
  const paper=`P${String(result.selected.rank).padStart(2,'0')}`;
  const decisions=`${paper}. Committee A: rank ${result.selectedRankA}, ${result.selected.acceptA?'selected':'not selected'}. Committee B: rank ${result.selectedRankB}, ${result.selected.acceptB?'selected':'not selected'}.`;
  return (includeOverlap?`${result.overlap} of ${result.k} committee A selections are also selected by B (${result.overlapPct.toFixed(1)}%). `:'')+decisions;
}

function verticalReviewChip(chips,chip,direction) {
  // The full-width quota divider can end a partially filled grid row.
  const positions=chips.map(element=>({element,box:element.getBoundingClientRect()})).filter(({box})=>box.width>0&&box.height>0&&Number.isFinite(box.top)&&Number.isFinite(box.left));
  const current=positions.find(({element})=>element===chip);
  if(!current||!positions.some(({box})=>Math.abs(box.top-current.box.top)>1))return null;
  const candidates=positions.filter(({box})=>direction*(box.top-current.box.top)>1);
  if(!candidates.length)return chip;
  const distance=Math.min(...candidates.map(({box})=>Math.abs(box.top-current.box.top)));
  const center=current.box.left+current.box.width/2;
  return candidates.filter(({box})=>Math.abs(Math.abs(box.top-current.box.top)-distance)<=1).sort((a,b)=>Math.abs(a.box.left+a.box.width/2-center)-Math.abs(b.box.left+b.box.width/2-center))[0].element;
}

export function initializeDeepSystems(scope=document) {
  scope.querySelectorAll('[data-systems-demo]').forEach(root=>{
    if(root.dataset.systemsReady)return;
    const slug=root.dataset.systemsDemo,query=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
    if(slug==='shopcart')initializeShopReported(root);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)'),mobileReview=window.matchMedia('(max-width: 760px)'),phoneScene=window.matchMedia('(max-width: 540px)');
    const hasScenePlayback=slug==='estimated-dynamic-equilibrium'||slug==='change-the-funnel';
    const defaults=slug==='estimated-dynamic-equilibrium'?MARKET_DEFAULTS:slug==='change-the-funnel'?FUNNEL_DEFAULTS:REVIEW_DEFAULTS;
    let seed=defaults.seed??7,draws=64,marketStage=0,marketRegime=0,reviewYear=4,funnelCase='finalist',funnelStep=0,budgetStage='summary';
    let marketFeedbackSignature=null;
    let mobileFullExpanded=slug==='iclr-acceptance'&&Boolean(query('[data-review-full]')?.open),reviewWasMobile=mobileReview.matches;
    const reviewDisclosureWrites=new WeakMap();
    const setReviewExpanded=(details,expanded)=>{
      if(!details||details.open===expanded)return;
      reviewDisclosureWrites.set(details,expanded);details.open=expanded;
    };
    const syncReviewExpanded=()=>{
      const details=query('[data-review-full]');
      // Capture a native toggle even if its queued event has not fired yet.
      if(reviewWasMobile&&details)mobileFullExpanded=details.open;
      reviewWasMobile=mobileReview.matches;
      setReviewExpanded(details,reviewWasMobile?mobileFullExpanded:true);
    };
    let shop={step:0,choices:[null,null,null],revealed:[false,false,false]},shopPlaybackShown=false,scenePlaybackShown=false,timer=null,ticks=0,pendingPlay=false,pendingTimer=null,observer=null,observed=null;
    const animations=new Set();
    const announce=text=>{const out=query('[data-systems-announcement]');if(out&&out.textContent!==text)out.textContent=text;};
    const activeVisual=()=>query(slug==='shopcart'?'.sd-shopping-browser':slug==='estimated-dynamic-equilibrium'?phoneScene.matches&&scenePlaybackShown&&marketStage===1?'.sd-market-phone-summary':'.sd-market-canvas':slug==='change-the-funnel'?phoneScene.matches?'.sd-traversal-story':'.sd-flow-visual':mobileReview.matches?'.sd-mobile-rank-chart':'.sd-boards');
    const sceneVisible=()=>{
      const scene=activeVisual();if(!scene||document.hidden)return false;
      const rect=scene.getBoundingClientRect(),bottom=window.innerHeight-24,available=bottom-SCENE_TOP;
      const visible=Math.max(0,Math.min(rect.bottom,bottom)-Math.max(rect.top,SCENE_TOP));
      return available>0&&rect.width>0&&rect.height>0&&rect.right>0&&rect.left<window.innerWidth&&visible>=Math.min(rect.height,available)*.15;
    };
    const observeScene=()=>{
      if(!observer)return;
      const scene=activeVisual();if(scene===observed)return;
      if(observed)observer.unobserve(observed);observed=scene;
      if(observed)observer.observe(observed);
    };
    const revealScene=()=>{
      const scene=slug==='estimated-dynamic-equilibrium'&&phoneScene.matches?query('.sd-market-canvas'):activeVisual();if(!scene)return;
      const rect=scene.getBoundingClientRect(),bottom=window.innerHeight-24,available=bottom-SCENE_TOP;
      if(rect.width<=0||rect.height<=0||available<=0)return;
      const visible=Math.max(0,Math.min(rect.bottom,bottom)-Math.max(rect.top,SCENE_TOP));
      const needsReveal=rect.height<=available?rect.top<SCENE_TOP||rect.bottom>bottom:hasScenePlayback?Math.abs(rect.top-SCENE_TOP)>1:visible<available*.15;
      if(needsReveal)window.scrollTo({top:Math.max(0,window.scrollY+rect.top-SCENE_TOP),behavior:reduced.matches?'instant':'smooth'});
    };
    const params=()=>{const p={...defaults,seed,draws};all('[data-param]').forEach(el=>{p[el.dataset.param]=el.type==='range'||el.type==='number'?Number(el.value):el.value;});return p;};
    const announceReviewOutcome=(includeOverlap=true,prefix='')=>announce((prefix?prefix+' ':'')+reviewOutcomeMessage(reviewRankings(params()),includeOverlap));
    const labels=()=>all('[data-param]').forEach(input=>{const out=query(`[data-value="${input.dataset.param}"]`);if(out)out.textContent=Number(input.value).toLocaleString('en-US')+(input.dataset.suffix||'');});
    const setInputs=values=>{for(const [key,value] of Object.entries(values)){const input=query(`[data-param="${key}"]`);if(input)input.value=value;}labels();};
    const swap=(selector,html,preserveSelector=null)=>{
      const node=query(selector),active=document.activeElement,id=node?.contains(active)?active.id:null;
      if(!node)return;
      const preserved=preserveSelector?node.querySelector(preserveSelector):null;
      node.innerHTML=html;
      if(preserved){
        const fresh=node.querySelector(preserveSelector);
        if(fresh){
          preserved.hidden=fresh.hidden;
          fresh.querySelectorAll('[data-stable-text]').forEach(next=>{
            const previous=preserved.querySelector(`[data-stable-text="${next.dataset.stableText}"]`);
            if(previous&&previous.textContent!==next.textContent)previous.textContent=next.textContent;
          });
          fresh.replaceWith(preserved);
        }
      }
      if(id)document.getElementById(id)?.focus({preventScroll:true});
      observeScene();
    };
    const animate=(node,frames,options={})=>{
      if(!node?.animate||reduced.matches||!sceneVisible())return;
      const animation=node.animate(frames,{duration:500,easing:'cubic-bezier(.22,.7,.2,1)',...options});
      animations.add(animation);animation.finished.catch(()=>{}).finally(()=>animations.delete(animation));
    };
    const motionNote=()=>{const el=query('[data-motion-note]');if(el)el.textContent=reduced.matches?'Reduced motion: play advances one step.':'Starts only when you press play.';};
    const syncShopPlayback=()=>{
      if(slug!=='shopcart')return;
      root.classList.toggle('has-shop-playback',shopPlaybackShown);
      const actionSummary=query('[data-shop-action-summary]');if(actionSummary)actionSummary.hidden=!shopPlaybackShown||!shop.revealed[shop.step];
      const button=query('[data-shop-playback]');if(!button)return;
      const playing=timer!==null||pendingPlay,finished=shop.step===2&&shop.revealed[2];
      button.hidden=!shopPlaybackShown;
      button.textContent=playing?'Pause':finished?'Replay':reduced.matches?'Step':'Resume';
      button.setAttribute('aria-pressed',String(playing));
      button.setAttribute('aria-label',playing?'Pause shopping walkthrough':finished?'Replay shopping walkthrough':reduced.matches?'Advance shopping walkthrough one step':'Resume shopping walkthrough');
    };
    const syncScenePlayback=()=>{
      if(!hasScenePlayback)return;
      root.classList.toggle('has-scene-playback',scenePlaybackShown);
      const button=query('[data-scene-playback]');if(!button)return;
      const playing=timer!==null||pendingPlay,finished=slug==='estimated-dynamic-equilibrium'?draws>=2048:funnelStep>=funnelJourney(funnelCase).length-1;
      button.hidden=!scenePlaybackShown;
      button.textContent=playing?'Pause':finished?'Replay':reduced.matches?'Step':'Resume';
      button.setAttribute('aria-pressed',String(playing));
      button.setAttribute('aria-label',`${playing?'Pause':finished?'Replay':reduced.matches?'Advance one step in':'Resume'} ${slug==='estimated-dynamic-equilibrium'?'auction sampling':'the paper walkthrough'}`);
    };
    const pause=()=>{
      if(timer!==null){clearInterval(timer);clearTimeout(timer);}timer=null;
      clearTimeout(pendingTimer);pendingTimer=null;pendingPlay=false;animations.forEach(a=>a.cancel());
      const play=query('[data-systems-play]');if(play){play.setAttribute('aria-pressed','false');play.querySelector('[data-play-text]').textContent=play.dataset.playLabel;play.querySelector('.sd-play-icon').textContent='▶';}
      syncShopPlayback();syncScenePlayback();
    };
    const renderShop=()=>{swap('[data-shop-experience]',shopExperience({...shop,playbackShown:shopPlaybackShown}));syncShopPlayback();};
    const renderShopEvidence=()=>swap('[data-shop-chart]',shopEvidence(query('[data-shop-model]').value,query('[data-shop-metric]').value,query('[data-shop-benchmark]').checked));
    const renderMarketFeedback=(force=false)=>{
      if(!force&&!query('[data-feedback-settings]')?.open)return;
      const p=params(),signature=JSON.stringify([p.bidders,p.noise,p.rule,p.feedback,p.epochs]);
      if(force||signature!==marketFeedbackSignature){swap('[data-market-feedback]',marketFeedback(p));marketFeedbackSignature=signature;}
    };
    const renderMarket=()=>{
      labels();swap('[data-market-scene-view]',marketScene(params(),marketStage,scenePlaybackShown),'[data-market-phone-summary]');syncScenePlayback();
      renderMarketFeedback();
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
      swap('[data-funnel-flow]',funnelFlow(params(),funnelCase,funnelStep,budgetStage,scenePlaybackShown));syncScenePlayback();
      swap('[data-funnel-budget]',funnelBudget(params(),budgetStage));swap('[data-funnel-coverage]',funnelCoverage(params()));
      const token=query('[data-flow-token]');if(motion&&previous)animate(token,[{transform:`translate(${previous[0]}px, ${previous[1]}px)`},{transform:`translate(${token.dataset.x}px, ${token.dataset.y}px)`}],{duration:650});
    };
    const renderReview=(motion=false)=>{
      const old=motion&&!reduced.matches?new Map(all('[data-paper-key]').map(el=>[el.dataset.paperKey,el.getBoundingClientRect()])):null;
      syncReviewExpanded();
      const expanded=mobileReview.matches?mobileFullExpanded:true;
      const focusID=query('[data-review-boards]')?.contains(document.activeElement)?document.activeElement.id:null;
      const previousRanks=motion&&!reduced.matches?new Map(all('[data-mobile-paper]').map(el=>[el.dataset.mobilePaper,Number(el.dataset.rankY)])):null;
      labels();swap('[data-review-boards]',reviewBoards(params()));
      setReviewExpanded(query('[data-review-full]'),expanded);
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
      if(slug==='iclr-acceptance'){seed++;renderReview(true);if(timer===null)announceReviewOutcome(true,'Fresh reviewers; paper signals stay fixed.');}
    };
    const beginVisiblePlayback=()=>{
      if(!pendingPlay||!sceneVisible())return;
      clearTimeout(pendingTimer);pendingTimer=null;pendingPlay=false;
      const tick=()=>{
        if(!sceneVisible()){pause();return;}
        ticks++;step();
        if(slug==='iclr-acceptance'&&ticks>=8){pause();announce('Completed eight reviewer reruns. Press play to try another sequence.');}
        if(slug==='estimated-dynamic-equilibrium'&&ticks>=128){pause();announce(`Accumulated ${draws} auctions. Press play to continue.`);}
      };
      if(slug==='shopcart'||slug==='change-the-funnel'){
        const readingDelay=()=>{
          if(slug==='change-the-funnel'){
            const current=funnelJourney(funnelCase,funnelStep).current;
            return systemsReadingDelayMs(`${current.title} ${current.text}`);
          }
          const current=SHOP_STEPS[shop.step];
          return systemsReadingDelayMs(shop.revealed[shop.step]
            ?`${current.choices[current.answer].label} ${current.explanation}${shop.choices[shop.step]===null?'':' Compare the action type, target and attribute with your prediction.'}`
            :`${current.page} ${current.choices.map(choice=>choice.label).join(' ')} Choose a prediction, then compare it with the fixed authored action.`);
        };
        const schedule=()=>{timer=setTimeout(()=>{tick();if(timer!==null)schedule();},readingDelay());};
        schedule();
      }else timer=setInterval(tick,slug==='estimated-dynamic-equilibrium'?230:2200);
    };
    const start=()=>{
      if(timer!==null||pendingPlay){pause();return;}
      if(document.hidden){pause();return;}
      if(slug==='shopcart'){shopPlaybackShown=true;syncShopPlayback();}
      if(hasScenePlayback)scenePlaybackShown=true;
      if(slug==='change-the-funnel'){
        if(funnelStep>=funnelJourney(funnelCase).length-1)funnelStep=0;
        renderFunnel();
      }
      if(slug==='estimated-dynamic-equilibrium'){if(draws>=2048)draws=1;marketStage=1;renderMarket();}
      if(reduced.matches){
        if(slug==='shopcart'&&shop.step===2&&shop.revealed[2]){shop.step=0;shop.revealed=[false,false,false];renderShop();}
        revealScene();step();return;
      }
      if(slug==='shopcart'&&shop.step===2&&shop.revealed[2]){shop.step=0;shop.revealed=[false,false,false];renderShop();}
      ticks=0;const play=query('[data-systems-play]');play.setAttribute('aria-pressed','true');play.querySelector('[data-play-text]').textContent='Pause';play.querySelector('.sd-play-icon').textContent='Ⅱ';
      pendingPlay=true;syncShopPlayback();syncScenePlayback();revealScene();beginVisiblePlayback();
      if(pendingPlay)pendingTimer=setTimeout(()=>{if(sceneVisible())beginVisiblePlayback();else pause();},1200);
    };
    const reset=()=>{
      shopPlaybackShown=false;scenePlaybackShown=false;pause();animations.forEach(a=>a.cancel());seed=defaults.seed??7;draws=64;marketStage=0;funnelStep=0;funnelCase='finalist';budgetStage='summary';setInputs(defaults);
      if(slug==='shopcart'){shop={step:0,choices:[null,null,null],revealed:[false,false,false]};query('[data-shop-model]').value='Qwen2.5-7B';query('[data-shop-metric]').value='accuracy';query('[data-shop-benchmark]').checked=true;renderShop();renderShopEvidence();}
      if(slug==='change-the-funnel')query('[data-funnel-case]').value='finalist';
      if(slug==='estimated-dynamic-equilibrium'){
        marketRegime=0;query('[data-feedback-settings]').open=false;
        swap('[data-market-update]',marketUpdateBridge());swap('[data-market-evidence]',marketEvidence(marketRegime));renderMarketFeedback(true);
      }
      if(slug==='iclr-acceptance')all('[data-review-preset]').forEach(el=>el.setAttribute('aria-pressed','false'));
      update();announce('Restored the initial example.');
    };
    root.addEventListener('click',event=>{
      if(event.target.closest('a,summary'))pause();
      const b=event.target.closest('button');if(!b||!root.contains(b))return;
      if(b.matches('[data-systems-play],[data-shop-playback],[data-scene-playback]')){start();return;}
      if(b.matches('[data-systems-step]')){pause();revealScene();step();return;}
      if(b.matches('[data-reset-systems]')){reset();return;}
      pause();
      if(b.matches('[data-shop-choose]')){pause();shop.choices[shop.step]=Number(b.dataset.shopChoose);renderShop();announce(`Your prediction: ${SHOP_STEPS[shop.step].choices[Number(b.dataset.shopChoose)].label}.`);}
      if(b.matches('[data-shop-reveal]')){pause();shop.revealed[shop.step]=!shop.revealed[shop.step];renderShop();announce(shop.revealed[shop.step]?`Example action: ${SHOP_STEPS[shop.step].choices[SHOP_STEPS[shop.step].answer].label}.`:'Example action hidden.');}
      if(b.matches('[data-shop-step]')){pause();shop.step=Number(b.dataset.shopStep);renderShop();}
      if(b.matches('[data-shop-next]')){pause();shop.step=Math.min(2,shop.step+1);renderShop();query('[data-shop-reveal]')?.focus({preventScroll:true});}
      if(b.matches('[data-market-scene]')){pause();marketStage=Number(b.dataset.marketScene)===1?1:0;renderMarket();}
      if(b.matches('[data-market-batch]')){pause();draws=Math.min(2048,draws+64);marketStage=1;renderMarket();announce(`Showing ${draws} auctions and their selected values.`);}
      if(b.matches('[data-epoch-example]')){const empty=b.dataset.epochExample==='empty';swap('[data-market-update]',marketUpdateBridge(empty));query(empty?'#sd-epoch-empty':'#sd-epoch-held')?.focus({preventScroll:true});announce(empty?'No participating buyers: the epoch multiplier is one.':'Average two buyer minima: the epoch multiplier is 1.125.');}
      if(b.matches('[data-market-regime]')){marketRegime=Number(b.dataset.marketRegime);swap('[data-market-evidence]',marketEvidence(marketRegime));query(`[data-market-regime="${marketRegime}"]`)?.focus({preventScroll:true});}
      if(b.matches('[data-budget-stage]')){budgetStage=b.dataset.budgetStage;renderFunnel();query(`[data-budget-stage="${budgetStage}"]`)?.focus({preventScroll:true});}
      if(b.matches('[data-funnel-evidence]')){const mode=b.dataset.funnelEvidence;swap('[data-funnel-evidence-view]',funnelEvidence(mode));query(`[data-funnel-evidence="${mode}"]`)?.focus({preventScroll:true});}
      if(b.matches('[data-review-year]')){reviewYear=Number(b.dataset.reviewYear);swap('[data-review-evidence]',reviewEvidence(reviewYear));query(`[data-review-year="${reviewYear}"]`)?.focus({preventScroll:true});}
      if(b.matches('[data-review-paper]')){pause();setInputs({rank:Number(b.dataset.reviewPaper)});renderReview();announceReviewOutcome(false);}
      if(b.matches('[data-follow-change]')){pause();const r=reviewRankings(params()),changed=r.changed;if(changed.length){const next=changed.find(p=>p.rank>r.selected.rank)||changed[0];setInputs({rank:next.rank});renderReview();announceReviewOutcome(false);}else announce('Both committees selected the same papers in this draw.');}
      if(b.matches('[data-review-preset]')){
        pause();const presets={separated:{spread:150,noise:100,reviewers:3},crowded:{spread:35,noise:100,reviewers:3},averaged:{spread:35,noise:100,reviewers:6}};
        setInputs(presets[b.dataset.reviewPreset]);all('[data-review-preset]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));renderReview(true);announceReviewOutcome(true,b.textContent.trim()+'.');
      }
    });
    root.addEventListener('input',event=>{
      if(event.target.matches('[data-param]')){
        pause();
        if(slug==='estimated-dynamic-equilibrium'&&['feedback','epochs'].includes(event.target.dataset.param)){labels();renderMarketFeedback();return;}
        if(slug==='iclr-acceptance')all('[data-review-preset]').forEach(el=>el.setAttribute('aria-pressed','false'));update();
      }
    });
    root.addEventListener('keydown',event=>{
      const chip=event.target.closest('[data-review-paper]');if(!chip)return;
      const board=chip.closest('.sd-committee-board'),chips=[...board.querySelectorAll('[data-review-paper]')],at=chips.indexOf(chip);
      const cols=getComputedStyle(board.querySelector('.sd-paper-grid')).gridTemplateColumns.split(' ').length;
      const moves={ArrowLeft:at-1,ArrowRight:at+1,ArrowUp:at-cols,ArrowDown:at+cols,Home:0,End:chips.length-1};
      if(!(event.key in moves))return;event.preventDefault();pause();
      const vertical=event.key==='ArrowUp'||event.key==='ArrowDown';
      const next=(vertical?verticalReviewChip(chips,chip,event.key==='ArrowUp'?-1:1):null)||chips[Math.max(0,Math.min(chips.length-1,moves[event.key]))],id=next.id;
      setInputs({rank:Number(next.dataset.reviewPaper)});renderReview();
      const focused=document.getElementById(id);
      if(focused){
        focused.focus({preventScroll:true});
        const rect=focused.getBoundingClientRect(),bottom=window.innerHeight-24;
        const shift=rect.top<SCENE_TOP?rect.top-SCENE_TOP:rect.bottom>bottom?rect.bottom-bottom:0;
        if(rect.width>0&&rect.height>0&&bottom>SCENE_TOP&&shift)window.scrollTo({top:Math.max(0,window.scrollY+shift),behavior:'instant'});
      }
      announceReviewOutcome(false);
    });
    root.addEventListener('change',event=>{
      if(event.target.matches('input,select,textarea'))pause();
      if(event.target.matches('[data-review-select]')){pause();setInputs({rank:Number(event.target.value)});renderReview();announceReviewOutcome(false);}
      if(event.target.matches('[data-param]')){
        pause();
        if(slug==='estimated-dynamic-equilibrium'&&['feedback','epochs'].includes(event.target.dataset.param)){labels();renderMarketFeedback();announce('Expected-factor illustration updated.');return;}
        update();if(slug==='iclr-acceptance'&&event.target.dataset.param==='rank')announceReviewOutcome(false);else announce('The illustration now uses the displayed assumptions.');
      }
      if(event.target.matches('[data-funnel-case]')){pause();funnelCase=event.target.value;funnelStep=0;renderFunnel();announce('A new authored path is ready.');}
      if(event.target.matches('[data-shop-model],[data-shop-metric],[data-shop-benchmark]')){renderShopEvidence();announce('Published comparison updated.');}
    });
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
    window.addEventListener('pagehide',pause);
    if('IntersectionObserver' in window){
      observer=new IntersectionObserver(entries=>{
        const entry=entries.find(e=>e.target===observed);if(!entry)return;
        if(pendingPlay){if(entry.isIntersecting&&sceneVisible())beginVisiblePlayback();}
        else if(!entry.isIntersecting||!sceneVisible())pause();
      },{rootMargin:`-${SCENE_TOP}px 0px -24px 0px`,threshold:[0,.15]});observeScene();
    }else window.addEventListener('scroll',()=>{if(pendingPlay)beginVisiblePlayback();else if(timer!==null&&!sceneVisible())pause();},{passive:true});
    reduced.addEventListener('change',()=>{pause();animations.forEach(a=>a.cancel());motionNote();});
    if(hasScenePlayback)phoneScene.addEventListener('change',()=>{pause();observeScene();});
    if(slug==='iclr-acceptance'){
      root.addEventListener('toggle',event=>{
        const details=event.target;if(details!==query('[data-review-full]'))return;
        if(reviewDisclosureWrites.has(details)){
          const expected=reviewDisclosureWrites.get(details);reviewDisclosureWrites.delete(details);
          if(details.open===expected)return;
        }
        if(reviewWasMobile&&mobileReview.matches)mobileFullExpanded=details.open;
      },true);
      syncReviewExpanded();
      mobileReview.addEventListener('change',()=>{pause();syncReviewExpanded();observeScene();});
    }
    if(slug==='estimated-dynamic-equilibrium')query('[data-feedback-settings]').addEventListener('toggle',()=>{
      pause();if(query('[data-feedback-settings]').open)renderMarketFeedback();
    });
    // Release only loading locks, then let reconciliation compute any deliberate
    // disabled states. This work is synchronous, before the ready marker appears.
    releasePendingControls(root);
    if(slug==='shopcart')renderShopEvidence();
    if(slug==='change-the-funnel'){
      const select=query('[data-funnel-case]');
      funnelCase=['finalist','screened','audited'].includes(select.value)?select.value:'finalist';select.value=funnelCase;
    }
    if(slug==='iclr-acceptance'){
      const select=query('[data-review-select]'),rank=query('[data-param="rank"]');
      const initialRank=select.querySelector('option[selected]')?.value??String(REVIEW_DEFAULTS.rank);
      if(select.value!==initialRank&&(mobileReview.matches||rank.value===String(REVIEW_DEFAULTS.rank)))setInputs({rank:Number(select.value)});
    }
    update();
    motionNote();
    root.dataset.systemsReady='true';
  });
}
