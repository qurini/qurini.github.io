const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const text=(x,y,s,size=16,fill='#27384a',extra='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const line=(x1,y1,x2,y2,color='#aebdce',extra='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2" ${extra}/>`;
const rect=(x,y,w,h,fill='#fff',stroke='#c9d5e4',r=8)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const label=(x,y,s)=>text(x,y,s,13,'#52647b');
export function projectArt(slug,{decorative=false}={}){
  let inner='',description='';
  if(slug==='shopcart'){
    description='Illustration of a shopping history with two plausible next clicks and one recorded choice.';
    inner=rect(25,20,550,235)+rect(25,20,550,32,'#e9eff7')+dot(44,36,4,'#93a5be')+dot(59,36,4,'#93a5be')+dot(74,36,4,'#93a5be')+label(96,41,'A shopper’s next decision');
    for(const [i,name] of ['City pack','Trail pack','Day bag'].entries()){
      const x=58+i*170;inner+=rect(x,75,145,130,i===0?'#e9f5f0':'#f7f9fc',i===0?'#20826d':'#d5dfeb')+`<path d="M${x+47} 139v-24q0-25 25-25t25 25v24z" fill="${['#3c748b','#c78e67','#7d85ad'][i]}"/><path d="M${x+59} 92v-6q13-17 26 0v6" fill="none" stroke="#374c63" stroke-width="3"/>`+text(x+72,173,name,15,'#27384a','text-anchor="middle"');
    }
    inner+=label(63,234,'Example click')+line(160,228,220,228,'#20826d')+text(236,234,'Compare the action, not the story.',14);
  } else if(slug==='estimated-dynamic-equilibrium'){
    description='Conceptual illustration: the distribution of all estimates becomes a different sample when the highest bids are selected. The marks are schematic, not reported data.';
    inner=rect(0,0,600,280,'#f0f6ed','none',0)+rect(22,27,244,184,'#fbfdf9','#c7d6bc',14)+rect(334,27,244,184,'#fbfdf9','#c7d6bc',14);
    inner+=text(144,65,'All estimates',28,'#415c31','text-anchor="middle"')+text(456,65,'Winners',28,'#415c31','text-anchor="middle"');
    inner+=`<path d="M43 183C71 182 73 95 137 95S201 182 245 183Z" fill="#dce8d2"/><path d="M354 183C408 182 422 101 481 101S541 175 557 183Z" fill="#88a56f" opacity=".35"/>`;
    for(const [x,y] of [[60,174],[88,158],[112,132],[137,111],[164,138],[188,160],[224,176]]) inner+=dot(x,y,7,'#70865d');
    for(const [x,y] of [[412,175],[441,148],[468,122],[491,119],[517,149],[542,175]]) inner+=dot(x,y,8,'#416f39');
    inner+=line(43,185,245,185,'#a9bd98')+line(354,185,557,185,'#a9bd98')+`<path d="M280 130H319M307 118l12 12-12 12" fill="none" stroke="#567a44" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`+text(300,253,'Selection changes the sample',28,'#415c31','text-anchor="middle"');
  } else if(slug==='change-the-funnel'){
    description='Conceptual illustration of screening, summary review, and full review, with a separate audit of screened-out work. The audit branch diagnoses screening decisions; it does not imply automatic acceptance.';
    inner=rect(0,0,600,280,'#faf5eb','none',0);
    for(const [x,name] of [[20,'Screen'],[220,'Summary'],[420,'Full review']]) inner+=rect(x,23,160,156,'#fffdf8','#dac7a7',12)+text(x+80,62,name,26,'#725527','text-anchor="middle"');
    for(const x of [190,390])inner+=`<path d="M${x} 111h20m-8-8 8 8-8 8" fill="none" stroke="#a3814b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    for(const [x,y] of [[43,87],[79,87],[115,87],[61,123],[97,123]])inner+=rect(x,y,27,35,'#f1e5ce','#c9ac7b',4)+line(x+6,y+12,x+21,y+12,'#aa8851')+line(x+6,y+20,x+17,y+20,'#aa8851');
    inner+=rect(244,88,112,58,'#f1e5ce','#c9ac7b',6)+line(257,104,342,104,'#a3814b')+line(257,117,342,117,'#a3814b')+line(257,130,311,130,'#a3814b');
    inner+=rect(456,83,63,77,'#f5eddd','#c9ac7b',5)+line(467,99,507,99,'#b1966e')+line(467,111,507,111,'#b1966e')+line(467,123,493,123,'#b1966e')+dot(523,140,19,'#6e7950')+`<path d="m514 140 6 6 12-14" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    inner+=`<path d="M100 180v52h88" fill="none" stroke="#a3814b" stroke-width="3" stroke-dasharray="6 6"/><path d="m180 224 8 8-8 8" fill="none" stroke="#a3814b" stroke-width="3" stroke-linecap="round"/>`+rect(204,207,352,51,'#efe4cf','#d3bb91',9)+text(380,241,'Audit screened-out work',26,'#725527','text-anchor="middle"');
  } else if(slug==='iclr-acceptance'){
    description='Conceptual illustration of the same papers assessed by two committees, producing overlapping but different selections. The paper icons are illustrative, not empirical counts.';
    inner=rect(0,0,600,280,'#f5f0fa','none',0)+text(300,41,'Same papers',29,'#674a80','text-anchor="middle"')+`<path d="M300 55v18H155v20m145-20h145v20" fill="none" stroke="#baa4ca" stroke-width="3"/><path d="m147 85 8 8 8-8m274 0 8 8 8-8" fill="none" stroke="#baa4ca" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    for(const [x,title,selected] of [[22,'Committee A',[0,2]],[322,'Committee B',[1,2]]]){
      inner+=rect(x,102,256,135,'#fdfbff','#d6c7e3',12)+text(x+128,137,title,28,'#674a80','text-anchor="middle"');
      for(let i=0;i<4;i++){
        const px=x+22+i*58,chosen=selected.includes(i);
        inner+=rect(px,158,42,57,chosen?'#e2d3ef':'#f5f0fa',chosen?'#8a64aa':'#d5c8df',5)+line(px+9,170,px+33,170,chosen?'#9b7eb4':'#c8bbd4');
        inner+=text(px+21,203,chosen?'✓':'—',28,chosen?'#674a80':'#94819f','text-anchor="middle"');
      }
    }
    inner+=text(300,271,'Selections can change',28,'#674a80','text-anchor="middle"');
  } else if(slug==='architecture-of-errors'){
    description='Illustration of a bounded patch of recurring failure modes within a larger open domain.';
    inner=rect(0,0,600,280,'#f3effb','none',0);
    for(let i=0;i<50;i++){const x=26+(i*97)%550,y=28+(i*63)%225;inner+=dot(x,y,3,'#cfc4df');}
    inner+=`<ellipse cx="285" cy="132" rx="184" ry="91" fill="#fff" stroke="#8b6aaf" stroke-width="2"/>`;
    for(const [x,y,r] of [[180,105,17],[232,85,13],[284,116,21],[343,87,13],[392,135,18],[227,164,17],[327,170,15]]) inner+=dot(x,y,r,'#d7c5e9')+text(x,y+5,'✓',14,'#624083','text-anchor="middle"');
    inner+=text(285,244,'A deployment has a boundary.',20,'#563977','text-anchor="middle"')+label(428,32,'Open-ended use')+label(213,53,'Recurring failure modes');
  } else if(slug==='viewnext'){
    description='Schematic of three conditioning views and a camera moving around one scene.';
    inner=rect(0,0,600,280,'#eef4fc','none',0)+`<ellipse cx="316" cy="150" rx="185" ry="83" fill="none" stroke="#a1b5d4" stroke-dasharray="5 7"/><path d="M265 101l57-32 57 32v78l-57 33-57-33z" fill="#dce8f9" stroke="#6286b8" stroke-width="2"/><path d="M265 101l57 33 57-33M322 134v78" stroke="#6286b8" fill="none" stroke-width="2"/>`;
    for(const [x,y] of [[117,118],[384,211],[460,84]])inner+=line(x+20,y+12,322,133,'#c1cee0')+rect(x,y,42,28,'#fff','#2f66ae',4)+dot(x+21,y+14,7,'#9dbce5');
    inner+=text(30,38,'Keep the scene.',20)+text(30,65,'Move the camera.',20,'#2f66ae')+label(31,255,'Images condition the new viewpoint.');
  } else if(slug==='ccpo'){
    description='Illustration of selecting contextually similar histories before calculating a peer baseline.';
    inner=rect(0,0,600,280,'#eef7f3','none',0);
    const pts=[[110,91],[145,165],[199,111],[236,154],[314,90],[365,173],[415,103],[470,167],[515,73]];
    for(const [i,[x,y]] of pts.entries()){const close=i<4;inner+=line(235,112,x,y,close?'#75ad99':'#cfded7',close?'':'stroke-dasharray="3 5"')+dot(x,y,close?13:7,close?'#63a38e':'#cedbd6');}
    inner+=dot(235,112,21,'#17755e')+text(235,117,'?',19,'white','text-anchor="middle"')+label(30,35,'Same observation does not mean same context.')+text(30,248,'Compare with the right peers.',22,'#176b57');
  } else if(slug==='ripplekb'){
    description='Illustration of a source edit propagating through linked documents.';
    inner=rect(0,0,600,280,'#f5f0fb','none',0);
    for(const [x,y] of [[238,50],[416,44],[416,166]])inner+=line(143,138,x+54,y+35,'#ac8fca');
    inner+=line(292,85,470,79,'#ac8fca')+line(292,85,470,201,'#ac8fca');
    for(const [x,y,title,detail] of [[38,103,'Source','Capacity = 80'],[238,50,'Booking','Limit changes'],[416,44,'Staffing','More staff'],[416,166,'Catering','New total']])inner+=rect(x,y,137,69,'#fff','#ba9fd2')+text(x+12,y+25,title,15,'#624181')+label(x+12,y+49,detail);
    inner+=text(30,249,'One edit. A connected set of consequences.',19,'#624181');
  } else if(slug==='oneflow'){
    description='Illustration of several roles sharing an expanding conversation and reusable context.';
    inner=rect(0,0,600,280,'#edf7f3','none',0);
    const widths=[150,220,300,390];
    for(let i=0;i<4;i++){const y=35+i*51;inner+=label(24,y+20,['Plan','Write','Review','Revise'][i])+rect(103,y,widths[i],31,'#cfe7dd','#a6cdbc',4)+rect(103+(i?widths[i-1]:0),y,widths[i]-(i?widths[i-1]:0),31,'#21846a','#21846a',4);}
    inner+=label(104,266,'Reusable context')+dot(91,261,5,'#a6cdbc')+label(312,266,'New input')+dot(299,261,5,'#21846a');
  } else if(slug==='omnirouting'){
    description='Illustration of two routes connecting the same terminals, with one crossing a keep-out area.';
    inner=rect(0,0,600,280,'#eef4fa','none',0);
    for(let x=30;x<600;x+=30)inner+=line(x,25,x,248,'#e0e7f0');for(let y=28;y<260;y+=30)inner+=line(25,y,575,y,'#e0e7f0');
    inner+=rect(242,93,113,90,'#e9c9c4','#b66c63',3)+label(253,143,'Keep out')+`<path d="M80 157H248M355 157H520" stroke="#b46e66" stroke-width="4" stroke-dasharray="7 6"/><path d="M80 157h110V59h233v98h97" fill="none" stroke="#3269b2" stroke-width="5" stroke-linejoin="round"/>`+dot(80,157,9,'#3269b2')+dot(520,157,9,'#3269b2')+text(34,256,'A connection must also respect its constraints.',18);
  } else if(slug==='what-survives-learned-symbolic-compression'||slug==='telegrapher'){
    description='Illustration linking facts in a sentence to a shorter symbolic representation.';
    inner=rect(0,0,600,280,'#f5f1fb','none',0)+rect(30,34,540,70)+text(52,63,'Refunds within 30 days,',21)+text(52,88,'only for unopened items.',21);
    for(const [x,y,w] of [[164,47,82],[52,72,227]])inner+=`<rect x="${x}" y="${y}" width="${w}" height="22" rx="3" fill="#a386c2" opacity=".14"/>`;
    inner+=line(300,111,300,147,'#aa91c7')+rect(73,151,454,61,'#ede2f7','#bca5d1')+text(99,188,'Refund: ≤30 days; unopened only.',22,'#61417e')+label(118,249,'Keep the relation. Keep the condition.');
  } else if(slug==='skillfed'){
    description='Illustration of a capability request connecting to skills, packages, and research sources.';
    inner=rect(0,0,600,280,'#edf5fb','none',0)+rect(31,97,180,80,'#fff','#9ebbd5')+text(49,130,'“Help my agent',18)+text(49,155,'find a capability.”',18);
    for(const [i,name] of ['Skills','Packages','Research'].entries()){const y=27+i*85;inner+=`<path d="M211 137h54V${y+25}h77" fill="none" stroke="#a1bad1" stroke-width="2"/>`+rect(342,y,213,51,['#dbe9fa','#dceee8','#e9e2f3'][i],'#adbed0')+text(366,y+32,name,20);}
  } else return '';
  return `<svg class="project-art" viewBox="0 0 600 280" ${decorative?'aria-hidden="true"':`role="img" aria-label="${esc(description)}"`} xmlns="http://www.w3.org/2000/svg"><g font-family="Segoe UI, Arial, sans-serif">${inner}</g></svg>`;
}
