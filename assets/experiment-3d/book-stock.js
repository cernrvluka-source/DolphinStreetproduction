/* Shared book-stock laboratory for WebGLRenderer / Three r160.
 * Load alongside the art file. Each call creates an independent set of
 * disposable materials. No network loaders, ES modules or global GPU caches.
 */
(function(){
  'use strict';

  const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a;};
  const source=async data=>{
    const i=new Image();i.src='data:image/jpeg;base64,'+data;await i.decode();
    const sheet=canvas(i.naturalWidth,i.naturalHeight),c=sheet.getContext('2d',{willReadFrequently:true});
    c.drawImage(i,0,0);
    return c.getImageData(0,0,sheet.width,sheet.height);
  };
  // Project unit coordinates on the flat printed page onto the four measured
  // corners of its source photograph. Source points run clockwise from top left.
  // Mapping a pixel centre rather than a triangulated quad avoids diagonal seams.
  function rectify(image,quad,w,h,dyAt){
    const [[a,b],[c,d],[e,f],[g,j]]=quad;
    const dx=c-e,ex=g-e,dy=d-f,ey=j-f,k=a-c+e-g,l=b-d+f-j;
    const det=dx*ey-ex*dy,m=(k*ey-ex*l)/det,n=(dx*l-k*dy)/det;
    const {width:W,height:H,data:src}=image,out=new ImageData(w,h),dst=out.data;
    const iX=(c-a+c*m)/w,jX=(g-a+g*n)/h,iY=(d-b+d*m)/w,jY=(j-b+j*n)/h;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x+.5,v=y+.5,r=1/(1+m*u/w+n*v/h);
      const X=Math.max(0,Math.min(W-1.0001,(iX*u+jX*v+a)*r-.5));
      const Y=Math.max(0,Math.min(H-1.0001,(iY*u+jY*v+b)*r-.5+(dyAt?dyAt(u/w,v/h):0)));
      const x0=X|0,y0=Y|0,fu=X-x0,fv=Y-y0;
      const p=4*(y0*W+x0),q=p+4*W,s=4*(y*w+x);
      for(let t=0;t<3;t++)dst[s+t]=(src[p+t]*(1-fu)+src[p+4+t]*fu)*(1-fv)+(src[q+t]*(1-fu)+src[q+4+t]*fu)*fv;
      dst[s+3]=255;
    }
    return out;
  }
  function create(T,edition){
    const dbl=T.DoubleSide;
    const tex=(image,name,color=true,aniso=6)=>{
      const t=new T.CanvasTexture(image);
      t.name=edition+' / '+name;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
      t.anisotropy=aniso;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
      return t;
    };
    const repeat=(map,u,v)=>{
      map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(u,v);return map;
    };
    const std=(name,p)=>new T.MeshStandardMaterial({name:edition+' / '+name,side:dbl,metalness:0,...p});
    const pbr=(name,p)=>new T.MeshPhysicalMaterial({name:edition+' / '+name,side:dbl,metalness:0,...p});
    let seed=0x106cf031;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    function raster(w,h,pixel){
      const out=canvas(w,h),c=out.getContext('2d'),data=c.createImageData(w,h);
      const rgba=data.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=4*(w*y+x);
        pixel(x,y,rgba,i);rgba[i+3]=255;
      }
      c.putImageData(data,0,0);return out;
    }
    // A compact tile of crossed fibres. R = micro-height, G = roughness.
    // Three.js r160 reads those two channels independently, with no sRGB transform.
    const bookcloth=raster(256,256,(x,y,p,i)=>{
      const weave=(x%4===0?1:x%4===2?-1:0)*(y%4<2?1:-1);
      const v=(random()-.5)*68+weave*17+(y%3===0?5:-3);
      p[i]=108+v;p[i+1]=204+v*.49;p[i+2]=0;
    });

    const paperGrain=repeat(tex(raster(128,128,(x,y,p,i)=>{
      p[i]=110+79*random();
    }),'paper fibres',false,2),6,5);
    // Exact finish of the two coated page faces and the underside of the block.
    // The varnish has its own wider lobe. Keep direct specular restrained, so
    // both red labels and pale portrait pages retain detail under the softbox.
    const softCoat={roughness:.35,clearcoat:.25,clearcoatRoughness:.4,
      specularIntensity:.225,ior:1.415,envMapIntensity:.74,
      bumpMap:paperGrain,bumpScale:.00056};
    function block(leftPlate,rightPlate,choice={}){
      const {leafCount=61,ink=1,shade=0xe9e6df}=choice;
      const left=pbr('полоса слева',{...softCoat,map:tex(leftPlate,'left plate',true,8)});
      const right=pbr('полоса справа',{...softCoat,map:tex(rightPlate,'right plate',true,8)});
      const paper=pbr('мелованная бумага',{...softCoat,color:shade});
      // Three independent CanvasTextures. The UV lattice moves with the paper:
      // u = distance along a cut, v = leaf position in its half of the block.
      // No world-Z projections or duplicated card meshes. Bright fibre lips,
      // irregular short ink traces and hairline recesses share the same phase.
      const W=512,H=768;
      const names=['обрез · печать','обрез · микрорельеф','обрез · шероховатость'];
      const trio=names.map(()=>canvas(W,H)),ctx=trio.map(a=>a.getContext('2d'));
      const strips=ctx.map(c=>c.createImageData(W,H));
      const [color,height,gloss]=strips.map(i=>i.data);
      const leaves=Array.from({length:leafCount},(_,k)=>{
        // Printed ink appears along a particular sheet, not a thick section.
        const marked=k%7===1||k%13===5;
        const tint=marked?[[25,5,0],[0,17,14],[-9,-4,12],[25,-10,-14]][k%4]:[0,0,0];
        return {offset:.22+.31*random(),depth:56+85*random(),tone:random()*26,
          bleed:(marked?48:5)*ink,mark:random(),grain:2+(random()*4|0),tint};
      });
      const cycle=2*Math.PI;
      for(let y=0;y<H;y++){
        const pos=(y+.5)*leafCount/H,k=pos|0,l=leaves[k];
        const shade=ink*(11*Math.sin(5.1*cycle*y/H)+7*Math.cos(8.7*cycle*y/H));
        for(let x=0;x<W;x++){
          const u=x/(W-1),i=4*(W*y+x);
          // Periodic phase makes head, tail and fore-edge meet cleanly.
          const ripple=Math.cos((u*l.grain+l.mark)*cycle);
          const phase=pos-k-l.offset-.023*ripple;
          const kernel=Math.min(1,Math.abs(phase)*5.45);
          const seam=(1-kernel)*(1-kernel);
          const lip=Math.max(0,1-Math.abs(phase-.164)*7.35);
          const bleed=.6+.4*Math.cos((u+l.mark)*cycle);
          const noise=7*(random()-.5)+3*ripple;
          const light=191+l.tone+shade+noise+22*lip-seam*l.depth-bleed*l.bleed;
          color[i]=light+6+bleed*l.tint[0]*ink;
          color[i+1]=light+bleed*l.tint[1]*ink;
          color[i+2]=light-7+bleed*l.tint[2]*ink;
          height[i]=146+lip*51-113*seam+noise;
          gloss[i+1]=122-46*lip+45*seam+noise;
          color[i+3]=height[i+3]=gloss[i+3]=255;
        }
      }
      const maps=trio.map((sheet,k)=>{
        const c=ctx[k];c.putImageData(strips[k],0,0);
        // Faint interleaved fibres remain visible on close, oblique views.
        if(k===0){
          for(let j=0;j<620;j++){
            c.fillStyle=j%3?'rgba(246,242,231,.19)':'rgba(57,44,33,.105)';
            c.fillRect(random()*W,random()*H,4+62*random(),.4+random());
          }
        }
        const t=tex(sheet,names[k],k===0,8);
        t.wrapS=T.RepeatWrapping;
        return t;
      });
      const edge=pbr('срез печатного блока',{map:maps[0],
        roughness:1,bumpMap:maps[1],bumpScale:.00038,roughnessMap:maps[2],
        clearcoat:.092,clearcoatRoughness:.56,specularIntensity:.255,envMapIntensity:.79});
      // Cross-woven cotton. An actual dark albedo with a matching raised warp,
      // not the plain black of the board liner. Repeats around the rolled bead.
      const thread=canvas(192,96),tc=thread.getContext('2d'),cloth=tc.createImageData(192,96);
      const lift=raster(192,96,(x,y,p,i)=>{
        const warp=Math.pow(Math.cos(Math.PI*(x+(y%24<12?1:-1)*.34*y)/8),2);
        const weft=.5+.5*Math.cos(Math.PI*y*.5);
        const wool=warp*(.72+.28*weft)+.1*(random()-.5);
        p[i]=46+179*wool;p[i+1]=161+34*wool;
        cloth.data[i]=8+24*wool;cloth.data[i+1]=8+24*wool;
        cloth.data[i+2]=10+25*wool;cloth.data[i+3]=255;
      });
      tc.putImageData(cloth,0,0);
      const weave=repeat(tex(lift,'каптал · переплетение',false,6),2.5,1);
      const clothMap=repeat(tex(thread,'каптал · чёрная тесьма',true,6),2.5,1);
      const headband=pbr('чёрный тканевый каптал',{map:clothMap,roughness:1,roughnessMap:weave,bumpMap:weave,
        bumpScale:.00034,sheen:.39,sheenColor:0x2c2d32,sheenRoughness:.78,specularIntensity:.18});
      return {left,right,edge,paper,headband};
    }
    return {tex,repeat,std,pbr,random,raster,bookcloth,block};
  }
  window.DSPBookStock=Object.freeze({canvas,source,rectify,create});
})();
