import math,struct,zlib,os

# --- Zharfa icon: a pearl moon rising over a glowing sea, inside a luminous orb ---
BG_IN=(6,46,84);BG_OUT=(2,11,24);HALO=(46,230,214);RIM=(150,245,235)

def clamp(v,a=0.0,b=1.0):
    return a if v<a else (b if v>b else v)
def mix(c1,c2,t):
    return [c1[i]+(c2[i]-c1[i])*t for i in range(3)]
def sstep(e0,e1,x):
    if e1==e0:
        return 1.0 if x>=e1 else 0.0
    t=clamp((x-e0)/(e1-e0))
    return t*t*(3-2*t)
def over(sc,sa,dc,da):
    oa=sa+da*(1-sa)
    if oa<=0:
        return [0,0,0],0.0
    return [(sc[i]*sa+dc[i]*da*(1-sa))/oa for i in range(3)],oa

def orb_color(ox,oy,px):
    wy=0.10+0.07*math.sin(ox*3.0*math.pi+0.7)
    sea=sstep(wy-px,wy+px,oy)
    st=clamp((oy+1)/(1+wy))
    sky=mix((10,40,96),(46,150,196),st**1.4)
    md=math.hypot(ox,oy+0.30)
    moon=1-sstep(0.29-px,0.29+px,md)
    glow=clamp(1-(md-0.29)/0.5)**2*0.6
    sky=mix(sky,(170,240,250),glow)
    sky=mix(sky,(246,253,255),moon)
    dt=clamp((oy-wy)/max(1e-6,1-wy))
    seac=mix((24,176,196),(6,40,98),dt**0.8)
    w=0.24*(1-dt*0.6)
    streak=(1-sstep(w-px,w+px,abs(ox)))*((0.5+0.5*math.sin(oy*36))**3)*(1-dt)
    seac=mix(seac,(220,250,255),clamp(streak*0.9))
    return mix(sky,seac,sea)

def pixel(dx,dy,orb,bg,circle,px):
    d=math.hypot(dx,dy)
    if bg:
        col=mix(BG_IN,BG_OUT,clamp(d/1.25));a=1.0
    else:
        col=[0,0,0];a=0.0
    t=d/orb;pe=px/orb
    if t>1:
        ha=clamp(1-(t-1)*2.4)*0.5
        if ha>0:
            col,a=over(HALO,ha,col,a)
    if t<1+pe*2:
        oc=orb_color(dx/orb,dy/orb,pe)
        oc=mix(oc,RIM,sstep(0.90,1.0,t)*0.7)
        oa=1-sstep(1-pe,1+pe,t)
        col,a=over(oc,oa,col,a)
    if circle:
        a*=1-sstep(1-px,1+px,d)
    return col,a

def chunk(t,d):
    return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)

def png(path,N,orb,bg,circle):
    raw=bytearray();px=2.0/N
    for y in range(N):
        raw.append(0)
        for x in range(N):
            dx=(x+.5)/N*2-1;dy=(y+.5)/N*2-1
            col,a=pixel(dx,dy,orb,bg,circle,px)
            raw+=bytes([int(clamp(col[0],0,255)),int(clamp(col[1],0,255)),int(clamp(col[2],0,255)),int(a*255)])
    data=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',N,N,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(bytes(raw),9))+chunk(b'IEND',b'')
    open(path,'wb').write(data)

def splash(path,W,H):
    top=(3,24,48);bot=(2,8,18)
    R=int(min(W,H)*0.12);cx=W//2;cy=H//2
    box=int(R*1.45);x0=max(0,cx-box);x1=min(W,cx+box)
    raw=bytearray()
    for y in range(H):
        raw.append(0)
        row=mix(top,bot,y/max(1,H-1))
        rb=bytes([int(row[0]),int(row[1]),int(row[2])])
        if abs(y-cy)>box:
            raw+=rb*W
            continue
        raw+=rb*x0
        for x in range(x0,x1):
            dx=(x+.5-cx)/R;dy=(y+.5-cy)/R
            c,a=pixel(dx*0.62,dy*0.62,0.62,False,False,1.24/R)
            c,a2=over(c,a,row,1.0)
            raw+=bytes([int(clamp(c[0],0,255)),int(clamp(c[1],0,255)),int(clamp(c[2],0,255))])
        raw+=rb*(W-x1)
    data=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',W,H,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(bytes(raw),6))+chunk(b'IEND',b'')
    open(path,'wb').write(data)

res='android/app/src/main/res'
for dn,(a,f) in {'mdpi':(48,108),'hdpi':(72,162),'xhdpi':(96,216),'xxhdpi':(144,324),'xxxhdpi':(192,432)}.items():
    d=f'{res}/mipmap-{dn}';os.makedirs(d,exist_ok=True)
    png(f'{d}/ic_launcher.png',a,.62,True,False)
    png(f'{d}/ic_launcher_round.png',a,.62,True,True)
    png(f'{d}/ic_launcher_foreground.png',f,.48,False,False)
os.makedirs(f'{res}/values',exist_ok=True)
open(f'{res}/values/ic_launcher_background.xml','w').write('<?xml version="1.0" encoding="utf-8"?><resources><color name="ic_launcher_background">#020B18</color></resources>')
os.makedirs(f'{res}/mipmap-anydpi-v26',exist_ok=True)
xml='<?xml version="1.0" encoding="utf-8"?><adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ic_launcher_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>'
for n in ('ic_launcher','ic_launcher_round'):
    open(f'{res}/mipmap-anydpi-v26/{n}.xml','w').write(xml)
print('icons ok')

# Replace the default launch splash images with a themed one (never fails the build)
try:
    count=0
    if os.path.isdir(res):
        for dn in sorted(os.listdir(res)):
            p=os.path.join(res,dn,'splash.png')
            if dn.startswith('drawable') and os.path.isfile(p):
                hdr=open(p,'rb').read(32)
                if hdr[:8]==b'\x89PNG\r\n\x1a\n':
                    W,H=struct.unpack('>II',hdr[16:24])
                    if 0<W<=4096 and 0<H<=4096:
                        splash(p,W,H);count+=1
    print('splash ok',count)
except Exception as e:
    print('splash skipped:',e)
