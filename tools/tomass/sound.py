"""Frame-synced stereo sound effects for the jump. No music."""
from pathlib import Path
import numpy as np, wave,os,subprocess
D=Path(os.getenv('TOMASS_DIR','.work/t1')).resolve()
rate=48000
n=13*rate
t=np.arange(n)/rate
f=t*24+1
out=np.zeros((n,2))
rng=np.random.default_rng(59)
def ease(a,b):
    x=np.clip((f-a)/(b-a),0,1)
    return x*x*(3-2*x)
def gate(a,b,c,d):return ease(a,b)*(1-ease(c,d))
def hit(a,rise,tail):
    return np.exp(np.minimum(0,(f-a)/rise)-np.maximum(0,(f-a)/tail))
def noise(lo,hi):
    w=np.fft.rfftfreq(n,1/rate)
    v=(1/(1+(w/hi)**6))*(1-1/(1+(w/lo)**6))
    x=np.fft.irfft(np.fft.rfft(rng.standard_normal(n))*v)
    return x/x.std()
def osc(freq):
    return np.sin(2*np.pi*np.cumsum(np.broadcast_to(freq,(n,)))/rate)
def mix(x,pan=0):
    out[:,0]+=x*np.sqrt(1-pan)
    out[:,1]+=x*np.sqrt(1+pan)
def air(env,lo,hi):
    mix(env*noise(lo,hi)*.8)
    for k in (0,1):out[:,k]+=env*noise(lo,hi)*.6
def boom(a,level,decay=4):
    x=np.maximum(f-a,0)
    mix((osc(45+108*np.exp(-x/.81))+.3*osc(82+101*np.exp(-x/1.01)))*hit(a,.041,decay)*level)
    air(hit(a,.075,decay*.63)*level*.38,53,295)
def cloth(frame,name,level,speed=1,pan=0):
    file=Path('src/film/voices')/(name+'.mp3')
    cmd=[os.getenv('FFMPEG','ffmpeg'),'-v','error','-i',str(file),'-ac','1','-ar',str(round(rate/speed)),'-f','f32le','-']
    y=np.frombuffer(subprocess.check_output(cmd),dtype='<f')
    y=y*level/max(.001,np.max(np.abs(y)))
    a=round((frame-1)/24*rate)
    out[a:a+len(y)]+=y[:n-a,None]*np.array([1-pan,1+pan])
# Fly-by, pressure in the cabin, short subjective silence.
jet=gate(-7,12,39,48)*(.55+.55*hit(31,13,9))+.155*gate(36,43,53,64)+.64*gate(70,78,83,104)
rpm=191-59*ease(13,40)-37*ease(77,102)+np.sin(t*7)*.53
mix((.035*osc(rpm)+.027*osc(4.27*rpm)+.014*osc(rpm*8.46))*jet,.76-1.42*ease(3,43))
air(jet*.145,22,157)
air(jet*.068,205,1850)
air(jet*.026,1450,7120)
# The two bypass fans pitch down as the camera passes the wing.
for detune,side in [(1.,.33),(1.013,-.27)]:
    flyby=gate(3,24,29,44)
    blade=(547.-165*ease(18,33))*detune
    mix((.022*osc(blade)+.012*osc(2.07*blade)+.009*osc(3.21*blade))*flyby,
        side+.59-1.18*ease(13,40))
boom(24,.26,9)
air(gate(42,45,57,65)*.032,110,610)
for a in [46,63]:
    boom(a,.33,1.93)
    boom(a+3.1,.175,1.35)
    air(.041*hit(a,.42,2),80,702)
cloth(60,'drebes',.119,.72)
cloth(70,'klikskis',.24,.82,-.6)
cloth(76,'solis3',.24,1.13)
cloth(79,'drebes',.29,1.03)
boom(81,.44,6)
# Fast crosswind with independent left and right turbulence.
wind=gate(71,83,95,115)*.91+gate(91,138,150,158)*1.13+gate(154,160,169,179)*.51+gate(168,175,223,248)*.129
gust=.92+.18*np.sin(t*7.9)+.09*np.sin(t*21)+.026*noise(4,17)
air(wind*.122*gust,28,185)
air(wind*.077*gust,166,1629)
air(wind*.019,2400,10600)
mix(gate(112,146,150,154)*(.037*osc(88+3.6*(f-109))+.02*osc(915+.063*(f-104)**2)))
for a in (91,112,140,155,170,207,240,266,282):
    mix((.088*noise(125,1150)+.025*noise(880,4125))*hit(a,3.8,1.83),.8-1.61*ease(a-3,a+3))
# Release cable slips and the spring-loaded clasp snaps against the harness.
cloth(149,'klikskis',.55,1.18,.27)
mix(noise(940,3800)*hit(152,.74,1.94)*.097,.21)
for hz,length in [(1932,1.5),(3850,1.12),(5619,.81)]:
    mix(osc(hz)*hit(154,.016,length)*.062,.31)
cloth(151,'drebes',.28,.61)
for a in [156,160,164,168,173,177]:
    air(hit(a,.063,.87)*.143,207,4709)
    cloth(a,'drebes',.159,1.02+.18*np.sin(a),.31*np.sin(a))
boom(169,.395,2)
boom(176,.72,8.25)
air(hit(176,.14,4.2)*.21,132,2038)
cloth(173,'cirtiens',.32,.81)
air(gate(177,208,239,249)*.048,32,280)
for a in (191,199,215,220,227,234):
    cloth(a,'drebes',.083,.69+.13*np.sin(a),.48*np.cos(a))
# Brake flare, shoe soles and a dry impact followed by the tail in the street.
air(gate(234,244,246,249)*.094,92,550)
for a,side in [(247,-.3),(248,.3),(250,.02)]:
    cloth(a,'solis'+str(a%4+1),.47,.74,side)
boom(248,.78,6.7)
air(.18*hit(248,.051,1.53),113,2300)
air(.068*hit(250,.45,10),600,5900)
cloth(251,'drebes',.22,.82)
cloth(251,'klikskis',.138,1.44,-.69)
# A quieter second contact as his fingers hit the road.
air(.075*hit(254,.043,1.25),470,3350)
mix(noise(36,150)*.074*hit(254,.065,1.6),-.16)
cloth(252,'klikskis',.196,.86,-.25)
air(.049*hit(255,1.3,1.64),548,3810)
cloth(263,'drebes',.19,.67)
air(gate(249,259,302,316)*.017,155,899)
# Engine idle and the short decay between the shop fronts.
idle=gate(222,239,303,312)
firing=30.2+.65*np.sin(3*t)+1.62*hit(259,7,10)
mix(idle*(.043*osc(firing)+.029*osc(2*firing)+.019*osc(4*firing)),.18)
cloth(283,'klikskis',.34,.66)
boom(285,.54,8.6)
for ms,g in ((51,.11),(86,.075),(138,.046),(232,.026),(405,.023)):
    k=ms*rate//1000
    out[k:]+=g*out[:-k,::-1]
out=np.tanh(out*1.41)*.935*gate(.9,4,303,313)[:,None]
print('RMS',np.round(np.sqrt((out*out).mean(axis=0)),4))
with wave.open(str(D/'Leciens.wav'),'wb') as w:
    w.setparams((2,2,rate,n,'NONE',''))
    w.writeframes((out*32767).astype('<i2').tobytes())