/* 08 · Standard Bank · 2008. Approximated working dimensions (mm) from the
   photographed desk tent, not a manufacturer’s die line. +X along the wire,
   +Y up and +Z toward the viewer. Every part shares the actual binding axis. */
(function(){
  'use strict';
  window.DSPStandard=async function(T,helpers){
    const art=await window.DSPStandardArt(T,helpers);
    for(const key of ['front','jan','back','base','paper','edge','wire']){
      if(!art[key]?.isMaterial)throw new TypeError('Missing Standard Bank material: '+key);
    }
    const {front,jan,back,base,paper,edge,wire}=art;
    const root=new T.Group();root.name='Standard Bank / 2008';root.scale.setScalar(2.92/240);
    const W=240,H=171,B=188,angle=.319,gap=2.52,hinge=2.69,board=1.58;
    const leaf=.308,air=.046,step=leaf+air,leaves=12,cover=.455,baseFace=board/2;
    const backLeaf=baseFace+.093+leaf/2,janZ=backLeaf+(leaves-1)*step;
    const coverZ=janZ+(leaf+cover)/2+.082;
    const count=26,pitch=9.12,pair=1.146,radius=8.43,gauge=.493;
    const holes=Array.from({length:count},(_,i)=>(i-(count-1)/2)*pitch);
    const pi=Math.PI,vec=(x,y,z)=>new T.Vector3(x,y,z);
    const add=(parent,obj,name)=>{obj.name=name;parent.add(obj);return obj};
    const group=(name,rx)=>{const o=add(root,new T.Group(),name);o.rotation.x=rx;return o};
    function instances(parent,shape,materials,transforms,name){
      const o=add(parent,new T.InstancedMesh(shape,materials,transforms.length),name);
      transforms.forEach((mat,i)=>o.setMatrixAt(i,mat));
      o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();
      // The two outer pieces define the fit. No per-frame scans of inner copies.
      o.userData.excludeFromFit=true;
      function done(){shape.removeEventListener('dispose',done);o.dispose()}
      shape.addEventListener('dispose',done);
      return o;
    }
    const face=group('Передняя грань',-angle),rear=group('Задняя грань',angle);
    const flip=group('Переворот через Wire-O',-angle);
    function round(target,x,y,w,h,r){
      const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2;
      target.moveTo(a+r,d);target.lineTo(b-r,d);target.quadraticCurveTo(b,d,b,d-r);
      target.lineTo(b,c+r);target.quadraticCurveTo(b,c,b-r,c);
      target.lineTo(a+r,c);target.quadraticCurveTo(a,c,a,c+r);
      target.lineTo(a,d-r);target.quadraticCurveTo(a,d,a+r,d);target.closePath();
      return target;
    }
    // The same real punches continue through both boards, the cover and
    // the twelve leaves. z=0 is the mid-plane; UV zero stays at the foot.
    function die(h,start,caliper){
      const outline=round(new T.Shape(),0,-start-h/2,W,h,.36);
      for(const x of holes)outline.holes.push(round(new T.Path(),x,-7.47,4.44,4.8,.96));
      const g=new T.ExtrudeGeometry(outline,{depth:caliper,bevelEnabled:false,curveSegments:2,steps:1});
      const {position:p,normal:n,uv}=g.attributes,[sheet,cut]=g.groups;
      const shades=new Float32Array(p.count*3).fill(1);let reverse=0;
      for(let i=0;i<sheet.count;i++){
        const back=n.getZ(i)<0;
        if(back)reverse++;
        uv.setXY(i,.5+(back?-1:1)*p.getX(i)/W,1+(p.getY(i)+start)/h);
      }
      for(let i=cut.start;i<cut.start+cut.count;i++){
        const level=p.getZ(i)/caliper;
        const colour=(caliper===leaf ? .165 : caliper===cover ? .36 : .70);
        const shade=colour+(1-colour)*level;
        shades.fill(shade,i*3,i*3+3);
        uv.setXY(i,(p.getX(i)+p.getY(i)+W/2+h+start)/(W+h),level);
      }
      g.translate(0,0,-caliper/2);
      g.setAttribute('color',new T.BufferAttribute(shades,3));
      g.clearGroups();g.addGroup(0,reverse,0);g.addGroup(reverse,sheet.count-reverse,1);
      g.addGroup(cut.start,cut.count,2);g.computeBoundingBox();g.computeBoundingSphere();
      return g;
    }
    edge.vertexColors=true;
    edge.bumpMap=null; // a full-sheet texture across .3 mm of cut paper causes moiré
    // A continuous paper wrap over the top fold and both lower joints. The
    // scores and the little inward fold on the foot remain visible from the end.
    // The white stock inside the tent receives far less light at the apex,
    // creases and closed centre than at its open sides. Two small irradiance
    // fields multiply the paper; no baked marks are put on the printed faces.
    function bounce(bottom){
      const map=document.createElement('canvas');map.width=256;map.height=128;
      const ctx=map.getContext('2d'),data=ctx.createImageData(256,128);
      for(let j=0;j<128;j++)for(let i=0;i<256;i++){
        const x=Math.min(i,255-i)*W/256,v=1-j/127;
        const inner=1-Math.exp(-x/(bottom?35:8+46*(1-v)));
        const near=Math.abs(v-.5)/.40;
        const level=bottom?(v<.044 ? .95 : .707-.344*inner-.151*Math.min(1,near**5)
          -.047*Math.exp(-Math.abs(near)*32)):
          .83-.10*v-(.375+.128*v)*inner-.184*Math.exp(-v*26);
        const k=(j*256+i)*4;
        for(let d=0;d<3;d++)data.data[k+d]=255*level;
        data.data[k+3]=255;
      }
      ctx.putImageData(data,0,0);
      const card=paper.clone();card.map=new T.CanvasTexture(map);
      card.map.colorSpace=T.NoColorSpace; // grey linear irradiance, not printed colour
      card.side=T.DoubleSide;return card;
    }
    const interior=bounce(false),sole=bounce(true);
    const slab=die(B,hinge,board);
    add(face,new T.Mesh(slab,[interior,base,edge]),'Стойка / белое поле с логотипом');
    add(rear,new T.Mesh(slab,[paper,interior,edge]),'Стойка / оборот');
    function arc(cy,cz,r,a,b,segments){
      return Array.from({length:segments+1},(_,i)=>{
        const s=a+(b-a)*i/segments,d=Math.sin(s),c=Math.cos(s);
        return [cy+r*d,cz+r*c,d,c];
      });
    }
    function fold(name,sections,isSole=false){
      const v=[],u=[],idx=[];
      for(const [y,z,ny,nz] of sections){
        for(const s of [-1,1])for(const side of [-1,1]){
          v.push(s*W/2,y+side*ny*baseFace,z+side*nz*baseFace);u.push((s+1)/2,isSole?(side===-1 ? .5+.40*z/60 : 0):(side+1)/2);
        }
      }
      for(let i=0;i<sections.length-1;i++){
        const n=i*4;
        for(const [a,b] of [[1,3],[3,2],[2,0],[0,1]]){
          idx.push(n+a,n+b,n+a+4,n+b,n+b+4,n+a+4);
        }
      }
      const geo=new T.BufferGeometry();geo.setIndex(idx);
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));
      const flat=geo.toNonIndexed();flat.computeVertexNormals();geo.dispose();
      add(root,new T.Mesh(flat,isSole?sole:paper),name);
    }
    paper.side=T.DoubleSide;
    const c=Math.cos(angle),s=Math.sin(angle),cap=hinge*s/c;
    fold('Биговка / у пружины',arc(-hinge*c-cap*s,0,cap,angle,pi-angle,12));
    const fourth=1.235,shoulder=(B+hinge)*s-fourth*c,foot=-(B+hinge)*c-fourth*s;
    const shoe=arc(foot,shoulder,fourth,angle,-pi/2,9);
    const floor=foot-fourth;
    fold('Донце / двойной сгиб',[...shoe,[floor+2.78,1.1,-1,-.045],[floor+2.84,0,-1,0],
      [floor+2.78,-1.1,-1,.045],...shoe.slice().reverse().map(([y,z,a,b])=>[y,-z,a,-b])],true);
    const stock=die(H,gap,leaf);
    const january=add(face,new T.Mesh(stock,[paper,jan,edge]),'Январь / 01');
    january.position.z=janZ;
    january.userData.readingTarget=vec(.32*W,-gap-.561*H,leaf/2);
    const last=add(face,new T.Mesh(stock,[paper,paper,edge]),'Лист / 12');last.position.z=backLeaf;
    const stack=[];
    // Submillimetric trim differences are on the free edges only; between
    // punched leaves there is air, never a single block with stripes painted on.
    for(let k=1;k<leaves-1;k++){
      const tr=new T.Matrix4().makeScale(1+.00056*Math.sin(2.4*k),1+.00082*Math.cos(1.77*k),1);
      tr.setPosition(.039*Math.cos(k),0,janZ-step*k);stack.push(tr);
    }
    instances(face,stock,[paper,paper,edge],stack,'Листы / 02–11');
    const jacket=add(flip,new T.Mesh(die(H,gap,cover),[back,front,edge]),'Обложка / 2008');
    // One continuous 3D hairpin per station: two free crimped arches, a
    // U-return in the gap between the boards and short rear joining spans.
    // Stagger the crowns slightly so both wires remain distinct end-on.
    function wireShape(){
      const track=[];
      const span=.133;
      function leg(x,sign,reverse){
        for(let j=0;j<=52;j++){
          const a=span+(2*pi-2*span)*(reverse?(52-j)/52:j/52);
          const rise=Math.min(1,Math.max(0, (.479-Math.cos(a))*1.2));
          const r=radius+sign*.760*rise*rise*(3-2*rise);
          track.push(vec(x,-r*Math.cos(a),r*Math.sin(a)));
        }
      }
      leg(-pair,-1,false);
      const y=-radius*Math.cos(span),z=-radius*Math.sin(span);
      for(let i=1;i<10;i++){
        const a=pi*i/10;
        track.push(vec(-pair*Math.cos(a),y-.14*Math.sin(a),z+pair*Math.sin(a)));
      }
      leg(pair,1,true);
      return new T.TubeGeometry(new T.CatmullRomCurve3(track,false,'centripetal'),154,gauge,10,false);
    }
    const loops=wireShape(),places=holes.map(x=>new T.Matrix4().makeTranslation(x,0,0));
    for(const k of [0,count-1]){
      const o=add(root,new T.Mesh(loops,wire),'Крайняя пара / '+(k+1));o.position.x=holes[k];
    }
    instances(root,loops,wire,places.slice(1,-1),'Бронзовая пружина / двойные пары 02–25');
    const joins=[];
    for(let i=0;i<count-1;i++)joins.push(new T.Matrix4().makeTranslation(
      (holes[i]+holes[i+1])/2,-radius*Math.cos(.133),radius*Math.sin(.133)));
    const bar=new T.CylinderGeometry(gauge,gauge,pitch-2*pair+.03,10,1,false);
    bar.rotateZ(pi/2);
    instances(root,bar,wire,joins,'Перемычки между парами');
    const caps=new T.SphereGeometry(gauge,10,8);
    instances(root,caps,wire,holes.flatMap(x=>[-1,1].map(side=>new T.Matrix4().makeTranslation(
      x+side*pair,-radius*Math.cos(.133),radius*Math.sin(.133)))),'Скругления проволоки');
    // Soft, short cast shadow under the stack, on the exposed board only.
    const shadow=new T.PlaneGeometry(W-.16,5.52,1,8),shade=shadow.attributes.position;
    const colours=[];
    for(let i=0;i<shade.count;i++)colours.push(.10,.073,.049,.205*((shade.getY(i)+2.76)/5.52)**2);
    shadow.setAttribute('color',new T.Float32BufferAttribute(colours,4));
    const soft=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,toneMapped:false});
    const ao=add(face,new T.Mesh(shadow,soft),'Тень под стопкой');
    ao.position.set(0,-gap-H-2.51,baseFace+.028);ao.userData.excludeFromFit=true;
    function setOpen(p){
      const t=Math.min(1,Math.max(0,p)),u=Math.min(1,Math.max(0,(t-.002)/.558));
      flip.rotation.x=-angle-(2*pi-2*angle)*t;
      jacket.position.z=coverZ-(coverZ+baseFace+cover/2+.098)*u*u*(3-2*u);
    }
    // The maximum vertex of a moving object can jump from corner to corner.
    // Follow a continuous, symmetric camera rail through the measured poses,
    // never a feedback loop. Reverse playback therefore retraces the same path.
    const smooth=(x,lo=0,hi=1)=>{const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return t*t*(3-2*t)};
    function frameTrack(p,frames,rig,extent){
      let sum=0;rig.set(0,0,0);extent.set(0,0,0);
      const count=frames.length-1;
      for(let i=-10;i<=count+10;i++){
        const v=frames[Math.min(count,Math.max(0,i))];
        const weight=Math.exp(-.5*(((i/count-p)/.046)**2));
        rig.addScaledVector(v.center,-weight);extent.addScaledVector(v.size,weight);sum+=weight;
      }
      const sway=Math.sin(pi*p)**2;
      rig.multiplyScalar(1/sum);extent.multiplyScalar((1+.083*sway)/sum);
      const endpoint=frames[p<.5?0:count],blend=1-smooth(Math.min(p,1-p),0,.176);
      rig.lerp(endpoint.center.clone().negate(),blend);extent.lerp(endpoint.size,blend);
      const from=frames[0].view,to=frames[count].view;
      const mix=k=>from[k]+(to[k]-from[k])*smooth(p);
      return {pitch:mix('pitch'),yaw:mix('yaw'),roll:mix('roll'),fit:mix('fit')};
    }
    function cameraExtent(size,aspect,p){
      const x=size.x/aspect,y=size.y,span=Math.max(x,y),w=.21*span*Math.sin(pi*p)**2;
      return span+(w<1e-7?0:Math.max(0,w-Math.abs(x-y))**2/(4*w));
    }
  
    root.userData={
      workId:64,title:art.title,note:art.note,setOpen,frameTrack,cameraExtent,
      action:'Показать январь',closeAction:'К обложке',durationMs:1710,frameSamples:38,
      dimensions:{width:W,height:H,baseHeight:B,leaves,leaf,air,cover,stack:janZ-backLeaf+leaf,
        pairs:count,gauge:2*gauge,pitch,angle},
      view:{yaw:.248,pitch:.261,roll:.055,fit:.908},
      openView:{yaw:.095,pitch:.301,roll:.015,fit:.925},
      fitMargin:.939,
      stage:{ambient:1.02,beams:[[-4.8,5.8,6.6,0xfff9ed,1.45],[3.8,-1.4,5.75,0xe8f4ff,.58],[1.25,4.5,-3.62,0xfff5e7,1.82]]}
    };
    setOpen(0);return root;
  };
})();
