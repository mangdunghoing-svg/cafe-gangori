# 간판 그림(menu.avif, sign.avif, mug.avif)을 4배로 키우고 하나씩 오려서 ../assets 에 저장
import os, random, sys
import numpy as np, cv2, torch, spandrel
from PIL import Image
from scipy import ndimage as nd
here=os.path.dirname(os.path.abspath(__file__)); out=os.path.join(here,'..','assets'); os.makedirs(out,exist_ok=True)
# 1) 원래 자리로 되돌리기
S=Image.new('RGB',(1744,984),'white'); m=Image.open(f'{here}/menu.avif').convert('RGB'); x=0
for c in [(100,512,200,930),(426,514,518,856),(752,512,828,774),(1088,508,1168,930),(1406,514,1496,926)]:
    w,h=c[2]-c[0],c[3]-c[1]; S.paste(m.crop((x,0,x+w,h)),(c[0],c[1])); x+=w
S.paste(Image.open(f'{here}/sign.avif').convert('RGB'),(664,24)); S.paste(Image.open(f'{here}/mug.avif').convert('RGB'),(1092,42))
# 2) 키우기
net=spandrel.ModelLoader().load_from_file(sys.argv[1]).eval()
def up(box):
    a=torch.from_numpy(np.asarray(S.crop(box)).astype(np.float32)/255).permute(2,0,1)[None]
    with torch.no_grad(): o=net(a)[0].clamp(0,1).permute(1,2,0).numpy()
    return (o*255).astype(np.uint8)
# 3) 오리기
def cut(a,thr=14):
    solid=255-a.min(2).astype(np.float32)>thr
    solid=nd.binary_closing(np.pad(solid,8),iterations=4)[8:-8,8:-8]
    lab,_=nd.label(~solid); edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
    fg=~np.isin(lab,list(edge)); lab,n=nd.label(fg)
    s=nd.sum(fg,lab,range(1,n+1)); return np.isin(lab,[i+1 for i,v in enumerate(s) if v>max(250,s.max()*.004)])
