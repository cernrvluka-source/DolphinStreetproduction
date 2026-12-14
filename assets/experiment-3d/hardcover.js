/* Parametric, sewn case binding. THREE r160, no add-ons or module loader.
 * Input dimensions in mm; +Y is head, +Z is the closed book's front.
 * Each sheet begins at its sewing line (x=0). Pages and case share the same
 * hinge, but never share a flat plane. No baked-in cover art or book titles.
 * create(THREE, {mm, materials, uv, motion, view, openView, stage, ...})
 * -> THREE.Group; call group.userData.setOpen(p) with progress in [0,1].
 */
(function () {
  'use strict';
  function create(T, cfg) {
    const mm = Object.assign({width:210,height:280,block:15,board:2.55,overhang:2.6,
      corner:2.35,bevel:.47,joint:6,groove:.75,gutterRise:15,release:3.65},cfg.mm);
    const motion=Object.assign({maxDegrees:179,rock:.49,seconds:1.55},cfg.motion);
    const {width:W,height:H,overhang:lip,board:b,corner:r,bevel:bev,joint:q}=mm;
    if(!(W>q+2*r+22&&H>2*r+14&&lip>1&&lip<Math.min(W,H)/8&&
        b>2*bev&&r>bev&&mm.block>4&&mm.block<Math.min(W,H)/3))throw RangeError('Bad binding dimensions');
    const D=mm.block/2,Hb=H/2-lip,L=W-lip,Y=H/2;
    const {sin,cos,exp,PI,max,min}=Math;
    const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n));
    const maxAngle=clamp(motion.maxDegrees,0,180)*PI/180, halfPi=PI/2;
    const M=cfg.materials;
    for(const key of ['front','back','spine','left','right','edge','inner','joint','paper','headband']){
      if(!M[key]?.isMaterial)throw TypeError('Expected THREE.Material for '+key);
    }
    const group=(parent,name)=>{
      const o=new T.Group();o.name=name;parent?.add(o);return o;
    };
    const root=group(null,cfg.title||'Hardcover');
    root.scale.setScalar(cfg.unitsPerMM||.01);
    const hinge=group(root,'Hinge');
    const left=group(hinge,'Front board + left section');
    const right=group(hinge,'Back board + right section');
    const yoke=group(hinge,'Binding on the angular bisector');
    const update=[];
    let phase=0, a=0, c=1, s=0, flex=0;
    // One indexed lattice per surface. Position/color buffers are never replaced;
    // UVs stay in page coordinates, not in projected or screen coordinates.
    function grid(parent,name,nx,ny,key,flip,dynamic,writer,shade=false,uvKey=key) {
      const geo=new T.BufferGeometry(), material=M[key];
      const count=(nx+1)*(ny+1);
      const attribute=(name,n,dyn)=>{
        const v=new T.BufferAttribute(new Float32Array(count*n),n);
        if(dyn)v.setUsage(T.DynamicDrawUsage);
        geo.setAttribute(name,v);return v;
      };
      const xyz=attribute('position',3,dynamic);
      const uv=attribute('uv',2,false);
      const col=shade?attribute('color',3,dynamic):null;
      if(shade)material.vertexColors=true;
      const idx=[];
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
        const k=i+j*(nx+1),t=k+nx+1;
        if(!flip)idx.push(k,k+1,t,k+1,t+1,t);
        else idx.push(k,t,k+1,k+1,t,t+1);
      }
      geo.setIndex(idx);
      const mesh=new T.Mesh(geo,material);
      mesh.name=name;parent.add(mesh);
      const [u0,v0,u1,v1]=cfg.uv?.[uvKey]||[0,0,1,1];
      let writingUV=true, index=0;
      const emit=(x,y,z,u,v,value=1)=>{
        xyz.setXYZ(index,x,y,z);
        if(writingUV)uv.setXY(index,u0+(u1-u0)*u,v0+(v1-v0)*v);
        if(col)col.setXYZ(index,value,value,value);
      };
      const refresh=()=>{
        index=0;
        for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++,index++)writer(emit,i/nx,j/ny,i,j);
        writingUV=false;
        xyz.needsUpdate=true;
        if(col)col.needsUpdate=true;
        geo.computeVertexNormals();
        geo.computeBoundingBox();geo.computeBoundingSphere();
      };
      refresh();
      if(dynamic){geo.attributes.normal.setUsage(T.DynamicDrawUsage);update.push(refresh)}
      else {mesh.updateMatrix();mesh.matrixAutoUpdate=false}
      return mesh;
    }

    // A continuous rolled rim: quarter round at each edge, not dark rectangular
    // side stickers. End profiles at the hinge are shared with the flexible case.
    const rolls=5, steps=2*rolls+1;
    const rimProfile=[];
    for(let i=0;i<=steps;i++){
      const high=i<=rolls, angle=(high?i:steps-i)*halfPi/rolls;
      rimProfile.push({top:high,round:bev*(1-cos(angle)),out:bev*sin(angle)});
    }
    function casing(parent,side) {
      const front=side===1, key=front?'front':'back';
      const X=W-r, Y0=Y-r, R=r-bev, points=[];
      const channel=x=>mm.groove*exp(-(((x-q-3.1)/1.14)**2));
      const add=(x,arc,dx=0,dy=1)=>{
        points.push({x,y:arc,dx,dy,d:D+b-channel(x)});
      };
      for(let i=0;i<=32;i++)add(q+i*.32,Y-bev);
      add(X,Y-bev);
      for(let j=1;j<=10;j++){
        const theta=halfPi*j/10;
        add(X+R*sin(theta),Y0+R*cos(theta),sin(theta),cos(theta));
      }
      const n=points.length-1;
      grid(parent,'Case / '+key,n,1,key,!front,false,(emit,u,v,i)=>{
        const P=points[i], y=(2*v-1)*P.y;
        emit(P.x,y,side*P.d,P.x/W,.5+y/H,1-.23*channel(P.x));
      },true);
      grid(parent,'Pastedown / '+key,n,1,'inner',front,false,(emit,u,v,i)=>{
        const P=points[i], y=(2*v-1)*P.y;
        emit(P.x,y,side*D,P.x/W,.5+y/H);
      });
      // One U-shaped contour from tail to fore edge to head.
      const contour=points.map(p=>({...p,dy:-p.dy,y:-p.y})).concat(points.slice().reverse());
      grid(parent,'Turn-ins / '+key,contour.length-1,steps,'joint',front,false,(emit,u,v,i,j)=>{
        const P=contour[i],B=rimProfile[j];
        const d=B.top?P.d-B.round:D+B.round;
        emit(P.x+P.dx*B.out,P.y+P.dy*B.out,side*d,u,v);
      });
    }
    casing(left,1);casing(right,-1);
    // In the bisector frame a pair of cubic shells meet with a common tangent.
    // The four shared seams are constrained to the rigid boards at every pose.
    // The shell rolls away from the glue line; its thickness is independent of
    // the pages, leaving the hollow visible above the cloth headbands.
    const cuts=40;
    const sx=new Float64Array(2*(cuts*2+1)), sz=new Float64Array(sx.length);
    function curl(){
      for(let layer=0;layer<=1;layer++){
        const d=D+layer*(b-channelAtSeam);
        const start=-(1.96+layer*1.14)*c-(D+b+mm.release-(1-layer)*1.32)*s;
        const end=q*c-d*s, span=q*s+d*c;
        const handle=(q+2.01)*(1-.68*s);
        for(let i=0;i<=cuts*2;i++){
          const t=Math.abs(i-cuts)/cuts,k=1-t;
          const n=i*2+layer;
          sx[n]=start*k*k*(1+2*t)+3*k*t*t*(end-handle*c)+t*t*t*end;
          sz[n]=(i<cuts?-1:1)*(3*k*k*t*span*(1-.46*s)+3*k*t*t*(span-handle*s)+t*t*t*span);
        }
      }
    }
    const channelAtSeam=mm.groove*exp(-((3.1/1.14)**2));
    curl();update.push(curl);
    for(let layer=0;layer<=1;layer++){
      grid(yoke,layer?'Spine / flexible outer cloth':'Spine / hollow lining',2*cuts,1,
        layer?'spine':'inner',!layer,true,(emit,u,v,i)=>{
          const k=2*i+layer;
          emit(sx[k],(2*v-1)*(Y-bev),sz[k],u,v);
        });
    }
    for(const pole of [-1,1]){
      grid(yoke,'Spine / rolled '+(pole>0?'head':'tail'),2*cuts,steps,'joint',pole<0,true,(emit,u,v,i,j)=>{
        const n=i*2,P=rimProfile[j];
        const t=P.top?1-P.round/(b-channelAtSeam):P.round/(b-channelAtSeam);
        emit(sx[n]+(sx[n+1]-sx[n])*t,pole*(Y-bev+P.out),sz[n]+(sz[n+1]-sz[n])*t,u,v);
      });
    }

    // The top signature runs from the sewing line, over a short shoulder,
    // through an inflection to the fore edge. The underside rises off the
    // board on opening; head, tail, fore edge and binding are actual faces.
    const nx=112,ny=4,layers=14;
    // The entire signature follows the same S-curve, not only its printed face.
    // h=t*exp(1-t) rises to one shoulder; its inflection is followed by a
    // gradual return to the flat fore-edge. The squared window makes the final
    // derivative zero. Limiting h'(0)<2 keeps the rotating halves disjoint.
    const crest=clamp(mm.crest??L*.153,15,L*.24);
    const rise=min(mm.gutterRise,crest*.68);
    const carry=clamp(mm.underside??.67,.42,.90);
    function crown(x){
      const t=x/crest, taper=1-(x/L)**2;
      return flex*rise*t*exp(1-t)*taper*taper;
    }
    const topAt=x=>(1-flex)*.11*(1-exp(-x/.72))-crown(x);
    const rounding=max(.78,D*.107);
    const baseAt=x=>D-.025-rounding*exp(-x/3)
      -flex*(D-1.82-rounding)*exp(-x/19)*(1-x/L)-carry*crown(x);
    const mapX=u=>L*u*(.072+.928*u);
    const cutX=new Float64Array(nx+1),top=new Float64Array(nx+1),bottom=new Float64Array(nx+1);
    const bend=()=>{
      for(let i=0;i<=nx;i++){
        const x=mapX(i/nx);
        cutX[i]=x;top[i]=topAt(x);bottom[i]=baseAt(x);
      }
    };
    bend();update.push(bend);
    // Gather the outer leaves by a fraction of a millimetre. At the fold both
    // printed surfaces have exactly the same boundary, including the end strips.
    const fore=(x,t)=>x-(x/L)**5*(flex*(1.68*(1-t)**2-.31*t)+.028*sin(PI*6*t));
    // One section lookup for the printed sheet, all 14 trim strata and the
    // underside. Identical coordinates on shared boundaries prevent cracks.
    const depth=(i,t)=>top[i]+(bottom[i]-top[i])*t;
    const tint=(i,t)=>.98-.40*flex*exp(-cutX[i]/13)-.24*t*t;
    function section(parent,side){
      const onLeft=side===1, key=onLeft?'left':'right';
      grid(parent,'Leaf / '+key,nx,ny,key,onLeft,true,(emit,u,v,i)=>{
        const x=cutX[i],z=top[i],g=exp(-x/12);
        const ao=1-flex*(.47*g+.31*exp(-x/2.5));
        emit(fore(x,0),(v-.5)*2*Hb,side*z,onLeft?1-x/L:x/L,v,ao);
      },true);
      grid(parent,'Block / '+key+' endpaper',nx,1,'paper',!onLeft,true,(emit,u,v,i)=>{
        emit(fore(cutX[i],1),(2*v-1)*Hb,side*bottom[i],cutX[i]/L,v);
      });
      for(const pole of [-1,1]){
        grid(parent,'Trim / '+key+(pole>0?' head':' tail'),nx,layers,'edge',pole===side,true,(emit,u,v,i)=>{
          const x=cutX[i];
          emit(fore(x,v),pole*Hb,side*depth(i,v),x/L,onLeft?v:1-v,tint(i,v));
        },true);
      }
      grid(parent,'Trim / '+key+' fore edge',ny,layers,'edge',!onLeft,true,(emit,u,v)=>{
        emit(fore(L,v),(u-.5)*2*Hb,side*depth(nx,v),u,onLeft?v:1-v,tint(nx,v));
      },true);
      // Woven hinge (mull): the signatures spring clear of the board but
      // remain attached at the fold. A swept liner returns to the pastedown
      // below the shoulder; the spine behind it is intentionally hollow.
      grid(parent,'Mull / '+key,28,1,'inner',onLeft,true,(emit,u,v)=>{
        const x=(q+4.9)*u, low=baseAt(x), t=u*u*(3-2*u);
        emit(x,(2*v-1)*(Hb-.52),side*(low+(D-low)*t),u,v);
      });
      grid(parent,'Binding / '+key+' sewing',ny,1,'inner',onLeft,true,(emit,u,v)=>{
        emit(0,(u-.5)*2*Hb,side*depth(0,v),u,v);
      });
    }
    section(left,1);section(right,-1);
    // Black stitched headbands ride the book block, not the floating spine.
    // The weave is mapped around the rolled bead at both ends of the book.
    for(const pole of [-1,1]){
      grid(yoke,'Headband / '+(pole>0?'head':'tail'),52,16,'headband',true,true,(emit,u,v)=>{
        const t=2*u-1,theta=2*PI*v,rootX=.22+6.84*flex;
        const under=baseAt(rootX);
        const start=-.34*c-1.44*s;
        const x=start+(rootX*c-under*s-start)*t*t*(2-Math.abs(t));
        const z=(rootX*s+under*c)*t;
        const radius=min(1.19,lip*.46)*(1-.15*Math.pow(t,8))*min(1,(1-Math.abs(t))*16);
        emit(x+radius*cos(theta),pole*(Hb+.40)+radius*sin(theta),z,u,v);
      });
    }
    // A real woven bookmark is visible in the source macro. Its tip falls
    // past the trim; the loose part is not glued onto the cover artwork.
    const tapes=cfg.ribbons||(cfg.ribbon?[cfg.ribbon]:[]);
    for(const [index,tape] of tapes.entries()){
      const width=tape.width||4.0,tail=max(lip+1,tape.tail||16);
      const n=54;
      const fabric=tape.material||(M.ribbon?'ribbon':'headband');
      grid(right,'Woven bookmark '+(index+1),6,n,fabric,false,true,(emit,u,v,i,j)=>{
        const drop=max(0,(10-j)*tail/10),t=clamp((j-10)/(n-10));
        const wave=sin(PI*t);
        const cut=(tape.inset??.81)+width*u+1.1*wave+.58*sin(2*PI*t);
        const fall=clamp((drop-lip)/(tail-lip));
        const eased=fall*fall*(3-2*fall);
        const x=cut+((tape.lay??3.8)+(tape.drape??-12)*flex)*fall**1.5;
        const h=-Hb+2*Hb*t-drop;
        const height=-topAt(cut)+.062+.018*sin(PI*u)+flex*(.18*wave+.06);
        const end=-D-b+.38+.16*u;
        emit(x,h,height+(end-height)*eased,u,v);
      });
    }

    // One feathered contact per board. Both are local to the binding so no
    // light/shadow settings leak into other objects in the shared viewer.
    if(cfg.contact!==false){
      const pad=29, pw=W+2*pad, ph=H+2*pad;
      const canvas=document.createElement('canvas');
      canvas.width=512;canvas.height=384;
      const ctx=canvas.getContext('2d');
      ctx.scale(canvas.width/pw,canvas.height/ph);
      ctx.fillStyle='#160f08';
      for(const [radius,intensity,dx,dy] of [[11,.18,4,5],[4,.20,1.8,1.6],[1.8,.18,.5,.5]]){
        ctx.filter='blur('+(canvas.width/pw*radius)+'px)';
        ctx.globalAlpha=intensity;ctx.fillRect(pad+dx,pad+dy,W,H);
      }
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
      const geo=new T.PlaneGeometry(pw,ph);
      for(const sign of [-1,1]){
        const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.8,depthWrite:false,toneMapped:false});
        const shadow=new T.Mesh(geo,mat);
        shadow.name='Contact / '+(sign>0?'right':'left');shadow.userData.excludeFromFit=true;
        hinge.add(shadow);
        update.push(()=>{
          const flat=clamp((a/PI-.85)/.15);
          const weight=flat*flat*(3-2*flat);
          shadow.visible=sign>0||weight>.003;
          mat.opacity=sign>0?.81-.1*flex:.69*weight;
          const angle=sign>0?0:PI-a;
          shadow.rotation.y=angle;
          shadow.position.set(sign*W/2*cos(angle)-(D+b+.15)*sin(angle),1,
            -sign*W/2*sin(angle)-(D+b+.15)*cos(angle));
        });
      }
    }

    let previous=-1;
    function setOpen(value){
      const next=clamp(Number.isFinite(value)?value:0);
      if(previous===next)return;
      previous=phase=next;a=maxAngle*phase;
      c=cos(a/2);s=sin(a/2);flex=s*s;
      left.rotation.y=-a;
      yoke.rotation.y=-a/2;
      hinge.rotation.y=-motion.rock*sin(PI*phase);
      for(const apply of update)apply();
    }
    root.userData={
      title:cfg.title,note:cfg.note,workId:cfg.workId,
      action:cfg.action||'Раскрыть книгу',closeAction:cfg.closeAction||'Закрыть книгу',
      view:cfg.view,openView:cfg.openView,setOpen,
      durationMs:1000*motion.seconds,frameSamples:motion.frameSamples||18,
      stage:cfg.stage,fitMargin:cfg.fitMargin??.948,dimensions:{...mm}
    };
    setOpen(0);
    return root;
  }
  window.DSPHardcover=Object.freeze({create});
})();
