// Orthographic skinning of the Blender arm. The shoulder and fingertip are the
// constraints. The wrist clears the quilt before the fingers approach the lamp.
(() => {
  const root = new URL("assets/bedside/", document.currentScript.src);
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = v => { const length=Math.hypot(...v); return v.map(n=>n/length); };
  const sub = (a,b) => a.map((v,i)=>v-b[i]);
  const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
  function axes(x,up=[0,1,0]) {
    const z=unit(cross(x,up));
    return [...x,...cross(z,x),...z];
  }
  // Lamp-side shoulder sampled from the character at quarter turns of the torso atlas.
  const shoulders=[[17.16, 40.73, -54.0], [24.9, 50.22, -53.93], [32.51, 58.89, -52.48], [40.0, 66.42, -49.93], [47.38, 72.58, -46.62]];
  function pose(target,reach,roll,action) {
    const frame=roll*(shoulders.length-1), index=Math.min(Math.floor(frame),shoulders.length-2);
    const shoulder=mix(shoulders[index],shoulders[index+1],frame-index);
    shoulder[0]+=2*action.look; shoulder[1]-=1.43*action.look; shoulder[2]+=5.06*action.look;
    const bulb=action.bulb, drawer=action.drawer;
    const cup=mix([.62,.70,-.32],[.70,-.67,.27],action.lowering);
    const forward=unit(mix(mix([.94,-.09,-.32],[.79,-.59,.15],drawer),cup,bulb));
    const back=mix(mix([0,.92,-.34],[0,.85,-.28],drawer),mix([-.62,.32,.77],[.32,.66,.65],action.lowering),bulb);
    const hand=axes(forward,back);
    const twist=action.turn*.48, c=Math.cos(twist), s=Math.sin(twist);
    for(let j=0;j<3;j++){
      const y=hand[3+j], z=hand[6+j];
      hand[3+j]=y*c+z*s; hand[6+j]=z*c-y*s;
    }
    const {anchors}=mesh.hand;
    const gripOffset=mix(anchors[0],anchors[action.shape],action.close);
    const palm=target.map((v,j)=>v-hand[j]*gripOffset[0]-hand[3+j]*gripOffset[1]-hand[6+j]*gripOffset[2]);
    const wrist=mix([shoulder[0]+3,shoulder[1]-4,shoulder[2]+23],palm,reach);
    wrist[1]+=Math.sin(Math.PI*reach)*9;
    const along=unit(sub(wrist,shoulder));
    const upper=mesh.upper, lower=mesh.forearm;
    const distance=Math.min(upper+lower-.01,Math.max(Math.abs(upper-lower)+.01,Math.hypot(...sub(wrist,shoulder))));
    // Fold the elbow beside the ribs while the palm travels independently.
    const pole=[-.17,-.32-.30*bulb,1];
    const across=unit(pole.map((v,i)=>v-dot(pole,along)*along[i]));
    const towards=(upper*upper+distance*distance-lower*lower)/(2*distance);
    const bend=Math.sqrt(Math.max(0,upper*upper-towards*towards));
    const elbow=shoulder.map((v,i)=>v+towards*along[i]+bend*across[i]);
    const end=shoulder.map((v,i)=>v+distance*along[i]);
    return {shoulder,elbow,wrist:end,hand,a:axes(unit(sub(elbow,shoulder))),b:axes(unit(sub(end,elbow)))};
  }
  function half(h) {
    const sign=h&32768?-1:1, e=(h>>10)&31, m=h&1023;
    return sign*(e ? (1+m/1024)*2**(e-15) : m*2**-24);
  }

  // Rasterize just the small region occupied by the arm. A depth buffer keeps
  // curled fingers and a sharply bent elbow correctly ordered at every angle.
  const left=190, top=23, width=177, height=170, scale=2;
  const layer=document.createElement("canvas");
  layer.width=width*scale; layer.height=height*scale;
  const paint=layer.getContext("2d"), image=paint.createImageData(layer.width,layer.height);
  const depth=new Float32Array(layer.width*layer.height);
  let mesh;
  async function readAsset(name) {
    const response=await fetch(new URL(name,root));
    if(!response.ok)throw Error("Unable to load "+name);
    return response.arrayBuffer();
  }
  async function readBodyDepth(file){
    const img=new Image();
    img.src=new URL(file,root);
    await img.decode();
    const surface=document.createElement("canvas");
    surface.width=img.width;surface.height=img.height;
    const ctx=surface.getContext("2d");
    ctx.drawImage(img,0,0);
    return ctx.getImageData(0,0,surface.width,surface.height);
  }
  const ready=Promise.all([readAsset("sleeper-arm.bin"),readAsset("hand-poses.bin"),
    readBodyDepth("body-depth.webp"),readBodyDepth("look_depth.webp")]).then(([data,poses,bodyDepth,lookDepth])=>{
    const header=new DataView(data), count=header.getUint32(0,true), indices=header.getUint32(4,true);
    const raw=new Uint16Array(data,16,count*14), vertices=Float32Array.from(raw,half);
    const h=new DataView(poses), size=h.getUint32(0,true);
    const restWrist=Array.from(new Float32Array(poses,4,3)), rest=axes(unit(restWrist));
    // The old lower-bone coordinates span elbow to fingertip. Rebase the
    // forearm to the wrist so that gripping never bends it through the palm.
    for(let i=0;i<count;i++){
      for(const start of [3,9]){
        const k=i*14+start, x=vertices[k],y=vertices[k+1],z=vertices[k+2];
        for(let j=0;j<3;j++)vertices[k+j]=x*rest[3*j]+y*rest[3*j+1]+z*rest[3*j+2];
      }
    }
    mesh={bodyDepth,lookDepth,upper:header.getFloat32(8,true),forearm:Math.hypot(...restWrist),
      vertices,indices:new Uint16Array(data,16+raw.byteLength,indices),
      colors:new Uint8Array(data,16+raw.byteLength+indices*2,count*3),
      projected:new Float32Array(count*7), hand:{
        anchors:Array.from({length:4},(_,i)=>Array.from(new Float32Array(poses,16+i*12,3))),
        ids:new Uint16Array(poses,64,size),weights:Float32Array.from(new Uint16Array(poses,64+size*2,size),half),
        shapes:Float32Array.from(new Uint16Array(poses,64+size*4),half)
      }};
  });
  function draw(ctx,target,reach,roll,action,lit){
    if(!mesh || reach<=0)return;
    const {vertices,indices,colors,projected}=mesh;
    const {a,b,elbow,shoulder,wrist,hand}=pose(target,reach,roll,action);
    const {ids,weights,shapes}=mesh.hand;
    let finger=0;
    const tint=lit?[1.09,.96,.82]:[.49,.54,.66];
    const light=lit?[.58,.78,-.23]:[-.35,.86,.34];
    for(let v=0,p=0,c=0;v<vertices.length;v+=14,p+=7,c+=3){
      const w=vertices[v+12], s=1-w;
      let diffuse=0;
      for(let j=0;j<3;j++){
        projected[p+j]=s*(shoulder[j]+a[j]*vertices[v]+a[3+j]*vertices[v+1]+a[6+j]*vertices[v+2])
          +w*(elbow[j]+b[j]*vertices[v+3]+b[3+j]*vertices[v+4]+b[6+j]*vertices[v+5]);
        diffuse+=light[j]*(s*(a[j]*vertices[v+6]+a[3+j]*vertices[v+7]+a[6+j]*vertices[v+8])
          +w*(b[j]*vertices[v+9]+b[3+j]*vertices[v+10]+b[6+j]*vertices[v+11]));
      }
      if(finger<ids.length && ids[finger]===c/3){
        const at=finger*6, goal=at+action.shape*ids.length*6;
        const weight=weights[finger++];
        let handLight=0;
        for(let j=0;j<3;j++){
          let coord=wrist[j],normal=0;
          for(let k=0;k<3;k++){
            const axis=hand[k*3+j], index=at+k, other=goal+k;
            coord+=axis*(shapes[index]+action.close*(shapes[other]-shapes[index]));
            normal+=axis*(shapes[index+3]+action.close*(shapes[other+3]-shapes[index+3]));
          }
          projected[p+j]+=weight*(coord-projected[p+j]);
          handLight+=normal*light[j];
        }
        diffuse+=weight*(handLight-diffuse);
      }
      const x=projected[p],y=projected[p+1],z=projected[p+2];
      projected[p]=(172+1.24*(.866*x-.5*z)-left)*scale;
      projected[p+1]=(177+1.24*(.25*x-.866*y+.433*z)-top)*scale;
      projected[p+2]=.433*x+.5*y+.75*z;
      const shade=.86+.25*diffuse;
      for(let j=0;j<3;j++)projected[p+3+j]=shade*tint[j]*colors[c+j];
    }
    const pix=image.data, stride=layer.width, rows=layer.height;
    pix.fill(0);depth.fill(-Infinity);
    // Use the same camera and pose as the visible shirt. A folded wrist can
    // pass in front of the chest while the upper arm meets the shirt at depth.
    if(roll>0){
      const atlas=action.look>0?mesh.lookDepth:mesh.bodyDepth;
      const columns=atlas.width/288;
      const tile=Math.round((action.look||roll)*(columns*columns-1));
      const ox=(tile%columns)*288+(left-162)*scale, oy=Math.floor(tile/columns)*214+(top-8)*scale;
      const xmax=(306-left)*scale, ymax=(115-top)*scale;
      for(let y=0;y<ymax;y++){
        let pixel=((oy+y)*atlas.width+ox)*4;
        for(let x=0;x<xmax;x++,pixel+=4){
          if(atlas.data[pixel+3]>127)depth[y*stride+x]=atlas.data[pixel]*(160/255)-96;
        }
      }
    }
    if(action.glass){
      const {x,y,depth:center}=action.glass;
      const cx=(x-left)*scale, cy=(y-top)*scale, radius=11*scale;
      for(let row=Math.max(0,Math.floor(cy-radius));row<Math.min(rows,cy+radius);row++){
        for(let col=Math.max(0,Math.floor(cx-radius));col<Math.min(stride,cx+radius);col++){
          const dome=1-((col+.5-cx)/radius)**2-((row+.5-cy)/radius)**2;
          if(dome>0)depth[row*stride+col]=Math.max(depth[row*stride+col],center+Math.sqrt(dome)*8.8);
        }
      }
    }
    for(let i=0;i<indices.length;i+=3){
      const ai=indices[i]*7, bi=indices[i+1]*7, ci=indices[i+2]*7;
      const ax=projected[ai],ay=projected[ai+1], bx=projected[bi],by=projected[bi+1], cx=projected[ci],cy=projected[ci+1];
      const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(Math.abs(area)<.001)continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(stride-1,Math.floor(Math.max(ax,bx,cx)-.5));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(rows-1,Math.floor(Math.max(ay,by,cy)-.5));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/area;
        const v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/area;
        const w=1-u-v;
        if(u<0 || v<0 || w<0)continue;
        const k=y*stride+x, z=u*projected[ai+2]+v*projected[bi+2]+w*projected[ci+2];
        if(z<=depth[k])continue;
        depth[k]=z;
        for(let j=0;j<3;j++)pix[k*4+j]=u*projected[ai+3+j]+v*projected[bi+3+j]+w*projected[ci+3+j];
        pix[k*4+3]=255;
      }
    }
    paint.putImageData(image,0,0);
    ctx.drawImage(layer,left,top,width,height);
  }
  window.BedsideArm={ready,draw};
})();
