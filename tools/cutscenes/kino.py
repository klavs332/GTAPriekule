"""Local scene preparation, proof sheets and resumable 24 fps renders."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import subprocess
import sys
import tempfile
import wave
from look import grade

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT/'.work'/'cutscenes'
BLENDER = os.getenv('BLENDER','blender')
FFMPEG = os.getenv('FFMPEG','ffmpeg')
FPS = 24


def write_json(path, data):
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
    tmp.replace(path)


def blend(source, script, *args):
    cmd = [BLENDER,'-b','--factory-startup','--disable-autoexec']
    if source:
        cmd.append(str(source))
    cmd += ['--python-exit-code','1','-P',str(HERE/script),'--',*map(str,args)]
    tail = []
    with subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,
                          encoding='utf8',errors='replace') as p:
        for line in p.stdout:
            tail = (tail+[line])[-18:]
            if line.startswith(('KADRS','OptiX','Aktieris')):
                print(line.strip(),flush=True)
    if p.returncode:
        raise RuntimeError(''.join(tail))


def inspect(source):
    with tempfile.TemporaryDirectory() as temp:
        result = Path(temp)/'report.json'
        blend(source,'cycles.py','inspect',result)
        return json.loads(result.read_text(encoding='utf8'))


def validate(cfg, info):
    a,z = cfg['start'], cfg['end']
    if type(a)!=int or type(z)!=int or not 1<=info['start']<=a<=z<=info['end']:
        raise ValueError('Nederīgs intervāls. Šis process izmanto kadrus no 1.')
    if cfg['look'] not in ('priekule','original'):
        raise ValueError('Izvēlies priekule vai original.')
    for f in [*cfg['proof'],*cfg['cuts']]:
        if type(f)!=int or not a<=f<=z:
            raise ValueError(f'Kadrs {f} ārpus ainas.')
    if not cfg['proof']:
        raise ValueError('Iestati vismaz vienu pārbaudes kadru.')
    for start,end in cfg['closeups']:
        if type(start)!=int or type(end)!=int or not a<=start<=end<=z:
            raise ValueError('Tuvplāns ārpus ainas.')
    if cfg['audio']:
        validate_audio(cfg['audio'],cfg['audio_first'],a,z)


def validate_audio(audio,first,a,z):
    if type(first)!=int or first>a:
        raise ValueError('Skaņa sākas vēlāk par izvēlēto fragmentu.')
    with wave.open(str(audio)) as w:
        if w.getnframes()*FPS < (z-first+1)*w.getframerate():
            raise ValueError('WAV fails ir īsāks par norādīto fragmentu.')


def init(folder, source, args):
    path = folder/'scene.json'
    if path.exists():
        raise FileExistsError(path)
    info = inspect(source)
    a = args.first if args.first is not None else info['start']
    z = args.last if args.last is not None else info['end']
    cuts = sorted({a,*(f for f in info['cuts'] if a<=f<=z)})
    proof = sorted({a,z,*((f+n-1)//2 for f,n in zip(cuts,cuts[1:]+[z+1]))})
    cfg = dict(blend=Path(os.path.relpath(source,folder)).as_posix(),start=a,end=z,
               cuts=cuts,proof=proof,closeups=[[22,48]] if args.action=='new' else [],
               look='priekule',audio=os.path.relpath(args.audio.resolve(),folder) if args.audio else None,
               audio_first=args.audio_first if args.audio_first is not None else info['start'])
    validate({**cfg,'audio':args.audio},info)
    folder.mkdir(parents=True,exist_ok=True)
    write_json(path,cfg)
    # Keep story and physical action notes beside the timeline, never overwrite edits.
    notes = folder/'plans.md'
    if not notes.exists():
        rows = [f'| {f}–{n-1} | | | | |' for f,n in zip(cuts,cuts[1:]+[z+1])]
        template = (HERE/'plans.md').read_text(encoding='utf8')
        notes.write_text(template.replace('{aina}', folder.name).replace('{plani}', '\n'.join(rows)),encoding='utf8')
    print(path)


def digest(cfg, source):
    h = hashlib.sha256(json.dumps(cfg,sort_keys=True).encode())
    for path in [source, HERE/'cycles.py', HERE.parent/'tomass'/'profiles.py', HERE.parent/'tomass'/'optix.py']:
        with path.open('rb') as f:
            for block in iter(lambda: f.read(1024**2), b''):
                h.update(block)
    return h.hexdigest()[:16]


def ff(*args, capture=False):
    return subprocess.run([FFMPEG,'-nostdin','-v','error','-xerror','-y','-filter_complex_threads','3',
                           *map(str,args)],check=True,stdout=subprocess.PIPE if capture else None).stdout


def png(path, width):
    if path.stat().st_size < 36:
        return False
    with path.open('rb') as f:
        header = f.read(24)
        f.seek(-12,2)
        return (header[:8]==b'\x89PNG\r\n\x1a\n' and
                struct.unpack('>II',header[16:])==(width,width*9//16) and
                f.read()==b'\0\0\0\0IEND\xaeB\x60\x82')


def verify(path, count, audio, width):
    # Decode both streams. One frame of 48 kHz audio spans exactly 2000 samples.
    details = subprocess.run([FFMPEG,'-hide_banner','-i',str(path)],capture_output=True,
                             encoding='utf8',errors='replace').stderr
    if not re.search(rf'{width}x{width*9//16}.*24 fps',details):
        raise ValueError('Nepareiza izšķirtspēja vai FPS.')
    raw = ff('-i',path,'-an','-vf','scale=32:18','-fps_mode','passthrough',
             '-pix_fmt','gray','-f','rawvideo','-',capture=True)
    if len(raw)!=count*32*18:
        raise ValueError('Nepareizs video kadru skaits.')
    if audio:
        pcm = ff('-i',path,'-vn','-ar',48000,'-ac',2,'-f','s16le','-',capture=True)
        if not 0<=len(pcm)//4-count*2000<1024:
            raise ValueError('Audio garums neatbilst video.')


def finish(folder, cfg, mode):
    frames = folder/'%06d.png'
    proof = mode=='proof'
    a,z = cfg['start'],cfg['end']
    fx = grade if cfg['look']=='priekule' else 'format=yuv444p'
    if proof:
        # Use a numbered view of sparse frames without copying or changing the originals.
        samples = sorted(set(cfg['proof']))
        cols = 2 if len(samples)==4 else min(3,len(samples))
        with tempfile.TemporaryDirectory(dir=folder) as temp:
            for n,f in enumerate(samples):
                os.link(folder/f'{f:06d}.png', Path(temp)/f'{n:06d}.png')
            tile = f'scale=480:270,tile={cols}x{(len(samples)+cols-1)//cols}:padding=3:color=0x141820'
            ff('-i',Path(temp)/'%06d.png','-filter_complex',f'[0:v]{fx},{tile}[v]',
               '-map','[v]','-frames:v',1,'-q:v',2,folder/'kadri.jpg')
        print('Kadri',samples)
        return folder/'kadri.jpg'
    count = z-a+1
    audio = []
    maps = []
    if cfg['audio']:
        start = (a-cfg['audio_first'])*2000
        audio = ['-i',cfg['audio']]
        maps = ['-map','1:a:0','-af',f'aresample=48000,atrim=start_sample={start}:end_sample={start+count*2000},asetpts=PTS-STARTPTS',
                '-c:a','aac','-b:a','224k','-ac',2]
    tmp = folder/'.render.mp4'
    ff('-framerate',FPS,'-start_number',a,'-i',frames,*audio,
       '-filter_complex',f'[0:v]{fx},scale=out_color_matrix=bt709,format=yuv420p[v]',
       '-map','[v]',*maps,'-c:v','libx264','-preset','fast','-threads',5,'-crf',15,
       '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',tmp)
    verify(tmp,count,cfg['audio'],1920 if mode=='final' else 1280)
    dest = folder/'aina.mp4'
    tmp.replace(dest)
    return dest


def main():
    parser = argparse.ArgumentParser(description='Priekules lokālā kino darbnīca')
    sub = parser.add_subparsers(dest='action',required=True)
    asset = sub.add_parser('actor')
    asset.add_argument('source',type=Path)
    for action in ['new','init','check','proof','preview','final']:
        p = sub.add_parser(action)
        p.add_argument('name')
        if action in ('init','new'):
            p.set_defaults(first=None,last=None)
            p.add_argument('--audio',type=Path)
            p.add_argument('--audio-first',type=int)
        if action=='init':
            p.add_argument('source',type=Path)
            p.add_argument('--first',type=int)
            p.add_argument('--last',type=int)
    args = parser.parse_args()
    actor = OUT/'assets'/'Tomass-5.blend'
    if args.action=='actor':
        return blend(args.source.resolve(strict=True),'tomass.py',actor)
    if args.name == 'assets':
        parser.error('assets ir rezervēta aktieru mape.')
    if not re.fullmatch('[a-z0-9][a-z0-9_-]{0,62}',args.name):
        parser.error('Nosaukumā lieto mazos latīņu burtus, ciparus, - vai _.')
    folder = OUT/args.name
    if args.action=='new':
        if folder.exists():
            raise FileExistsError(f'Aina jau pastāv. Izvēlies citu nosaukumu. {folder}')
        source = folder/'aina.blend'
        if args.audio:
            validate_audio(args.audio,1 if args.audio_first is None else args.audio_first,1,48)
        blend(None,'studio.py',actor.resolve(strict=True),source)
        return init(folder,source,args)
    if args.action=='init':
        return init(folder,args.source.resolve(strict=True),args)
    cfg = json.loads((folder/'scene.json').read_text(encoding='utf-8-sig'))
    source = (folder/cfg['blend']).resolve(strict=True)
    if cfg['audio']:
        cfg['audio'] = (folder/cfg['audio']).resolve(strict=True)
    info = inspect(source)
    validate(cfg,info)
    print('Kamera',info['camera'],'•',cfg['end']-cfg['start']+1,'kadri • 24 FPS',flush=True)
    if args.action=='check':
        return
    mode = args.action
    plan = {k:cfg[k] for k in ('start','end','cuts','closeups')}
    plan['mode'] = mode
    plan['frames'] = sorted(set(cfg['proof'])) if mode=='proof' else list(range(cfg['start'],cfg['end']+1))
    take = folder/mode/digest(plan,source)
    take.mkdir(exist_ok=True,parents=True)
    write_json(take/'plan.json',plan)
    width = 1920 if mode=='final' else 1280
    files = [take/f'{f:06d}.png' for f in plan['frames']]
    for frame in files:
        if frame.exists() and not png(frame,width):
            frame.replace(frame.with_suffix('.bad'))
    if not all(f.exists() for f in files):
        blend(source,'cycles.py','render',take/'plan.json')
    if not all(png(f,width) for f in files):
        raise ValueError('Trūkst kadru vai ir bojāti PNG.')
    result = finish(take,cfg,mode)
    print(result)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, OSError, RuntimeError, subprocess.CalledProcessError, wave.Error) as e:
        sys.exit(f'Neizdevās pabeigt darbu. {e}')
