/* 01 · TNT / «Турандот». Offline printing plates, in sheet coordinates.
 * Main registration: straightened catalog-048.jpg (PDF p10 / xref 182).
 * Contour and ink details: catalog-047.jpg (180), selection/1.jpg and
 * the three studio tnt_turandot views. No photograph is a texture.
 * The four TNT paths on the requested reconstructed fixing medallion
 * are from the studio's own archive/clients/tnt/tnt.svg. */
(()=>{
'use strict';
const S=2048,TNT=["M28.256,22.508c0.264,0,0.479,0.209,0.479,0.481v3.1c0,0.27-0.216,0.492-0.479,0.492h-3.48 c-0.438,0-0.887-0.07-0.887-0.07v12.276c0,0.27-0.22,0.49-0.485,0.49h-3.78c-0.267,0-0.46-0.221-0.46-0.49V26.511 c0,0-0.349,0.062-0.714,0.07h-3.679c-0.266,0-0.481-0.222-0.481-0.492v-3.1c0-0.272,0.216-0.481,0.481-0.481H28.256z","M92.225,22.496c0.256,0,0.475,0.221,0.475,0.484v3.103c0,0.268-0.219,0.488-0.475,0.488h-3.486 c-0.455,0-0.91-0.069-0.91-0.069v12.28c0,0.267-0.203,0.486-0.48,0.486h-3.77c-0.262,0-0.473-0.22-0.473-0.486V26.504 c0,0-0.346,0.063-0.707,0.07h-3.672c-0.26,0-0.48-0.221-0.48-0.488v-3.104c0-0.262,0.221-0.484,0.48-0.484h13.496v-0.002H92.225z","M85.479,44.83c-7.697,0-13.951-6.423-13.951-14.326c0-7.894,6.254-14.328,13.951-14.328 c7.693,0,13.961,6.435,13.961,14.328C99.439,38.407,93.174,44.83,85.479,44.83 M53.487,44.83c-7.693,0-13.951-6.423-13.951-14.326 c0-7.894,6.259-14.328,13.951-14.328c7.714,0,13.974,6.435,13.974,14.328C67.461,38.407,61.201,44.83,53.487,44.83 M21.516,44.83 c-7.698,0-13.956-6.423-13.956-14.326c0-7.894,6.258-14.328,13.956-14.328c7.684,0,13.957,6.435,13.957,14.328 C35.471,38.407,29.2,44.83,21.516,44.83 M85.479,12.009c-6.945,0-12.984,4.056-15.998,9.976c-3.006-5.92-9.035-9.976-15.992-9.976 c-6.935,0-12.989,4.056-15.981,9.976c-3.004-5.92-9.054-9.976-15.991-9.976c-9.945,0-18.016,8.295-18.016,18.495 c0,10.2,8.071,18.486,18.013,18.486c6.938,0,12.986-4.051,15.991-9.979c2.992,5.93,9.047,9.979,15.982,9.979 c6.955,0,12.986-4.051,15.992-9.979c3.016,5.93,9.055,9.979,15.998,9.979c9.934,0,18.023-8.287,18.023-18.486 C103.5,20.305,95.41,12.009,85.479,12.009","M60.463,22.186c0.291,0,0.494,0.233,0.494,0.498v15.629c0,0.273-0.215,0.486-0.477,0.486h-3.16 c-0.18,0-0.41-0.117-0.527-0.266c0,0-5.719-7.962-5.857-8.162c-0.182-0.279-0.388-0.765-0.388-0.765v8.707 c0,0.272-0.21,0.487-0.475,0.487h-3.558c-0.263,0-0.486-0.215-0.486-0.487v-15.63c0-0.265,0.223-0.49,0.486-0.49h3.157 c0.177,0,0.415,0.117,0.523,0.281c0,0,5.632,7.82,5.856,8.165c0.189,0.267,0.393,0.757,0.393,0.757v-8.713 c0-0.265,0.209-0.49,0.482-0.49C56.928,22.194,60.236,22.186,60.463,22.186"];
const BLACK='#100E0D',ORANGE='#D95B26',BRONZE='#B85328',RUST='#762414',FOIL='#DFE1E3';
function canvas(side,h=side){
  const c=document.createElement('canvas');c.width=side;c.height=h;
  return c.getContext('2d',{alpha:false});
}
function tex(T,g,name,color=false,repeat=1){
  const t=new T.CanvasTexture(g.canvas);
  t.name='01 / '+name;t.anisotropy=16;
  t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  if(repeat!==1){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat)}
  return t;
}
const seeded=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296-.5};
// Three registered plates. Raw linear R/B = iridescence/metal coverage;
// one R height plane and a G roughness plane share a second data texture.
// A common 2D transform avoids fringe pixels on the engraved lines.
function plates(w,h,base,size=S){
  const art=canvas(size),foil=canvas(size),grain=canvas(size);
  const stack=[art,foil,grain];
  for(const g of stack){g.scale(size/w,size/h);g.lineCap='round';g.lineJoin='round'}
  function mark(d,ink=FOIL,stroke=0,rule='nonzero'){
    const path=typeof d==='string'?new Path2D(d):d,metal=ink===FOIL;
    const finishes=[ink,metal?'#FFFFFF':'#000000',metal?'#C32600':ink===BLACK?'#64F500':'#78C900'];
    for(let i=0;i<3;i++){
      const g=stack[i];
      if(stroke){g.strokeStyle=finishes[i];g.lineWidth=stroke;g.stroke(path)}
      else {g.fillStyle=finishes[i];g.fill(path,rule)}
    }
  }
  function dot(x,y,r,ink){const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);mark(p,ink)}
  function pair(draw){
    draw();for(const g of stack){g.save();g.translate(w,0);g.scale(-1,1)}draw();
    for(const g of stack)g.restore();
  }
  function transform(x,y,s){for(const g of stack){g.translate(x,y);g.scale(s,s)}}
  const ground=new Path2D();ground.rect(0,0,w,h);mark(ground,base);
  return {art,foil,grain,mark,dot,pair,transform};
}
function opera(){
  // 200×246, punch centres (60,113) and (140,113). The paper dies themselves
  // cut through the entire silver field: there are no painted eye circles.
  const a=plates(200,246,ORANGE),{mark,pair}=a;
  pair(()=>{
    // Black theatre pigment on the temples, the brow and the inward flares.
    mark('M-8 39 L21 45 C33 47 40 48 45 60 C51 75 55 81 70 88 C48 66 48 39 52 11 C73 33 76 51 79 74 L84 85 L80 101 C77 116 75 127 72 135 C63 146 48 142 30 127 L21 120 Q12 113 12 78 Q9 86 5 90 C18 108 16 145 26 170 L21 179 Q27 200 47 224 L-8 222Z',BLACK);
    mark('M9 43 Q22 46 32 50 C46 55 42 79 71 88 C52 72 45 54 52 10 L32 7Z');
    // Little forked vermilion crest above each eye, with a notched tip.
    mark('M15 57 C20 51 29 54 35 61 C47 75 55 87 73 93 C55 92 44 79 35 70 Q32 66 31 66 L34 74 Q26 66 14 67 Q18 64 22 60 Q25 58 16 59 Q13 59 15 57Z',ORANGE);
    mark('M22 62 Q23 58 25 59 L30 64 Q25 62 22 62Z',BLACK);
    // Silver eye field, eyelash curl and the small triangular black accent.
    mark('M12 72 C13 65 28 76 39 82 Q57 94 72 96 C81 96 79 116 73 127 Q65 144 51 137 Q39 132 22 119 Q13 112 13 80 Q11 73 12 72Z');
    mark('M13 78 C14 92 13 117 23 119 Q25 115 30 110 C37 103 31 81 21 83 C13 84 16 101 19 103 C22 105 24 101 22 98 Q19 90 23 91 C29 91 29 111 22 112 C15 113 15 91 13 78Z',BLACK);
    mark('M37.2 116 Q40.7 113 44.6 113.1 Q44.6 117.1 46.5 120 Q40.6 118.3 37.2 116Z',BLACK);
    // A continuous black keyline below the silver field, curling into the nose.
    mark('M54 138 C62 140 70 135 75 129 C79 119 89 119 92 127 C96 136 93 151 93 158 L90.5 158 C92 135 90 128 85 128 C77 128 75 147 70 158 Q65 171 48 168 L35 166 Q29 165 32 186 C25 169 31 156 37 158 Q55 162 60 160 C69 156 72 145 76 133 Q67 146 54 138Z',BLACK);
  });
  // Silver forehead spear outlined in velvet black.
  mark('M77 88 C82 54 87 15 94 5 Q100 -3 106 5 C113 15 118 54 123 88 C125 100 116 100 110 93 Q104 86 100 70 Q96 86 90 93 C84 100 75 100 77 88Z',BLACK);
  mark('M83 90 C85 67 93 17 98 7 Q100 3 102 7 C107 17 115 67 117 90 C117 102 107 83 100 57 C93 83 83 102 83 90Z');
  // Mouth: a black beard occupies the bottom; the terracotta negative
  // shape stays open beneath the upward curl of the silver moustache.
  mark('M61 187 C65 196 89 219 100 211 C111 219 135 196 139 187 C152 201 143 241 123 249 H77 C57 241 48 201 61 187Z',BLACK);
  pair(()=>{
    mark('M86 162 C81 174 72 181 62 176 C51 166 32 176 42 204 Q51 229 79 243 Q58 223 56 205 Q51 184 65 184 C81 184 88 174 91 163Z',BLACK);
  });
  mark('M100 161 C95 160 91 153 85 155 C78 156 77 164 83 164 C85 164 88 160 90 163 C86 176 72 182 62 178 C48 172 38 180 44 201 C50 224 66 236 77 242 C61 228 57 202 59 195 Q60 186 68 188 C80 188 95 192 100 200 C105 192 120 188 132 188 Q140 186 141 195 C143 202 139 228 123 242 C134 236 150 224 156 201 C162 180 152 172 138 178 C128 182 114 176 110 163 C112 160 115 164 117 164 C123 164 122 156 115 155 C109 153 105 160 100 161 Z');
  pair(()=>{
    mark('M70 228 Q87 240 93 235 Q94.6 233.9 91.2 232.1 C87.8 230.3 85.6 230.8 85.5 232 C82.3 234.2 81.7 229.5 84.9 228.9 C90.2 227.3 98.3 232.8 96.2 236.2 Q92 243 70 228Z');
  });
  return a;
}
function butterfly(){
  // 168×240. The pointing leaf in the middle and the two broad lobes
  // surround the matching Bézier eye openings in the physical stock.
  const a=plates(168,240,BRONZE),{mark,dot,pair}=a;
  pair(()=>{
    // Dark echo below the wing is ink, not part of the transfer foil.
    mark('M84 113 C96 132 104 156 121 157 Q141 154 148 133 L153 106 Q163 106 159 131 Q155 170 142 169 Q126 183 107 163 Q95 140 84 129 Z',RUST);
    [[111,163,1.1],[116.5,166.4,1.35],[124.9,168.3,2.4],[133.2,165.5,1.25],[142.4,161.5,2.55],[148.3,156.1,1.1],[152,149.4,1.44],[154.8,142.1,.95],[155.4,137,.86]].forEach(([x,y,r])=>dot(x,y,r,BRONZE));
    // Scalloped silver edge and the wing's upper and lower lobes.
    mark('M84 82 C97 60 109 45 139 31 Q142 38 146 43 Q151 49 149 57 Q156 64 154 76 Q160 85 155 94 C152.5 99 154 100 152 104 Q159 115 152 119 Q157 137 150 140 Q146 141 143 139 C140 151 131 163 118 158 C104 154 99 135 87 118 Q87 99 84 82 Z');
    // The asymmetric fork in each vein was traced once then reflected.
    mark('M87 102 Q96.3 91 102.2 84.6 Q126 63 137 70 Q124.5 69.6 105 84.3 Q125.3 66 137.4 54.2 Q133 64 121.8 70.7 Q112.3 77.4 101.8 87.6 Q97.6 92.5 87 102Z',BRONZE);
    mark('M94.4 94 C110.4 76.4 105.9 58.2 117.8 46.4 C110 56 110.9 67.2 106.3 75.4 Q115.4 63.2 119.6 60.2 C111 72.6 101.5 87.4 94.4 94Z',BRONZE);
    mark('M95.2 93.3 Q112.6 88.5 124.3 81.5 Q120 86.3 110 89 Q133.4 94.7 143.8 84.5 C137.8 94 126 95.1 109 89.9 Q99.8 92.2 95.2 93.3Z',BRONZE);
    mark('M119.7 72.7 Q131 69.2 145.4 71.8 Q136.3 67.2 120.5 71.9 Z',BRONZE);
    // Printed dots in the foil include the pin point high on each wing and
    // the fan of larger drops below each cut. They are NOT extra perforations.
    [[136.1,39.6,1.02],[108.4,143.5,1.15],[114,149.3,1.65],[124.7,153.3,2.95],[135.2,147.9,2.27],[145.1,135.2,1.18],[149.5,127.6,1.79],[149.1,119.7,.92]].forEach(([x,y,r])=>dot(x,y,r,BRONZE));
    // The hairline antenna is dark copper on orange, not holographic.
    mark('M84 74 C84 58 94 47 107 40 C124 31 121 22 106 20 C100 19 99 24 104 27 C97 23 100 18 105 18.5 C124 20.2 126 31.1 108 41.3 C94 48.8 86.1 59.4 84 74Z',RUST);
  });
  mark('M82 77 Q83.7 74.4 86 77 Q91 109 89.2 120 L84 135 L78.8 120 Q77 110 82 77Z',RUST);
  dot(84,74.9,2.85,RUST);
  mark('M57 198.2 Q70 194 83.8 199.7 Q95.8 194.5 110.4 198.1 C101.3 202.9 96.3 215.2 84.4 215.2 C73 215.2 66.6 204.1 57 198.2Z',RUST);
  return a;
}
function medallion(){
  const p=plates(38,38,'#793420',512);
  const k=27/100;
  p.transform(19-53.5*k,19-30.5*k,k);
  for(const path of TNT)p.mark(path,FOIL,0,'evenodd');
  return p;
}
function finish(T,p,name,seed,subdued=false){
  const n=p.art.canvas.width,rng=seeded(seed);
  const metal=p.foil.getImageData(0,0,n,n),M=metal.data;
  const stock=p.grain.getImageData(0,0,n,n),B=stock.data;
  const ax=new Float32Array(n),ay=new Float32Array(n);
  for(let j=0;j<n;j++){
    const v=j/n;
    ax[j]=.115*Math.sin(v*27+seed*.01)+.071*Math.sin(v*8);
    ay[j]=.16*Math.sin(v*13-.88)+.38*v;
  }
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
    const gum=M[k]/255,t=rng(),speck=rng();
    // Two bands of irregular grain in the cellulose, finer scatter in foil.
    // R/B of M are untouched coverage; G alone stores optical thickness.
    M[k+1]=255*(.285+ax[x]+ay[y]+.088*t+.059*speck);
    B[k]+=(1-.52*gum)*(51*t+39*speck);
    B[k+1]+=10*t*(1-gum);
  }
  p.foil.putImageData(metal,0,0);p.grain.putImageData(stock,0,0);
  const m=tex(T,p.foil,name+' · маска / плёнка'),r=tex(T,p.grain,name+' · бумага / рельеф');
  const material=new T.MeshPhysicalMaterial({
    name:'01 / '+name,map:tex(T,p.art,name+' · векторная печать',true),
    color:0xffffff,metalness:.95,metalnessMap:m,roughness:.15,roughnessMap:r,
    iridescence:1,iridescenceIOR:1.7,iridescenceThicknessRange:[150,550],
    iridescenceMap:m,iridescenceThicknessMap:m,bumpMap:r,bumpScale:.00125,
    specularIntensity:.238,envMapIntensity:1.045
  });
  // WebGLRenderer r160's native thin-film Fresnel is retained. The local
  // grating redirects only the light on silver, never on the matte ground.
  // View angle and optical thickness drive the colour; there is no timer.
  material.customProgramCacheKey=()=>subdued?'DSP-TNT-seal-1':'DSP-TNT-print-1';
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',[
        'vec2 stock=texture2D(roughnessMap,vRoughnessMapUv).rg;',
        'float roughnessFactor=stock.g*(roughness/.15);'
      ].join('\n'))
      .replace('#include <opaque_fragment>',[
        'if(material.iridescence>.002){',
        '  vec3 eye=normalize(vViewPosition);',
        '  vec2 slope=normal.xy-eye.xy;',
        '  float film=(material.iridescenceThickness-150.0)/400.0;',
        '  float u=vMapUv.x; float v=vMapUv.y;',
        '  float a=1.19*slope.x-.88*slope.y+.38*v+.28*film;',
        '  float band=smoothstep(.35,.99,.5+.5*cos(6.283185*(a-.294)));',
        '  float hue=.51+.85*slope.x+.70*slope.y+.49*film+.41*v-.147*u;',
        '  vec3 spectral=.5+.5*cos(6.283185*(hue+vec3(0.,-.33333,.33333)));',
        '  float scatter=clamp(1.+(stock.r-.765)*.85,.86,1.14);',
        '  float light=dot(reflectedLight.indirectSpecular+reflectedLight.directSpecular,vec3(.2126,.7152,.0722));',
        '  float glint=(.51+.27*min(light,1.2))*scatter;',
        '  vec3 tint=mix(vec3(.919,.934,.957),spectral,band*'+(subdued?'.20':'.70')+');',
        '  vec3 filmLight=tint*glint*(.84+.32*band);',
        '  outgoingLight=mix(outgoingLight,outgoingLight*(.56-.24*band)+filmLight,material.iridescence);',
        '}',
        '#include <opaque_fragment>'
      ].join('\n'));
  };
  return material;
}
// Long fine continuous fibres in the local V direction of both dowels.
function wood(T){
  const w=256,h=2048,ctx=canvas(w,h),relief=canvas(w,h);
  const img=ctx.createImageData(w,h),co=img.data,bump=relief.createImageData(w,h);
  const rand=seeded(71);
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
    const u=x/w*Math.PI*2,v=y/h;
    const wave=u+.04*Math.sin(v*8+u)+.038*Math.sin(v*3)+.011*Math.sin(v*29+u*2);
    const pore=Math.sin(wave*41-.4*Math.cos(u*6+v*6));
    const swirls=4.2*Math.sin(wave*9)+3.6*Math.cos(wave*17)+3.8*Math.sin(wave*23);
    const fiber=swirls-17*Math.pow(Math.max(0,pore),8)+rand()*8;
    co[k]=231+fiber*.78;co[k+1]=201+fiber;co[k+2]=163+fiber*1.04;co[k+3]=255;
    bump.data[k]=117+fiber*2;bump.data[k+3]=255;
  }
  ctx.putImageData(img,0,0);relief.putImageData(bump,0,0);
  return new T.MeshStandardMaterial({name:'01 / Светлое дерево',map:tex(T,ctx,'Шпон · волокна',true),
    roughness:.7,metalness:0,bumpMap:tex(T,relief,'Шпон · поры'),bumpScale:.00031});
}
window.DSPTNTArt=async function(T,helpers){
  const left=finish(T,opera(),'Китайская опера',11);
  const right=finish(T,butterfly(),'Крылья бабочки',183);
  const pad=finish(T,medallion(),'Серебряное клеймо TNT',128,true);
  const paper=canvas(512),rnd=seeded(1101),p=paper.createImageData(512,512);
  for(let i=0;i<p.data.length;i+=4){p.data[i]=127+rnd()*72;p.data[i+1]=226+rnd()*29;p.data[i+3]=255}
  paper.putImageData(p,0,0);const tooth=tex(T,paper,'Картон · фактура',false,4);
  const board=(name,color)=>new T.MeshStandardMaterial({
    name:'01 / '+name,color,roughness:.95,roughnessMap:tooth,bumpMap:tooth,bumpScale:.0011
  });
  return {left,right,back:board('Оборот',0x943F24),edge:board('Кромка высечки',0x773620),wood:wood(T),pad,
    title:'Маски к опере «Турандот»',
    note:'Рисунок обеих масок воссоздан по фотографиям. Оборот, круглые крепления с логотипом TNT и переливы серебряной фольги — цифровая реконструкция.'};
};
})();
