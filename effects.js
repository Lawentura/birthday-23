/* Vortex and pink fireworks share the story clock. No external libraries. */
window.BirthdayEffects = (() => {
  const canvas = document.getElementById('effects'), ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let width=innerWidth,height=innerHeight,seeds=[],current=[],bursts=[],celebration=0;
  let cursor={x:0,y:0,active:false},drift={x:0,y:0};
  const sparkColors=['255,168,202','255,110,167','255,203,220','255,238,200','255,177,78','189,145,255','135,202,255'];
  function resize(){width=innerWidth;height=innerHeight;const d=Math.min(devicePixelRatio||1,2);canvas.width=width*d;canvas.height=height*d;ctx.setTransform(d,0,0,d,0,0);}
  function center(){return {x:width/2,y:height*(width<=600?.43:.44)};}
  // Inclined spiral with orbital depth, diffuse blue stardust and nearer pinpoints.
  const start=document.getElementById('start');
  const light=['190,215,255','255,229,184','230,240,255'].map(rgb=>{
    const tile=document.createElement('canvas');tile.width=tile.height=64;
    const c=tile.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
    for(const [r,a] of [[0,1],[.08,.97],[.17,.42],[.36,.12],[.65,.038],[1,0]])
      g.addColorStop(r,'rgba('+rgb+','+a+')');
    c.fillStyle=g;c.fillRect(0,0,64,64);return tile;
  });
  const fog=document.createElement('canvas');fog.width=fog.height=1024;
  function init(points){
    const c=fog.getContext('2d');
    const scatter=()=>Math.random()+Math.random()+Math.random()-1.5;
    seeds=points.map((p,i)=>{
      const r=Math.pow((i+.5)/points.length,.75),a=(i%3)*Math.PI*2/3+6.25*r+(.19+.37*r)*scatter();
      const z=scatter()*(.035+.04*r),m=Math.random();
      return {r,a,z,phase:p.phase,size:.44+m*m*1.22,hue:Math.random()<.09?1:i%2?0:2};
    });
    c.globalCompositeOperation='lighter';
    for(let i=0;i<15500;i++){
      const r=Math.pow(Math.random(),.85)*.96,angle=i%3*Math.PI*2/3+6.25*r+(.31+.36*r)*scatter();
      const x=512+Math.cos(angle)*r*485+scatter()*20,y=512+Math.sin(angle)*r*485+scatter()*20;
      const size=i%7===0?65+Math.random()*95:3+Math.random()*10;
      c.globalAlpha=(size>15?.013:.12+Math.random()*.42)*Math.min(1,r*7,5-r*5);
      c.drawImage(light[i%16===0?1:0],x-size/2,y-size/2,size,size);
    }
    resize();
  }
  function pointer(e){
    if(document.body.dataset.stage!=='intro'||reduce.matches)return;
    cursor={x:e.clientX,y:e.clientY,active:true};
  }
  document.addEventListener('pointermove',pointer,{passive:true});
  document.addEventListener('pointerdown',pointer,{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>cursor.active=false);
  document.addEventListener('pointerup',e=>{if(e.pointerType==='touch')cursor.active=false;});
  document.addEventListener('pointercancel',()=>cursor.active=false);
  function vortex(time){
    const c=center(),radius=Math.min(width*.52,height*.41,465),t=reduce.matches?0:time*.000047;
    const dx=cursor.active?Math.max(-78,Math.min(78,(cursor.x-c.x)*.24)):0;
    const dy=cursor.active?Math.max(-55,Math.min(55,(cursor.y-c.y)*.24)):0;
    drift.x+=(dx-drift.x)*.085;drift.y+=(dy-drift.y)*.085;
    const tilt=.645+drift.y*.00085,rot=-.37+drift.x*.00055,co=Math.cos(rot),si=Math.sin(rot);
    ctx.save();ctx.translate(c.x+drift.x*.56,c.y+drift.y*.56);ctx.rotate(rot);ctx.scale(1,tilt);ctx.rotate(t);
    const span=radius*1.055;ctx.globalAlpha=.82;ctx.drawImage(fog,-span,-span,span*2,span*2);
    ctx.restore();
    ctx.save();ctx.globalCompositeOperation='lighter';
    seeds.forEach((s,i)=>{
      const a=s.a+t+.028*Math.sin(t*3+s.r*5),z=Math.sin(a)*s.r;
      const depth=1+z*.14,px=Math.cos(a)*radius*s.r*depth,py=(z*tilt+s.z)*radius*depth;
      let x=c.x+px*co-py*si+drift.x*(.3+.6*s.r+.25*z);
      let y=c.y+px*si+py*co+drift.y*(.3+.6*s.r+.25*z);
      if(cursor.active&&!reduce.matches){
        const advect=Math.max(0,1-Math.hypot(cursor.x-x,cursor.y-y)/170)*.29;
        x+=(cursor.x-x)*advect;y+=(cursor.y-y)*advect;
      }
      current[i]={x,y};
      const size=s.size*depth*(i%31===0?15:7.6);
      ctx.globalAlpha=Math.min(1,(.64+.3*Math.sin(t*22+s.phase))*(.95+.28*z)*Math.min(1,.26+s.r*6));
      ctx.drawImage(light[s.hue],x-size/2,y-size/2,size,size);
    });
    ctx.restore();start.style.marginLeft=drift.x*.16+'px';start.style.marginTop=drift.y*.16+'px';
  }
  function capture(points){if(!current.length)vortex(performance.now());points.forEach((p,i)=>{p.originX=current[i%current.length].x/width;p.originY=current[i%current.length].y/height;});}
  const FIREWORK_DURATION=24000;
  const glowSprites=sparkColors.map(color=>{
    const sprite=document.createElement('canvas');sprite.width=sprite.height=64;
    const c=sprite.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#fffff4');
    for(const [at,a] of [[.09,1],[.21,.44],[.46,.13],[1,0]])g.addColorStop(at,'rgba('+color+','+a+')');
    c.fillStyle=g;c.fillRect(0,0,64,64);return sprite;
  });
  const tau=Math.PI*2;
  function celebrate(){
    celebration=performance.now();
    // Time, centre, scale, silhouette and palette. Leave a quiet beat before the final heart.
    const show=[
      [.75,.31,.34,1.08,'rose'],[1.18,.71,.3,.99,'gold'],[2.18,.5,.34,1.24,'ring'],
      [3.35,.17,.43,.52,'lilac'],[3.55,.83,.43,.52,'lilac'],
      [4.42,.36,.28,.94,'willow'],[4.75,.66,.32,1.05,'rose'],
      [6.2,.5,.33,1.17,'heart'],[6.98,.2,.48,.54,'gold'],[7.06,.8,.48,.54,'gold'],
      [8.68,.2,.3,.76,'ring'],[9.04,.78,.28,.9,'lilac'],[9.85,.48,.37,1.25,'willow'],
      [11.3,.27,.4,.78,'gold'],[11.58,.7,.42,.83,'rose'],[12.46,.47,.27,.93,'ring'],
      [13.9,.14,.35,.54,'rose'],[14.1,.86,.35,.54,'rose'],
      [14.62,.35,.31,.88,'lilac'],[14.85,.65,.32,.86,'gold'],
      [15.68,.5,.31,1.18,'willow'],
      [17.85,.13,.45,.49,'gold'],[17.95,.87,.45,.49,'gold'],
      [18.25,.25,.32,.82,'rose'],[18.35,.75,.32,.82,'rose'],
      [18.88,.19,.24,.74,'willow'],[18.93,.81,.24,.74,'willow'],
      [20.15,.5,.36,1.28,'heart']
    ];
    bursts=show.map(([delay,x,y,scale,type])=>{
      const heart=type==='heart',willow=type==='willow',ring=type==='ring';
      const palette={rose:[1,0,2,3],gold:[4,3,4,2],lilac:[5,2,6,3],ring:[0,5,2,4],willow:[4,3,4,0],heart:[1,0,2,0]}[type];
      const count=Math.round((width<620?96:144)*scale);
      const rays=[];
      for(let layer=0;layer<3;layer++){
        const n=Math.round(count*[1,.65,.36][layer]);
        for(let i=0;i<n;i++){
          const a=tau*(i+Math.random()*.42)/n;
          const speed=[1,.73,.38][layer]*(1-Math.random()*(ring||heart?.035:.23));
          let dx=Math.cos(a)*speed,dy=Math.sin(a)*speed;
          if(heart){
            dx=Math.sin(a)**3*speed;
            dy=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2)*speed/16;
          }else if(ring&&layer===1){
            dy*=.34;
            [dx,dy]=[dx*.92+dy*.39,dy*.92-dx*.39];
          }
          const color=layer===2?3:palette[(layer+Number(i%5===0))%4];
          rays.push({dx,dy,color,phase:Math.random()*tau,delay:layer*.105+Math.random()*.045,
            life:(willow?3.95:heart?3.6:2.9)*(.72+Math.random()*.28),bright:i%6===0});
        }
      }
      return {x,y,scale,delay,heart,willow,rays,hue:palette[0]};
    });
    canvas.dataset.fireworks='active';canvas.dataset.duration=String(FIREWORK_DURATION);
    if(reduce.matches){
      draw(celebration,'explore');
      setTimeout(()=>{celebration=0;canvas.dataset.fireworks='done';draw(performance.now(),'explore');},3200);
    }
  }
  function glow(x,y,color,size,alpha){
    ctx.globalAlpha=Math.min(1,alpha);
    ctx.drawImage(glowSprites[color],x-size/2,y-size/2,size,size);
  }
  function fireworks(time){
    if(!celebration)return;
    const elapsed=time-celebration;
    if(elapsed>FIREWORK_DURATION){celebration=0;canvas.dataset.fireworks='done';bursts=[];return;}
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(const b of bursts){
      const age=(reduce.matches?21.52:elapsed/1000)-b.delay;
      if(age<-.74||age>4.25)continue;
      const cx=b.x*width,cy=b.y*height,R=Math.min(width*.32,height*.266,340)*b.scale;
      if(age<0){
        const t=1+age/.74;
        for(let k=0;k<30;k++){
          const q=1-t+k*.009;
          if(q>1)break;
          const x=cx+(.5-b.x)*width*.44*q+Math.sin(q*14)*1.2,y=cy+(height*.88-cy)*q*(.56+.44*q);
          glow(x,y,4,k?6:22,(1-k/30)*.84);
          if(k%3===0)glow(x+Math.sin(k*32)*k*.22,y+k,3,5,.68-k/48);
        }
        continue;
      }
      const spread=1-Math.exp(-age*1.85);
      glow(cx,cy,b.hue,Math.max(2,R*2.6*spread),.25*Math.exp(-age*1.15));
      if(age<.34)glow(cx,cy,3,R*.7,(1-age/.34)*.95);
      const gravity=R*(b.willow?.132:b.heart?.018:.065);
      const drag=b.willow?1.18:1.85;
      for(const r of b.rays){
        const t=age-r.delay;
        if(t<=0||t>=r.life)continue;
        const u=t/r.life,fade=Math.min(1,(1-u)*2.1),flicker=.72+.28*Math.sin(t*13+r.phase);
        const length=Math.min(t*.75,b.willow?.82:b.heart?.14:.49);
        const speed=R*(1-Math.exp(-t*drag));
        const wind=(b.heart?.003:.023)*R*Math.sin(r.phase+t*2);
        const x=cx+r.dx*speed+wind*t,y=cy+r.dy*speed+gravity*t*t;
        ctx.strokeStyle='rgb('+sparkColors[r.color]+')';
        let px=x,py=y;
        for(let k=1;k<=4;k++){
          const a=t-length*k*.25,d=R*(1-Math.exp(-a*drag));
          const tx=cx+r.dx*d+wind*a,ty=cy+r.dy*d+gravity*a*a;
          ctx.globalAlpha=fade*(1-k*.21)*Math.min(1,t*3.5)*(b.heart?.48:.78);
          ctx.lineWidth=(r.bright?1.5:1.05)*(1-k*.14);
          ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(tx,ty);ctx.stroke();
          if(r.bright||b.willow){
            glow(tx+Math.cos(r.phase+k)*k,ty+k*k*u,4,4+3*flicker,fade*flicker*(1-k*.15));
          }
          px=tx;py=ty;
        }
        glow(x,y,r.color,(r.bright?16:10)*(1-.33*u),fade*flicker);
        if(b.heart)glow(x,y,1,14,fade*.42);
        if(r.bright&&t>1&&t<1.85&&!b.heart&&!b.willow){
          const v=(t-1)/.85;
          for(let j=0;j<6;j++){
            const a=r.phase+tau*j/6,d=R*.09*Math.sqrt(v);
            glow(x+Math.cos(a)*d,y+Math.sin(a)*d+v*v*9,3,7,(1-v)*.92);
          }
        }
      }
    }
    ctx.restore();
  }
  function draw(time,stage){ctx.clearRect(0,0,width,height);if(stage==='intro')vortex(time);fireworks(time);}
  return {init,draw,capture,celebrate,resize};
})();
