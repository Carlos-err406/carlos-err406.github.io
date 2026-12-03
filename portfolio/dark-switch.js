(() => {
  const scene = document.querySelector(".bedside");
  const canvas = scene.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const button = scene.querySelector("button");
  const meta = document.querySelector('meta[name="theme-color"]');
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const W = 440, H = 290;
  const mix = (a, b, t) => a + (b - a) * t;
  const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));
  const phase = (t, start, end) => smooth((t - start) / (end - start));
  let attempt = 0, started = null, lit = false, tableShift = 0;
  let frame = 0;
  const arrival = performance.now();

  // Orthographic view from the foot and the lamp side of the bed.
  function project([x, y, z]) {
    return [172 + 1.24 * (.866 * x - .5 * z), 177 + 1.24 * (.25 * x - .866 * y + .433 * z)];
  }
  function path(points) {
    ctx.beginPath();
    points.map(project).forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  }
  function face(points, color) {
    path(points); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  function line(points, color, width) {
    path(points); ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
  }
  function box(x,y,z,w,h,d,colors) {
    const X=x+w, Y=y+h, Z=z+d;
    face([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],colors[0]);
    face([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],colors[1]);
    face([[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z]],colors[2]);
  }
  const walnut = ["#b17950","#855135","#623d30"];
  const endGrain = ["#cd9566","#a16845","#764934"];
  function bedFrame() {
    for (const x of [-59,48]) for (const z of [-96,85]) box(x,0,z,10,24,11,walnut);
    box(-62,17,-100,124,11,200,walnut);
    box(-57,28,-95,114,10,188,["#ece2cc","#d9ccb5","#b8ac94"]);
    box(-61,28,-100,122,49,8,walnut);
    for (const x of [-63,53]) box(x,17,-102,11,65,12,endGrain);
    box(-66,78,-104,132,6,16,endGrain);
    box(-51,61,-91,102,2,1,endGrain);
  }
  // The lump, hem and patchwork share a single cloth surface.
  function cloth(x,z,lift) {
    const mound = (cx,cz,wx,wz) => Math.exp(-(((x-cx)/wx)**2 + ((z-cz)/wz)**2));
    const folds = 2.1*Math.sin(x*.19+z*.025) + 1.4*Math.cos(z*.12-x*.06);
    return [x,40 + 34*mound(-3,-66,32,25) + 23*mound(-1,-17,39,48)
      + 12*mound(2,47,28,50) + folds - 20*smooth((Math.abs(x)-48)/16)
      - 13*smooth((z-79)/19) + lift*15*mound(57,-45,19,24),z];
  }
  function quilt(lift,glow) {
    const patches=[[201,38,47],[207,44,56],[211,31,43],[199,39,53],[213,35,51],[204,44,59]];
    for(let j=0;j<32;j++) for(let i=0;i<24;i++){
      const x=-64+i*128/24,z=-92+j*190/32;
      const dx=128/24,dz=190/32;
      const a=cloth(x,z,lift), b=cloth(x+dx,z,lift), c=cloth(x+dx,z+dz,lift), d=cloth(x,z+dz,lift);
      const [h,s,l]=patches[(Math.floor(i/4)*5+Math.floor(j/4)*3+Math.floor(i/4)*Math.floor(j/4))%6];
      const warmth=glow*Math.exp(-(((x-28)/48)**2+((z+43)/48)**2));
      const light=l+(b[1]-a[1])*.95+(d[1]-a[1])*.42;
      const color='hsl('+h+' '+s+'% '+light+'%)';
      // A hairline in the fill color covers antialiasing gaps between facets.
      face([a,b,c,d],color); ctx.strokeStyle=color;ctx.lineWidth=.65;ctx.stroke();
      if(warmth>.01){
        ctx.globalAlpha=warmth;
        ctx.fillStyle="#ffce78";ctx.fill();ctx.strokeStyle="#ffce78";ctx.stroke();
        ctx.globalAlpha=1;
      }
      ctx.setLineDash([1.5,2.5]);
      if(i%4===0)line([a,d],"#e1dfc899",.85);
      if(j%4===0)line([a,b],"#e1dfc899",.85);
      ctx.setLineDash([]);
    }
  }
  function table(x) {
    for(const dx of [-19,14])for(const dz of [-16,11])box(x+dx,0,-65+dz,5,31,5,walnut);
    box(x-21,28,-83,42,15,36,walnut);
    box(x-23,43,-85,46,4,40,endGrain);
    box(x-16,30,-47,32,10,2,endGrain);
    line([[x-3,36,-44],[x+3,36,-44]],"#e4ba74",2.4);
  }
  // Turned brass base and pleated shade, rendered as rings about the lamp stem.
  function lamp(x,y,z,on,pull,swing) {
    const ring=(r,v,i,tilt=0)=>{const a=i*Math.PI/16;return [x+r*Math.cos(a),y+v+tilt*Math.cos(a),z+r*Math.sin(a)]};
    function band(lo,hi,r,R,shade,tilt=0){
      const sides=Array.from({length:32},(_,i)=>i).sort((a,b)=>depth(a)-depth(b));
      function depth(i){const a=(i+.5)*Math.PI/16;return .5*Math.cos(a)+.866*Math.sin(a)}
      for(const i of sides)face([ring(r,lo,i,tilt),ring(r,lo,i+1,tilt),ring(R,hi,i+1,tilt),ring(R,hi,i,tilt)],shade(i));
    }
    const brass=i=>'hsl(38 48% '+(49+15*Math.cos(i*.2+1.3))+'%)';
    band(0,3,12,12,brass);band(3,7,12,4,brass);band(6,37,2,2,brass);
    const chainTop=[x-9,y+40,z+14], chainEnd=[x-10+swing,y+18-pull,z+15];
    line([chainTop,chainEnd],"#d4b470",1.6);line([chainEnd,[chainEnd[0],chainEnd[1]-2,chainEnd[2]]],"#edc680",4);
    band(34,61,23,12,i=>'hsl('+ (on?40:34)+' '+(on?91:49)+'% '+((on?75:54)+8*Math.cos(i*.2+1.4)+(i%2)*5)+'%)',2);
    face(Array.from({length:32},(_,i)=>ring(12,61,i,2)),on?"#ffeab9":"#c09c60");
    band(60,63,2,1.5,brass);
  }
  function arm(target,extension,pointing) {
    if(extension<=0)return;
    const shoulder=[57,48,-45], hand=lerp(shoulder,target,extension);
    const elbow=lerp(shoulder,hand,.46);elbow[1]+=7*extension;
    line([shoulder,elbow,hand],"#9f6049",10);
    line([shoulder,elbow,hand],"#db9871",7.5);
    line([hand,[hand[0]+2,hand[1]+1,hand[2]+1]],"#ecad81",10);
    for(let i=0;i<4;i++){
      const start=[hand[0]+i*1.6-2,hand[1]+1,hand[2]+1];
      const end=[start[0]+(pointing?1:3),start[1]-(pointing&&i===0?1:4),start[2]+(pointing&&i===0?14:2)];
      line([start,end],"#f0b689",2.7);
    }
  }
  function setLight(on){
    if(lit===on)return;
    lit=on;document.documentElement.dataset.theme=on?"light":"dark";
    button.setAttribute("aria-checked",String(on));
    meta.content=on?"#f8f6ef":"#171c22";
  }
  function draw(now){
    frame=0;
    const active=started!==null;
    const t=active?(now-started)/1000:0;
    const gag=Math.min(attempt,5), quiet=reduced.matches;
    const reachAt=[0,.6,.16,.75,.36,.35][gag];
    const clickAt=[0,1.72,.54,2.05,1.05,2.76][gag];
    const endAt=clickAt+(gag===4?1.2:gag===5?1.65:.65);
    let desk=tableShift,ext=0,carry=0,pull=0,point=0,warm=0;
    if(active){
      ext=phase(t,reachAt,reachAt+(gag===2?.26:.43))*(1-phase(t,endAt-.42,endAt));
      if(gag===1)ext-=.28*(phase(t,1.04,1.22)-phase(t,1.23,1.58));
      if(gag===3)point=phase(t,.66,.98)-phase(t,1.52,1.87);
      if(gag===4)desk=18*phase(t,clickAt+.1,clickAt+.72);
      if(gag===5){
        carry=phase(t,.88,1.55)-phase(t,3.03,3.83);
        warm=phase(t,1.25,1.59)*(1-phase(t,clickAt,clickAt+.14));
      }
      pull=7*(phase(t,clickAt-.15,clickAt)-phase(t,clickAt+.06,clickAt+.23));
      if(t>=clickAt)setLight(false);
    }
    if(quiet){ext=Number(ext>.5);carry=Number(carry>.5);point=Number(point>.5);desk=desk>9?18:0;pull=0;}
    const x=126-desk;
    const lampPos=lerp([x,47,-66],[23,10,-48],carry);
    lampPos[1]+=Math.sin(Math.PI*carry)*29;
    const swing=quiet?0:Math.sin((now-arrival)/115)*3*clamp(1-(now-arrival)/1500);
    const scale=canvas.width/W;
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,W,H);
    // Woven rug grounds the freestanding miniature.
    face([[-79,0,-109],[157,0,-109],[157,0,112],[-79,0,112]],lit?"#d3c4ac":"#35404b");
    for(const z of [-103,-99,101,105])line([[-78,0,z],[155,0,z]],lit?"#b5a58f":"#55616d",1.4);
    face([[-66,0,-94],[59,0,-94],[59,0,96],[-66,0,96]],"#10142032");
    face([[x-26,0,-80],[x+18,0,-80],[x+18,0,-45],[x-26,0,-45]],"#10142032");
    table(x);
    const drawLamp=()=>lamp(...lampPos,lit,pull,swing);
    if(carry>.58)drawLamp();
    bedFrame();quilt(ext,warm);
    if(carry<=.58)drawLamp();
    const target=lerp([lampPos[0]-10,lampPos[1]+18-pull,lampPos[2]+15],[63,66,2],point);
    if(gag===4 && active && t>clickAt) {
      const grab=phase(t,clickAt,clickAt+.15);
      target.splice(0,3,...lerp(target,[x-18,45,-48],grab));
    }
    if(carry<.65)arm(target,ext*(1-smooth((carry-.42)/.23)),point>.5);
    // Keep the focus and touch target on the lamp after the stand moves.
    const [u,v]=project([x,86,-66]);
    button.style.left=(u/W*100)+'%';
    button.style.top=(v/H*canvas.clientHeight)+'px';
    if(active && t>=endAt){
      if(gag===4)tableShift=18;
      started=null;button.removeAttribute("aria-disabled");
    }
    if(started!==null || (!quiet && now-arrival<1500))schedule();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(draw);}
  button.addEventListener("click",()=>{
    if(started!==null)return;
    attempt++;started=performance.now();setLight(true);
    button.setAttribute("aria-disabled","true");schedule();
  });
  scene.hidden=false;
  new ResizeObserver(()=>{
    const width=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2));
    if(width && canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*H/W);}
    schedule();
  }).observe(canvas);
  reduced.addEventListener("change",schedule);
  schedule();
})();
