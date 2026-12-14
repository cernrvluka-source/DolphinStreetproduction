/* Local object studies. No fetch(), module imports or remote resources are needed;
   the same entry point works when the HTML is opened from Finder. */
(() => {
  'use strict';
  const base = new URL('./', document.currentScript.src);
  const dialog = $('#object-view'), q = s => dialog.querySelector(s);
  const launch = $('.obj-launch'), back = q('.obj-back'), more = q('.obj-more');
  const studio = q('.obj-studio'), field=q('.obj-field'), canvas=q('.obj-canvas');
  const poster=q('.obj-poster'), proof=q('.obj-photo img');
  const status=q('.obj-label span'),info=q('.obj-info'),note=q('#obj-caption');
  function noteOpen(show){
    note.hidden=!show;
    info.setAttribute('aria-expanded',String(show));
  }
  info.onclick=()=>noteOpen(note.hidden);
  dialog.addEventListener('pointerdown',e=>{if(!e.target.closest('.obj-label'))noteOpen(false)});
  dialog.addEventListener('focusin',e=>{if(!e.target.closest('.obj-label'))noteOpen(false)});
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!note.hidden){e.preventDefault();e.stopPropagation();noteOpen(false);info.focus({preventScroll:true})}
  });
  const zoomIn=q('[data-tool=plus]'), zoomOut=q('[data-tool=minus]');
  const clamp=(n,lo,hi) => Math.min(hi,Math.max(lo,n));
  const pointer = new Map();
  let generation = 0, selectedFrom, libraries, gl, renderer, scene, camera, environment, pivot, rest;
  let input, pose, current, dirty = false, drawJob, t0, tilt = 0;
  let lastWidth=0, lastHeight=0, lastSamples=0, startSize, distance;
  const minZoom=.66, maxZoom=2.6;
  const script = file => new Promise((resolve,reject) => {
    const node = document.createElement('script');
    node.src=new URL(file,base).href;
    node.onload=resolve; node.onerror=reject;
    document.head.append(node);
  });
  // Edition plates, stock and geometry are classic scripts for offline file://.
  // Use only isolated overrides over the unmodified base catalogue.
  let binding;
  function edition(file,factory,printLayers=[]) {
    let source;
    return async (T,helpers)=>{
      await (binding ||= Promise.all([script('hardcover.js'),script('book-stock.js')]));
      await (source ||= (async()=>{
        if(printLayers.length)await Promise.all(printLayers.map(script));
        await Promise.all([script(file+'-art.js'),script(file+'.js')]);
      })());
      const model=await window[factory](T,helpers);
      const maxAniso=renderer.capabilities.getMaxAnisotropy();
      model.traverse(o=>{
        for(const m of (Array.isArray(o.material)?o.material:[o.material])){
          if(!m)continue;
          for(const map of Object.values(m))if(map?.isTexture){
            map.anisotropy=model.userData.workId===64 && map===m.map
              ? maxAniso : Math.min(maxAniso,map.anisotropy);
          }
        }
      });
      return model;
    };
  }
  const load = () => libraries ||= Promise.all([script('three.min.js'),script('models.js')]).then(()=>{
    window.DOLPHIN_3D_ASSETS=Object.freeze({
      ...window.DOLPHIN_3D_ASSETS,11:edition('tnt','DSPTNT'),73:edition('dior','DSPDior'),2:edition('castrol','DSPCastrol'),81:edition('aeroflot','DSPAeroflot',['aeroflot-cover.js']),
      42:edition('rotek','DSPRotek'),25:edition('most','DSPMost'),94:edition('philips','DSPPhilips',['philips-laser.js']),
      64:edition('standard','DSPStandard')
    });
  });
  // One neutral light tent per WebGL context. Bright strips give reflective foil
  // a moving highlight, leaving the colour of the photographed paper intact.
  function lightTent(T) {
    const tent=document.createElement('canvas');
    tent.width=512;tent.height=256;
    const c=tent.getContext('2d'), g=c.createLinearGradient(0,0,0,256);
    for(const [at,rgb] of [[0,'#e1e3e5'],[.47,'#777c81'],[.56,'#494c4e'],[1,'#c7c2b9']])g.addColorStop(at,rgb);
    c.fillStyle=g;c.fillRect(0,0,512,256);
    for(const [x,y,w,h,tint] of [[20,95,89,61,'#fdfbf4'],[170,70,23,94,'#fafcff'],[249,117,43,59,'#303236'],[313,31,96,44,'#ffffff'],[440,74,45,75,'#ffffff']]){
      c.fillStyle=tint;c.fillRect(x,y,w,h);
    }
    const source=new T.CanvasTexture(tent);
    source.colorSpace=T.SRGBColorSpace;
    const pmrem=new T.PMREMGenerator(renderer);
    const target=pmrem.fromEquirectangular(source);
    source.dispose();pmrem.dispose();
    return target;
  }
  const standardStage={
    ambient:1.12,beams:[[-4.5,6,6,0xfffcf6,1.68],[4.5,1.1,3.8,0xf5f8ff,.63],[1,4,-3,0xfff5e1,1.36]]
  };
  let dome, lamps;
  function setStage(profile=standardStage){
    dome.intensity=profile.ambient;
    for(let i=0;i<lamps.length;i++){
      const [x,y,z,colour,intensity]=profile.beams[i];
      lamps[i].position.set(x,y,z);
      lamps[i].color.setHex(colour);
      lamps[i].intensity=intensity;
    }
  }
  function setup() {
    if(renderer)return;
    const T=window.THREE;
    renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    renderer.setClearColor(0,0);
    renderer.outputColorSpace=T.SRGBColorSpace;
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(26,1,.05,100);
    environment=lightTent(T);
    scene.environment=environment.texture;
    dome=new T.HemisphereLight(0xfffefc,0xeee9e4,1.12);
    lamps=Array.from({length:3},()=>new T.DirectionalLight());
    scene.add(dome,...lamps);
    setStage();
    pivot=new T.Group();
    scene.add(pivot);
  }
  // Release GPU meshes and map buffers on project changes, even during a fast swipe.
  function release(model) {
    if(!model)return;
    model.removeFromParent();
    const resources=new Set();
    model.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      for(const m of (Array.isArray(o.material)?o.material:[o.material])){
        if(!m)continue;
        resources.add(m);
        for (const map of Object.values(m)) if(map?.isTexture)resources.add(map);
      }
    });
    resources.forEach(r=>r.dispose());
  }
  function unload() {
    generation++;
    glide=null;target=false;action=null;frames=null;
    delete studio.dataset.open;delete studio.dataset.motion;
    noteOpen(false);
    pointer.clear();tilt=0;
    cancelAnimationFrame(drawJob);
    drawJob=0;
    readingLeaf=null;
    release(current);current=null;
    renderer?.renderLists.dispose();
    canvas.removeAttribute('data-work');
  }
  function fallback() {
    unload();
    studio.dataset.mode='photo';
    status.textContent='Фотография проекта';
  }
  function updateSize() {
    const w=field.clientWidth,h=field.clientHeight;
    if(!w||!h||!current)return;
    // The Wire-O edge resolves better with two samples per CSS pixel,
    // even on a 1x monitor. Keep the existing overall pixel limit.
    const detailSamples=[11,42,64,73].includes(current.userData.workId)?2:0;
    const resolution=Math.min(Math.max(devicePixelRatio||1,detailSamples),2.25,Math.sqrt(2350000/(w*h)));
    if(w!==lastWidth||h!==lastHeight||resolution!==lastSamples){
      renderer.setDrawingBufferSize(w,h,resolution);
      lastWidth=w;lastHeight=h;lastSamples=resolution;
    }
    camera.aspect=w/h;
    const extents=action?.cameraExtent?.(startSize,camera.aspect,percent)??Math.max(startSize.x/camera.aspect,startSize.y);
    distance=extents/(2*Math.tan(camera.fov*Math.PI/360)*nominal.fit)+startSize.z*.36;
    camera.position.z=distance;
    dirty=false;
  }
  // A wide spread can be taller than its initial bounds when seen end-on.
  // Compute the minimum perspective distance for *this* orbit, not an enclosing
  // sphere (which shrinks the normal cover view). Manual zoom is applied after.
  function orbitDistance(margin) {
    pivot.updateMatrixWorld(true);
    const ky=1/(margin*Math.tan(camera.fov*Math.PI/360));
    const kx=ky/camera.aspect;
    let required=0;
    current.traverseVisible(mesh=>{
      const pos=mesh.geometry?.attributes.position;
      if(!pos||mesh.userData.excludeFromFit||mesh.material?.visible===false)return;
      const e=mesh.matrixWorld.elements, a=pos.array;
      for(let i=0;i<a.length;i+=3){
        const x=a[i],y=a[i+1],z=a[i+2];
        const wx=x*e[0]+y*e[4]+z*e[8]+e[12];
        const wy=x*e[1]+y*e[5]+z*e[9]+e[13];
        const wz=x*e[2]+y*e[6]+z*e[10]+e[14];
        required=Math.max(required,wz+Math.max(Math.abs(wx)*kx,Math.abs(wy)*ky));
      }
    });
    const shoulder=distance*.018;
    const blend=Math.max(0,shoulder-Math.abs(required-distance));
    return Math.max(distance,required)+blend*blend/(4*shoulder);
  }
  // Edition 04: as the spread is enlarged, frame the printed right leaf
  // instead of the binding. Use an actual centre sample of the curved mesh,
  // not a screen-space constant or a fixed canvas aspect. Orbit transforms
  // are already up to date from orbitDistance. No retained model references.
  let readingLeaf=null;
  function setReadingLeaf(model,id){
    readingLeaf=null;
    // The January date strip has no central vertex: follow an interior point
    // of the real printed page, not a vertex on its rectangular outer contour.
    if(id===64){
      const leaf=model.getObjectByName('Январь / 01');
      if(leaf?.userData.readingTarget)readingLeaf={leaf,anchor:leaf.userData.readingTarget,point:new window.THREE.Vector3()};
      return;
    }
    if(id!==81)return;
    const leaf=model.getObjectByName('Leaf / right'),uv=leaf?.geometry.attributes.uv;
    if(!uv)return;
    let index=0,dist=Infinity;
    for(let i=0;i<uv.count;i++){
      const d=(uv.getX(i)-.5)**2+(uv.getY(i)-.5)**2;
      if(d<dist){dist=d;index=i}
    }
    readingLeaf={leaf,index,point:new window.THREE.Vector3()};
  }
  function focusReadingLeaf() {
    camera.position.x=camera.position.y=0;
    // Keep the eyes, not the ends of the sticks, central under magnification.
    // An edge or reverse view still focuses on the physical mounting pads.
    if(current.userData.workId===11&&pose.zoom>1&&current.userData.focus){
      const e=current.matrixWorld.elements;
      const front=clamp((e[10]/Math.hypot(e[8],e[9],e[10])-.12)/.55,0,1);
      const reach=clamp(2.35*(1-1/pose.zoom),0,1);
      const weight=front*front*(3-2*front)*reach*reach*(3-2*reach);
      const aim=current.userData.focus.clone().applyMatrix4(current.matrixWorld);
      camera.position.x=aim.x*weight;camera.position.y=aim.y*weight;
      return;
    }
    if(!readingLeaf||pose.zoom<=1||percent<=.92)return;
    const {leaf,index,point}=readingLeaf;
    const e=leaf.matrixWorld.elements;
    // Unwind at grazing angles, so the back keeps the ordinary orbit centre.
    const facing=clamp((e[10]/Math.hypot(e[8],e[9],e[10])-.08)/.45,0,1);
    const open=clamp((percent-.92)/.08,0,1);
    const gain=2.19*(1-1/pose.zoom);
    const reach=gain<.84?gain:1-Math.max(0,1.16-gain)**2/.64;
    const weight=reach*facing*facing*(3-2*facing)*open*open*(3-2*open);
    if(readingLeaf.anchor)point.copy(readingLeaf.anchor);
    else point.fromBufferAttribute(leaf.geometry.attributes.position,index);
    point.applyMatrix4(leaf.matrixWorld);
    camera.position.x=point.x*weight;camera.position.y=point.y*weight;
  }
  function render(now) {
    drawJob=0;
    if(!current||!dialog.open||document.hidden)return;
    drive(now);
    if(dirty)updateSize();
    const damp=reduced.matches?1:1-Math.exp(-clamp(now-t0,10,90)/(pointer.size?20:72));
    t0=now;
    let pending=false;
    for(const key of ['pitch','yaw','zoom']){
      const delta=input[key]-pose[key];
      if(reduced.matches||Math.abs(delta)<.0008)pose[key]=input[key];
      else {pose[key]+=delta*damp;pending=true}
    }
    const sweep=movement?clamp((now-movement.begin)/duration,0,1):1;
    const orbit=movement?movement.d*(1-sweep)**2*(1-1.42*sweep):0;
    pivot.rotation.set(nominal.pitch+pose.pitch+.08*orbit,nominal.yaw+pose.yaw+.67*orbit,nominal.roll,'XYZ');
    if(current.userData.fitMargin)camera.position.z=orbitDistance(current.userData.fitMargin);
    focusReadingLeaf();
    camera.zoom=pose.zoom;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    if(pending||glide||sweep<1)redraw();
  }
  function redraw(){
    if(!drawJob&&dialog.open&&current)drawJob=requestAnimationFrame(render);
  }
  function updateZoom(zoom) {
    if(!current)return;
    input.zoom=clamp(zoom,minZoom,maxZoom);
    zoomIn.disabled=input.zoom>=maxZoom;
    zoomOut.disabled=input.zoom<=minZoom;
    redraw();
  }
  function rotate(x,y=0) {
    if(!current)return;
    input.yaw+=x;
    input.pitch=clamp(input.pitch+y,-Math.PI/2,Math.PI/2);
    redraw();
  }
  // Geometry is immutable at the root. The factory can move child assemblies;
  // an independent rig recentres them without accumulating transformations.
  const actuator=q('.obj-act'), objectState=q('.obj-state');
  let action=null, percent=0, target=false, glide=null, rig, frames, nominal;
  const samples=6;
  function describeAction(){
    if(!action)return;
    const label=target?action.closeAction:action.action;
    actuator.querySelector('span').textContent=label;
    actuator.setAttribute('aria-expanded',String(target));
    actuator.title=label+' (Enter на модели)';
    studio.dataset.open=String(target);
    studio.dataset.motion=glide?'changing':'still';
  }
  function frameAt(p){
    const T=window.THREE;
    action?.setOpen(p);
    const open=action?.openView||rest;
    const mix=k=>rest[k]+((open[k]??rest[k])-rest[k])*p;
    const view={yaw:mix('yaw'),pitch:mix('pitch'),roll:mix('roll'),fit:mix('fit')};
    pivot.rotation.set(view.pitch,view.yaw,view.roll,'XYZ');
    pivot.updateMatrixWorld(true);
    // Ignore hidden inserts, including pages that have not yet been revealed.
    const box=new T.Box3(),v=new T.Vector3();
    current.traverseVisible(obj=>{
      const attrs=obj.geometry?.attributes;
      if(!attrs?.position||obj.userData.excludeFromFit||obj.material?.visible===false||obj.material?.opacity===0)return;
      if(obj.isInstancedMesh){box.expandByObject(obj);return}
      for(let j=0;j<attrs.position.count;j++){
        v.fromBufferAttribute(attrs.position,j).applyMatrix4(obj.matrixWorld);
        box.expandByPoint(v);
      }
    });
    if(box.isEmpty())box.setFromObject(current,true);
    const center=box.getCenter(new T.Vector3()).applyQuaternion(pivot.quaternion.clone().invert());
    return {center,size:box.getSize(new T.Vector3()),view};
  }
  function positionRig(p) {
    if(action?.frameTrack){nominal=action.frameTrack(p,frames,rig.position,startSize);dirty=true;return}
    const n=(frames.length-1)*p;
    const i=Math.floor(n),t=n-i, a=frames[i],b=frames[Math.min(i+1,frames.length-1)];
    rig.position.copy(a.center).lerp(b.center,t).multiplyScalar(-1);
    const mix=k=>a.view[k]+(b.view[k]-a.view[k])*t;
    nominal={yaw:mix('yaw'),pitch:mix('pitch'),roll:mix('roll'),fit:mix('fit')};
    startSize.copy(a.size).lerp(b.size,t);
    dirty=true;
  }
  function commit(value){
    percent=value;
    action?.setOpen(value);
    positionRig(value);
  }
  function setPoseHome(){
    input.yaw=0;input.pitch=0;
    pose.yaw-=Math.round(pose.yaw/(Math.PI*2))*Math.PI*2;
    updateZoom(1);
  }
  function unfold(next){
    if(!current||!action)return;
    if(glide?.intro)glide.intro.setCut(1,false);
    target=next;
    const goal=Number(next);
    setPoseHome();
    if(reduced.matches||goal===percent){
      glide=null;commit(goal);
    }else{
      glide={from:percent,goal,start:performance.now(),intro:next&&percent===0?action.intro:null,duration:Math.max(280,Math.abs(goal-percent)*(action.durationMs||1150))};
    }
    describeAction();
    objectState.textContent=current.userData.title+'. '+(next?'Модель раскрыта. '+action.closeAction+'.':'Исходный вид.');
    redraw();
  }
  function drive(now){
    if(!glide)return;
    // Preparatory manufacturing pass; it shares the existing render loop.
    // Cancelling, changing work or opting out of motion never queues a timer.
    if(glide.intro){
      const lead=glide.intro.durationMs,phase=reduced.matches?1:clamp((now-glide.start)/lead,0,1);
      glide.intro.setCut(phase,phase<1);
      if(phase<1)return;
      glide.start+=lead;glide.intro=null;
    }
    const f=reduced.matches?1:clamp((now-glide.start)/glide.duration,0,1);
    const eased=action?.timeCurve?.(f)??(f*f*(3-2*f));
    commit(glide.from+(glide.goal-glide.from)*eased);
    if(f===1){glide=null;describeAction()}
  }
  function reset(){
    if(!current)return;
    if(action&&(target||glide))unfold(false);
    else setPoseHome();
  }
  actuator.onclick=()=>unfold(!target);
  function mount(model,item) {
    const T=window.THREE;
    current=model;
    setReadingLeaf(model,item.workId);
    setStage(model.userData.stage);
    action=![11,73].includes(item.workId)&&typeof model.userData.setOpen==='function'?model.userData:null;
    target=false;percent=0;glide=null;
    objectState.textContent='';
    if(!rig){rig=new T.Group();pivot.add(rig)}
    rig.position.set(0,0,0);
    rig.add(model);
    rest={yaw:-.32,pitch:.20,roll:0,fit:.82,...model.userData.view};
    startSize=new T.Vector3();
    const count=action?.frameSamples||samples;
    frames=Array.from({length:action?count+1:1},(_,i)=>frameAt(i/count));
    commit(0);
    if(startSize.length()<=.00001)throw Error('Empty model');
    input={zoom:1,pitch:0,yaw:0};pose={...input};
    actuator.hidden=actuator.disabled=!action;
    const keys='ArrowLeft ArrowRight ArrowDown ArrowUp Home + -';
    canvas.setAttribute('aria-keyshortcuts',keys+(action?' Enter':''));
    q('#object-help').textContent='Перетаскивайте мышью или пальцем. Стрелки поворачивают модель, плюс и минус меняют масштаб. '+(action?'Enter: '+action.action+'. ':'')+'Home возвращает исходный вид.';
    if(!action){
      actuator.removeAttribute('aria-expanded');
      actuator.removeAttribute('title');
      actuator.querySelector('span').textContent='';
    }
    describeAction();
    zoomOut.disabled=zoomIn.disabled=false;
    studio.dataset.mode='live';
    canvas.dataset.work=String(item.workId);
    canvas.setAttribute('aria-label','3D-модель: '+item.client+', '+printableName(item.shortTitle));
    status.textContent='3D-реконструкция по фотографиям';
    q('#obj-caption strong').textContent=model.userData.title||item.shortTitle;
    q('#obj-caption p').textContent=model.userData.note||'Пропорции приблизительны.';
    dirty=true;
    t0=performance.now();
    render(t0);
  }
  async function prepare(item){
    try {
      if(!gl){
        const flags={alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'};
        gl=canvas.getContext('webgl2',flags)||canvas.getContext('webgl',flags);
      }
      if(!gl||gl.isContextLost())return null;
      await load();
      if(!dialog.open)return null;
      setup();
      const T=window.THREE, waiting=[];
      const texture=image=>{
        const loader=new T.TextureLoader();
        let texture;
        waiting.push(new Promise((resolve,reject)=>{
          texture=loader.load(image,resolve,undefined,reject);
          texture.colorSpace=T.SRGBColorSpace;
          texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
        }));
        return texture;
      };
      const model=await window.DOLPHIN_3D_ASSETS[item.workId](T,{texture,render:redraw});
      try{await Promise.all(waiting)}
      catch(err){release(model);throw err}
      return model;
    } catch (error) {return null}
  }
  function showModel(model,item){
    if(!model){fallback();return}
    try{mount(model,item)}
    catch(error){fallback()}
  }
  async function rebuild(item){
    unload();
    const serial=generation;
    studio.dataset.mode='loading';
    status.textContent='Загружаем модель…';
    const model=await prepare(item);
    if(serial!==generation||!dialog.open){release(model);return}
    showModel(model,item);
  }
  const resize=()=>{dirty=true;redraw()};
  if(window.ResizeObserver)new ResizeObserver(resize).observe(field);
  else window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',redraw);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();fallback();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    renderer?.dispose();environment?.dispose();
    renderer=null;gl=null;lastWidth=lastHeight=0;
    if(dialog.open)rebuild(deck[active]);
  });

  // Vertical swipes still scroll the document on phones; two fingers can zoom.
  const span=()=>{
    const [a,b]=pointer.values();
    return a&&b ? Math.hypot(a.x-b.x,a.y-b.y):0;
  };
  canvas.addEventListener('pointerdown',e=>{
    if(!current||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    canvas.focus({preventScroll:true});
    pointer.set(e.pointerId,{x:e.clientX,y:e.clientY});
    tilt=span();
  });
  canvas.addEventListener('pointermove',e=>{
    const point=pointer.get(e.pointerId);
    if(!point||!current)return;
    const dx=e.clientX-point.x,dy=e.clientY-point.y;
    point.x=e.clientX;point.y=e.clientY;
    if(pointer.size>1){
      const length=span();
      if(tilt)updateZoom(input.zoom*length/tilt);
      tilt=length;
    }else{
      const k=4.7/Math.max(260,Math.min(field.clientWidth,field.clientHeight));
      rotate(dx*k,dy*k*.82);
    }
  });
  for (const kind of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(kind,e=>{
    pointer.delete(e.pointerId);tilt=span();
  });
  canvas.addEventListener('wheel',e=>{
    if(!current||e.ctrlKey||dialog.scrollHeight>dialog.clientHeight+1||!e.cancelable)return;
    e.preventDefault();
    updateZoom(input.zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-120,120)*.0024));
  },{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(!current||e.ctrlKey||e.altKey||e.metaKey)return;
    const actions={
      ArrowLeft:()=>rotate(-.24), ArrowRight:()=>rotate(.24),
      ArrowUp:()=>rotate(0,-.17), ArrowDown:()=>rotate(0,.17),
      '+':()=>updateZoom(input.zoom*1.14),'=':()=>updateZoom(input.zoom*1.14),
      '-':()=>updateZoom(input.zoom/1.14), Home:reset, '0':reset
    };
    if(action)actions.Enter=()=>{if(!e.repeat)unfold(!target)};
    if(!Object.hasOwn(actions,e.key))return;
    e.preventDefault();e.stopPropagation();actions[e.key]();
  });
  q('[data-tool=turn]').onclick=()=>rotate(Math.PI/4);
  zoomIn.onclick=()=>updateZoom(input.zoom*1.25);
  zoomOut.onclick=()=>updateZoom(input.zoom/1.25);
  q('[data-tool=reset]').onclick=reset;

  // Archive shots stay separate from the digital reconstruction. The link to the
  // full record uses the catalogue's original text and its own canonical anchor.
  const impressions = {
     11:['catalog-048.jpg','tnt','Китайские маски и оранжевая упаковка к премьере «Турандот».',
        'К премьере «Турандот» мы придумали подарок для гостей TNT: традиционные китайские маски на палочках. На одной из них рисунок повторяет крылья бабочки.'],
     73:['square','image','Чёрная вуаль и лента на приглашении Dior.',
        'Для приглашения мы соединили два вида бумаги и полупрозрачную ткань. Нанесли рисунок шелкографией, добавили тиснение и вручную закрепили атласную ленту.'],
      2:['catalog-231.jpg','catalog-229.jpg','Реклама Castrol и гоночные страницы юбилейной книги.',
        'В книгу к 115-летию Castrol вошли гоночные афиши, старые объявления и эмблемы разных лет. Студия разработала дизайн и выпустила тираж.'],
     81:['catalog-221.jpg','detailc81.jpg','Обложка и футляр Книги памяти «Аэрофлота».',
        'Чтобы рассказать историю «Аэрофлота» голосами его ветеранов, мы записали сотни часов интервью. В книге воспоминания соседствуют с портретами героев.'],
     42:['catalog-366.jpg','catalog-365.jpg','Графика на основе лопаток турбины в материалах «Ротек».',
        'Ритм лопаток турбины стал основой одного из образов серии. Для «Ротек» мы придумали слоганы и перенесли графику на рекламные и корпоративные материалы.'],
     25:['image','square','Снежинка и серебряные детали новогоднего комплекта АБ «Мост».',
        'В новогоднюю серию вошли календари, открытки, конверты и упаковка. Для отделки мы выбрали тиснение, шелкографию и лазерную высечку. Комплекты собрали вручную.'],
     94:['image','wide','Платок Philips и резной узор на подарочном конверте.',
        'Солнечный рисунок вырезали лазером в голубой бумаге Plike плотностью 120 г/⁠м². Для конверта подобрали золотистую атласную ленту шириной 25 мм.'],
     64:['image','wide','Страницы настольного календаря Standard Bank.',
        'В орнамент настольного календаря мы вплели узор из золотой голографической фольги. При повороте календаря тиснение переливается на свету.']
  };

  function paint(item) {
    const [main,inset,alt,lead]=impressions[item.workId];
    const photo=key=>photos[key==='tnt'?item.wide:item[key]||key];
    const client=q('#object-client');
    client.textContent=item.client;
    client.classList.toggle('long',item.client.length>10);
    client.lang=/[А-Яа-я]/.test(item.client)?'ru':'en';
    q('#object-name').textContent=printableName(item.shortTitle);
    q('#object-text').textContent=lead;
    q('.obj-count b').textContent=number(active+1);
    q('.obj-count i').style.setProperty('--part',(active+1)*100/deck.length+'%');
    const preview=photo(inset) || photos[item.cover];
    poster.src=photo(main)||photos[item.cover];
    poster.alt=alt;
    proof.src=preview;
    proof.alt=item.alt;
    proof.style.objectPosition=item.position;
    more.href=projectLink(item);
    dialog.dataset.id=item.workId;
    dialog.scrollTop=0;
  }
  function showPhotos(usePoster=false) {
    const item=byId(dialog.dataset.id)||deck[active];
    const [main,inset]=impressions[item.workId];
    const name=key=>key==='tnt'?item.wide:item[key]||key;
    const set=new Set([name(inset),name(main),...item.images]);
    const images=[...set].filter(k=>photos[k]);
    reading={...item,images};
    openPhoto(usePoster?Math.max(0,images.indexOf(name(main))):0);
  }
  function enter(index,from) {
    if(dialog.open)return;
    selectedFrom=from;
    arrange(index,currentFan(),true);
    untilt();
    dialog.showModal();
    back.focus({preventScroll:true});
    paint(deck[index]);
    rebuild(deck[index]);
  }
  function leave() {
    pendingIndex++;
    clearMovement();
    delete dialog.dataset.pending;
    unload();
    dialog.close();
    const target=selectedFrom?.classList.contains('print')?prints[active]:selectedFrom;
    (target||launch).focus({preventScroll:true});
  }
  // A new work is staged offscreen: keep the current scene live until both the
  // next local textures and its photographic proof have been decoded. Only the
  // most recent selection commits. Stale work never replaces the visible one.
  const content=q('.obj-content'), tools=q('.obj-tools');
  const duration=630;
  let movement=null, pendingIndex=0;
  function clearMovement(){
    if(!movement)return;
    const was=movement;
    movement=null;
    for(const clip of was.clips)clip.cancel();
    for(const trace of was.layers)trace.remove();
    clearTimeout(was.timer);
    delete dialog.dataset.transition;
    redraw();
  }
  function contextFrame(){
    const parent=content.getBoundingClientRect();
    const layers=[];
    function trace(el){
      const rect=el.getBoundingClientRect(), clone=el.cloneNode(true);
      for(const node of [clone,...clone.querySelectorAll('[id]')]){
        if(node.id){node.dataset.print=node.id;node.removeAttribute('id')}
      }
      Object.assign(clone.style,{left:(rect.left-parent.left)+'px',top:(rect.top-parent.top)+'px',
        width:rect.width+'px',height:rect.height+'px'});
      clone.setAttribute('aria-hidden','true');
      clone.classList.add('obj-copy-trace');
      clone.inert=true;
      layers.push(clone);
      return clone;
    }
    const title=trace(q('.obj-title')), lead=trace(q('#object-text'));
    const photo=proof.cloneNode(true);
    photo.className='obj-photo-trace';
    photo.setAttribute('aria-hidden','true');
    const sceneCopy=current?document.createElement('canvas'):poster.cloneNode();
    if(current){
      sceneCopy.width=canvas.width;sceneCopy.height=canvas.height;
      // Copy in the render pass, before WebGL releases its drawing buffer.
      renderer.render(scene,camera);
      sceneCopy.getContext('2d').drawImage(canvas,0,0);
      sceneCopy.className='obj-scene-trace';
      sceneCopy.dataset.work=canvas.dataset.work||'';
    }else sceneCopy.className='obj-scene-trace obj-poster-trace';
    sceneCopy.setAttribute('aria-hidden','true');
    layers.push(sceneCopy,photo);
    const oldBox=field.getBoundingClientRect(),oldPhoto=proof.parentElement.getBoundingClientRect();
    const text=actuator.textContent;
    return {title, lead, photo, sceneCopy, layers, oldBox, oldPhoto, text};
  }
  function expose(old,direction){
    if(!old||reduced.matches||document.hidden||!dialog.open)return;
    const d=direction;
    const clips=[];
    const move=(node,frames,length=duration,easing='linear',delay=0)=>{
      const anim=node.animate(frames,{duration:length,fill:'both',easing,delay});
      clips.push(anim);
    };
    const ease='cubic-bezier(.16,.76,.19,1)';
    const target=current?canvas:poster;
    const box=field.getBoundingClientRect();
    const offset=old.oldBox.top-box.top;
    const imageBox=proof.parentElement.getBoundingClientRect();
    const imageDiff=old.oldPhoto.top-imageBox.top;
    const scale=old.oldPhoto.height/Math.max(1,imageBox.height);
    movement={begin:performance.now(),d,clips,layers:old.layers};
    dialog.dataset.transition=d>0?'forward':'backward';
    content.append(old.title,old.lead);
    proof.after(old.photo);
    field.append(old.sceneCopy);
    Object.assign(old.sceneCopy.style,{height:old.oldBox.height+'px',top:offset+'px'});
    // Objects move on the same shallow arc. The incoming study physically turns
    // about its own Y axis as it settles. A reflected direction is used for Back.
    const slide=(x,y,s,a)=>'translate3d('+(x*d)+'%,'+y+'%,0) rotate('+(a*d)+'deg) scale('+s+')';
    move(old.sceneCopy,[
      {offset:0,transform:slide(0,0,1,0),opacity:1,easing:'cubic-bezier(.44,.02,.72,.69)'},
      {offset:.42,transform:slide(-39,1,.87,-3),opacity:.86,easing:'cubic-bezier(.23,.58,.52,.94)'},
      {offset:.73,transform:slide(-95,3,.78,-6),opacity:0},
      {offset:1,transform:slide(-102,3,.78,-6),opacity:0}
    ]);
    move(target,[
      {offset:0,transform:slide(100,2,.81,5),opacity:0},
      {offset:.14,transform:slide(93,2,.83,4.7),opacity:.24,easing:'cubic-bezier(.36,.03,.77,.71)'},
      {offset:.42,transform:slide(47,1.3,.9,2.4),opacity:.94,easing:'cubic-bezier(.16,.72,.22,.99)'},
      {offset:.85,transform:slide(-.72,-.18,1.003,-.08),opacity:1,easing:'ease-in-out'},
      {offset:1,transform:'none',opacity:1}
    ]);
    // Keep headings legible. Old and new glyphs never crossfade on top of one
    // another. A short directional crop brings in the new photograph.
    for(const [index,el] of [old.title,old.lead].entries()){
      move(el,[{opacity:1,transform:'none'},{opacity:0,transform:'translateX('+(-d*19)+'px)'}],
        133,'cubic-bezier(.46,0,.8,.46)',index*26);
    }
    for(const [index,el] of [q('.obj-title'),q('#object-text')].entries()){
      move(el,[{opacity:0,transform:'translateX('+(d*29)+'px)'},{opacity:1,transform:'none'}],350,ease,137+index*33);
    }
    move(proof.parentElement,[
      {transformOrigin:'center bottom',transform:'translateY('+(imageDiff+old.oldPhoto.height-imageBox.height)+'px) scaleY('+scale+')'},
      {transformOrigin:'center bottom',transform:'none'}
    ],444,ease);
    move(old.photo,[
      {clipPath:'inset(0 0 0 0)',transform:'none'},
      {clipPath:d>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)',transform:'scale(1.047)'}
    ],405,'cubic-bezier(.56,.01,.18,.99)',26);
    move(proof,[{transform:'scale(1.075) translateX('+(d*2.7)+'%)'},{transform:'none'}],555,ease);
    move(tools,[{opacity:.68},{opacity:1}],330,ease);
    if(!actuator.hidden&&old.text!==actuator.textContent)move(actuator,[
      {opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}
    ],260,ease,145);
    const ticket=movement;
    const finish=()=>{if(movement===ticket)clearMovement()};
    clips[1].onfinish=finish;
    movement.timer=setTimeout(finish,duration+100);
    redraw();
  }
  const timed=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function step(direction) {
    arrange(active+direction,currentFan(),true);
    const token=++pendingIndex;
    const item=deck[active];
    if(String(item.workId)===dialog.dataset.id){
      delete dialog.dataset.pending;
      return;
    }
    dialog.dataset.pending=String(item.workId);
    const [main,inset]=impressions[item.workId];
    const decode=name=>{
      const img=new Image();
      img.src=photos[name==='tnt'?item.wide:item[name]||name]||photos[item.cover];
      return img.decode().catch(()=>{});
    };
    const wait=movement?Math.max(0,movement.begin+duration*.78-performance.now()):0;
    const [model]=await Promise.all([prepare(item),decode(inset),decode(main),wait?timed(wait):null]);
    if(token!==pendingIndex||!dialog.open){release(model);return}
    delete dialog.dataset.pending;
    clearMovement();
    noteOpen(false);
    const canAnimate=!reduced.matches&&!document.hidden&&studio.dataset.mode!=='loading';
    const old=canAnimate?contextFrame():null;
    unload();
    paint(item);
    showModel(model,item);
    expose(old,direction);
  }
  window.addEventListener('resize',clearMovement);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMovement()});
  reduced.addEventListener('change',()=>{if(reduced.matches){clearMovement();redraw()}});
  for(const [index,element] of prints.entries()){
    element.onclick=event=>{
      if(index!==active){
        arrange(index);
        element.focus({preventScroll:true});
        return;
      }
      if(event.detail&&fanMotion&&Math.abs(currentFan().position-fanTarget)>.2)return;
      enter(index,element);
    };
  }
  launch.onclick=()=>enter(active,launch);
  caption.setAttribute('aria-haspopup','dialog');
  caption.onclick=e=>{
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
    e.preventDefault();enter(active,caption);
  };
  back.onclick=leave;
  dialog.oncancel=e=>{e.preventDefault();leave()};
  more.onclick=e=>{
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
    leave();
  };
  q('.obj-photo').onclick=()=>showPhotos(false);
  q('.obj-other').onclick=()=>showPhotos(true);
  q('.obj-next').onclick=()=>step(1);
  q('.obj-prev').onclick=()=>step(-1);
  bindSwipe(q('.obj-title'),step);
  bindSwipe(q('.obj-proof'),step);
  bindSwipe(q('.obj-rail'),step);
  dialog.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();e.stopPropagation();
      if(!e.repeat)step(e.key==='ArrowRight'?1:-1);
    }
  });
  window.addEventListener('hashchange',()=>{if(dialog.open)leave()});
})();