/* 02 / Dior. Static closed invitation, measured in working mm; r160.
 * Face is the XY plane at z=0. One fitted rear wrap and a hand-tied bow.
 * 01/03 and 02/03 supply the silhouette and cloth, not a dimensioned die. */
(function(){
  'use strict';
  window.DSPDior=async function(T,helpers){
    const m=await window.DSPDiorArt(T,helpers);
    for(const k of ['front','paper','back','edge','plate','tulle','shadow','flock','ribbon']){
      if(!m[k]?.isMaterial)throw new TypeError('Missing Dior material: '+k);
    }
    const root=new T.Group();root.name='Dior / приглашение';root.scale.setScalar(.01);
    const W=134,H=300,Z=-2.24,F=-.86,pi=Math.PI,tau=pi*2;
    const vec=(x,y,z)=>new T.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t;
    const smooth=a=>{a=Math.min(1,Math.max(0,a));return a*a*(3-2*a)};
    function mesh(label,g,mat,order=0){
      const o=new T.Mesh(g,mat);o.name=label;o.renderOrder=order;root.add(o);return o;
    }
    function indexed(p,uv,ix){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(ix);g.computeVertexNormals();return g;
    }
    // Flush laminated layers. No overlapping faces hidden in the bond.
    function leaf(name,w,h,r,z0,z1,face,trim,reverse=false){
      const a=w*.5,b=h*.5,s=new T.Shape();
      s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
      s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
      s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
      s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
      const g=new T.ExtrudeGeometry(s,{depth:z1-z0,bevelEnabled:false,curveSegments:5});
      g.translate(0,0,z0);
      const [caps,wall]=g.groups,n=caps.count/2;
      g.clearGroups();g.addGroup(reverse?0:n,n,0);g.addGroup(wall.start,wall.count,1);
      const {position:p,uv}=g.attributes;
      for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/w*(reverse?-1:1),.5+p.getY(i)/h);
      return mesh(name,g,[face,trim]);
    }
    leaf('Тёмная подложка',W,H,.58,Z,F,m.back,m.edge,true);
    leaf('Хлопковая бумага / эскиз',W,H,.58,F,0,m.front,m.paper);
    leaf('Плашка-перемычка / DIOR',43,14,.21,0,.77,m.plate,m.paper).position.set(1,131,0);
    const wave=(x,y)=>.75+.133*Math.sin(.25*x+.055*y)+.067*Math.cos(.145*x-.22*y)+.041*Math.sin(.35*x-.067*y);
    function skirt(cast){
      const g=new T.PlaneGeometry(1,1,cast?32:120,cast?40:112);
      const {position:p,uv}=g.attributes;
      for(let i=0;i<p.count;i++){
        const v=uv.getY(i),x0=-72+31.85*v,w=141-63.9*v;
        let u=uv.getX(i);
        // Clip the projected shadow exactly at the paper edge, not the tulle.
        if(cast)u=(mix(Math.max(x0,-67.33),Math.min(x0+w,66.61),u)-x0)/w;
        const x=x0+w*u,y=mix(-81.4+14.1*u-2.6*Math.sin(3*u),44.8+5.2*u,v);
        uv.setXY(i,(x+75)/150,(y+90)/150);
        p.setXYZ(i,x+(cast?.36:0),y-(cast?.5:0),cast?.018:wave(x,y));
      }
      g.computeVertexNormals();
      mesh(cast?'Проекция плетения на эскиз':'Воздушный фатин',g,cast?m.shadow:m.tulle,cast?1:4);
    }
    skirt(true);skirt(false);
    // Flocked faces follow the same wave as the yarn, not a separate flat plane.
    const P=[],U=[],I=[],sides=24,rings=[[0,.232],[.61,.219],[.9,.158],[.98,.088],[1,.017]];
    for(const [x,y,r] of m.spots){
      const first=P.length/3;
      for(let j=0;j<rings.length;j++){
        const [f,d]=rings[j];
        for(let i=0;i<sides;i++){
          const X=x+r*f*Math.cos(i*tau/sides),Y=y+r*f*Math.sin(i*tau/sides);
          P.push(X,Y,wave(X,Y)+d);U.push((X+75)/150,(Y+90)/150);
          if(j){
            const a=first+j*sides+i,b=first+j*sides+(i+1)%sides;
            I.push(a-sides,a,b);if(j>1)I.push(a-sides,b,b-sides);
          }
        }
      }
    }
    mesh('Рельефный бархатный горошек',indexed(P,U,I),m.flock);
    // A compact contact pass based on the actual projected ribbon selvedges.
    const tex=document.createElement('canvas'),px=6;
    tex.width=px*W;tex.height=px*H;
    const c=tex.getContext('2d');c.scale(px,-px);c.translate(W/2,-H/2);c.fillStyle='#100e14';
    function printShadow(path,alpha,blur){
      c.globalAlpha=alpha;c.filter='blur('+blur*px+'px)';c.fill(path);
    }
    const plateShadow=new Path2D();plateShadow.rect(-20.2,123.55,43,14);
    printShadow(plateShadow,.22,.44);
    const width=11.5,thick=.19,cols=18,stride=(cols+1)*2;
    function band(name,sections,axis,closed=false){
      const pos=[],uv=[],ix=[],a=[],b=[];
      let length=0;
      for(let i=0;i<sections.length;i++){
        const {o,t,roll=0,scale=1,puff=.08,bias=0}=sections[i];
        if(i)length+=o.distanceTo(sections[i-1].o);
        const side=axis==='tail'?vec(-t.y,t.x,0):axis==='knot'?vec(1,0,0):vec(0,1,0);
        side.addScaledVector(t,-side.dot(t)).normalize().applyAxisAngle(t,roll);
        const normal=t.clone().cross(side).normalize();
        for(let j=0;j<=cols;j++){
          const u=j/cols,q=2*u-1;
          const ridge=puff*(1-q*q)+.025*Math.cos(q*3*pi);
          const v=o.clone().addScaledVector(side,width*scale*(u-.5)).addScaledVector(normal,ridge).addScaledVector(t,bias*q);
          if(axis==='tail'){
            // The hem can rest on top of the flock, never inside it.
            const skirtHeight=(1-smooth((v.y-50)/10))*(1-smooth((v.x-42)/5));
            const floor=.165+(wave(v.x,v.y)+.246)*skirtHeight;
            // Smooth maximum keeps a glancing highlight continuous along the fold.
            v.z=.5*(v.z+floor+Math.hypot(v.z-floor,.115));
          }
          if(axis==='loop')v.z=Math.max(1.16,v.z);
          for(let f=0;f<2;f++){
            const pt=v.clone().addScaledVector(normal,(.5-f)*thick);
            pos.push(pt.x,pt.y,pt.z);uv.push(u,(length+bias*q)/60);
          }
          if(axis!=='belt'||o.z>.12){
            const shadowPoint=[v.x+v.z*.34,v.y-v.z*.45];
            if(!j)a.push(shadowPoint);else if(j===cols)b.push(shadowPoint);
          }
          const k=i*stride+2*j,l=k-stride;
          if(i&&j)ix.push(l-2,k-2,k,l-2,k,l,l-1,k+1,k-1,l-1,l+1,k+1);
          if(i&&!j)ix.push(l,l+1,k+1,l,k+1,k);
          if(i&&j===cols)ix.push(l,k,k+1,l,k+1,l+1);
          if(!closed&&j){
            if(!i)ix.push(k-2,k,k+1,k-2,k+1,k-1);
            if(i===sections.length-1)ix.push(k-2,k+1,k,k-2,k-1,k+1);
          }
        }
      }
      if(axis!=='knot'){
        const path=new Path2D();
        for(const [x,y] of a.concat(b.reverse()))path.lineTo(x,y);
        path.closePath();
        printShadow(path,axis==='belt'?.28:.22,axis==='loop'?1.95:.78);
        if(axis==='tail')printShadow(path,.13,.285);
      }
      return mesh(name,indexed(pos,uv,ix),m.ribbon);
    }
    // Four quarter-bends around the actual thickness, rather than a side loop.
    const belt=[],clear=.19;
    function bend(x,z,theta){
      const X=x+clear*Math.sin(theta);
      belt.push({o:vec(X,96.7-.021*X,z+clear*Math.cos(theta)),
        t:vec(Math.cos(theta),-.021*Math.cos(theta),-Math.sin(theta)).normalize(),puff:.033});
    }
    for(let i=0;i<=54;i++)bend(-67+134*i/54,0,0);
    for(let i=1;i<=9;i++)bend(67,0,pi*i/18);
    for(let i=0;i<=9;i++)bend(67,Z,pi*(.5+i/18));
    for(let i=1;i<=54;i++)bend(67-134*i/54,Z,pi);
    for(let i=1;i<=9;i++)bend(-67,Z,pi*(1+i/18));
    for(let i=0;i<=9;i++)bend(-67,0,pi*(1.5+i/18));
    band('Репсовая лента / полный оборот',belt,'belt',true);
    function curve(name,rows,kind){
      const line=new T.CatmullRomCurve3(rows.map(([x,y,z])=>vec(x,y,z)));
      const sections=[],steps=14*(rows.length-1);
      for(let i=0;i<=steps;i++){
        const u=i/steps,q=(rows.length-1)*u,j=Math.min(rows.length-2,Math.floor(q)),f=smooth(q-j);
        const key=k=>mix(rows[j][k],rows[j+1][k],f);
        sections.push({o:line.getPoint(u),t:line.getTangent(u),roll:key(3),scale:key(4),
          puff:kind==='loop'?.166:.086,bias:kind==='tail'?smooth((u-.87)/.13)*2.1:0});
      }
      band(name,sections,kind);
    }
    curve('Левый конец / на фатине',[
      [1,96,.69,.022,.55],[-4,77,1.06,.072,.89],[1,56,1.4,-.089,1],
      [3,40,1.72,-.046,1],[.4,19,1.76,.058,1],[-10,-2,1.58,.053,1],
      [-18,-19,1.35,-.03,1],[-18.4,-35,1.32,.016,1]],'tail');
    curve('Правый конец / на бумаге',[
      [8.7,96,.69,-.033,.53],[18,79,.63,.052,.92],[32,61,1.24,-.014,1],
      [44.8,49,1.54,-.016,1],[49.3,39,1.04,-.022,1],[51.1,27,.19,.003,1]],'tail');
    curve('Бант / левая петля',[
      [4.45,98.2,2.15,.01,.56],[-12,100.1,1.63,.02,.89],[-36,103,1.48,-.04,1],
      [-51,104.6,2.8,.056,1],[-54,105.5,5.42,.091,1],[-51,105.9,8.42,.141,1],
      [-37.4,105.3,9.53,.146,1],[-16,102,8.31,-.185,.93],[4.45,98.6,7.24,.01,.6]],'loop');
    curve('Бант / правая петля',[
      [5.06,98.2,2.15,-.01,.56],[21.2,97,1.52,.01,.86],[39.5,98.6,1.61,-.06,1],
      [47.4,101,2.83,-.051,1],[50,102,5.08,.04,1],[44,103,8.31,-.067,1],
      [25,99,8.65,.134,.92],[5.06,98.6,7.24,-.02,.59]],'loop');
    const pow=x=>Math.sign(x)*Math.pow(Math.abs(x),.76);
    const tie=k=>vec(4.8+.43*Math.sin(k)+.26*Math.cos(k+.63),98.45+5.77*pow(Math.sin(k)),5.01+3.91*pow(Math.cos(k)));
    const knot=[];
    for(let i=0;i<=84;i++){
      const t=tau*i/84;
      knot.push({o:tie(t),t:tie(t+.012).sub(tie(t-.012)).normalize(),
        scale:1.09+.041*Math.sin(3*t),roll:.037*Math.sin(2*t),puff:.24});
    }
    band('Бант / утяжка',knot,'knot',true);
    const contact=new T.CanvasTexture(tex);contact.colorSpace=T.SRGBColorSpace;contact.anisotropy=8;
    mesh('Контактная тень / лента и плашка',new T.PlaneGeometry(W,H),
      new T.MeshBasicMaterial({transparent:true,map:contact,depthWrite:false}),2).position.z=.028;
    root.userData={workId:73,title:m.title,note:m.note,fitMargin:.932,
      dimensions:{width:W,height:H,card:-Z,cotton:-F,ribbon:width,tulle:[.509,.991]},
      view:{yaw:-.038,pitch:-1.017,roll:-.775,fit:.94},
      stage:{ambient:.752,beams:[[-4.3,5.85,7.2,0xfffbf6,1.065],[4.1,-1.5,5.3,0xf3f6ff,.485],[2.1,3.8,-4.75,0xfffcf6,1.09]]}
    };
    return root;
  };
})();