def save(a,fg,name,size=None,sq=True,pad=4):
    soft=np.clip((cv2.GaussianBlur(fg.astype(np.float32),(0,0),1.1)-.45)/.5,0,1)
    ys,xs=np.where(soft>.02); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    im=Image.fromarray(np.dstack([a,(soft*255).astype(np.uint8)])[y0:y1,x0:x1],'RGBA')
    if sq:
        n=max(im.size)+2*pad; c=Image.new('RGBA',(n,n),(255,255,255,0)); c.paste(im,((n-im.width)//2,n-pad-im.height)); im=c
    if size: im.thumbnail((size,size),Image.LANCZOS)
    im.save(f'{out}/{name}.webp',quality=88,method=6); return im
groups={
 (95,505,205,935):{'americano':(40,330),'latte':(334,572),'vanilla':(573,848),'cappuccino':(848,1105),'caramel':(1110,1395),'coldbrew':(1400,1700)},
 (420,505,525,865):{'greentea':(55,350),'choco':(380,700),'earlgrey':(770,1045),'chamomile':(1120,1390)},
 (745,505,832,780):{'lemon':(45,362),'grapefruit':(403,710),'greengrape':(752,1070)},
 (1080,505,1174,935):{'strawberry':(16,325),'orange':(326,595),'watermelon':(595,860),'mango':(866,1146),'kiwi':(1146,1414),'tomato':(1415,1696)},
 (1400,505,1502,930):{'cheesecake':(50,264),'tiramisu':(264,480),'macaron':(480,672),'croissant':(690,878),'waffle':(874,1076),'brownie':(1083,1284),'scone':(1284,1494),'cookie':(1498,1682)}}
for box,ids in groups.items():
    im=up(box)
    for k,(y0,y1) in ids.items():
        sub=im[y0:y1].copy(); fg=cut(sub)
        if k in('latte','vanilla','cappuccino','caramel','earlgrey','chamomile'):  # 손잡이 구멍
            lab,n=nd.label(~nd.binary_dilation(255-sub.min(2).astype(int)>9))
            for i in range(1,n+1):
                r=lab==i
                if r.sum()>=500 and not (r&~fg).any() and np.where(r)[1].mean()>lab.shape[1]*.76: fg&=~nd.binary_dilation(r,iterations=2)
        save(sub,fg,k,360)
L=up((660,20,1200,375))
for name,(x0,y0,x1,y1),keep in [('mug',(1735,90,2100,430),1),('duck',(1095,1095,1350,1395),1),('kang',(100,560,745,1005),0),('duckword',(760,560,1440,1030),0),('cafe',(90,40,1570,500),1),('cafeko',(40,1085,615,1310),1),('gangori',(650,1095,1350,1395),0)]:
    l=L.copy()
    if name=='duck': cv2.fillPoly(l,[np.array([(1080,1090),(1125,1090),(1125,1217),(1111,1250),(1111,1317),(1080,1325)],np.int32)],(255,255,255))
    a=l[y0:y1,x0:x1]; fg=cut(a,22)
    if not keep:
        lab,n=nd.label(nd.binary_opening(255-a.min(2).astype(int)<14,iterations=4))
        for i in range(1,n+1):
            r=lab==i
            if r.sum()>1400: fg&=~nd.binary_dilation(r,iterations=3)
    im=save(a,fg,name,sq=False)
    if name=='duck':
        for n in(192,512):
            c=Image.new('RGB',(n,n),'white'); d=im.resize((int(n*.68*im.width/im.height),int(n*.68)),Image.LANCZOS); c.paste(d,((n-d.width)//2,int(n*.16)),d); c.save(f'{out}/icon{n}.png')
# 4) 크레용 칠하기 무늬와 테두리
rng=np.random.default_rng(7); random.seed(7)
def grain(h,w,s):
    n=cv2.GaussianBlur(rng.random((h,w)).astype(np.float32),(0,0),s); return (n-n.min())/(n.max()-n.min())
def stroke(M,p,q,w,bow=6):
    t=np.linspace(0,1,14); nx,ny=-(q[1]-p[1]),q[0]-p[0]; L_=max(1,np.hypot(nx,ny)); b=random.uniform(-bow,bow)
    pts=np.stack([p[0]+(q[0]-p[0])*t+nx/L_*b*np.sin(np.pi*t),p[1]+(q[1]-p[1])*t+ny/L_*b*np.sin(np.pi*t)],1)
    cv2.polylines(M,[np.round(pts*8).astype(np.int32)],False,1.0,w,cv2.LINE_AA,3)
def wax(M):
    g=grain(*M.shape,.9)*.65+grain(*M.shape,2.2)*.35; return np.clip(M*np.clip((g-.27)*5.5,0,1),0,1)
def put(A,name,rgb=(0,0,0)):
    h,w=A.shape; im=np.zeros((h,w,4),np.uint8); im[...,:3]=rgb; im[...,3]=(A*255).astype(np.uint8)
    Image.fromarray(im,'RGBA').save(f'{out}/{name}.webp',quality=80,method=6)
h,w=300,900; M=np.zeros((h,w),np.float32); x=-120
while x<w+20:
    stroke(M,(x+random.uniform(-6,6)+95,random.uniform(-6,10)),(x+random.uniform(-6,6),h+random.uniform(-10,6)),random.randint(9,15)); x+=random.uniform(9,15)
M=cv2.resize(wax(M),(600,200),interpolation=cv2.INTER_AREA); put(M,'scribble'); put(M,'yellow',(255,232,48))
n=240; pad=14; M=np.zeros((n,n),np.float32)
for k in range(6):
    j=lambda:random.uniform(-5,5); a,b=pad,n-pad
    for p,q in [((a,a),(b,a)),((b,a),(b,b)),((b,b),(a,b)),((a,b),(a,a))]:
        e=random.uniform(0,8); dx,dy=np.sign(q[0]-p[0]),np.sign(q[1]-p[1])
        stroke(M,(p[0]-dx*e+j(),p[1]-dy*e+j()),(q[0]+dx*e+j(),q[1]+dy*e+j()),4,3)
put(wax(M),'frame',(255,106,19))
M=np.zeros((26,600),np.float32)
for k in range(4): stroke(M,(2,13+random.uniform(-4,4)),(598,13+random.uniform(-4,4)),5,4)
put(wax(M),'line')
print(len(os.listdir(out)),'files')
