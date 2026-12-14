/* 01 / TNT — «Турандот». WebGL r160, all measurements in working mm.
 * The two plate coordinates were levelled against the straight view on
 * PDF p.10 (xref 182). The oblique view (180) sets the apparent curvature.
 * The hidden mounting details and physical dimensions are reconstructions. */
(function(){
  'use strict';
  window.DSPTNT=async function(T,helpers){
    const art=await window.DSPTNTArt(T,helpers);
    for(const key of ['left','right','back','edge','wood','pad']){
      if(!art[key]?.isMaterial)throw new TypeError('Missing TNT material: '+key);
    }
    const root=new T.Group();root.name='TNT / Турандот';root.scale.setScalar(.00845);
    const pi=Math.PI,stock=1.5,unit=.85;
    const v2=(x,y)=>new T.Vector2(x,y),v3=(x,y,z)=>new T.Vector3(x,y,z);
    const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
    function mesh(parent,name,g,m){
      const o=new T.Mesh(g,m);o.name=name;parent.add(o);return o;
    }
    // A curved slab needs interior vertices too. Trace spokes from the opening
    // to the outer die line, then build a smooth indexed shell between them.
    // A single flat ShapeGeometry warped only at its rim would facet badly.
    function trace(shape,origin,dir){
      let distance=Infinity;
      for(let i=0;i<shape.length;i++){
        const a=shape[i],b=shape[(i+1)%shape.length];
        const ex=b.x-a.x,ey=b.y-a.y,den=dir.x*ey-dir.y*ex;
        if(Math.abs(den)<1e-10)continue;
        const ax=a.x-origin.x,ay=a.y-origin.y;
        const r=(ax*ey-ay*ex)/den,s=(ax*dir.y-ay*dir.x)/den;
        if(r>0&&r<distance&&s>=-1e-7&&s<=1.0000001)distance=r;
      }
      if(!Number.isFinite(distance))throw new Error('Invalid TNT die');
      const p=origin.clone().addScaledVector(dir,distance);
      if(Math.abs(p.x)<1e-7)p.x=0;
      return p;
    }
    function createMask(butterfly,x,y,z,initial){
      const holder=new T.Group();root.add(holder);
      holder.name=butterfly?'Турандот / бабочка':'Турандот / китайская опера';
      holder.position.set(x,y,z);holder.rotation.set(...initial,'YXZ');
      const W=butterfly?168:200,H=butterfly?240:246,h=H*unit/2,w=W*unit/2;
      const rodR=2.28,discR=19,discY=-h+35.5,tip=discY+9.4,foot=-h-(butterfly?134:136);
      const R=butterfly?105.5:132,meridian=butterfly?6.8:7.5;
      const brow=new T.Path();brow.moveTo(W/2,0);
      if(butterfly){
        brow.bezierCurveTo(129,0,161,33,166.6,83.5);
        brow.bezierCurveTo(172.7,135.3,153.4,180.3,118.3,217.8);
        brow.bezierCurveTo(105.6,230.2,90.7,240,84,240);
      }else{
        brow.bezierCurveTo(151.6,0,193.2,39.5,199,96.5);
        brow.bezierCurveTo(204.7,147.4,184,192.1,154.5,222.2);
        brow.bezierCurveTo(139.1,237.6,120.4,246,100,246);
      }
      const local=({x,y})=>v2(x-W/2,H/2-y);
      const frame=brow.getPoints(30).map(local);
      for(let i=1;i<40;i++)frame.push(v2(0,H*(i/40-.5)));
      const centre=butterfly?v2(37,7.6):v2(40,10);
      const eye=new T.Path();
      if(butterfly){
        eye.moveTo(96,122);
        eye.bezierCurveTo(99,109,112,99,126,99);eye.quadraticCurveTo(143,100,148,95);
        eye.bezierCurveTo(144,111,126,128,113,128);eye.quadraticCurveTo(102,128,96,122);
      }else eye.absellipse(140,113,11.8,11.8,0,pi*2,false);
      const opening=eye.getPoints(butterfly?18:36).map(local);
      const directions=frame.concat(opening).map(p=>Math.atan2(p.y-centre.y,p.x-centre.x))
        .sort((a,b)=>a-b).filter((a,i,values)=>!i||a-values[i-1]>1e-5);
      const spokes=directions.map(a=>{
        const d=v2(Math.cos(a),Math.sin(a));return [trace(opening,centre,d),trace(frame,centre,d)];
      });
      // Cylindrical wrap + a shallow dome + a smooth bridge between the eyes.
      // Opposite faces are offset along the analytic normal, not by a fixed Z.
      function point(X,Y){
        const circle=Math.sqrt(R*R-X*X),sy=Y+8;
        const bridge=(butterfly?3.2:4.55)*Math.exp(-X*X/380-sy*sy/1024);
        const Z=circle-R-meridian*(Y/h)**2+bridge;
        const dx=-X/circle-2*X*bridge/380,dy=-2*Y*meridian/(h*h)-2*sy*bridge/1024;
        const normal=v3(-dx,-dy,1).normalize(),front=v3(X,Y,Z);
        return {front,normal,back:front.clone().addScaledVector(normal,-stock)};
      }
      const positions=[],normals=[],uv=[],indices=[[],[],[]];
      const put=(p,n,u,v)=>{
        const i=positions.length/3;positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);uv.push(u,v);
        return i;
      };
      const bands=21,count=spokes.length;
      for(const sign of [1,-1]){
        const first=positions.length/3;
        const at=(i,j,k=0)=>first+2*((i%count)*(bands+1)+j)+k;
        const tris=(group,a,b,c,side=1)=>{
          if(sign*side>0)indices[group].push(a,b,c);else indices[group].push(a,c,b);
        };
        const cuts=[[],[]];
        for(const [inner,outer] of spokes){
          for(let j=0;j<=bands;j++){
            const p=inner.clone().lerp(outer,j/bands),X=sign*unit*p.x,Y=p.y*unit;
            const o=point(X,Y),u=.5+X/(2*w),v=.5+Y/(2*h);
            put(o.front,o.normal,u,v);
            put(o.back,o.normal.clone().negate(),1-u,v);
            if(j===0||j===bands)cuts[Number(j===bands)].push(o);
          }
        }
        for(let i=0;i<count;i++)for(let j=0;j<bands;j++){
          const a=at(i,j),b=at(i,j+1),c=at(i+1,j+1),d=at(i+1,j);
          tris(0,a,b,c);tris(0,a,c,d);
          tris(1,a+1,c+1,b+1);tris(1,a+1,d+1,c+1);
        }
        // The aperture and perimeter get their own dark, crisp, actual walls.
        // There is no wall, texture overlap or pasted decal on the centre seam.
        for(const [outer,ring] of cuts.entries()){
          const winding=outer?1:-1;
          for(let i=0;i<count;i++){
            const j=(i+1)%count,A=ring[i],B=ring[j];
            if(outer&&Math.abs(A.front.x)<1e-6&&Math.abs(B.front.x)<1e-6)continue;
            const t=B.front.clone().sub(A.front),normal=t.clone().cross(A.normal).normalize().multiplyScalar(sign*winding);
            const a=put(A.front,normal,i/count,1),b=put(A.back,normal,i/count,0);
            const c=put(B.back,normal,(i+1)/count,0),d=put(B.front,normal,(i+1)/count,1);
            tris(2,a,b,c,winding);tris(2,a,c,d,winding);
          }
        }
      }
      const shell=new T.BufferGeometry();
      shell.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      shell.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      const faces=[];
      for(const [idx,section] of indices.entries()){
        shell.addGroup(faces.length,section.length,idx);
        for(const index of section)faces.push(index);
      }
      shell.setIndex(faces);shell.computeBoundingBox();shell.computeBoundingSphere();
      // A small linear irradiance field seats each fixing and shaft against
      // the reverse stock. No shadows or photographic pixels on either print.
      const rear=art.back.clone(),size=256,ao=new Uint8Array(size*size*4);
      for(let j=0;j<size;j++)for(let i=0;i<size;i++){
        const X=w*(1-(i+.5)*2/size),Y=h*((j+.5)*2/size-1);
        const r=Math.max(0,Math.hypot(X+.74,Y-discY+1.27)-discR);
        const seat=.31*Math.exp(-(r*r)/5.2)+.124*Math.exp(-(r*r)/43);
        const shaft=.294*Math.exp(-((X+.85)**2)/8.7)*(1-smooth((Y-discY)/4));
        const hollow=.135*Math.exp(-((X/(w*.73))**2+(Y/(h*.91))**2));
        const value=(1-hollow)*(1-Math.max(shaft,seat)),k=(j*size+i)*4;
        ao[k]=ao[k+1]=ao[k+2]=Math.round(value*255);ao[k+3]=255;
      }
      const shade=new T.DataTexture(ao,size,size,T.RGBAFormat);
      shade.colorSpace=T.NoColorSpace;shade.magFilter=T.LinearFilter;
      shade.generateMipmaps=true;shade.minFilter=T.LinearMipmapLinearFilter;shade.needsUpdate=true;
      if(rear.map)rear.aoMap=shade;else rear.map=shade;
      const paper=mesh(holder,'Картон / '+(butterfly?'бабочка':'опера'),shell,[butterfly?art.right:art.left,rear,art.edge]);
      paper.userData={caliper:stock,radius:R,eyes:[[-centre.x*unit,centre.y*unit],[centre.x*unit,centre.y*unit]]};

      // Light wooden dowel. The visible portion is a single straight round
      // shaft. Its concealed end flattens into a tongue under a paper medallion.
      const reverseZ=(X,Y)=>point(X,Y).back.z;
      const tail=reverseZ(0,-h),slope=(reverseZ(0,-h+1)-tail);
      const rodZ=Y=>Y<-h?tail+slope*(Y+h):reverseZ(0,Y);
      const capY=discY-discR;
      const barrel=new T.BufferGeometry(),xyz=[],coords=[],elements=[];
      const slices=28;
      const spans=[[foot,.77],[foot+.19,.917],[foot+.53,1],[-h-1,1]];
      for(let n=0;n<=32;n++)spans.push([-h+(tip+h)*n/32,1]);
      for(let j=0;j<spans.length;j++){
        const [Y,bevel]=spans[j];
        const k=smooth((Y+h)/(capY+h-1.3)),depth=rodR-(rodR-.68)*k,centreZ=rodZ(Y)-depth-.13;
        for(let i=0;i<=slices;i++){
          const a=i*2*pi/slices;
          xyz.push(rodR*bevel*Math.sin(a),Y,centreZ+depth*bevel*Math.cos(a));
          coords.push(i/slices,(Y-foot)/(tip-foot));
          if(i<slices&&j<spans.length-1){
            const A=j*(slices+1)+i,B=A+slices+1;elements.push(A,A+1,B,A+1,B+1,B);
          }
        }
      }
      for(const end of [0,spans.length-1]){
        const start=xyz.length/3;
        for(let i=0;i<slices;i++){
          const k=(end*(slices+1)+i)*3,a=i*2*pi/slices;
          xyz.push(xyz[k],xyz[k+1],xyz[k+2]);coords.push(.5+.5*Math.sin(a),.5+.5*Math.cos(a));
        }
        for(let i=1;i<slices-1;i++){
          if(end)elements.push(start,start+i,start+i+1);
          else elements.push(start,start+i+1,start+i);
        }
      }
      barrel.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      barrel.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
      barrel.setIndex(elements);barrel.computeVertexNormals();
      mesh(holder,'Деревянная палочка / '+(butterfly?'2':'1'),barrel,art.wood);
      // A double-thickness patch follows the paper curvature. Its concealed
      // channel seats the tongue, while its relief spreads into the outer rim.
      const patch=new T.BufferGeometry(),points=[],tex=[],ids=[[],[],[]],arc=96,rows=17;
      const mark=(i,j,k=0)=>j===0?k:2*(j*arc+((i+arc)%arc))+k;
      for(let j=0;j<=rows;j++)for(let i=0;i<arc;i++){
        const a=i*2*pi/arc,r=discR*j/rows,X=r*Math.cos(a),Y=r*Math.sin(a);
        const slot=1.72*(1-smooth((Math.abs(X)-2.6)/3.5))*(1-smooth((Y-10)/5));
        const relief=1.73*(1-smooth((Math.abs(X)-2.8)/11.6))*(1-smooth((Y-10)/8));
        const Z=reverseZ(X,discY+Y)-.10;
        points.push(X,discY+Y,Z-1.06-relief,X,discY+Y,Z-slot);
        tex.push(.5-X/(discR*2),.5+Y/(discR*2),.5-X/(discR*2),.5+Y/(discR*2));
        if(j<rows){
          const l=mark(i,j),m=mark(i,j+1),n=mark(i+1,j+1),o=mark(i+1,j);
          ids[0].push(l,n,m);ids[1].push(l+1,m+1,n+1);
          if(j>0){ids[0].push(l,o,n);ids[1].push(l+1,n+1,o+1)}
        }else{
          const L=mark(i,j),M=mark(i+1,j);ids[2].push(L,M,M+1,L,M+1,L+1);
        }
      }
      patch.setAttribute('position',new T.Float32BufferAttribute(points,3));
      patch.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
      patch.setIndex(ids.flat());let start=0;
      ids.forEach((a,i)=>{patch.addGroup(start,a.length,i);start+=a.length});
      patch.computeVertexNormals();
      mesh(holder,'Картонный фиксатор TNT / '+(butterfly?'2':'1'),patch,[art.pad,art.back,art.edge]);
      return holder;
    }
    createMask(false,-82,57,19,[.016,.112,.104]);
    createMask(true,84,66,-21,[-.055,-.165,-.085]);
    root.userData={workId:11,title:art.title,note:art.note,fitMargin:.921,
      dimensions:{stock,pads:38,dowels:4.56},focus:v3(0,59,0),
      view:{yaw:-.050,pitch:.046,roll:.001,fit:.91},
      stage:{ambient:.936,beams:[[-4.4,5.5,6.8,0xfff9f2,1.62],[4.3,1.75,5.15,0xf4f8ff,.64],[1.6,4.25,-3.8,0xfff4e6,1.52]]}
    };
    return root;
  };
})();