import {WebGLRenderer} from 'three';

export class GraphicsUnavailable extends Error {}

// 每轮只保留一个画布。失败后换新画布，避免再次取得已丢失的上下文。
export async function startGraphics(canvas,quality,report){
  const low=quality.id==='low';
  const safe=new URLSearchParams(location.search).get('compat')==='1';
  const attempts=[
    {powerPreference:low||safe?'default':'high-performance',antialias:!safe&&quality.antialias},
    {powerPreference:low?'low-power':'default',antialias:false},
    {powerPreference:low?'high-performance':'low-power',antialias:false},
    {powerPreference:'default',antialias:false,alpha:true},
  ];
  let cause,stage='context',detail='';
  const delays=[0,250,950,2600];
  for(const [i,options] of attempts.entries()){
    if(i){
      report('正在恢复图形环境 · '+(i+1)+' / '+attempts.length);
      await new Promise(resolve=>setTimeout(resolve,delays[i]));
      const fresh=canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      canvas=fresh;
    }
    if(safe||i>0){canvas.width=1;canvas.height=1;}
    let context;
    stage='context';
    const onFailure=e=>{if(e.statusMessage)detail=e.statusMessage.slice(0,320)};
    canvas.addEventListener('webglcontextcreationerror',onFailure);
    try{
      // 直接复用实际渲染上下文，避免额外探测占用移动端的 WebGL 名额。
      context=canvas.getContext('webgl2',{alpha:false,...options,depth:true,stencil:false,
        preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:false});
      if(context)stage='lost';
      if(!context||context.isContextLost()||!context.getContextAttributes()){
        throw new Error('WebGL 2 context unavailable');
      }
      stage='renderer';
      const renderer=new WebGLRenderer({canvas,context,...options});
      if(context.isContextLost()){
        stage='lost';
        renderer.dispose();
        throw new Error('启动期间图形上下文丢失');
      }
      return {renderer,canvas,fallback:safe||i>0};
    }catch(error){
      cause=error;
      try{context?.getExtension('WEBGL_lose_context')?.loseContext()}catch{/* 已失效 */}
    }finally{
      canvas.removeEventListener('webglcontextcreationerror',onFailure);
    }
  }
  const failure=new GraphicsUnavailable('WebGL 2 初始化失败',{cause});
  failure.stage=stage;
  failure.detail=stage==='context'&&detail?detail:cause?.message;
  throw failure;
}

export function showStartupError(error){
  const splash=document.getElementById('loading-screen');
  if(!splash)return;
  const graphics=error instanceof GraphicsUnavailable;
  splash.classList.remove('fade-out');
  splash.classList.add('is-error');
  document.getElementById('loading-text').textContent=graphics?'暂时无法启动 3D 画面':'校园资源加载中断';
  const help=document.getElementById('startup-help');
  const messages={
    context:'浏览器未能创建 WebGL 2 画布。请关闭其他 3D 标签页后重试。若仍失败，用系统浏览器打开，并检查图形加速设置。',
    lost:'启动时图形连接已断开。请关闭其他占用显存的页面，再以兼容模式重试。',
    renderer:'已连接 WebGL 2，但渲染器未能启动。请尝试兼容模式，或重启浏览器。'
  };
  help.textContent=graphics?messages[error.stage]:'请检查网络连接后重试。若设备内存紧张，请先关闭其他页面。';
  const details=document.getElementById('startup-details');
  details.hidden=!graphics;
  if(graphics)details.querySelector('p').textContent=error.stage+' · '+(error.detail||'浏览器没有提供详细原因');
  const retry=document.getElementById('startup-retry');
  retry.onclick=()=>{
    const next=new URL(location.href);
    next.searchParams.set('quality','low');
    next.searchParams.set('ao','0');
    if(graphics)next.searchParams.set('compat','1');
    if(next.href===location.href)location.reload();
    else location.replace(next.href);
  };
  retry.focus({preventScroll:true});
}
