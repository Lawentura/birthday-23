(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const config = window.BIRTHDAY_CONTENT;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = ms => new Promise(resolve => setTimeout(resolve, motion.matches ? 20 : ms));
  let stage = 'intro', busy = false, firstLetter = true, lastStar = null, frame, previous = 0;
  let width = innerWidth, height = innerHeight, stars = [];
  const read = new Set();
  const sky = $('sky'), ctx = sky.getContext('2d');
  const cakeCanvas = $('cake-particles'), cakeCtx = cakeCanvas.getContext('2d');
  const gather = $('gather'), gatherCtx = gather.getContext('2d');
  let particles = [], formation = 0;
  document.title = config.title;
  let currentSky;
  // Mirror the photo's bottom-centred cover crop so glints stay on their stars.
  function layoutSky(){
    const view=width/height<.85?config.background.tall:config.background.wide;
    if(view!==currentSky){
      $('sky-photo').src=view.photoUrl;
      currentSky=view;
    }
    const scale=Math.max(width/view.w,height/view.h);
    const left=(width-view.w*scale)/2,top=height-view.h*scale;
    const light=$('aurora').style;
    light.width=view.w*scale+'px';light.height=view.h*scale+'px';
    light.left=left+'px';light.top=top+'px';
    stars=view.points.map(([x,y,tone],i)=>({
      x:left+x*scale,y:top+y*scale,phase:i*2.39996,speed:.00085+i%7*.00022,
      radius:Math.min(1.55,Math.max(.74,scale*2.1)),
      color:tone<13?'#ffdfac':tone>61?'#b2dcff':'#f3f6ff'
    })).filter(s=>s.x>=0&&s.x<=width&&s.y>=0&&s.y<=height);
  }
  // Normalize the visible numeral bounds, not only the font or SVG box.
  function normalizeCandles(){document.querySelectorAll('.number-shape').forEach(path=>{
    const b=path.getBBox();path.setAttribute('transform',`translate(8 3) scale(${40/b.width} ${62/b.height}) translate(${-b.x} ${-b.y})`);
  });}
  function state(value) { stage = value; document.body.dataset.stage = value; }
  function announce(text) { $('status').textContent = text; }
  // Render the near hillside only on resize or when the cats have loaded.
  const hill=$('hillside'),cats=$('cats');
  function paintHill(){
    const size=Math.min(width<=600?Math.min(215,width*.49):Math.max(215,Math.min(320,width*.23)),height*.36);
    const d=Math.min(3,devicePixelRatio||1),w=Math.min(width,size*2.7),h=size*.82;
    hill.width=Math.round(w*d);hill.height=Math.round(h*d);
    hill.style.width=w+'px';hill.style.height=h+'px';
    const c=hill.getContext('2d');
    // Coordinates in the cats' original 600-unit frame.
    const unit=size/600;
    const edge=width<=600?575:630+Math.min(105,width*.033/unit);
    const first=edge-w/unit,bottom=534,level=bottom-h/unit;
    c.setTransform(d*unit,0,0,d*unit,-first*d*unit,-level*d*unit);
    let seed=518;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const slope=x=>459-.055*(x-300)+.000064*(x-300)**2+2.4*Math.sin(x*.033)+1.5*Math.cos(x*.082);
    const shade=c.createLinearGradient(0,423,0,bottom);
    shade.addColorStop(0,'#0b1a2c');shade.addColorStop(.63,'#060f1d');shade.addColorStop(1,'#030914');
    c.fillStyle=shade;c.beginPath();c.moveTo(first,bottom);
    for(let x=first;x<edge+3;x+=2)c.lineTo(x,slope(x)-rand()*3);
    c.lineTo(edge+3,bottom);c.closePath();c.fill();
    function grass(front){
      for(let i=0;i<3800;i++){
        const x=first+(edge-first)*rand(),y=slope(x)+rand()*(front?100:38);
        const under=x>155&&x<445;
        const len=(3+rand()**3*39)*(under?(x>380||x<195?.76:.40):1),bend=(rand()-.31)*len*.62;
        if(front&&under&&y<478&&x>195&&x<380)continue;
        const lit=rand()<.12;
        c.fillStyle=lit?'#50728b':rand()<.63?'#020916':'#183048';
        c.globalAlpha=lit?.14+rand()*.26:.24+rand()*.6;
        c.beginPath();c.moveTo(x-1.3,y);c.quadraticCurveTo(x+bend*.22,y-len*.7,x+bend,y-len);
        c.quadraticCurveTo(x+bend*.4+1,y-len*.58,x+1.1,y);c.fill();
      }
      c.globalAlpha=1;
    }
    grass(false);
    if(cats.complete&&cats.naturalWidth){
      c.save();c.translate(300,469);c.rotate(-.04);c.scale(1,.18);
      const shadow=c.createRadialGradient(0,0,25,0,0,230);
      shadow.addColorStop(0,'#00030acf');shadow.addColorStop(1,'#00030a00');
      c.fillStyle=shadow;c.fillRect(-235,-235,470,470);c.restore();
      c.save();
      // The crest occludes the base of the illustration, following the curled tail.
      c.beginPath();c.moveTo(0,0);c.lineTo(600,0);c.lineTo(600,401);
      c.lineTo(454,409);c.quadraticCurveTo(455,444,432,455);
      c.quadraticCurveTo(419,464,392,464);c.quadraticCurveTo(361,501,295,480);
      c.bezierCurveTo(246,465,244,489,213,490);
      c.quadraticCurveTo(198,488,194,470);
      c.quadraticCurveTo(158,457,148,410);c.lineTo(0,399);c.closePath();c.clip();
      c.globalAlpha=.89;c.drawImage(cats,0,0,600,548);c.restore();
    }
    grass(true);
  }
  cats.addEventListener('load',paintHill);
  function resize() {
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const starRatio = Math.min(devicePixelRatio||1, width<800 ? 3 : 2);
    sky.width = Math.round(width*starRatio); sky.height = Math.round(height*starRatio);
    gather.width = width * ratio; gather.height = height * ratio; gatherCtx.setTransform(ratio,0,0,ratio,0,0);
    sky.style.width = width + 'px'; sky.style.height = height + 'px'; ctx.setTransform(starRatio, 0, 0, starRatio, 0, 0);
    layoutSky();paintHill();
    cakeCanvas.width = 800; cakeCanvas.height = 800; cakeCtx.setTransform(2, 0, 0, 2, 0, 0);
    window.BirthdayEffects.resize();
    if (motion.matches) draw(performance.now());
  }
  function point(x, y, radius = .65 + Math.random() * .65) {
    const a = Math.random() * Math.PI * 2, distance = 350 + Math.random() * 650;
    particles.push({x,y,r:radius,sx:200+Math.cos(a)*distance,sy:200+Math.sin(a)*distance,delay:Math.random()*.18,phase:Math.random()*6});
  }
  document.querySelectorAll('#cake-paths path').forEach(path => {
    const length = path.getTotalLength();
    for(let i=0; i<length; i+=3.2){const p=path.getPointAtLength(i);point(p.x,p.y);}
  });
  [[127,216],[167,229],[218,229],[267,215],[77,315],[120,326],[278,324],[325,308],[200,155]].forEach(([x,y]) => {
    point(x,y,1.7); for(let d=-5;d<=5;d+=2.5){point(x+d,y,.6);point(x,y+d,.6);}
  });
  for(let i=0;i<170;i++) { const a=Math.random()*Math.PI*2, r=Math.random(); point(200+Math.cos(a)*r*100,164+Math.sin(a)*r*21,.45); }
  window.BirthdayEffects.init(particles);
  // Subtle translucent layers reflect candlelight under the star outlines.
  const icing=document.createElement('canvas');
  icing.width=icing.height=800;
  {
    const c=icing.getContext('2d');
    c.scale(2,2);
    function tier(x,y,r,top,base){
      const g=c.createLinearGradient(x-r,0,x+r,0);
      for(const [at,color] of [[0,'#91c6f24d'],[.12,'#2239587f'],[.42,'#6d97c544'],[.68,'#30568155'],[.92,'#142e5388'],[1,'#89c0ff4d']])g.addColorStop(at,color);
      c.fillStyle=g;c.fill(new Path2D(base));
      const cap=c.createRadialGradient(x,y-8,6,x,y-8,r);
      cap.addColorStop(0,'#fddeab54');cap.addColorStop(.48,'#a4c7f84d');cap.addColorStop(1,'#679bd244');
      c.fillStyle=cap;c.fill(new Path2D(top));
    }
    tier(200,250,151,'M103 219 C40 225 38 252 53 263 C92 295 308 295 347 263 C362 252 360 225 297 219 L297 224 C285 257 115 257 103 224Z',
      'M53 263 C92 295 308 295 347 263 L347 323 C338 363 62 363 53 323Z');
    tier(200,165,97,'M103 165 C103 130 297 130 297 165 C297 200 103 200 103 165Z',
      'M103 165 C103 200 297 200 297 165 L297 224 C285 257 115 257 103 224Z');
  }
  function drawCake(time) {
    cakeCtx.clearRect(0,0,400,400); gatherCtx.clearRect(0,0,width,height);
    if ($('cake').hidden) return;
    const box = stage==='forming' ? $('cake').getBoundingClientRect() : null;
    const elapsed = formation ? (time - formation) / 3400 : 1;
    cakeCtx.globalAlpha=motion.matches||!box?1:Math.max(0,Math.min(1,(elapsed-.71)*3.5));
    cakeCtx.drawImage(icing,0,0,400,400);
    cakeCtx.globalAlpha=1;
    for (const p of particles) {
      const progress = motion.matches || stage !== 'forming' ? 1 : Math.max(0,Math.min(1,(elapsed-p.delay)/.82));
      const ease = 1-Math.pow(1-progress,3);
      const x=p.sx+(p.x-p.sx)*ease, y=p.sy+(p.y-p.sy)*ease;
      if(stage === 'forming' && !motion.matches){
        const finalX=box.left+p.x*box.width/400, finalY=box.top+p.y*box.height/400;
        const startX=p.originX*width, startY=p.originY*height;
        gatherCtx.fillStyle='rgba(229,239,255,.75)';gatherCtx.shadowColor='#c8dcff';gatherCtx.shadowBlur=5;gatherCtx.beginPath();gatherCtx.arc(startX+(finalX-startX)*ease,startY+(finalY-startY)*ease,p.r,0,Math.PI*2);gatherCtx.fill();continue;
      }
      const alpha=.72+.23*Math.sin(time*.0007+p.phase);
      cakeCtx.fillStyle=`rgba(229,239,255,${alpha})`;
      cakeCtx.shadowColor='#c8dcff';cakeCtx.shadowBlur=p.r>1?7:3;
      cakeCtx.beginPath();cakeCtx.arc(x,y,p.r,0,Math.PI*2);cakeCtx.fill();
    }
    cakeCtx.shadowBlur=0;
  }
  // Each depth has its own brightness, flight time and trail length.
  const tracks=[
    [4250,.74,.43,.22,.36, .19],
    [5300,.61,.55,.30,.52, .69],
    [6800,.57,.78,.42,.76, .42],
    [9100,.39,1,.54,.96, .81]
  ];
  function meteor(time,track){
    const [period,span,depth,reach,brightness,shift]=tracks[track];
    const clock=time/period+shift,cycle=Math.floor(clock),t=(clock-cycle)/span;
    if(t>=1)return;
    const random=i=>{const v=Math.sin(137*cycle+track*47+i*21)*45123;return v-Math.floor(v);};
    const angle=.36+random(1)*.39,ux=Math.cos(angle),uy=Math.sin(angle);
    const path=Math.min(width*.94,height*.8)*(.52+depth*.66);
    const midX=width*(.23+.49*random(4)),midY=height*(.12+.37*random(5));
    const x=midX-(t-.5)*path*ux,y=midY+(t-.5)*path*uy;
    const tail=Math.min(375,path*reach)*(.68+random(7)*.4)*Math.min(1,t*5);
    if(tail<1||y>height*.82)return;
    const intensity=Math.sin(Math.PI*t)**1.45*brightness*(document.body.classList.contains('reading')?.42:1);
    const tint=track===2?'255,203,151':track===1?'182,167,255':'119,204,255';
    ctx.save();ctx.translate(x,y);ctx.rotate(-angle);ctx.globalCompositeOperation='lighter';
    const trail=(thickness,length,opacity,soft)=>{
      const grad=ctx.createLinearGradient(0,0,length,0);
      grad.addColorStop(0,soft?'rgb('+tint+')':'#fffefa');
      grad.addColorStop(.13,'rgba('+tint+',.77)');
      grad.addColorStop(.5,'rgba('+tint+',.28)');
      grad.addColorStop(1,'rgba('+tint+',0)');
      ctx.fillStyle=grad;ctx.globalAlpha=intensity*opacity;
      ctx.beginPath();ctx.moveTo(0,-thickness);ctx.lineTo(length,0);ctx.lineTo(0,thickness);ctx.fill();
    };
    for(let k=5;k>0;k--)trail(depth*(1+k*1.35),tail,.026*(6-k),true);
    trail(.94*depth,tail,.9,false);trail(.46*depth,tail*.64,.96,false);
    // Fragments drift away from the path and burn out independently.
    for(let k=0;k<depth*28;k++){
      const f=(random(k+12)+t*1.22)%1;
      const u=f*tail*.93,v=(random(k+51)-.5)*depth*(1+f*17);
      ctx.globalAlpha=intensity*(1-f)*(.52+.42*Math.sin(f*10+k));
      ctx.fillStyle=k%3?'rgb('+tint+')':'#fffae8';
      ctx.beginPath();ctx.arc(u,v,(.35+random(k+98)*.8)*depth,0,Math.PI*2);ctx.fill();
    }
    const radius=depth*16;
    const glow=ctx.createRadialGradient(0,0,0,0,0,radius);
    glow.addColorStop(0,'#fff');glow.addColorStop(.09,'#fffce6');
    glow.addColorStop(.2,'rgba('+tint+',.6)');glow.addColorStop(.55,'rgba('+tint+',.16)');glow.addColorStop(1,'rgba('+tint+',0)');
    ctx.scale(1,.76);ctx.fillStyle=glow;ctx.globalAlpha=intensity;
    ctx.fillRect(-radius,-radius,radius*2,radius*2);ctx.restore();
  }
  function draw(time) {
    ctx.clearRect(0,0,width,height);
    if(!motion.matches)for(const s of stars){
      const pulse=(.5+.5*Math.sin(time*s.speed+s.phase))**3;
      ctx.fillStyle=s.color;
      ctx.globalAlpha=.12+.76*pulse;
      ctx.beginPath();ctx.arc(s.x,s.y,s.radius,0,Math.PI*2);ctx.fill();
      if(pulse>.46){
        const extent=s.radius*5*pulse;
        ctx.globalAlpha=.42*(pulse-.46);
        ctx.fillRect(s.x-extent,s.y-.35,extent*2,.7);
        ctx.fillRect(s.x-.35,s.y-extent,.7,extent*2);
      }
    }
    ctx.globalAlpha=1;
    if(!motion.matches)for(let i=0;i<tracks.length;i++)meteor(time,i);
    drawCake(time);
    window.BirthdayEffects.draw(time,stage);
  }
  function loop(time) {if(time-previous>30){draw(time);previous=time;}frame=requestAnimationFrame(loop);}
  function syncMotion(){cancelAnimationFrame(frame);if(motion.matches)draw(performance.now());else frame=requestAnimationFrame(loop);}
  motion.addEventListener('change',syncMotion);
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);if(!document.hidden)syncMotion();});
  window.addEventListener('resize',resize);
  $('start').addEventListener('click',async()=>{
    if(busy||stage!=='intro')return;busy=true;window.BirthdayEffects.capture(particles);state('forming');$('start').disabled=true;$('start').classList.add('depart');
    announce('漩涡里的星光正在聚成你的生日蛋糕。');$('start').hidden=true;$('cake').hidden=false;normalizeCandles();formation=performance.now();
    // Keep this canvas larger while particles arrive from every edge of the sky.
    await pause(3550);state('wish');$('cake').classList.add('formed');document.querySelectorAll('.flame').forEach(b=>b.disabled=false);$('wish').hidden=false;draw(performance.now());
    $('blow').focus({preventScroll:true});announce('2003，蛋糕点亮了。许个愿吧，准备好时轻触火苗或吹灭蜡烛。');busy=false;
  });
  async function blow(){
    if(busy||stage!=='wish')return;
    busy=true;state('blowing');
    $('wish').hidden=true;$('blow').disabled=true;
    const flames=document.querySelectorAll('.flame');
    flames.forEach(button=>button.disabled=true);
    for(const button of flames){button.classList.add('out');await pause(115);}
    await pause(620);
    state('year-changing');
    announce('2003 的烛火熄灭了。两个零慢慢消失，2 和 3 正在靠近。');
    const candles=document.querySelector('.candles');
    candles.classList.add('zeros-fading');await pause(1150);
    document.querySelectorAll('.candle-zero').forEach(candle=>{candle.hidden=true;});
    candles.classList.add('age-23');await pause(1350);
    const cake=$('cake');
    cake.dataset.candles='23';
    cake.setAttribute('aria-label','星光蛋糕，数字 23');
    announce('23 岁生日快乐。');
    // The reading pause is independent of the animation speed.
    await new Promise(resolve=>setTimeout(resolve,3000));
    cake.classList.add('vanishing');
    setTimeout(()=>{cake.hidden=true;},motion.matches?0:700);
    announce('愿望留在星空里。有一封信，想给你。');openLetter();busy=false;
  }
  $('blow').addEventListener('click',blow);document.querySelectorAll('.flame').forEach(b=>b.addEventListener('click',blow));
  function fillParagraphs(container, paragraphs){
    const list=Array.isArray(paragraphs)?paragraphs:String(paragraphs||'').split(/\n\s*\n/);
    list.forEach(text=>{const p=document.createElement('p');p.textContent=text;container.append(p);});
  }
  const paper = $('letter-body'), book = $('letter'), card = $('greeting');
  const sheets = document.querySelector('.letter-shell');
  const message = config.letter;
  fillParagraphs(paper,message.paragraphs);
  if(message.signature) {
    const sign=document.createElement('p');
    sign.className='signature';sign.textContent=message.signature;paper.append(sign);
  }
  card.src=message.card.photo;card.alt=message.card.alt;
  const keepsake = document.querySelector('.keepsake');
  const openSeal = $('unseal'), flip = $('next-page'), close = $('close-letter');
  let side = 'sealed';
  function displaySide(value){
    side=value;
    const sealed=value==='sealed', back=value==='back';
    sheets.dataset.side=value;
    openSeal.hidden=!sealed;
    keepsake.inert=sealed;
    $('card-page').inert=back;
    $('letter-page').inert=!back;
    close.hidden=!back;
    flip.textContent=sealed?'轻触封蜡，拆开信':back?'看正面':'翻到背面读信';
    book.setAttribute('aria-label',sealed?'给你的生日信':back?'贺卡背面，生日信':'贺卡正面');
    (sealed?openSeal:back?paper:$('card-page')).focus({preventScroll:true});
  }
  function turn(){
    if(!busy) displaySide(side==='sealed'?'front':side==='front'?'back':'front');
  }
  function openLetter(){
    state('letter');document.body.classList.add('reading');
    displaySide('sealed');book.showModal();paper.scrollTop=0;openSeal.focus({preventScroll:true});
  }
  openSeal.onclick=flip.onclick=$('card-page').onclick=turn;
  paper.onclick=()=>{if(!window.getSelection()?.toString())turn()};
  book.addEventListener('keydown',event=>{
    if(busy||event.repeat)return;
    if((event.key==='ArrowRight'&&side!=='back')||(event.key==='ArrowLeft'&&side==='back')){
      event.preventDefault();turn();
    }
  });
  async function closeLetter(){
    if(busy||!book.open)return;
    busy=true;$('close-letter').disabled=flip.disabled=true;
    sheets.classList.add('closing');await pause(900);book.close();document.body.classList.remove('reading');
    const premiere=firstLetter;
    if(firstLetter){window.BirthdayEffects.celebrate();firstLetter=false;$('memories').hidden=false;}
    state('explore');sheets.classList.remove('closing');$('close-letter').disabled=flip.disabled=false;
    busy=false;draw(performance.now());
    (lastStar||document.querySelector('.memory-star')||$('reread')).focus({preventScroll:true});
    announce(premiere?'玫瑰色和金色的烟花在星空里绽放。再随便点一颗星吧。':'信收好了。');
  }
  $('close-letter').onclick=closeLetter;
  book.addEventListener('cancel',e=>{e.preventDefault();closeLetter();});
  $('reread').onclick=()=>{lastStar=$('reread');openLetter();};
  // Shuffle once. Each button keeps its original memory even after rotation and rereading.
  const entries=config.memories.slice();
  for(let i=entries.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[entries[i],entries[j]]=[entries[j],entries[i]];
  }
  // Sagittarius: the eight largest stars in the reference. Smaller junctions are dashed bends.
  const slots=[[181,49],[197,71],[104,152],[186,136],[122,245],[245,147],[269,159],[281,107]];
  if(entries.length===8){
    const sky=$('memory-stars');
    sky.style.cssText='position:absolute;left:50%;top:51%;transform:translate(-50%,-50%);width:min(80%,52vh,560px);aspect-ratio:185/196';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','96 49 185 196');
    svg.setAttribute('aria-hidden','true');
    svg.style.cssText='width:100%;height:100%;overflow:visible;pointer-events:none';
    function line(d,dashed){
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',d);
      path.setAttribute('vector-effect','non-scaling-stroke');
      path.style.cssText='fill:none;stroke:rgba(203,227,255,.62);stroke-width:1.3px;stroke-linecap:round;stroke-linejoin:round';
      if(dashed)path.setAttribute('stroke-dasharray','4 5');
      svg.append(path);
    }
    line('M181 49L197 71 M269 159L281 107',false);
    line('M197 71L220 77L203 102Z M203 102L173 112L104 152L96 201 M173 112L186 136L118 208L122 245 M186 136L219 122L203 102 M219 122L245 147L234 179L241 204L269 159',true);
    sky.append(svg);
  }
  function position(i){
    if(entries.length===8)return [(slots[i][0]-96)*100/185,(slots[i][1]-49)*100/196];
    if(entries.length===1)return [50,50];
    const cols=Math.ceil(Math.sqrt(entries.length)),rows=Math.ceil(entries.length/cols);
    return [12+(i%cols)*76/(cols-1),27+Math.floor(i/cols)*45/(rows-1)];
  }
  entries.forEach((item,i)=>{
    const button=document.createElement('button'),[x,y]=position(i);
    button.className='memory-star';button.dataset.memoryId=item.id;
    if(entries.length===8)button.style.width=button.style.height='clamp(30px,min(11vw,7vh),56px)';
    button.style.cssText+=';left:'+x+'%;top:'+y+'%;--delay:'+(-i*.9)+'s';
    const label=item.title||'回忆星 '+(i+1)+(item.photo?'，图片':'，留言');
    button.setAttribute('aria-label',label);
    const shape=document.createElement('span');shape.className='star-shape';shape.setAttribute('aria-hidden','true');button.append(shape);
    button.addEventListener('click',()=>openMemory(item,button,label));$('memory-stars').append(button);
  });
  function count(){$('read-count').textContent='已收藏 '+read.size+' / '+entries.length+' 颗星';}
  count();
  if(!entries.length)$('explore-hint').textContent='今晚，就这样一起看星星吧';
  function openMemory(item,button,label){
    if(stage!=='explore'||busy)return;
    lastStar=button;$('explore-hint').hidden=true;
    $('memory-title').textContent=item.title||label;
    const content=$('memory-content');content.replaceChildren();
    $('memory').classList.toggle('picture',!!item.photo);
    if(item.photo){
      const fig=document.createElement('figure'),img=document.createElement('img');
      img.alt=item.alt||item.caption||'我们的照片';img.src=item.photo;fig.append(img);
      if(item.caption){const caption=document.createElement('figcaption');caption.textContent=item.caption;fig.append(caption);}
      content.append(fig);
    }
    if(item.text)fillParagraphs(content,item.text);
    read.add(item.id);button.classList.add('read');button.setAttribute('aria-label',label+'，已读');count();
    document.body.classList.add('reading');$('memory').showModal();
    document.querySelector('.memory-card').scrollTop=0;$('close-memory').focus({preventScroll:true});
  }
  function closeMemory(){
    if(!$('memory').open)return;
    $('memory').close();document.body.classList.remove('reading');lastStar?.focus({preventScroll:true});
  }
  $('close-memory').onclick=closeMemory;
  $('memory').addEventListener('cancel',e=>{e.preventDefault();closeMemory();});
  $('memory').addEventListener('click',e=>{if(e.target===$('memory'))closeMemory();});
  resize();syncMotion();
})();
