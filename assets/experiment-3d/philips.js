/* Case 07. Millimetre-scale reconstruction of the Philips envelope.
 * No image of the scarf or insert is ever applied to the envelope. */
(() => {
'use strict';
window.DSPPhilips=async function(T,helpers){
  const m=await window.DSPPhilipsArt(T,helpers),V=T.Vector3,pi=Math.PI;
  const root=new T.Group(),W=240,H=240,D=9.4,t=.248;
  root.name='Philips · пакет-конверт';root.scale.setScalar(2.49/W);
  const add=(obj,name,parent=root)=>{obj.name=name;parent.add(obj);return obj};
  const mesh=(geo,mat,name,parent)=>add(new T.Mesh(geo,mat),name,parent);
  const path=points=>new T.Path(points.map(([x,y])=>new T.Vector2(x,y))).closePath();
  const section=(p,l,h)=>{const u=Math.max(0,Math.min(1,(p-l)/(h-l)));return u*u*(3-2*u)};
  function rect(w,h,r=0,x=0,y=0){
    const l=x-w/2,a=x+w/2,b=y-h/2,d=y+h/2,s=new T.Shape();
    s.moveTo(l+r,b);s.lineTo(a-r,b);
    if(r)s.quadraticCurveTo(a,b,a,b+r);
    s.lineTo(a,d-r);if(r)s.quadraticCurveTo(a,d,a-r,d);
    s.lineTo(l+r,d);if(r)s.quadraticCurveTo(l,d,l,d-r);
    s.lineTo(l,b+r);if(r)s.quadraticCurveTo(l,b,l+r,b);
    s.closePath();return s;
  }
  // Extrude in physical units. Only the actual front triangles of the insert
  // carry ink. The back face and die walls use distinct, unprinted materials.
  function panel(shape,w,h,depth,front,back,edge,name,parent=root){
    const g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:false,curveSegments:5});
    const {position:p,normal:n,uv}=g.attributes;
    const cap=g.groups[0].count;
    let rear=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i);
      if(i<cap){
        const reverse=n.getZ(i)<0;if(reverse)rear++;
        uv.setXY(i,.5+(reverse?-x:x)/w,.5+y/h);
      }else uv.setXY(i,(x+y)/w,p.getZ(i)/h);
    }
    g.clearGroups();g.addGroup(0,rear,0);g.addGroup(rear,cap-rear,1);g.addGroup(cap,p.count-cap,2);
    g.translate(0,0,-depth/2);
    return mesh(g,[back,front,edge],name,parent);
  }
  // 16 straight rays and 16 S-shaped ones alternate around a single opening.
  // A rounded end on each ray follows the photographed laser kerf.
  function sun(){
    const pts=[],step=pi/16;
    for(let k=0;k<32;k++){
      const theta=step*k, wave=k%2;
      const pt=(r,b)=>{
        const q=(r-26.9)/35;
        const bend=wave*(1.82*Math.sin(2*pi*q-.27)*Math.sin(pi*q)+1.15*Math.sin(3.15*pi*q));
        return [r*Math.cos(theta)-(b+bend)*Math.sin(theta),r*Math.sin(theta)+(b+bend)*Math.cos(theta)];
      };
      const count=wave?16:3,width=q=>2.04-.83*q;
      for(let j=0;j<=count;j++)pts.push(pt(26.9+34.6*j/count,-width(j/count)));
      for(let j=1;j<5;j++)pts.push(pt(61.5+1.21*Math.sin(j*pi/5),-1.21*Math.cos(j*pi/5)));
      for(let j=count;j>=0;j--)pts.push(pt(26.9+34.6*j/count,width(j/count)));
    }
    return path(pts);
  }
  function word(){
    // Coordinates of the archived Philips wordmark, with the narrow bridges
    // joining both P counters to the sheet, as in the studio's close-up.
    const cuts=[],f=.779;
    const point=(x,y)=>[(x-50)*f,-85.8+(9.25-y)*f];
    const poly=ps=>cuts.push(path(ps.map(([x,y])=>point(x,y))));
    for(const dx of [0,69.12]){
      poly([[dx,.47],[dx+5.37,.08],[dx+5.37,18.14],[dx,18.14]]);
      const s=new T.Path(),pt=(x,y)=>point(x+dx,y);
      s.moveTo(...pt(6.61,0));s.bezierCurveTo(...pt(12.42,0),...pt(15.44,1.84),...pt(15.44,6.78));
      s.bezierCurveTo(...pt(15.44,11.3),...pt(12.25,13.93),...pt(6.61,13.93));
      s.lineTo(...pt(6.61,10.73));s.bezierCurveTo(...pt(9.12,10.73),...pt(10.14,9.1),...pt(10.14,6.81));
      s.bezierCurveTo(...pt(10.14,4.71),...pt(8.97,3.31),...pt(6.61,3.31));s.closePath();cuts.push(s);
    }
    poly([[33.91,.48],[28.54,.48],[28.54,7.48],[22.94,7.48],[22.94,.48],[17.56,.48],[17.56,18.14],[22.94,18.14],[22.94,11.15],[28.54,11.15],[28.54,18.14],[33.91,18.14]]);
    for(const a of [37.91,59.67])poly([[a,.48],[a+5.36,.48],[a+5.36,18.14],[a,18.14]]);
    poly([[47.24,.48],[52.62,.48],[52.62,14.60],[57.75,14.60],[56.97,18.14],[47.24,18.14]]);
    const s=new T.Path(),c=(a,b,d,e,h,i)=>s.bezierCurveTo(...point(a,b),...point(d,e),...point(h,i));
    s.moveTo(...point(91.53,4.99));c(91.53,3.22,95.08,3.04,98.83,4.43);
    s.lineTo(...point(98.39,.62));c(91.23,-.9,86.18,.73,86.18,5.44);
    c(86.18,11.61,94.57,10.37,94.57,13.26);c(94.57,15.45,89.33,15.27,85.65,13.54);
    s.lineTo(...point(86.23,17.63));c(91.98,19.53,100,18.6,100,12.58);
    c(100,6.67,91.53,7.8,91.53,4.99);s.closePath();cuts.push(s);
    return cuts;
  }
  const face=rect(W,H,.44);face.holes.push(sun(),...word());
  const cover=panel(face,W,H,t,m.paper,m.inside,m.edge,'Plike · солнце и PHILIPS');
  cover.position.z=D/2;
  // Interior is in shade even after removing the silk. No second silhouette,
  // alpha mask, shadow lettering or reverse-screened artwork inside the pocket.
  const lining=m.inside.clone();lining.color.multiplyScalar(.39);lining.envMapIntensity=.26;
  const back=panel(rect(W,H,.44),W,H,t,lining,m.paper,m.edge,'Пакет · внутренняя стенка');
  back.position.z=-D/2;
  function bar(width,height,depth,x,y,z,mat,name,parent=root){
    const a=mesh(new T.BoxGeometry(width,height,depth),mat,name,parent);
    a.position.set(x,y,z);return a;
  }

  // The return seam is behind the bag. The stocks are light Plike, not chipboard.
  // The wall spacing models the folded textile; it is not the paper caliper.
  const inset=(y,u)=>(2.2+2.36*section(y,-120,119))*Math.pow(Math.max(0,Math.sin(pi*u)),1.36);
  function fold(name,w,h,sample){
    const g=new T.PlaneGeometry(1,1,w,h),p=g.attributes.position,c=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const [x,y,z,b]=sample(i/w,j/h);
      p.setXYZ(j*(w+1)+i,x,y,z);c.push(b,b,b);
    }
    g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    const mat=m.paper.clone();mat.vertexColors=true;
    return mesh(g,mat,name);
  }
  for(const sign of [-1,1]){
    fold('Мягкий боковой фальц',18,12,(u,v)=>{
      const y=120-240*v;
      return [sign*(119.91-inset(y,u)),y,D*(.5-u),.98-.30*Math.sin(pi*u)**6];
    });
  }
  fold('Подворот у дна',4,18,(x,u)=>[(2*x-1)*(119.91-inset(-120,u)),
    -120-1.9*Math.sin(pi*u),D*(.5-u),.96-.055*Math.sin(pi*u)]);
  // Rounded lower folds visible on the back in the archive photograph.
  // A single second sheet over the glued zone, with a feathered contact seam.
  const seamShape=new T.Shape();seamShape.moveTo(-119.3,-120);
  seamShape.lineTo(119.3,-120);seamShape.lineTo(85.2,-99.1);
  seamShape.quadraticCurveTo(79,-95.4,79,-88);seamShape.lineTo(79,97);
  seamShape.lineTo(-79,97);seamShape.lineTo(-79,-88);
  seamShape.quadraticCurveTo(-79,-95.4,-85.2,-99.1);seamShape.closePath();
  const join=panel(seamShape,W,H,t,m.paper,m.paper,m.edge,'Подклеенный нахлёст');
  join.position.z=-D/2-t-.016;
  for(const sign of [-1,1]){
    const seam=fold('Линия склейки',5,40,(u,v)=>{
      const y=78-197*v,a=Math.max(0,-88-y);
      const x=79+(a<9?a*a*.064:5.184+(a-9)*1.59);
      return [sign*(x+u*2.75),y,-D/2-.5*t-.034,.99-.27*(1-u)**2];
    });
    seam.userData.excludeFromFit=true;
  }
  bar(237,7.5,t,0,115.46,D/2-t-.015,m.inside,'Внутренний подворот у входа');
  // The rear flap pivots about the centre of its roll. A cylindrical paper
  // return shares the same two tangents at every angle, even mid-extraction.
  const R=1.23;
  const flap=add(new T.Group(),'Клапан · ручка');flap.position.set(0,120,-D/2-R);
  const top=new T.Shape();top.moveTo(-119.9,32);top.lineTo(-119.9,-17.7);
  top.quadraticCurveTo(-119.9,-32,-105.6,-32);top.lineTo(105.6,-32);
  top.quadraticCurveTo(119.9,-32,119.9,-17.7);top.lineTo(119.9,32);top.closePath();
  for(const x of [-50.4,50.4])top.holes.push(rect(27.2,3.75,1.68,x,19.8));
  const lid=panel(top,W,64,t,m.inside,m.paper,m.edge,'Клапан с двумя прорезями',flap);
  lid.position.set(0,-32,-R);
  const bridge=fold('Верхняя биговка',1,20,()=>[0,0,0,1]);
  function crease(angle){
    const p=bridge.geometry.attributes.position;
    for(let i=0;i<=20;i++){
      const q=i*(pi-angle)/20;
      for(let k=0;k<2;k++)p.setXYZ(i*2+k,(k?1:-1)*119.9,
        120+R*Math.sin(q),-D/2-R+R*Math.cos(q));
    }
    p.needsUpdate=true;bridge.geometry.computeVertexNormals();bridge.geometry.computeBoundingSphere();
  }
  // Ribbon: a flat swept strip, not a tube. Each 25 mm cross section is
  // normal to the spine. The two ends run through slots to the inside tabs.
  const knots=[
    [-50.4,-12.2,-2.87,0],[-50.4,-12.2,-4.35,0],[-50.4,-12.2,-7.1,0],
    [-50.4,-9.5,-10.3,0],[-50.4,.8,-12.6,.01],[-48.3,13.6,-13.8,.28],
    [-39.6,26.8,-15.7,.18],[-23,36.5,-21,-.03],[16,55.5,-33,-.2],
    [47,70,-39,-.57],[66,77,-39,-1.08],[83,76,-36,-1.21],
    [92,62,-31,-.63],[85,44,-24,.32],[65,27,-19,.62],
    [53,13,-16,.28],[50.4,2,-12.6,.035],[50.4,-9.5,-10.3,0],
    [50.4,-12.2,-7.1,0],[50.4,-12.2,-4.35,0],[50.4,-12.2,-2.87,0]
  ];
  const spline=new T.CatmullRomCurve3(knots.map(([x,y,z])=>new V(x,y,z)));
  const rows=(knots.length-1)*9,cols=8,rib=new T.PlaneGeometry(1,1,cols,rows);
  const frames=[];
  let cross=new V(1,0,0),last=null;
  for(let j=0;j<=rows;j++){
    const tangent=spline.getTangent(j/rows);
    if(last)cross.applyQuaternion(new T.Quaternion().setFromUnitVectors(last,tangent));
    frames.push(cross.clone().normalize());last=tangent;
  }
  let correction=Math.atan2(new V().crossVectors(cross,new V(1,0,0)).dot(last),cross.x);
  if(Math.abs(correction)>pi/2)correction-=Math.sign(correction)*pi;
  const rpos=rib.attributes.position;rpos.setUsage(T.DynamicDrawUsage);
  for(let j=0;j<=rows;j++){
    const f=j/rows,a=f*(knots.length-1),i=Math.min(Math.floor(a),knots.length-2);
    const theta=knots[i][3]+(knots[i+1][3]-knots[i][3])*section(a,i,i+1);
    const center=spline.getPoint(f),dir=spline.getTangent(f);
    const across=frames[j].applyAxisAngle(dir,theta+correction*section(f,.41,.8));
    const normal=new V().crossVectors(dir,across);
    for(let k=0;k<=cols;k++){
      const u=2*k/cols-1;
      const v=center.clone().addScaledVector(across,12.5*u).addScaledVector(normal,(1-u*u)*(.34+.21*Math.sin(f*14)));
      rpos.setXYZ(j*(cols+1)+k,v.x,v.y,v.z);
    }
  }
  rib.computeVertexNormals();
  // Parallel transport avoids the width/normal flip of a projected X frame
  // near the horizontal return. Let the upper part yield with the flap:
  // all points in a row share a rotation, preserving its 25 mm span.
  const baseRibbon = new Float32Array(rpos.array);
  function flexHandle(a){
    for(let j=0;j<=rows;j++){
      const start=j*(cols+1),height=baseRibbon[3*(start+cols/2)+1];
      const bend=-a*1.22*section(height,-7,16),sn=Math.sin(bend),cs=Math.cos(bend);
      for(let k=start;k<=start+cols;k++){
        const y=baseRibbon[3*k+1],z=baseRibbon[3*k+2];
        rpos.setY(k,y*cs-z*sn);rpos.setZ(k,y*sn+z*cs);
      }
    }
    rpos.needsUpdate=true;rib.computeVertexNormals();rib.computeBoundingSphere();
  }
  mesh(rib,m.ribbon,'Золотой атлас · 25 мм',flap).position.z=4.35-R;
  for(const x of [-50.4,50.4])bar(24.8,6.5,.55,x,-14.8,.25,m.ribbon,'Закрепка',flap);

  // Soft contact falloff beneath the return flap on the rear of the
  // envelope. This covers only the fold, never the lettering or the sun.
  const strip=new T.PlaneGeometry(238,20,32,12),base=strip.attributes.position;
  const colours=new Float32Array(base.count*4);
  for(let i=0;i<base.count;i++){
    const x=Math.abs(base.getX(i)),y=base.getY(i);
    const intensity=section(119-x,0,10)*Math.exp(-Math.abs(y-1)*.285);
    colours.set([.07,.12,.17,intensity],4*i);
  }
  strip.setAttribute('color',new T.BufferAttribute(colours,4));
  const ao=mesh(strip,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),
    'Полутень под клапаном');
  ao.rotation.y=pi;ao.position.set(0,55,-D/2-1.7*t);ao.userData.excludeFromFit=true;
  // A continuous two-sided silk surface. UVs remain in material coordinates;
  // the print follows the weave when the rolled hem relaxes after extraction.
  const cloth=add(new T.Group(),'Шёлковый платок');
  const n=72, grid=new T.PlaneGeometry(224,224,n,n);
  const vertices=grid.attributes.position,uv=grid.attributes.uv;
  vertices.setUsage(T.DynamicDrawUsage);
  const rest=new Float32Array(vertices.count*3),free=new Float32Array(rest.length);
  const flutter=new Float32Array(vertices.count);
  const sq=x=>x*x;
  for(let i=0;i<vertices.count;i++){
    const x=uv.getX(i)*2-1,y=uv.getY(i)*2-1,k=3*i;
    const border=section(Math.max(Math.abs(x),Math.abs(y)),.86,1);
    const a=(x*.8+y*.34), b=y*.92-x*.26;
    const fall=section(Math.hypot(x,y),.20,1.14);
    rest[k]=112*x+.46*Math.sin(7.1*y)*fall;
    rest[k+1]=112*y+.53*Math.sin(8.4*x)*fall;
    rest[k+2]=.68*fall*(.74*Math.sin(9*a)+.48*Math.sin(14*b))-.48*border;
    free[k]=132*x+fall*(4.84*Math.sin(6*b+1.2)+2.52*Math.cos(11*y+3*x))-7.4*x*border;
    free[k+1]=132*y+fall*(6*Math.sin(6*a+2.1)+2.35*Math.sin(10*x+5*y))-5.4*y*border;
    free[k+2]=(3.2+6.1*fall)*Math.sin(8*a+.81*Math.sin(5*b))+
      (2+5.7*fall)*Math.cos(6*b-1.35*Math.sin(4*x))+
      fall*(5.4*Math.sin(14*x+3.2*y)+2.5*Math.cos(17*b-2*x))-
      9.2*border*(.59+.41*Math.cos(6*x-3*y))+
      8.6*Math.exp(-sq((b-.63)/.1))*Math.sin(3.5*x);
    flutter[i]=fall*Math.sin(7*x+3*y+.8*Math.sin(y*4));
  }
  m.silk.side=T.DoubleSide;
  mesh(grid,m.silk,'Шёлк · непрерывный принт',cloth);
  const rim=[];
  for(let i=0;i<n;i++)rim.push(i);
  for(let i=0;i<n;i++)rim.push(n+i*(n+1));
  for(let i=0;i<n;i++)rim.push(vertices.count-1-i);
  for(let i=0;i<n;i++)rim.push((n-i)*(n+1));
  const stitches=6,roll=new T.PlaneGeometry(1,1,rim.length,stitches);
  const rp=roll.attributes.position;
  rp.setUsage(T.DynamicDrawUsage);
  for(let j=0;j<=stitches;j++)for(let i=0;i<=rim.length;i++){
    const a=rim[i%rim.length];
    roll.attributes.uv.setXY(j*(rim.length+1)+i,.5+(uv.getX(a)-.5)*(.998-j*.004),.5+(uv.getY(a)-.5)*(.998-j*.004));
  }
  mesh(roll,m.silk,'Шёлк · закруглённая подгибка',cloth);
  function drape(f,wind){
    for(let i=0;i<vertices.count;i++){
      const k=3*i;
      vertices.setXYZ(i,rest[k]+f*(free[k]-rest[k]),rest[k+1]+f*(free[k+1]-rest[k+1]),
        rest[k+2]+f*(free[k+2]-rest[k+2])+wind*flutter[i]);
    }
    for(let j=0;j<=stitches;j++){
      const q=j/stitches*1.16*pi,r=(1.22-.42*f),u=r*Math.sin(q),v=r*(1-Math.cos(q));
      for(let i=0;i<=rim.length;i++){
        const a=rim[i%rim.length],x=uv.getX(a)-.5,y=uv.getY(a)-.5;
        rp.setXYZ(j*(rim.length+1)+i,vertices.getX(a)+(Math.abs(x)===.5?2*x*u:0),
          vertices.getY(a)+(Math.abs(y)===.5?2*y*u:0),vertices.getZ(a)-v);
      }
    }
    for(const g of [grid,roll]){
      g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
    }
  }
  const card=panel(rect(120,172,.72),120,172,.62,m.card,m.cardBack,m.cardBack,'Открытка Philips · 120 × 172');
  const smooth=(p,a=0,b=1)=>{
    const t=Math.max(0,Math.min(1,(p-a)/(b-a)));
    return t*t*t*(10+t*(-15+6*t));
  };
  // One continuous ascending/descending arc per object, offset in time.
  // The card moves to the front only after the cloth has cleared its path.
  const pass=window.DSPPhilipsLaser(T,{cover,contour:face.holes[0],stock:t,paper:m.paper,edge:m.edge,parent:root});
  function setOpen(p){
    const ease=smooth(p),lift=Math.sin(pi*p)**2;
    const unfold=smooth(p,.38,.965),wave=smooth(p,.30,.946);
    const swing=smooth(p,0,.36)-smooth(p,.53,.96);
    flap.rotation.x=.571*swing+.046*ease;
    crease(flap.rotation.x);flexHandle(flap.rotation.x);
    ao.material.opacity=.266-.192*swing;
    ao.position.y=119-64*Math.cos(flap.rotation.x);
    root.rotation.set(.104*lift,-.244*lift,0);
    const crest=(p*3)**2*((1-p)*1.5)**4;
    cloth.position.set(332*smooth(p,.258,.734),252*crest-14*ease,2+46*smooth(p,.284,.474));
    cloth.rotation.set(-.069*unfold,.058*unfold,-.123*unfold);
    drape(unfold,4.6*Math.sin(pi*wave));
    const arc=Math.max(0,p-.064)/.936, forward=smooth(p,.504,.749), settle=smooth(p,.472,.972);
    card.position.set(146*smooth(p,.342,.967),234*Math.sin(pi*arc)**2+30*ease,-3.4+98.5*forward);
    card.rotation.set(-.085*settle,.047*settle,.064*ease);
  }

  // The maximum vertex of a moving object can jump from corner to corner.
  // Follow a continuous, symmetric camera rail through the measured poses,
  // never a feedback loop. Reverse playback therefore retraces the same path.
  function frameTrack(p,frames,rig,extent){
    let sum=0;rig.set(0,0,0);extent.set(0,0,0);
    const count=frames.length-1;
    for(let i=-10;i<=count+10;i++){
      const v=frames[Math.min(count,Math.max(0,i))];
      const weight=Math.exp(-.5*sq((i/count-p)/.059));
      rig.addScaledVector(v.center,-weight);extent.addScaledVector(v.size,weight);sum+=weight;
    }
    const sway=Math.sin(pi*p)**2;
    rig.multiplyScalar(1/sum);extent.multiplyScalar((1+.057*sway)/sum);
    const endpoint=frames[p<.5?0:count],blend=1-smooth(Math.min(p,1-p),0,.176);
    rig.lerp(endpoint.center.clone().negate(),blend);extent.lerp(endpoint.size,blend);
    const from=frames[0].view,to=frames[count].view;
    const mix=k=>from[k]+(to[k]-from[k])*smooth(p);
    return {pitch:mix('pitch'),yaw:mix('yaw'),roll:mix('roll'),fit:mix('fit')};
  }
  function cameraExtent(size,aspect,p){
    const x=size.x/aspect,y=size.y,span=Math.max(x,y),w=.21*span*Math.sin(pi*p)**2;
    return span+(w<1e-7?0:sq(Math.max(0,w-Math.abs(x-y)))/(4*w));
  }
  root.userData={workId:94,title:m.title,note:m.note,
    dimensions:{envelope:[W,H,D],paper:t,ribbon:25,card:[120,172,.62],silk:[224,224]},
    action:'Разложить набор',closeAction:'Собрать набор',setOpen,durationMs:2110,frameSamples:42,
    intro:{setCut:pass.setCut,durationMs:968},frameTrack,cameraExtent,timeCurve:x=>x+.16*x*(1-x)*(2*x-1),
    fitMargin:.944,view:{yaw:-.232,pitch:.242,roll:.018,fit:.89},
    openView:{yaw:-.09,pitch:.16,roll:-.032,fit:.914},
    stage:{ambient:.84,beams:[[-4.6,5.1,6.2,0xfff9ef,1.91],[4.4,2,4.5,0xf0f7ff,.55],[2,4,-3,0xfff6dc,1.35]]}
  };
  setOpen(0);return root;
};
})();