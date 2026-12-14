/* 02 / Dior · приглашение на показ.
 * dior_inv_collage.jpg: traced on a 134 × 300 mm working grid, registration
 * corners (704,61) (984,178) (337,425) (58,282). dior_inv_sq.jpg supplies
 * the paired threads, velvet dots, ink strokes and grosgrain. No remote files.
 * The requested silver DIOR bridge is a reconstruction, not an archival scan. */
(function(){
'use strict';
const N=2048, tau=2*Math.PI;
function rnd(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function canvas(w=N,h=w){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
}
function tex(T,ctx,name,colour=false,wrap=false){
  const map=new T.CanvasTexture(ctx.canvas);
  map.name='02 / '+name;
  map.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;
  map.anisotropy=16;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  if(wrap)map.wrapT=T.RepeatWrapping;
  return map;
}
// Asymmetric wire sketch of the original invitation. The free ends and loops
// are intentionally unequal; the two dark strokes cross at the left waist.
function drawDress(c){
  c.save();c.translate(N/2,N/2);c.scale(N/134,-N/300);
  c.lineCap=c.lineJoin='round';
  function line(path,w,ink='#151319'){
    c.strokeStyle=ink;c.lineWidth=w;c.stroke(new Path2D(path));
  }
  line('M-31.4 -128.3 C-26.2 -132.4 -24.4 -125.7 -26.4 -118.1 C-29.1 -108 -33.2 -101 -32.1 -93.8 C-30.9 -86.6 -21.2 -81.3 -15.5 -86 Q-11.9 -92.9 -4.9 -92.5 C3 -92 -1.2 -104.8 -4.3 -111.1 Q-9.6 -121.8 -8.7 -128.1',.84);
  line('M-6.1 -128.7 C-6.5 -133.6 -12.6 -129.2 -5 -114.8 C.1 -104.3 2.4 -94.5 -2.4 -93.7 C-6.6 -92.9 -11.8 -92.5 -15.7 -91.8 Q-18.1 -70.3 -21.3 -25.3 Q-21.7 -8 -46.1 -2.7',.96);
  line('M4.6 -124.3 C2 -129.2 -4.3 -119.7 -4.4 -111 C-4.9 -94 -8.6 -78.3 -15.3 -88 M-15.5 -91.5 C-18.4 -52.8 -25.3 -18.2 -44.7 -3 Q-50 -1.2 -48.9 -2.5',.57);
  line('M15.4 -126.9 Q16.3 -109.3 21.3 -90.8 C20.1 -70.6 20.2 -53.7 20.6 -35.3 Q21.3 -1.1 22.4 19.7 Q30.7 29.8 33.6 31.7 C35.5 46.5 28 57.1 28.7 65.9 Q24.9 77.2 27.1 90.2 Q30.9 102 23.7 106.4',1.04);
  line('M52 -120.3 C46.4 -102 34.1 -90.3 21.7 -90.8 C8.6 -91.4 -8.7 -102.9 -17.7 -119.4',.99);
  line('M-45.5 97.9 Q-47.4 89.2 -46.4 76.6 C-43.9 70.7 -37.7 68.5 -36.1 51.9 M-1.6 59.1 Q-12.1 75.5 -12.7 82.4 L-12.5 90.7 M-14.9 56.9 Q-13.6 69 -11.8 75.1 M-14.7 83.8 Q1.6 96.2 25.9 100.4',.62);
  line('M-9.9 41.5 C-1.3 31.7 -1.2 23 -1 12.6 Q.8 6.1 -2 -1.7 M19.2 45.3 C36.6 31.6 29.3 25.9 23 19',.72);
  for(const [x,y,a,s] of [[-18,-121.4,-.54,1.08],[15.8,-126.8,1.15,.88],[52.6,-120.9,.56,1.06],[-15.3,-91.5,.1,.49]]){
    c.beginPath();c.ellipse(x,y,1.3*s,1.97*s,a,0,tau);c.lineWidth=.68;c.stroke();
  }
  c.fillStyle='#151218';
  c.fill(new Path2D('M-38.4 44.5 L-36.5 47.4 L-36.9 52.3 L-35.3 51.9 C-16.5 55.8 -.1 59.8 17.4 61.1 L28.3 58.8 L-22.9 47.1 L-20 46.6 L27.2 57.1 L32.8 51.4 L31.7 49.5 C8.1 45.5 -15.9 40.1 -32.1 39.9 L-37.6 41.3 Z'));
  const r=rnd(220);
  for(let i=0;i<18;i++){
    const t=r();
    line('M'+(-39+3*r())+' '+(39.2+5*t)+' Q-16 '+(39.7+6*t)+' '+(21+12*r())+' '+(48.4+5*t),.12+.32*r(),i%3?'#1f1b1f':'#100d12');
    line('M'+(-38.6+3*r())+' '+(49+3*t)+' Q-10 '+(54.2+3*t)+' '+(20.3+6*r())+' '+(57.9+3.4*t),.12+.21*r(),i%3?'#1b171d':'#120e12');
  }
  c.restore();
}
// The paper combines four irregular scales of fibre. Height R, roughness G.
// The colour map is independent of the roughness and never contains a grey
// surrogate for the transparent fabric. The underside is unprinted board.
function cotton(T){
  const a=canvas(),b=canvas(),r=rnd(7354),low=canvas(544,1152),mid=canvas(993,1990);
  function noise(g){
    const p=g.createImageData(g.canvas.width,g.canvas.height),v=p.data;
    for(let i=0;i<v.length;i+=4){v[i]=v[i+1]=v[i+2]=r()*255;v[i+3]=255}
    g.putImageData(p,0,0);
  }
  noise(low);noise(mid);
  b.drawImage(low.canvas,0,0,N,N);b.globalAlpha=.54;b.drawImage(mid.canvas,0,0,N,N);b.globalAlpha=1;
  b.lineCap='round';
  for(let i=0;i<11500;i++){
    const x=r()*N,y=r()*N,ang=r()*tau,len=.19+r()*.73;
    b.strokeStyle=i%2?'rgba(246,246,246,.44)':'rgba(18,18,18,.37)';
    b.lineWidth=.52+1.23*r();
    b.beginPath();b.moveTo(x,y);b.lineTo(x+Math.cos(ang)*len*N/134,y+Math.sin(ang)*len*N/300);b.stroke();
  }
  const al=a.createImageData(N,N),surface=b.getImageData(0,0,N,N),H=surface.data,A=al.data;
  for(let k=0;k<H.length;k+=4){
    const g=(H[k]-127)*1.12+(r()-.5)*53;
    H[k]=126+g;H[k+1]=241-g*.14;H[k+2]=0;
    const value=232+g*.149;
    A[k]=value+.25;A[k+1]=value;A[k+2]=value-.8;A[k+3]=255;
  }
  a.putImageData(al,0,0);b.putImageData(surface,0,0);drawDress(a);
  const relief=tex(T,b,'Хлопок · рельеф и рассеяние');
  const mat=(name,color,scale=.0039)=>new T.MeshStandardMaterial({
    name:'02 / '+name,color,roughness:.945,roughnessMap:relief,bumpMap:relief,bumpScale:scale,
    metalness:0,side:T.DoubleSide
  });
  const front=mat('Эскиз на хлопке',0xffffff);
  front.map=tex(T,a,'Чертёж платья',true);
  return{front,paper:mat('Белый срез',0xf3f0ed,.00075),back:mat('Тёмный переплётный картон',0x10121d,.00125),
    edge:mat('Торец подложки',0x191824,.0007)};
}
// The flock follows a slanted repeat measured from the deprojected photograph.
// Locations in mm relative to the centre of the printed leaf, positive Y up.
const dots=[
  [-16.55,33.1,3.21],[4.3,20.3,3.15],[25,7.75,3.19],
  [-32.2,15.2,3.20],[-11.9,2.4,3.2],[9.1,-10.25,3.1],[31.7,-23.9,3.23],[53.2,-37.4,3.2],
  [-47.65,-2.9,3.19],[-27.6,-14.5,3.2],[-7.5,-27.1,3.1],[13.2,-40.2,3.2],[35.3,-53.7,3.1],[55.2,-65.1,3.25],
  [-44.4,-32.8,3.17],[-23.8,-45,3.14],[-4,-57.4,3.18],[15.2,-68.5,3.18],
  [-60,-50,3.14],[-40.2,-62.6,3.17],[-23,-72.6,3.1]
];
function taffeta(T){
  const c=canvas(),r=rnd(7302),scale=N/150;
  // Paired warp and fine diagonal weft go over/under in alternate cells.
  // Leave the entire space between the threads untouched (transparent).
  c.save();c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
  c.translate(75,75);c.rotate(-.083);c.translate(-75,-75);
  const dx=2.45,dy=1.37;
  function spin(side,offset,width,ink,shift){
    c.beginPath();
    for(let j=-75;j<=135;j++){
      const origin=j*dy*2+offset;
      for(let i=-9;i<74;i++){
        const turn=((i+j)&1)?-1:1;
        const x=i*dx,y=origin+side*i*dy+turn*shift;
        if(i===-9)c.moveTo(x,y);
        else c.lineTo(x,y);
      }
    }
    c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  spin(1,.236,.103,'#29212a',-.026);
  spin(-1,.03,.205,'#140f17',.032);
  spin(1,0,.186,'#100d14',.023);
  c.fillStyle='#161119';c.beginPath();
  for(let i=-9;i<74;i++)for(let j=-14;j<=126;j++){
    if((i+j)&1)continue;
    const x=i*dx,y=j*dy;
    c.moveTo(x+.206,y);c.ellipse(x,y,.206,.142,i%2?-.49:.49,0,tau);
  }
  c.fill();c.restore();
  c.save();c.translate(75*scale,60*scale);c.scale(scale,-scale);
  for(const [x,y,radius] of dots){
    c.fillStyle='#100d12';c.beginPath();
    // Short, irregular flock ends break up the cut edge without blurring it.
    for(let k=0;k<144;k++){
      const a=k*tau/144,R=radius-.09+r()*.22;
      c.lineTo(x+R*Math.cos(a),y+R*Math.sin(a));
    }
    c.closePath();c.fill();
    c.strokeStyle='rgba(15,10,19,.78)';c.lineWidth=.066;c.beginPath();
    for(let k=0;k<154;k++){
      const a=r()*tau,h=radius+.21*r(),x0=Math.cos(a),y0=Math.sin(a);
      c.moveTo(x+x0*(radius-.25),y+y0*(radius-.25));c.lineTo(x+x0*h,y+y0*h);
    }
    c.stroke();
  }
  c.restore();
  const tulle=new T.MeshPhysicalMaterial({
    name:'02 / Фатин · прозрачные ромбы',map:tex(T,c,'Плетение и бархатные горошины',true),
    metalness:0,roughness:.865,sheen:.34,sheenColor:0x302a31,sheenRoughness:.65,
    side:T.DoubleSide,transparent:true,depthWrite:false,alphaTest:.005,specularIntensity:.1
  });
  tulle.forceSinglePass=true;
  const shade=canvas(1024);
  shade.filter='blur(1.7px)';shade.globalAlpha=.68;shade.drawImage(c.canvas,0,0,1024,1024);
  shade.filter='blur(5.3px)';shade.globalAlpha=.27;shade.drawImage(c.canvas,0,0,1024,1024);
  const shadow=new T.MeshBasicMaterial({name:'02 / Контактная тень под фатином',map:tex(T,shade,'Пенумбра нитей',true),
    transparent:true,opacity:.41,depthWrite:false,side:T.FrontSide});
  const flock=new T.MeshPhysicalMaterial({name:'02 / Бархатистый флок',color:0x0e0b0f,roughness:.97,
    sheen:.68,sheenRoughness:.68,sheenColor:0x28232b,specularIntensity:.071});
  // Clip relief dots at the hem. Their 2D silhouettes are cut by the mesh.
  const inside=(x,y)=>{
    let t=.5,u=.5;
    for(let j=0;j<5;j++){
      u=(x-(-72+31.85*t))/(141-63.9*t);
      const bottom=-81.4+14.1*u-2.6*Math.sin(3*u),top=44.8+5.2*u;
      t=(y-bottom)/(top-bottom);
    }
    return u>.003&&u<.997&&t>.003&&t<.997;
  };
  const spots=dots.filter(([x,y,r])=>{
    for(let i=0;i<12;i++)if(!inside(x+(r+.07)*Math.cos(i*tau/12),y+(r+.07)*Math.sin(i*tau/12)))return false;
    return true;
  });
  return {tulle,shadow,flock,spots};
}
// 11.5 mm across, repeats every 60 mm in V. Alternating filling yarns
// cross the longitudinal satin warp. The two narrower edges are woven in.
function grosgrain(T){
  const w=384,h=2048,ink=canvas(w,h),rib=canvas(w,h),r=rnd(734);
  const c=ink.createImageData(w,h),b=rib.createImageData(w,h),A=c.data,B=b.data;
  const warp=new Float32Array(w),selvedge=new Float32Array(w);
  for(let x=0;x<w;x++){
    const u=x/w,d=Math.min(u,1-u);
    warp[x]=.8*Math.sin(u*tau*89)+.62*Math.sin(u*tau*46)+.64*Math.sin(u*tau*26)+.57*Math.cos(u*tau*12)+r()*.26;
    selvedge[x]=d<.027?1.1:d<.036?-.65:d<.047?.56:0;
  }
  for(let y=0,k=0;y<h;y++){
    const v=y/h,phase=v*tau*144,beat=.87*Math.cos(phase*.25)+.31*Math.sin(phase*.5);
    for(let x=0;x<w;x++,k+=4){
      const u=x/w,fiber=warp[x],s=selvedge[x],z=r()-.5;
      const filling=Math.sin(phase+.73*u+.24*Math.cos(u*8.6)+.19*fiber);
      const braid=filling*.8+beat-.47*Math.pow(Math.max(0,-filling),4);
      const inkLevel=14+4.8*fiber+8.8*braid+s*8.7+z*8.6;
      A[k]=inkLevel;A[k+1]=inkLevel-1;A[k+2]=inkLevel+3;A[k+3]=255;
      B[k]=125+21*fiber+53*braid+27*s+z*30;
      B[k+1]=230-19*braid-9*fiber-15*s+6*z;B[k+3]=255;
    }
  }
  ink.putImageData(c,0,0);rib.putImageData(b,0,0);
  const relief=tex(T,rib,'Репс · рубчик и шероховатость',false,true);
  return new T.MeshPhysicalMaterial({
    name:'02 / Чёрная репсовая лента',map:tex(T,ink,'Репс · чередование нитей',true,true),
    side:T.DoubleSide,roughness:.4,roughnessMap:relief,bumpMap:relief,bumpScale:.00278,
    metalness:0,sheen:1,sheenColor:0x5d5161,sheenRoughness:.35,specularIntensity:.279,envMapIntensity:.864
  });
}
// Requested capital DIOR setting, drawn as hairline vectors, never as an
// installed font. Recessed pearlescent silver catches light independently of
// the bridge: R = cotton and impression height, G = roughness, B = silver.
function bridge(T){
  const w=1536,h=512,r=rnd(711),ink=canvas(w,h),data=canvas(w,h),mask=canvas(w,h);
  const letters=new Path2D(
    'M0 0 H39 C75 0 96 17 96 49 C96 78 79 100 41 100 H0 V97 L11 96 Q15 96 15 90 V10 Q15 4 11 4 L0 3Z '+
    'M31 4 V92 Q31 96 36 96 H42 C67 96 78 76 78 50 C78 21 66 4 39 4Z '+
    'M107 0 H151 V3 L142 4 Q137 4 137 11 V89 Q137 96 142 96 L151 97 V100 H107 V97 L116 96 Q121 96 121 89 V11 Q121 4 116 4 L107 3Z '+
    'M211 -2 C241 -2 260 19 260 50 C260 81 239 102 211 102 C182 102 161 82 161 50 C161 18 182 -2 211 -2Z '+
    'M211 2 C191 2 179 19 179 50 C179 81 192 98 211 98 C230 98 242 81 242 50 C242 20 231 2 211 2Z '+
    'M271 0 H313 C337 0 352 7 352 25 C352 38 339 46 323 48 C335 50 341 59 349 73 C358 91 362 96 372 97 V100 H360 C345 100 340 96 332 82 L323 64 Q316 50 305 50 H301 V90 Q301 96 306 96 L316 97 V100 H271 V97 L281 96 Q285 96 285 90 V10 Q285 4 281 4 L271 3Z '+
    'M301 4 V46 H309 C326 46 335 40 335 24 C335 11 328 4 312 4Z');
  mask.save();mask.translate(w/2,h/2);mask.scale(w/43*.078,h/14*.078);mask.translate(-186,-50);
  mask.fillStyle='white';mask.fill(letters,'evenodd');mask.strokeStyle='white';mask.lineWidth=.85;mask.stroke(letters);mask.restore();
  const M=mask.getImageData(0,0,w,h).data;
  const p=ink.createImageData(w,h),l=data.createImageData(w,h),C=p.data,D=l.data;
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
    const s=M[k+3]/255,z=r()-.5;
    const raised=((M[k+3-4*w*4-12]||0)-(M[k+3+4*w*4+12]||0))/255;
    const bevel=(s*3+(M[k+3-12]+M[k+3+12]+(M[k+3-12*w]||0)+(M[k+3+12*w]||0))/255)/7;
    const value=234+z*13-(76+7*Math.sin(x*.022+y*.014))*s+raised*22;
    C[k]=value-s*6;C[k+1]=value-s*2;C[k+2]=value-1+s*6;C[k+3]=255;
    D[k]=178+z*(55-49*s)-bevel*112;
    D[k+1]=239+z*13-166*s;D[k+2]=s*255;D[k+3]=255;
  }
  ink.putImageData(p,0,0);data.putImageData(l,0,0);
  const press=tex(T,data,'DIOR · фольга и рельеф');
  return new T.MeshPhysicalMaterial({name:'02 / Серебряное тиснение DIOR',map:tex(T,ink,'DIOR · печатная форма',true),
    bumpMap:press,bumpScale:.00174,metalnessMap:press,metalness:.85,roughnessMap:press,roughness:.94,
    side:T.FrontSide,envMapIntensity:1.04});
}
window.DSPDiorArt=async function(T,helpers){
  return {...cotton(T),...taffeta(T),ribbon:grosgrain(T),plate:bridge(T),
    title:'Приглашение на показ Dior',
    note:'Эскиз и фатин воссозданы по общему и крупному планам приглашения. Оборот и плашка с серебряным тиснением DIOR показаны как реконструкция.'};
};
})();
