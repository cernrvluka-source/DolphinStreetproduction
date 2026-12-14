/* AB MOST · 2016 / 2017. Local Three r160 geometry; artwork is in most-art.js.
 * Dimensions in mm are estimates. Front and back are sharing a scored stock,
 * not separated by a floating hinge or a decal on a rectangular plane. */
(() => {
  'use strict';
  window.DSPMost = async function (T, helpers) {
    const ink = await window.DSPMostArt(T, helpers);
    const W=144, H=150, half=H/2, stock=1.2, inner=.24, outer=inner+stock;
    const root=new T.Group();
    root.name='АБ «Мост» · лазерная высечка';
    root.scale.setScalar(2.55/H);

    // Flat-ended prongs, forked shoulders and two smaller spurs between
    // adjacent arms, read off the 2016 close-up (portfolio, p. 30).
    // Only the half-arm is tabulated. The shared notch lies at 30 degrees.
    function die() {
      const arm=[[4.48,50.4],[4.48,40.5],[12.25,46.24],[17.71,39.65],
        [4.48,29.52],[4.48,24.5],[13.2,30.39],[13.2,13.2*Math.sqrt(3)]];
      const sector=arm.slice(1,-1).reverse().map(([x,y])=>[-x,y]);
      sector.push([-arm[0][0],arm[0][1]],...arm);
      const points=[];
      for(let j=0;j<6;j++){
        const a=-j*Math.PI/3, c=Math.cos(a), s=Math.sin(a);
        for(const [x,y] of sector)points.push(new T.Vector2(W/2+x*c-y*s,6.52+x*s+y*c));
      }
      const path=new T.Path(points);
      path.closePath();
      return path;
    }
    function leaf(front) {
      const r=.21;
      const shape=new T.Shape();
      shape.moveTo(0,-half);
      shape.lineTo(W-r,-half);
      shape.quadraticCurveTo(W,-half,W,-half+r);
      shape.lineTo(W,half-r);
      shape.quadraticCurveTo(W,half,W-r,half);
      shape.lineTo(0,half);
      shape.closePath();
      if(front)shape.holes.push(die());
      const g=new T.ExtrudeGeometry(shape,{depth:stock,bevelEnabled:false,steps:1,curveSegments:4});
      const {position:p,normal:n,uv}=g.attributes;
      const sets=[[],[],[]];
      for(let i=0;i<p.count;i+=3) {
        const nz=n.getZ(i), side=nz<-.5?0:nz>.5?1:2;
        // The fold surface shares both ends with these cut edges. A cap at
        // x=0 would be hidden inside the stock and may flicker at grazing angles.
        if(side===2 && !p.getX(i) && !p.getX(i+1) && !p.getX(i+2))continue;
        sets[side].push(i,i+1,i+2);
        for(let k=i;k<i+3;k++){
          const x=p.getX(k),y=p.getY(k);
          if(side===2)uv.setXY(k,(x+y+half)/H,p.getZ(k)/H);
          else uv.setXY(k,side===0?1-x/W:x/W,.5+y/H);
        }
      }
      g.setIndex(sets.flat());
      g.clearGroups();
      let count=0;
      for(let k=0;k<3;k++){
        g.addGroup(count,sets[k].length,k);
        count+=sets[k].length;
      }
      if(!front)g.translate(0,0,-stock);
      const mesh=new T.Mesh(g,front?[ink.inside,ink.front,ink.edge]:[ink.back,ink.innerBack,ink.edge]);
      mesh.name=front?'Лицевая створка · вырубка':'Оборот · печать до края';
      root.add(mesh);
      return mesh;
    }
    const left=leaf(true), right=leaf(false);
    right.position.z=-inner;

    // A continuous annular sector, closed at the head and tail. The same
    // radial cross-section controls the solid sheets and both skins of the
    // hinge. As the angle changes the inner arc cannot open a hairline slit.
    const steps=32, stride=8;
    const band=new T.BufferGeometry(), size=(steps+1)*stride;
    const xyz=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage);
    const normals=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage);
    const coords=new T.BufferAttribute(new Float32Array(size*2),2);
    const index=[];
    for(let i=0;i<=steps;i++){
      const k=i*stride;
      for(let j=0;j<stride;j++){
        coords.setXY(k+j,(i/steps)*Math.PI*outer/H,j<4?j%2:(j%2)*stock/H);
      }
      if(i<steps)for(let f=0;f<4;f++){
        const a=k+f*2,b=a+stride;
        if(f===0 || f===2)index.push(a,b,a+1,b,b+1,a+1);
        else index.push(a,a+1,b,b,a+1,b+1);
      }
    }
    band.setAttribute('position',xyz);
    band.setAttribute('normal',normals);
    band.setAttribute('uv',coords);
    band.setIndex(index);
    band.boundingSphere=new T.Sphere(new T.Vector3(),Math.hypot(half,outer));
    const crease=new T.Mesh(band,ink.crease);
    crease.name='Биговка · непрерывный сгиб';
    root.add(crease);
    function setOpen(p) {
      const a=.31+2.441*Math.max(0,Math.min(p,1));
      left.rotation.y=-a;
      left.position.set(-inner*Math.sin(a),0,inner*Math.cos(a));
      for(let i=0;i<=steps;i++){
        const q=(Math.PI-a)*i/steps, x=-Math.sin(q),z=-Math.cos(q),k=i*stride;
        for(let j=0;j<2;j++){
          const y=j?half:-half;
          xyz.setXYZ(k+j,outer*x,y,outer*z);
          xyz.setXYZ(k+2+j,inner*x,y,inner*z);
          normals.setXYZ(k+j,x,0,z);
          normals.setXYZ(k+2+j,-x,0,-z);
          const edge=k+4+2*j;
          xyz.setXYZ(edge,inner*x,y,inner*z);
          xyz.setXYZ(edge+1,outer*x,y,outer*z);
          normals.setXYZ(edge,0,j?1:-1,0);
          normals.setXYZ(edge+1,0,j?1:-1,0);
        }
      }
      xyz.needsUpdate=normals.needsUpdate=true;
    }
    root.userData={
      workId:25,title:ink.title,note:ink.note,dimensions:{width:W,height:H,thickness:stock,insideRadius:inner},
      action:'Раскрыть открытку',closeAction:'Сложить открытку',
      setOpen,durationMs:1220,frameSamples:28,fitMargin:.941,
      view:{yaw:-.15,pitch:.202,roll:-.044,fit:.865},
      openView:{yaw:-.16,pitch:.22,roll:-.036,fit:.876},
      stage:{ambient:.93,beams:[[-4.5,4.2,6,0xfffcf6,1.72],[-4.5,-3.45,3.5,0xf5f8ff,.305],[1,4,-3,0xfff9f2,1.26]]}
    };
    setOpen(0);
    return root;
  };
})();