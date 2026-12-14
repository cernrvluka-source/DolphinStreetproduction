/* 07 | One cutting pass, local to the aperture. Uses the sleeve's actual
   millimetre contour. No animated textures on the envelope, no RAF or timers. */
(()=>{
'use strict';
window.DSPPhilipsLaser=function(T,{cover,contour,stock,paper,edge,parent}){
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
  const layer=new T.Group();
  layer.name='07 / Вырубка · проход по контуру';
  layer.visible=false;layer.userData.excludeFromFit=true;
  cover.add(layer); // inherit the exact panel's local axes, including any fold
  function part(geometry,material,name,order){
    const o=new T.Mesh(geometry,material);
    o.name='07 / '+name;o.renderOrder=order;o.userData.excludeFromFit=true;
    layer.add(o);return o;
  }
  const raw=contour.getPoints(5);
  const pts=raw.filter((v,i)=>!i||v.distanceToSquared(raw[i-1])>1e-10);
  if(pts.length>1&&pts[0].distanceToSquared(pts[pts.length-1])<1e-10)pts.pop();
  if(pts.length<3)throw new Error('Empty Philips sun contour');
  const top=pts.reduce((a,v,i)=>v.y>pts[a].y?i:a,0);
  // Start at twelve and proceed clockwise. Do not smooth or resample across a
  // corner: the kerf, its glint and the loose offcut share the exact same edge.
  const du=T.ShapeUtils.isClockWise(pts)?1:-1,n=pts.length;
  const outline=pts.map((v,i)=>pts[(top+du*i+n)%n]);
  const leaf=new T.Shape(outline);leaf.closePath();
  const cutout=new T.ExtrudeGeometry(leaf,{depth:stock,steps:1,bevelEnabled:false,curveSegments:5});
  const {position,uv,normal}=cutout.attributes;
  const surface=stock*.5;
  if(!cover.geometry.boundingBox)cover.geometry.computeBoundingBox();
  const size=cover.geometry.boundingBox.getSize(new T.Vector3());
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i);
    if(Math.abs(normal.getZ(i))>.5)uv.setXY(i,.5+x/size.x,.5+y/size.y);
    else uv.setXY(i,(x+y)/size.x,position.getZ(i)/size.y);
  }
  cutout.translate(0,0,-surface);
  const releaseMaterials=[paper,edge].map(source=>{
    const finish=source.clone();
    finish.side=T.FrontSide;finish.transparent=true;finish.depthWrite=false;
    return finish;
  });
  const piece=part(cutout,releaseMaterials,'Отделяемый фрагмент Plike',40);

  // Local-space strip with miter-limited joins. LineBasicMaterial would only
  // give us one device pixel, irrespective of the selected magnification.
  const arc=[0],sides=[],positions=[],coords=[],indices=[];
  for(let i=0;i<n;i++){
    const a=outline[i],b=outline[(i+1)%n],len=a.distanceTo(b);
    arc.push(arc[i]+len);sides.push(new T.Vector2((a.y-b.y)/len,(b.x-a.x)/len));
  }
  const total=arc[n],halfWidth=2.85;
  for(let i=0;i<=n;i++){
    const p=outline[i%n],out=sides[i%n];
    const axis=sides[(i+n-1)%n].clone().add(out).normalize();
    axis.multiplyScalar(halfWidth/Math.max(.66,axis.dot(out)));
    for(const sign of [-1,1]){
      positions.push(p.x+sign*axis.x,p.y+sign*axis.y,surface+.083);
      coords.push(arc[i],sign);
    }
    const a=i*2;if(i<n)indices.push(a,a+2,a+1,a+1,a+2,a+3);
  }
  const strip=new T.BufferGeometry();
  strip.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  strip.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  strip.setIndex(indices);
  const uniforms={tip:{value:0},ink:{value:1},heat:{value:1}};
  const line=part(strip,new T.ShaderMaterial({
    transparent:true,depthTest:true,depthWrite:false,uniforms,toneMapped:false,
    vertexShader:'varying vec2 pathPos; void main(){pathPos=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:[
      'varying vec2 pathPos; uniform float tip; uniform float ink; uniform float heat;',
      'void main(){',
      '  float behind=tip-pathPos.x; if(behind<0.0)discard;',
      '  float d=abs(pathPos.y);',
      '  float tail=heat*(1.0-smoothstep(0.0,148.0,behind));',
      '  float hot=heat*(1.0-smoothstep(0.0,46.0,behind));',
      '  float slit=1.0-smoothstep(.048,.22,d);',
      '  float ember=1.0-smoothstep(.08,.98,d);',
      '  vec3 c=mix(vec3(.085,.052,.041),vec3(1.,.313,.032),tail);',
      '  c=mix(c,vec3(1.,.875,.58),hot*slit);',
      '  gl_FragColor=vec4(c,ink*max(.91*slit,.61*tail*ember));',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  }),'Контур · остывающий срез',41);

  // A local, softly feathered glint. Its width is in millimetres, not screen
  // space, so it remains on the paper when the camera is tilted or zoomed.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
  for(const [at,color] of [[0,'#fffefa'],[.11,'#ffffe8'],[.17,'#ffecb7'],[.21,'#ffb44fd9'],
      [.36,'#ff942952'],[.63,'#ffaf3c1f'],[1,'#ffbd6500']])g.addColorStop(at,color);
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  const glow=new T.CanvasTexture(canvas);glow.colorSpace=T.SRGBColorSpace;
  const point=part(new T.PlaneGeometry(19,19),new T.MeshBasicMaterial({
    map:glow,transparent:true,depthWrite:false,toneMapped:false
  }),'Свет в точке реза',42);
  function setCut(p,active=false){
    layer.visible=!!active&&p>0&&p<.989&&!reduced?.matches;
    if(!layer.visible)return;
    const turn=clamp((p-.07)/.664),s=total*turn;
    const loose=ease(p,.737,.987),ink=ease(p,.052,.086)*(1-ease(p,.772,.898));
    const hot=ease(p,.04,.075)*(1-ease(p,.736,.798));
    const opacity=ease(p,0,.07)*(1-ease(p,.799,.985));
    for(const m of releaseMaterials)m.opacity=opacity;
    piece.position.set(6.8*loose,-4.1*loose,.018+15*loose);
    piece.rotation.set(.145*loose,-.069*loose,-.055*loose);
    piece.visible=opacity>.001;
    line.visible=ink>.001;point.visible=hot>.001;
    if(!line.visible&&!point.visible)return;
    let lo=0,hi=n;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(arc[mid]<=s)lo=mid;else hi=mid}
    const a=outline[lo],b=outline[(lo+1)%n],k=(s-arc[lo])/(arc[lo+1]-arc[lo]);
    point.position.set(a.x+k*(b.x-a.x),a.y+k*(b.y-a.y),surface+.19);
    point.material.opacity=hot;
    strip.setDrawRange(0,6*(lo+1));
    uniforms.tip.value=s;uniforms.ink.value=ink;uniforms.heat.value=hot;
  }
  return {setCut};
};
})();
