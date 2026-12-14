/* 05 / РОТЕК — Природа совершенства.
 * Local r160, dimensions in millimetres. Nominal sheet size is inferred from
 * plate 60; the registration and 38 wire positions follow catalog-364.jpg.
 * Right handed: X along the binding, Y up, Z facing the visitor. The origin
 * is the axle, not the centre of either page. Each label is a real UV island.
 */
(function(){
  'use strict';
  window.DSPRotek=async function(T,helpers){
    const art=await window.DSPRotekArt(T,helpers);
    const {front,poster,grid,paper,back,edge,wire}=art;
    for(const key of ['front','poster','grid','paper','back','edge','wire']){
      if(!art[key]?.isMaterial)throw new TypeError('Missing Rotek material: '+key);
    }
    const root=new T.Group();root.name='Ротек / перекидной календарь';root.scale.setScalar(.008);
    const W=420,H=266,half=W/2,ring=9.18,wireRadius=.705,pair=1.27;
    const count=12,caliper=.472,air=.049,step=caliper+air,coverStock=.62;
    const gap=1.84,lowest=-gap-H,punch=8.05,slotWidth=5.32,slotHeight=5.45,cutRadius=13.7;
    const pitch=10.12,positions=[];
    for(const sign of [-1,1])for(let i=0;i<19;i++)positions.push(sign*(20.36+i*pitch));
    const point=(x,y,z)=>new T.Vector3(x,y,z);
    function add(mesh,name,parent=root){
      mesh.name=name;parent.add(mesh);return mesh;
    }
    function instances(geo,mat,matrices,name){
      const o=add(new T.InstancedMesh(geo,mat,matrices.length),name);
      matrices.forEach((m,i)=>o.setMatrixAt(i,m));
      o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();o.computeBoundingBox();
      // The viewer owns/disposes the shared geometry on case changes. Instances
      // have a separate GPU buffer in r160; release it at the same time.
      const cleanup=()=>{geo.removeEventListener('dispose',cleanup);o.dispose()};
      geo.addEventListener('dispose',cleanup);
      return o;
    }
    // A continuous outer contour, including a half-moon die cut. The hanger
    // remains visible through the matching notches when the spread lies flat.
    const outline=new T.Shape(),corner=1.15;
    outline.moveTo(-half+corner,-gap);
    outline.lineTo(-cutRadius,-gap);
    for(let i=1;i<=26;i++){
      const a=i*Math.PI/26;outline.lineTo(-cutRadius*Math.cos(a),-gap-cutRadius*Math.sin(a));
    }
    outline.lineTo(half-corner,-gap);outline.quadraticCurveTo(half,-gap,half,-gap-corner);
    outline.lineTo(half,lowest+corner);outline.quadraticCurveTo(half,lowest,half-corner,lowest);
    outline.lineTo(-half+corner,lowest);outline.quadraticCurveTo(-half,lowest,-half,lowest+corner);
    outline.lineTo(-half,-gap-corner);outline.quadraticCurveTo(-half,-gap,-half+corner,-gap);
    outline.closePath();
    for(const x of positions){
      const h=new T.Path(),l=x-slotWidth/2,r=x+slotWidth/2;
      const t=-punch+slotHeight/2,b=-punch-slotHeight/2,a=.63;
      h.moveTo(l+a,t);h.lineTo(r-a,t);h.quadraticCurveTo(r,t,r,t-a);
      h.lineTo(r,b+a);h.quadraticCurveTo(r,b,r-a,b);h.lineTo(l+a,b);
      h.quadraticCurveTo(l,b,l,b+a);h.lineTo(l,t-a);h.quadraticCurveTo(l,t,l+a,t);
      h.closePath();outline.holes.push(h);
    }
    // Single punched die reused for the entire stack. Front and back are
    // independent triangles, not transparent decals on a solid opaque board.
    function die(thickness,moving){
      const geo=new T.ExtrudeGeometry(outline,{depth:thickness,steps:1,
        bevelEnabled:false,curveSegments:2});
      const {position:p,normal:n,uv}=geo.attributes;
      const [face,cut]=geo.groups;let rear=0;
      for(let i=0;i<face.count;i++){
        const reverse=n.getZ(i)<0;if(reverse)rear++;
        const u=.5+p.getX(i)/W,v=(p.getY(i)-lowest)/H;
        // A 180° flip around X reverses V, not U. The top poster must be
        // upright, never mirrored, when viewed above the date matrix.
        uv.setXY(i,!moving&&reverse?1-u:u,moving&&reverse?1-v:v);
      }
      // Microscopic self-occlusion on each independent cut. The tint repeats
      // *per physical leaf* along local z and survives a grazing side view.
      const shades=new Float32Array(p.count*3).fill(1);
      for(let i=cut.start;i<cut.start+cut.count;i++){
        const value=(moving ? .43 : .15)+p.getZ(i)/thickness*(moving ? .55 : .85);
        shades[i*3]=shades[i*3+1]=shades[i*3+2]=value;
        uv.setXY(i,(p.getX(i)+p.getY(i)+H+half)/(W+H),p.getZ(i)/thickness);
      }
      geo.setAttribute('color',new T.BufferAttribute(shades,3));
      geo.clearGroups();geo.addGroup(0,rear,0);geo.addGroup(rear,face.count-rear,1);
      geo.addGroup(cut.start,cut.count,2);geo.computeBoundingBox();geo.computeBoundingSphere();
      return geo;
    }
    // Fibre bump belongs on the broad paper, not the sub-pixel edge of each
    // individual leaf. Mapping a full sheet across ~0.5 mm would cause moiré.
    edge.vertexColors=true;edge.bumpMap=null;
    const stock=die(caliper,false);
    // Each of the twelve leaves has its own side walls, open punches and a
    // small air seam. Tiny trim variations are confined to the free edge.
    const top=add(new T.Mesh(stock,[paper,grid,edge]),'Январь / 01');
    top.position.z=-caliper;
    const inner=[];
    for(let i=1;i<count-1;i++){
      const v=new T.Matrix4().makeScale(1+.00065*Math.sin(i*2.35),1+.00054*Math.cos(i*1.72),1);
      v.setPosition(.035*Math.cos(i),0,-caliper-step*i);inner.push(v);
    }
    const stack=instances(stock,[paper,paper,edge],inner,'Плотные листы / 02–11');
    stack.userData.excludeFromFit=true;
    const last=add(new T.Mesh(stock,[back,paper,edge]),'Оборот / 12');
    last.position.z=-caliper-step*(count-1);
    // The thin laminated cut is visible at a grazing angle through the air
    // channels; there is deliberately no opaque filler block between sheets.
    const hinge=add(new T.Group(),'Поворот вокруг оси Wire-O');
    add(new T.Mesh(die(coverStock,true),[poster,front,edge]),'Обложка / постер',hinge);
    // Twin arcs per punch: a bent length of wire goes through the slot on
    // one side, turns around behind the paper and comes through on the other.
    // Keep the 30° closure sector behind the rear skin of the entire stack.
    const span=.24,stepArc=2*Math.PI-2*span;
    const arc=(a,x)=>point(x,ring*Math.sin(a),-ring*Math.cos(a));
    const path=[];
    for(let i=0;i<=36;i++)path.push(arc(span+stepArc*i/36,-pair));
    const end=arc(2*Math.PI-span,0);
    for(let j=1;j<=7;j++){
      const a=j*Math.PI/8;
      path.push(point(-pair*Math.cos(a),end.y+pair*Math.sin(a),end.z-.20*Math.sin(a)));
    }
    for(let i=36;i>=0;i--)path.push(arc(span+stepArc*i/36,pair));
    const wirePath=new T.CatmullRomCurve3(path,false,'centripetal');
    const paired=new T.TubeGeometry(wirePath,96,wireRadius,9,false);
    const loops=instances(paired,wire,positions.map(x=>new T.Matrix4().makeTranslation(x,0,0)),
      'Wire-O / 38 двойных скоб');
    // Back joining spans run between pairs only, leaving the central notch
    // clear. The paired U-turns sit behind the cover, not on the printed face.
    const bars=[];
    for(const x of positions)if(Math.abs(x)<half-12){
      const mid=x+Math.sign(x)*pitch/2;
      bars.push(new T.Matrix4().makeTranslation(mid,ring*Math.sin(span),-ring*Math.cos(span)));
    }
    const link=new T.CylinderGeometry(wireRadius,wireRadius,pitch-2*pair+.02,9,1,false);
    link.rotateZ(Math.PI/2);
    const links=instances(link,wire,bars,'Wire-O / задние перемычки');
    // A single real hanging rod runs through both runs of Wire-O. Its wire
    // arch is centred on the half-moon; it is not painted onto the calendar.
    const points=[[-86,0,-6.84],[-79,.04,-6.84],[-32,.04,-6.84],[-17,.04,-6.84],
      [-13.6,.24,-6.84],[-11.3,1.42,-6.84],[-10.4,3.8,-6.84]];
    for(let i=0;i<=16;i++){
      const a=Math.PI*i/16;
      points.push([-9.7*Math.cos(a),3.7+9.7*Math.sin(a),-6.84]);
    }
    points.push([10.4,3.8,-6.84],[11.3,1.42,-6.84],[13.6,.24,-6.84],[17,.04,-6.84],
      [32,.04,-6.84],[79,.04,-6.84],[86,0,-6.84]);
    const hook=new T.CatmullRomCurve3(points.map(v=>point(...v)),false,'centripetal');
    add(new T.Mesh(new T.TubeGeometry(hook,156,1.04,12,false),wire),'Центральная петля / ригель');
    // Low-cost contact shadows, confined to the front-facing camera. They are
    // out of the fit bounds and fade in only as the cover lands above the hinge.
    const sw=512,sh=352,map=document.createElement('canvas');
    map.width=sw;map.height=sh;
    const ctx=map.getContext('2d');
    for(const [blur,alpha,y] of [[15,.20,3],[6,.24,2],[2,.15,1]]){
      ctx.filter='blur('+blur+'px)';ctx.globalAlpha=alpha;ctx.fillStyle='#241c17';
      ctx.fillRect(23,27+y,466,298);
    }
    const shadowTex=new T.CanvasTexture(map);shadowTex.colorSpace=T.SRGBColorSpace;
    const shadows=[-1,1].map(s=>{
      const mat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.66,
        depthWrite:false,toneMapped:false,side:T.FrontSide});
      const o=add(new T.Mesh(new T.PlaneGeometry(W*sw/466,H*sh/298),mat),'Контактная тень '+s);
      o.position.set(1.7,(gap+H/2)*s-2.6,-10.65);o.userData.excludeFromFit=true;
      return o;
    });
    function setOpen(p) {
      const t=Math.max(0,Math.min(1,p));
      // A single rigid rotation. At 1, both ink planes are exactly z=0:
      // free edge above, wire at the fold and the grid below, no resting tilt.
      hinge.rotation.x=-Math.PI*t;
      hinge.position.z=.087*(1-t);
      const f=Math.max(0,Math.min(1,(t-.83)/.17));
      shadows[1].visible=f>0;
      shadows[1].material.opacity=.48*f*f*(3-2*f);
    }
    root.userData={
      workId:42,title:art.title||'Природа совершенства',note:art.note||'Реконструкция календаря «Ротек».',
      action:'Перевернуть лист',closeAction:'К обложке',durationMs:1570,frameSamples:32,
      setOpen,fitMargin:.939,
      view:{pitch:-.311,yaw:-.09,roll:-.075,fit:.916},
      openView:{pitch:-.107,yaw:-.05,roll:-.008,fit:.934},
      stage:{ambient:1.04,beams:[
        [-5.7,6.1,7.35,0xfffcf7,1.42],[3.62,-2.16,6.4,0xf5f9ff,.60],
        [2.4,4.55,-4.67,0xfffffb,1.86]
      ]},
      dimensions:{width:W,height:H,leaves:count,caliper,coverStock,wireDiameter:wireRadius*2,
        wirePairs:positions.length,stackThickness:-last.position.z}
    };
    setOpen(0);
    return root;
  };
})();
