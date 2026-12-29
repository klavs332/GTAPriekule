"""Light diffusion, split tones, film grain and name reveal. No frame interpolation."""
import os,struct,subprocess,sys
from pathlib import Path
d=Path(os.environ.get('TOMASS_DIR','.work/t1')).resolve()
ff=os.environ.get('FFMPEG','ffmpeg')
source=d/os.environ.get('CUT','Film')
def size(path):
    with open(path,'rb') as image:
        header=image.read(24)
    assert header[:8]==b'\x89PNG\r\n\x1a\n'
    w,h=struct.unpack('>II',header[16:24])
    assert w*9==h*16
    return f'{w}:{h}'

import runpy
grade=runpy.run_path(str(Path(__file__).resolve().parents[1]/'cutscenes'/'look.py'))['grade']
def call(*args):
    subprocess.run([ff,'-v','error','-y','-filter_complex_threads','3',*map(str,args)],check=True)
if len(sys.argv)>1:
    for file in sys.argv[1:]:
        p=Path(file)
        x='0' if int(p.stem)>=285 else '-overlay_w'
        call('-i',file,'-i',d/'Title.png','-filter_complex',f'[0:v]{grade}[base];[1]scale={size(p)}[title];[base][title]overlay={x}:0','-frames:v',1,d/('Grade'+p.stem+'.png'))
else:
    for i in range(1,313):
        assert (source/f'{i:04d}.png').is_file(),i
    fx=("[0:v]"+grade+",fade=in:s=0:n=6,drawbox=color=0xfff2d1@0.73:t=fill:enable='eq(n,154)',drawbox=color=0xfff2d1@0.32:t=fill:enable='eq(n,155)'[base];"
        f"[1:v]scale={size(source/'0001.png')},format=rgba[title];"
        "[base][title]overlay=x='-overlay_w*pow(1-clip((n-281)/5,0,1),3)':y=0,"
        "fade=out:s=304:n=7,scale=out_color_matrix=bt709,format=yuv420p[out]")
    call('-framerate','24','-start_number','1','-i',source/'%04d.png','-i',d/'Title.png','-i',d/'Leciens.wav',
         '-filter_complex',fx,'-map','[out]','-map','2:a','-af','volume=-1.4dB','-c:v','libx264','-preset','fast','-threads','5','-crf','15',
         '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','224k',
         '-movflags','+faststart',d/'Tomasa-leciens.mp4')