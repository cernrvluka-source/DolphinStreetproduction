/* 07 | Philips · Пакет-конверт для платка.
   Edition-specific plates. No remote images, custom fonts, copies of the camera
   plane or alpha-mask decals. All inks are on the textile and the insert alone.
   Reference: assets/archive/clients/philips/philips-paket-platok-{sq,para,collage}.jpg
   and the local philips.svg. The flat repeat and insert wording are reconstructions. */
(()=>{
'use strict';
const S=2048, tau=2*Math.PI;
const PhilipsPath='M33.916,0.476h-5.378v7.008h-5.602V0.476h-5.379v17.661h5.379v-6.982h5.602v6.982h5.378V0.476z M52.619,14.603V0.476h-5.377v17.661h9.727l0.778-3.534H52.619z M43.283,0.476h-5.377v17.661h5.377V0.476z M65.021,0.476h-5.349 v17.661h5.349V0.476z M91.526,4.987c0-0.979,0.947-1.399,2.509-1.399c1.701,0,3.541,0.334,4.795,0.841l-0.444-3.811 C96.989,0.31,95.736,0.11,93.449,0.11c-4.347,0-7.273,1.685-7.273,5.327c0,6.167,8.389,4.935,8.389,7.82 c0,1.095-0.836,1.683-2.79,1.683c-1.781,0-4.514-0.588-6.126-1.4l0.583,4.091c1.618,0.588,3.846,0.87,5.632,0.87 c4.458,0,8.137-1.463,8.137-5.915C100,6.671,91.526,7.795,91.526,4.987 M7.304,13.926c4.961,0,8.134-2.686,8.134-7.171 c0-4.96-3.37-6.755-8.889-6.755C4.377,0,1.617,0.223,0,0.476v17.661h5.382v-4.211H7.304z M76.367,13.926 c5.017,0,8.188-2.602,8.188-7.117c0-4.932-3.397-6.698-8.889-6.698c-2.173,0-4.765,0.112-6.548,0.366v17.661h5.349v-4.211H76.367z M10.144,6.809c0,2.327-1.087,3.926-3.898,3.926H5.382V3.332c0.307-0.022,0.583-0.022,0.863-0.022 C8.892,3.309,10.144,4.598,10.144,6.809 M79.262,6.895c0,2.3-1.144,3.84-3.931,3.84h-0.863V3.446 c0.334-0.024,0.615-0.024,0.863-0.024C78.007,3.422,79.262,4.68,79.262,6.895';
const palette={
  vermilion:'#CF392A', ruby:'#CC183F', fire:'#EC6528',
  gold:'#FFC52E', ochre:'#E89B20', pool:'#0DAEA8',
  deep:'#00796B', green:'#7FAD42', marine:'#087DB9', sky:'#78CFE4'
};
const fill=(g,x,y,w,h,ink)=>{g.fillStyle=ink;g.fillRect(x,y,w,h)};
function surface(side=S){
  const c=document.createElement('canvas');c.width=c.height=side;
  return c.getContext('2d',{alpha:false});
}
function disk(g,x,y,r,ink,outline=null,weight=.02){
  g.beginPath();g.arc(x,y,r,0,tau);
  if(ink){g.fillStyle=ink;g.fill()}
  if(outline){g.strokeStyle=outline;g.lineWidth=weight;g.stroke()}
}
function pen(g,d,ink,line=null,width=.018){
  const path=new Path2D(d);
  if(ink){g.fillStyle=ink;g.fill(path)}
  if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke(path)}
}
function sun(g,cx,cy,R,master=false){
  g.save();g.translate(cx,cy);g.scale(R,R);
  g.lineJoin=g.lineCap='round';
  const sepia='#762D24',hair='#94391E',wine='#A33922',ochre='#DF7920';
  // Traced as 16 straight and 16 alternating tongues. Each ray has an
  // independent second ink on its trailing half, rather than a 3D decal.
  const wave='M-.093 -.93 C-.22 -1.32 .105 -1.5 -.073 -1.83 Q-.225 -2.146 .071 -2.33 Q-.086 -2.12 .065 -1.9 C.291 -1.55 -.022 -1.36 .096 -.928 Z',
    spike='M-.094 -.945 Q-.005 -1.93 0 -2.336 Q.04 -1.81 .092 -.945 Z';
  for(let i=0;i<32;i++){
    g.save();g.rotate(i*tau/32);
    pen(g,i%2?wave:spike,'#FFB932',master?wine:'#B0441B',master?.019:.027);
    pen(g,i%2?'M.012 -.978 C-.14 -1.35 .178 -1.52 -.008 -1.862 Q-.093 -2.04 -.025 -2.133 Q-.014 -2.025 .054 -1.9 C.254 -1.564 -.022 -1.34 .087 -.949 Z':
        'M0 -1.01 L0 -2.168 Q.04 -1.782 .087 -.946 Z',ochre);
    if(master)pen(g,i%2?'M-.053 -1.06 C-.12 -1.36 .097 -1.514 -.088 -1.9':
        'M-.043 -1.088 L-.012 -1.836',null,'#FFE38C',.012);
    g.restore();
  }
  disk(g,0,0,1.016,'#E2811D',wine,master?.027:.04);
  const gold=g.createRadialGradient(-.12,-.16,.045,-.06,-.06,1.2);
  gold.addColorStop(0,'#FFC745');gold.addColorStop(.71,'#F9AB31');gold.addColorStop(1,'#E88D20');
  disk(g,0,0,.98,gold,hair,.011);
  if(master){
    g.save();
    for(let i=0;i<144;i++){
      g.rotate(tau/144);
      g.beginPath();g.moveTo(0,-.974);g.lineTo(-.008,i%4?-.949:-.929);
      g.strokeStyle='#C26020';g.lineWidth=.0065;g.stroke();
    }
    g.restore();
  }
  // Slim secondary brow, double lower-lid line, long nose and Cupid's bow
  // follow the warm monochrome block print seen through the aperture.
  for(const sign of [-1,1]){
    g.save();g.scale(sign,1);
    pen(g,'M.025 -.46 C.263 -.732 .548 -.65 .742 -.438 C.483 -.63 .253 -.623 .025 -.46Z',sepia);
    pen(g,'M.096 -.293 Q.391 -.578 .688 -.304 C.5 -.178 .306 -.139 .096 -.293 Z','#F5A834',sepia,master?.026:.034);
    disk(g,.387,-.322,.094,'#AA4D25',sepia,.021);
    disk(g,.387,-.327,.054,sepia);
    if(master)disk(g,.35,-.355,.018,'#FFCD60');
    pen(g,'M.128 -.226 C.319 -.072 .544 -.117 .692 -.222 M.118 -.364 Q.386 -.607 .642 -.424',null,hair,master?.017:.023);
    pen(g,'M.127 -.19 Q.164 -.111 .195 -.085 M.23 .018 Q.282 .14 .172 .128 C.105 .119 .112 .078 .057 .129',null,sepia,.029);
    pen(g,'M.056 .13 Q.12 .061 .174 .133 Q.114 .109 .057 .15 Z',sepia);
    g.restore();
  }
  pen(g,'M-.003 -.422 C.04 -.269 .012 -.169 -.06 -.072 Q-.148 .044 -.068 .112 Q.017 .206 .089 .111',null,sepia,.031);
  pen(g,'M-.302 .333 Q-.207 .31 -.115 .239 Q-.077 .208 -.007 .266 Q.055 .217 .099 .238 Q.205 .307 .286 .338 Q.204 .332 .134 .411 Q0 .543 -.139 .411 Q-.219 .33 -.302 .333Z','#EE8F25',sepia,.025);
  pen(g,'M-.296 .332 Q-.155 .305 -.011 .347 Q.134 .305 .281 .335 M-.154 .588 Q0 .436 .143 .592',null,sepia,master?.024:.033);
  if(master)pen(g,'M-.114 .626 Q-.015 .525 .103 .625',null,hair,.011);
  g.restore();
}
function star(g,x,y,s,c){
  g.save();g.translate(x,y);g.scale(s,s);
  pen(g,'M0 -1 Q.06 -.088 1 0 Q.06 .09 0 1 Q-.06 .09 -1 0 Q-.06 -.09 0 -1 Z',c);
  g.restore();
}
function tile(g,x,y,w,tone,ornate=true){
  fill(g,x,y,w+.85,w+.85,palette[tone]);
  g.save();g.beginPath();g.rect(x,y,w+.48,w+.48);g.clip();
  if(ornate){
    const l=tone==='gold'||tone==='ochre'?'#D15E24':'#FFE9A1';
    for(let i=0;i<4;i++){star(g,x+w*(i%2?.927:.073),y+w*(i<2?.073:.927),w*.047,l)}
  }
  sun(g,x+w/2,y+w/2,w*.208);
  g.restore();
}
function scarf(){
  const g=surface();g.scale(S/2048,S/2048);
  const square=(a,color)=>fill(g,a,a,2048-2*a,2048-2*a,color);
  square(0,'#65BADD');square(12,'#8BD7E6');square(27,'#70C5E0');
  square(99,'#F9DB86');square(104,'#087DB9');
  // A continuous lapis border crosses the lower letter apertures. The corner
  // panels repeat like the original silk's red / blue / honey blocks.
  const gap=178,step=(2048-gap*2)/6;
  const ring=[
    ['vermilion','gold',null,null,'deep','fire'],
    ['pool',null,null,null,null,'ruby'],
    [null,null,null,null,null,null],
    [null,null,null,null,null,null],
    ['gold',null,null,null,null,'pool'],
    ['ruby','green',null,null,'ochre','deep']
  ];
  for(let j=0;j<6;j++)for(let i=0;i<6;i++)if(ring[j][i])
    tile(g,gap+i*step,gap+j*step,step,ring[j][i]);
  const a=gap+step,span=step*2;
  for(let k=0;k<4;k++){
    const x=a+span*(k%2),y=a+span*(k>>1);
    fill(g,x,y,span+1,span+1,[palette.ruby,palette.gold,palette.deep,palette.pool][k]);
  }
  const ornament='#FFE69D';
  // Register marks of the repeat are replaced with a little eight-point
  // compass rose at the corners, not a second logo.
  for(let side=0;side<4;side++){
    g.save();g.translate(1024,1024);g.rotate(side*tau/4);
    for(let i=-6;i<=6;i++){
      const x=i*41;
      star(g,x,-770,i===0?36:i%2?12:19,'#63CBE0');
      if(i%2)disk(g,x,-646,4,ornament);
    }
    pen(g,'M-239 -646 H-48 M48 -646 H239 M-258 -875 H-28 M28 -875 H258',null,'#66D5E4',3.7);
    star(g,0,-646,25,ornament);star(g,0,-877,12,'#91DCEB');
    star(g,-504,-504,32,ornament);disk(g,-505,-448,5,ornament);
    star(g,-416,-494,11,ornament);star(g,-443,-434,16,ornament);
    g.restore();
  }
  sun(g,1024,1024,240,true);
  g.setLineDash([9,5]);g.strokeStyle='#58ACCB';g.lineWidth=1.5;
  g.strokeRect(17,17,2014,2014);
  return g.canvas;
}
function insert(){
  const g=surface();
  // Draw to 120 x 172 mm, then pack into equal-resolution U/V channels.
  g.scale(S/120,S/172);fill(g,0,0,120,172,'#FFFEFB');
  g.save();g.beginPath();g.rect(0,0,120,86);g.clip();
  const colors=['sky','ruby','gold','vermilion','green','ochre','vermilion','deep','ruby','gold','marine','ruby'];
  for(let j=0;j<3;j++)for(let i=0;i<4;i++)tile(g,i*30,j*30-2,30,colors[j*4+i],false);
  g.restore();
  const line=(t,at,size,color,bold=false)=>{
    g.font=(bold?'700 ':'400 ')+size+'px Arial, Helvetica, sans-serif';
    g.textBaseline='alphabetic';g.fillStyle=color;
    g.fillText(t,8,at,104);
  };
  line('Philips — сила солнца',100.9,9.25,'#0069AB',true);
  line('в ваших руках',111.25,9.25,'#0069AB',true);
  line('С праздником! Пусть даже',125.5,6.3,'#163C57');
  line('в пасмурный день у вас под рукой',133.9,6.3,'#163C57');
  line('будет немного солнца.',142.3,6.3,'#163C57');
  g.save();g.translate(76,157.5);g.scale(.36,.36);
  g.fillStyle='#0079C1';g.fill(new Path2D(PhilipsPath),'evenodd');g.restore();
  return g.canvas;
}
function map(T,canvas,id,color=false,repeats=1){
  const t=new T.CanvasTexture(canvas);t.name='07 / '+id;
  t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
  t.anisotropy=color?8:4;t.generateMipmaps=true;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  if(repeats!==1){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeats,repeats)}
  return t;
}
// The red and green channels of a single atlas supply height and roughness,
// respectively, so even the cut edge and the inner paper share one upload.
function tooth(T,weave=false){
  let n=weave?0xf27a:0xc314;
  const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296-.5};
  const width=512,ctx=surface(width),pixels=ctx.createImageData(width,width);
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const j=4*(y*width+x);
    const warp=weave?Math.sin((x+y%2*.4)*Math.PI*.5)*28+Math.cos(y*Math.PI*.5)*11:0;
    const grain=random()*49+random()*30;
    pixels.data[j]=128+warp+grain;pixels.data[j+1]=222+grain*.39+random()*21;
    pixels.data[j+2]=0;pixels.data[j+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  return map(T,ctx.canvas,weave?'Satin / weave':'Plike / tooth + roughness',false,4);
}
window.DSPPhilipsArt=async function(T,helpers){
  const plike=tooth(T),weave=tooth(T,true);
  const stock=(name,color)=>new T.MeshStandardMaterial({
    name:'07 / '+name,color,roughness:.985,roughnessMap:plike,bumpMap:plike,
    bumpScale:.00057,metalness:0,side:T.DoubleSide});
  const ribbon=new T.MeshPhysicalMaterial({
    name:'07 / Атласная лента 25 мм',color:0xE6A82E,sheen:1,sheenColor:0xFFE082,
    sheenRoughness:.25,roughness:.35,metalness:0,bumpMap:weave,bumpScale:.00032,side:T.DoubleSide});
  const print=map(T,scarf(),'Шёлк / солнечная печать',true);
  const silk=new T.MeshPhysicalMaterial({
    name:'07 / Платок',color:0xFFFFFF,map:print,sheen:1,sheenColor:0xD5C7A9,
    sheenColorMap:print,sheenRoughness:.38,roughness:.45,metalness:0,
    bumpMap:weave,bumpScale:.00043,side:T.DoubleSide});
  const card=stock('Вкладыш / лицевая',0xFFFFFF);
  card.map=map(T,insert(),'Печатный вкладыш',true);
  card.side=T.FrontSide;
  return {
    paper:stock('Plike / лицевая',0xDCE4EC),inside:stock('Plike / оборот',0xCCD8E4),
    edge:stock('Кромка высечки',0x849DB3),ribbon,silk,card,cardBack:stock('Вкладыш / оборот',0xF9F8F3),
    title:'Пакет-конверт для платка',
    note:'Платок просвечивает через высечку в бумаге Plike. Атласная лента шириной 25 мм. Орнамент и раскладка воссозданы по фотографиям. Поздравление на вкладыше написано для этой реконструкции.'
  };
};
})();
