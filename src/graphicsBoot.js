import {WebGLRenderer} from 'three';

export class GraphicsUnavailable extends Error {}

// 每轮只保留一个画布。失败后换新画布，避免再次取得已丢失的上下文。
export async function startGraphics(canvas,quality,report){
  const low=quality.id==='low';
  const attempts=[
    {powerPreference:low?'default':'high-performance',antialias:quality.antialias},
    {powerPreference:low?'low-power':'default',antialias:false},
    {powerPreference:low?'default':'low-power',antialias:false},
  ];
  let cause;
  for(const [i,options] of attempts.entries()){
    if(i){
      report('正在尝试兼容图形模式…');
      await new Promise(resolve=>setTimeout(resolve,i===1?180:750));
      const fresh=canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      canvas=fresh;
    }
    let context;
    try{
      // 直接复用实际渲染上下文，避免额外探测占用移动端的 WebGL 名额。
      context=canvas.getContext('webgl2',{...options,alpha:false,depth:true,stencil:false,
        preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:false});
      if(!context||context.isContextLost()||!context.getContextAttributes()){
        throw new Error('WebGL 2 context unavailable');
      }
      const renderer=new WebGLRenderer({canvas,context,...options});
      return {renderer,canvas,fallback:i>0};
    }catch(error){
      cause=error;
      try{context?.getExtension('WEBGL_lose_context')?.loseContext()}catch{/* 已失效 */}
    }
  }
  throw new GraphicsUnavailable('WebGL 2 初始化失败',{cause});
}

export function showStartupError(error){
  const splash=document.getElementById('loading-screen');
  if(!splash)return;
  const graphics=error instanceof GraphicsUnavailable;
  splash.classList.remove('fade-out');
  splash.classList.add('is-error');
  document.getElementById('loading-text').textContent=graphics?'暂时无法启动 3D 画面':'校园资源加载中断';
  const help=document.getElementById('startup-help');
  help.textContent=graphics?
    '浏览器无法启用 WebGL 2。请关闭其他 3D 页面后重试。若仍失败，请用系统浏览器打开，并检查图形加速设置。':
    '请检查网络连接后重试。若设备内存紧张，请先关闭其他页面。';
  const retry=document.getElementById('startup-retry');
  retry.onclick=()=>{
    const next=new URL(location.href);
    next.searchParams.set('quality','low');
    next.searchParams.set('ao','0');
    if(next.href===location.href)location.reload();
    else location.replace(next.href);
  };
  retry.focus({preventScroll:true});
}
