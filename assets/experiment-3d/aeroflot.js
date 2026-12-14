/* Case 04 — Аэрофлот / Быть на высоте. Geometric estimates from the gallery
 * and portfolio plate 31. The jacket is a hollow, open-ended slipcase, not
 * an opaque box with a texture covering the actual book.
 */
(function(){
  'use strict';
  function slipcase(T,art,mm){
    const sw=207,sh=256,gauge=2.15,air=1.84;
    const inside=mm.block/2+mm.board+air;
    const outside=inside+gauge;
    const h=sh/2, R=14.85, round=1.15;
    const shape=new T.Shape();
    shape.moveTo(0,-h+round);
    shape.quadraticCurveTo(0,-h,round,-h);
    shape.lineTo(sw-round,-h);shape.quadraticCurveTo(sw,-h,sw,-h+round);
    shape.lineTo(sw,h-round);shape.quadraticCurveTo(sw,h,sw-round,h);
    shape.lineTo(round,h);shape.quadraticCurveTo(0,h,0,h-round);
    shape.lineTo(0,R);
    shape.absarc(0,0,R,Math.PI/2,-Math.PI/2,true);
    shape.closePath();
    const group=new T.Group();
    group.name='Slipcase / silver cloth';
    // The front and rear walls each have their own lining and rounded lip.
    // Material groups go from flat inner through printed outer to bevel.
    function panel(front){
      const geo=new T.ExtrudeGeometry(shape,{depth:gauge-.4,bevelEnabled:true,
        bevelSegments:3,bevelSize:.2,bevelThickness:.2,curveSegments:18,steps:1});
      const {position:p,normal:n,uv}=geo.attributes;
      const cap=geo.groups[0],rim=geo.groups[1];
      const face=front?art.sleeveFront:art.sleeveBack;
      const mats=[art.sleeveInner,face,art.sleeveEdge];
      let split=0;
      for(let j=0;j<cap.count;j++){
        const i=j+cap.start;
        if(n.getZ(i)<0)split++;
        uv.setXY(i,p.getX(i)/sw,.5+p.getY(i)/sh);
      }
      // r160's extrusion emits consecutive faces, first at -z, then +z.
      geo.clearGroups();
      geo.addGroup(cap.start,split,front?0:1);
      geo.addGroup(cap.start+split,cap.count-split,front?1:0);
      geo.addGroup(rim.start,rim.count,2);
      for(let i=rim.start;i<rim.start+rim.count;i++){
        uv.setXY(i,(p.getX(i)+p.getY(i)+h)/(sw+sh),(p.getZ(i)+.2)/gauge);
      }
      const mesh=new T.Mesh(geo,mats);
      mesh.name='Slipcase / '+(front?'foil face':'back');
      mesh.position.z=front?inside+.20:-outside+.20;
      group.add(mesh);
    }
    panel(false);panel(true);
    function wall(name,w,h,x,y){
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,inside*2),art.sleeveEdge);
      mesh.name='Slipcase / '+name;mesh.position.set(x,y,0);group.add(mesh);
    }
    wall('head',sw-.93,gauge,sw/2,h-gauge/2);
    wall('tail',sw-.93,gauge,sw/2,-h+gauge/2);
    wall('closed edge',gauge,sh-2*gauge,sw-gauge/2,0);
    const canvas=document.createElement('canvas');
    canvas.width=384;canvas.height=448;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#241710';
    for(const [blur,alpha,offset] of [[22,.22,6],[8,.29,3],[2,.18,2]]){
      ctx.filter='blur('+blur+'px)';ctx.globalAlpha=alpha;
      ctx.fillRect(46+offset,44+offset,292,359);
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const shadow=new T.Mesh(new T.PlaneGeometry(272,319),
      new T.MeshBasicMaterial({map,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}));
    shadow.position.set(sw/2,0,-outside-.1);shadow.name='Contact / slipcase';
    shadow.userData.excludeFromFit=true;group.add(shadow);
    for(const child of group.children){child.updateMatrix();child.matrixAutoUpdate=false}
    return {group,outside,inside,sw,sh};
  }

  window.DSPAeroflot=async function(T,helpers){
    const art=await window.DSPAeroflotArt(T,helpers);
    const mm={width:192,height:240,block:25.8,board:2.6,overhang:2.72,
      joint:8.9,groove:.86,corner:2.12,bevel:.46,gutterRise:18.9,crest:31.1,
      underside:.58,release:6.25};
    const book=window.DSPHardcover.create(T,{
      workId:81,title:art.title,note:art.note,materials:art,unitsPerMM:.01,mm,
      ribbons:[
        {width:3.75,tail:21,material:'ribbon',inset:.93,lay:-8.05,drape:1.55},
        {width:3.12,tail:24,material:'ribbon2',inset:5.12,lay:1.55,drape:-4.8}
      ],
      motion:{maxDegrees:179.2,rock:.49,seconds:2.39,frameSamples:28},
      view:{pitch:-.46,yaw:-.139,roll:-.124,fit:.916},
      openView:{pitch:-.642,yaw:-.191,roll:-.186,fit:.943},
      action:'Достать и раскрыть',closeAction:'Убрать в футляр',
      stage:{ambient:.93,beams:[
        [-5.2,6.6,7.6,0xfffcf8,1.22],
        [4.6,-1.7,5.75,0xf6faff,.59],
        [-1.4,4.2,-3.3,0xfffdfb,1.74]
      ]}
    });
    const holder=slipcase(T,art,mm);
    const scene=new T.Group();scene.name=book.name;
    book.name='Aeroflot / sewn volume';book.scale.setScalar(1);
    scene.scale.setScalar(.01);
    scene.add(book,holder.group);
    const sm=(t,a,b)=>{
      const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
      return x*x*(3-2*x);
    };
    // Sequential gates prevent the book sliding through the wall. The two
    // endpoints are reversible, even if the visitor changes direction midway.
    const start=mm.width*.434, clear=mm.width+13.5;
    const shelf=mm.joint+.85;
    const behind=-(holder.outside+mm.block/2+mm.board+.26);
    function setOpen(p) {
      const out=sm(p,0,.152), down=sm(p,.162,.26), home=sm(p,.26,.409);
      const turn=Math.min(1,Math.max(0,(p-.405)/.595));
      holder.group.position.set(start+(clear-start)*out+(shelf-clear)*home,
        3.42*home,behind*down);
      book.userData.setOpen(turn*turn*(2-turn));
    }
    scene.userData={...book.userData,setOpen};
    setOpen(0);
    return scene;
  };
})();
