from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright
src,out=Path(sys.argv[1]),Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{rendererQA44:()=>({webgl:!!rr.isWebGLRenderer,lost:rr.getContext?.()?.isContextLost(),calls:rr.info?.render?.calls??null,triangles:rr.info?.render?.triangles??null}),grandTest54:{')
with sync_playwright() as w:
    opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
    if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
    b=w.chromium.launch(**opts);p=b.new_page(viewport={'width':960,'height':600});p.set_default_timeout(15000)
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_content(html,wait_until='load',timeout=30000);p.wait_for_function('typeof rendererQA44 === "function"',timeout=30000)
    stats=p.evaluate('rendererQA44()');print('Renderer:',stats,flush=True)
    probe=p.evaluate('''()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');if(!gl)return {available:false};const ext=gl.getExtension('WEBGL_debug_renderer_info');return {available:true,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),lost:gl.isContextLost()};}''');print('Context probe:',probe,flush=True)
    if stats['webgl']:
        p.wait_for_function('rendererQA44().calls>0',timeout=15000);stats=p.evaluate('rendererQA44()');assert not stats['lost'] and stats['triangles']>0,stats
    p.screenshot(path=str(out/('webgl-academy.png' if stats['webgl'] else 'fallback-academy.png')),timeout=15000)
    assert not errors,errors
    print('PASS' if stats['webgl'] else 'BLOCKED: application using fallback; WebGL path not verified',flush=True);b.close()
    if not stats['webgl']:sys.exit(2)
