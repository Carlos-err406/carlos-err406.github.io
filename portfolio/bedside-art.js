// All render layers share the Blender camera's 440 × 290 logical viewport.
(() => {
  const base = new URL("assets/bedside/", document.currentScript.src);
  const layers = {
    floor: [15,89,398,201], bed: [46,12,264,232],
    sleep0: [80,42,219,147], cover: [32,44,275,201],
    look: [162,8,144,107], roll: [162,8,144,107], linen: [45,36,264,208], duvet: [30,37,279,211], stand: [282,105,115,109]
  };
  const images = new Map(), listeners = new Set();
  function load(key,theme) {
    const name = key+"_"+theme;
    const img = new Image();
    img.src = new URL(name+".webp",base);
    return img.decode().then(()=>{
      images.set(name,img);
      for(const fn of listeners)fn();
    });
  }
  function sprite(key,lit) {
    return images.get(key+(lit?"_lit":"_dark")) || images.get(key+(lit?"_dark":"_lit"));
  }
  function put(ctx,key,lit) {
    const img=sprite(key,lit);
    if(img)ctx.drawImage(img,...layers[key]);
  }
  const first=document.documentElement.dataset.theme==="light"?"lit":"dark";
  const still=["floor","bed","sleep0","cover"];
  const ready=Promise.all([...still,"stand"].map(key=>load(key,first)));
  const interactive=Promise.all([ready,window.BedsideArm.ready]).then(()=>Promise.all([
    ...still.map(key=>load(key,first==="lit"?"dark":"lit")),
    load("stand",first==="lit"?"dark":"lit"),
    ...["roll","look","linen","duvet"].flatMap(key=>["dark","lit"].map(theme=>load(key,theme)))
  ]));

  function floor(ctx,lit,deskX) {
    put(ctx,"floor",lit);
    const x=172+1.24*(.866*deskX+.5*64), y=177+1.24*(.25*deskX-.433*64);
    ctx.save();ctx.translate(x,y);ctx.rotate(.19);ctx.scale(1,.45);
    const shadow=ctx.createRadialGradient(0,0,2,0,0,41);
    shadow.addColorStop(0,"#18151c6b");shadow.addColorStop(1,"#18151c00");
    ctx.fillStyle=shadow;ctx.fillRect(-42,-42,84,84);ctx.restore();
  }

  // Each atlas contains poses rendered from the bed camera.
  function poseFrame(ctx,key,progress,lit){
    const sheet=sprite(key,lit);
    if(!sheet)return;
    const columns={roll:5, look:3, duvet:4, stand:4}[key];
    const index=Math.round(progress*(columns*columns-1));
    const w=sheet.width/columns, h=sheet.height/columns;
    ctx.drawImage(sheet,(index%columns)*w,Math.floor(index/columns)*h,w,h,...layers[key]);
  }
  function bedding(ctx,roll,lit) {
    put(ctx,"sleep0",lit);
    if(roll>0){
      ctx.save();ctx.globalAlpha=roll;put(ctx,"linen",lit);ctx.restore();
    }
  }

  // Inverse-map the original cloth texture, so every stitch stays on the same
  // fold throughout a movement. The tucked sides and the foot stay pinned.
  const fold=document.createElement("canvas");
  const [coverX,coverY,coverWidth,coverHeight]=layers.cover;
  const density=2, pad=32;
  fold.width=coverWidth*density;
  fold.height=coverHeight*density+pad;
  const context=fold.getContext("2d",{willReadFrequently:true});
  const originals=new WeakMap();
  const frame=context.createImageData(fold.width,fold.height);
  const movingWidth=349, movingHeight=208, left=130;
  const field=new Float32Array(movingWidth*movingHeight);
  let prepared=false;
  function influence(x,y,cx,cy,rx,ry) {
    const radius=((x-cx)/rx)**2+((y-cy)/ry)**2;
    return Math.max(0,1-radius)**2;
  }
  function prepareFolds(){
    for(let row=0,i=0;row<movingHeight;row++){
      for(let col=0;col<movingWidth;col++){
        const x=coverX+(left+col)/density, y=coverY+(row-pad)/density;
        field[i++]=influence(x,y,194,88,87,65)*6*density;  // ribs under the fabric
      }
    }
    prepared=true;
  }
  function quilt(ctx,lit,roll,breath) {
    if(roll>0){poseFrame(ctx,"duvet",roll,lit);return;}
    const img=sprite("cover",lit);
    if(!img)return;
    if(!breath){put(ctx,"cover",lit);return;}
    if(!prepared)prepareFolds();
    let source=originals.get(img);
    if(!source){
      context.clearRect(0,0,fold.width,fold.height);
      context.drawImage(img,0,pad);
      source=context.getImageData(0,0,fold.width,fold.height).data;
      originals.set(img,source);
    }
    const stride=fold.width, out=frame.data;
    out.set(source);
    for(let row=0,i=0;row<movingHeight;row++){
      for(let col=0;col<movingWidth;col++){
        const shift=field[i++]*breath;
        if(Math.abs(shift)<.02)continue;
        const sample=row+shift, lo=Math.floor(sample), fraction=sample-lo;
        const at=(row*stride+left+col)*4, a=((lo-row)*stride)*4+at;
        if(lo<0 || lo+1>=fold.height){out.fill(0,at,at+4);continue;}
        for(let ch=0;ch<4;ch++)out[at+ch]=source[a+ch]+fraction*(source[a+stride*4+ch]-source[a+ch]);
      }
    }
    context.putImageData(frame,0,0);
    ctx.drawImage(fold,coverX,coverY-pad/density,coverWidth,fold.height/density);
  }
  window.BedsideArt={
    floor,nightstand:(ctx,drawer,lit)=>poseFrame(ctx,"stand",drawer,lit),bedFrame:(ctx,lit)=>put(ctx,"bed",lit),bedding,
    sleeper:(ctx,roll,look,lit)=>{if(roll>0)poseFrame(ctx,look?"look":"roll",look||roll,lit);},quilt,
    arm:window.BedsideArm.draw,ready,interactive,
    onChange(fn){listeners.add(fn);return ()=>listeners.delete(fn);}
  };
})();
