"""Build public share cards from the site's current content (Pillow, Windows fonts).

All artwork is an original schematic. No plotted values or implied study results.
Run with the bundled Python runtime; writes only assets/social/.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json, math, hashlib

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'social'
FONT = Path('C:/Windows/Fonts')
W, H, SCALE = 1200, 630, 2
INK, MUTED, PAPER, LINE = '#182b38', '#566674', '#f7f9fc', '#dce3e9'
TOPICS = {'language':'LANGUAGE & RELIABILITY', 'spatial':'SPATIAL INTELLIGENCE', 'agents':'LEARNING AGENTS', 'systems':'SYSTEMS & DECISIONS'}
COLORS = {
 'shopcart':'#a65739','omnicad':'#2d647c','omnimech':'#44699b','omnirouting':'#2b705c',
 'ccpo':'#6f5891','viewnext':'#3b7982','rac':'#5f64a2','oneflow':'#4f6a7d',
 'estimated-dynamic-equilibrium':'#986134','context-compression-is-not-one-thing':'#316b83',
 'telegraph-english':'#266a60','architecture-of-errors':'#355c92','beyond-exponential-decay':'#775a8a',
 'clarify-then-focus':'#91613f','change-the-funnel':'#387465','iclr-acceptance':'#805d84',
 'frontier-and-localhost':'#526ca0','what-survives-learned-symbolic-compression':'#9a583e',
 'relational-context-compression':'#397184','ripplekb':'#2d7673','telegraph-reasoning':'#5f668f',
 'answer-accuracy-and-trace-verifiability':'#946349','additive-process-rewards':'#6b6196',
 'same-family-halo':'#8c5d7b','high-load-call-categorization':'#396e88','clusters-are-proposals':'#53784d',
 'home':'#2455a5','telegrapher':'#68418e','skillfed':'#246c94'
}

def rgb(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))
def tint(c,f=.9): return tuple(round(v+(255-v)*f) for v in rgb(c))
def font(size,kind='sans'):
    name={'sans':'segoeui.ttf','bold':'segoeuib.ttf','serif':'georgia.ttf','mono':'consola.ttf'}[kind]
    return ImageFont.truetype(str(FONT/name),round(size*SCALE))

class Canvas:
    def __init__(self):
        self.im=Image.new('RGB',(W*SCALE,H*SCALE),PAPER); self.d=ImageDraw.Draw(self.im)
    def rect(self,box,fill=None,outline=None,width=1,r=0):
        b=tuple(round(v*SCALE) for v in box)
        if r:self.d.rounded_rectangle(b,radius=round(r*SCALE),fill=fill,outline=outline,width=round(width*SCALE))
        else:self.d.rectangle(b,fill=fill,outline=outline,width=round(width*SCALE))
    def line(self,points,fill=INK,width=2):self.d.line([(round(x*SCALE),round(y*SCALE)) for x,y in points],fill=fill,width=round(width*SCALE),joint='curve')
    def poly(self,points,fill,outline=None,width=1):
        p=[(round(x*SCALE),round(y*SCALE)) for x,y in points];self.d.polygon(p,fill=fill)
        if outline:self.d.line(p+[p[0]],fill=outline,width=round(width*SCALE),joint='curve')
    def circle(self,x,y,r,fill=None,outline=None,width=1):self.d.ellipse(tuple(round(v*SCALE) for v in (x-r,y-r,x+r,y+r)),fill,outline,round(width*SCALE))
    def text(self,x,y,s,size=20,fill=INK,kind='sans',anchor='lt'):
        self.d.text((round(x*SCALE),round(y*SCALE)),str(s),font=font(size,kind),fill=fill,anchor=anchor)
    def width(self,s,size,kind='sans'):return self.d.textlength(s,font=font(size,kind))/SCALE
    def arrow(self,a,b,color=INK,width=2,head=7):
        self.line([a,b],color,width);t=math.atan2(b[1]-a[1],b[0]-a[0]);self.poly([b,(b[0]-head*math.cos(t-.45),b[1]-head*math.sin(t-.45)),(b[0]-head*math.cos(t+.45),b[1]-head*math.sin(t+.45))],color)

class Art:
    """Local 320-square diagram, deliberately without empirical axes or data."""
    def __init__(self,c,accent,x=826,y=161):self.c,self.a,self.x,self.y=c,accent,x,y;self.light=tint(accent,.88);self.mid=tint(accent,.53)
    def box(self,x,y,w,h,label='',size=19,fill=None,outline=True):
        self.c.rect((self.x+x,self.y+y,self.x+x+w,self.y+y+h),fill or '#ffffff',self.mid if outline else None,1.5,9)
        if label:self.text(x+w/2,y+h/2,label,size,anchor='mm')
    def text(self,x,y,s,size=18,fill=None,kind='sans',anchor='lt'):self.c.text(self.x+x,self.y+y,s,size,fill or self.a,kind,anchor)
    def line(self,pts,color=None,width=2):self.c.line([(self.x+x,self.y+y) for x,y in pts],color or self.a,width)
    def arrow(self,a,b,color=None,width=2):self.c.arrow((self.x+a[0],self.y+a[1]),(self.x+b[0],self.y+b[1]),color or self.a,width)
    def circle(self,x,y,r,fill=None,outline=None,width=2):self.c.circle(self.x+x,self.y+y,r,fill,self.a if outline is None else outline,width)
    def poly(self,pts,fill=None):self.c.poly([(self.x+x,self.y+y) for x,y in pts],fill or self.light,self.a,2)
    def lines(self,x,y,widths,gap=13,color=None):
        for j,w in enumerate(widths):self.line([(x,y+j*gap),(x+w,y+j*gap)],color or self.mid,3)
    def doc(self,x,y,w=83,h=100,label=None):
        self.box(x,y,w,h);self.lines(x+13,y+22,[w-26,w-32,w-26,w-42],14)
        if label:self.text(x+w/2,y+h+17,label,16,anchor='mm')
    def cube(self,x,y,s=54):
        self.poly([(x,y),(x+s,y-s*.5),(x+2*s,y),(x+s,y+s*.5)],self.light)
        self.poly([(x,y),(x+s,y+s*.5),(x+s,y+s*1.5),(x,y+s)],tint(self.a,.72))
        self.poly([(x+s,y+s*.5),(x+2*s,y),(x+2*s,y+s),(x+s,y+s*1.5)],tint(self.a,.9))
    def check(self,x,y):self.line([(x-7,y),(x-1,y+6),(x+10,y-9)],self.a,3)

def artwork(c,slug,accent):
    a=Art(c,accent)
    c.rect((806,136,1150,505),tint(accent,.955),None,r=20)
    a.text(160,318,'CONCEPT SCHEMATIC',13,fill=MUTED,anchor='mm')
    if slug=='shopcart':
        a.box(12,22,294,210);a.line([(12,55),(306,55)],a.mid,1)
        for x in [28,40,52]:a.circle(x,39,3,a.mid,a.mid,1)
        for x in [32,124,216]:
            a.box(x,78,68,94,fill=a.light);a.box(x+17,102,34,45,fill='white');a.line([(x+26,102),(x+26,92),(x+42,92),(x+42,102)],a.a,2)
            a.lines(x,191,[52,37],11)
        a.circle(158,265,15,'white');a.arrow((50,265),(135,265));a.arrow((181,265),(267,265));a.circle(48,265,7,a.a);a.circle(273,265,7,a.a);a.text(158,265,'?',21,anchor='mm')
    elif slug=='omnicad':
        a.cube(97,95,55);a.cube(180,55,32);a.cube(28,166,34)
        a.arrow((63,144),(111,112));a.arrow((218,117),(207,155));a.line([(82,256),(241,256)],a.mid,2)
        a.text(160,282,'Parts → spatial relations',18,anchor='mm')
    elif slug=='omnimech':
        for x,y in [(10,30),(172,30),(91,176)]:
            a.box(x,y,128,100);a.cube(x+35,y+29,27)
        a.arrow((89,142),(128,169));a.arrow((232,142),(193,169));a.text(160,296,'Views → assembly',18,anchor='mm')
    elif slug=='omnirouting':
        for x in range(18,309,24):
            for y in range(26,291,24):a.circle(x,y,1.3,a.mid,a.mid,1)
        a.box(121,109,75,74,'KEEP\nOUT',16,fill=a.light)
        a.line([(27,77),(74,77),(74,222),(264,222),(264,149)],a.a,5)
        a.line([(47,266),(302,266),(302,54),(287,54)],a.mid,4)
        for x,y in [(27,77),(264,149),(47,266),(287,54)]:a.circle(x,y,9,'white',a.a,3)
    elif slug=='ccpo':
        nodes=[(42,75),(157,75),(274,75),(100,177),(223,177),(160,270)]
        for u,v in [(0,1),(1,2),(1,3),(2,4),(3,5),(4,5)]:a.arrow(nodes[u],nodes[v],a.mid,2)
        for i,(x,y) in enumerate(nodes):a.circle(x,y,22,'white');a.text(x,y,['s','a','r','c₁','c₂','π'][i],23,anchor='mm')
        a.arrow((138,244),(63,101),a.a,3)
    elif slug=='viewnext':
        a.cube(103,103,53)
        for x,y,flip in [(25,65,1),(267,65,-1),(252,235,-1)]:
            a.box(x-17,y-11,35,28);a.poly([(x+flip*18,y-6),(x+flip*31,y-14),(x+flip*31,y+15),(x+flip*18,y+7)],a.light)
            a.line([(x+flip*35,y),(157,157)],a.mid,1)
        a.text(160,293,'Observe → synthesize',18,anchor='mm')
    elif slug=='rac':
        a.box(20,28,277,244,fill='white');a.text(48,56,'LATENT SPACE',14)
        a.line([(53,227),(80,161),(132,205),(157,108),(228,145),(263,85)],a.mid,3)
        a.arrow((53,227),(263,85),a.a,4)
        a.circle(53,227,8,'white');a.circle(263,85,8,a.a);a.text(160,294,'A direct transformation',18,anchor='mm')
    elif slug=='oneflow':
        a.box(89,26,143,66,'One agent',22,fill=a.light)
        a.arrow((160,92),(160,130));a.box(20,142,78,70,'Read');a.box(122,142,78,70,'Act');a.box(224,142,78,70,'Check')
        a.arrow((98,178),(122,178));a.arrow((200,178),(224,178));a.line([(263,212),(263,259),(160,259),(160,274)],a.a,2);a.arrow((160,274),(160,291))
    elif slug=='estimated-dynamic-equilibrium':
        for x,label in [(20,'bid₁'),(122,'bid₂'),(224,'bid₃')]:a.box(x,26,78,56,label,21);a.arrow((x+39,82),(160,133),a.mid)
        a.box(73,136,174,62,'Select an offer',20,fill=a.light);a.arrow((160,198),(160,235));a.box(94,237,132,51,'Next price',19)
        a.line([(247,166),(292,166),(292,107),(275,107)],a.mid,2);a.arrow((275,107),(275,84),a.mid)
    elif slug=='context-compression-is-not-one-thing':
        a.doc(20,32,92,95);a.doc(204,32,92,95)
        a.circle(65,227,23,'white');a.circle(160,227,23,a.light);a.circle(255,227,23,'white')
        a.arrow((88,227),(137,227));a.arrow((183,227),(232,227));a.line([(65,146),(65,198)],a.mid);a.line([(250,146),(255,198)],a.mid)
        a.text(160,279,'Keep the connecting fact',18,anchor='mm')
    elif slug in ['telegraph-english','telegrapher']:
        a.doc(25,54,105,152);a.arrow((144,126),(180,126))
        for j in range(3):a.box(198,55+j*61,99,43);a.lines(213,70+j*61,[68,43],12)
        a.text(160,264,'Meaning, made addressable',18,anchor='mm')
    elif slug=='architecture-of-errors':
        a.c.circle(a.x+148,a.y+154,108,a.light,None)
        for x,y in [(88,112),(142,84),(205,117),(107,184),(177,209),(215,176)]:a.circle(x,y,10,'white');a.check(x,y)
        a.circle(281,57,9,'white');a.circle(30,267,9,'white');a.text(151,151,'A defined patch',19,anchor='mm');a.text(160,294,'Local coverage has a boundary',17,anchor='mm')
    elif slug=='beyond-exponential-decay':
        pts=[(30+i*36,92) for i in range(8)]+[(282-i*36,199) for i in range(8)]
        a.line(pts,a.mid,3)
        for i,(x,y) in enumerate(pts):a.circle(x,y,13 if i in [1,6,12] else 5,a.a if i in [1,6,12] else 'white')
        a.text(160,39,'A sequence of decisions',18,anchor='mm');a.text(160,264,'Some choices carry more risk',17,anchor='mm')
    elif slug=='clarify-then-focus':
        a.box(14,31,168,59);a.lines(31,51,[129,93],14);a.box(105,111,196,59);a.lines(123,130,[153,115],14)
        a.arrow((157,185),(157,213));a.box(28,230,268,55,'speaker · claim · source',19,fill=a.light)
    elif slug=='change-the-funnel':
        for x,y,w,label in [(20,27,280,'Readiness'),(58,113,204,'Gist comparisons'),(93,199,134,'Full review')]:
            a.box(x,y,w,52,label,19,fill=a.light);a.arrow((160,y+55),(160,y+78))
        a.text(160,289,'Combine the evidence',18,anchor='mm')
    elif slug=='iclr-acceptance':
        for x,label,order in [(15,'Committee A',[0,1,2,3,4]),(178,'Committee B',[1,3,0,2,4])]:
            a.text(x+66,34,label,18,anchor='mm')
            for i,n in enumerate(order):a.box(x,64+i*42,132,31,f'Paper {chr(65+n)}',17,fill=a.light if i<2 else 'white')
            a.line([(x-3,143),(x+135,143)],a.a,2)
        a.text(160,295,'One pool. Two rankings.',18,anchor='mm')
    elif slug=='frontier-and-localhost':
        a.box(20,89,101,115,'W',49,fill=a.light);a.text(70,231,'Fixed weights',17,anchor='mm')
        for i,s in enumerate(['Instructions','Memory','Tools']):a.box(174,45+i*75,132,55,s,18)
        a.arrow((124,145),(170,145));a.line([(288,266),(153,266),(153,31),(239,31)],a.mid,2);a.arrow((239,31),(239,43),a.mid)
    elif slug=='what-survives-learned-symbolic-compression':
        a.box(12,35,138,126);a.box(172,35,138,126)
        for x,v in [(29,'3'),(189,'4')]:a.text(x,58,'x = 2',21,kind='mono');a.text(x,96,f'y = x + {v}',19,kind='mono')
        a.circle(130,241,47,a.light);a.circle(192,241,47,None);a.text(130,242,'R',25,anchor='mm');a.text(199,242,'Z',25,anchor='mm')
        a.text(160,299,'Compare with the source',17,anchor='mm')
    elif slug=='relational-context-compression':
        a.box(30,51,109,163);a.box(188,51,109,202)
        a.lines(46,77,[76,62,76,65,76,55,72],16);a.lines(204,77,[76,62,76,65,76,55,72,63,76],16)
        a.line([(14,217),(310,217)],a.mid,2);a.text(83,282,'Requested',17,anchor='mm');a.text(240,282,'Delivered',17,anchor='mm')
    elif slug=='ripplekb':
        pts=[(160,146),(57,56),(265,56),(44,233),(163,280),(279,225)]
        for i in range(1,len(pts)):a.arrow(pts[0],pts[i],a.mid,3)
        for i,(x,y) in enumerate(pts):a.box(x-25,y-28,50,56,'Δ' if i==0 else '',25,fill=a.a if i==0 else 'white');a.lines(x-13,y-8,[25,19],14,color='white' if i==0 else a.mid)
    elif slug=='telegraph-reasoning':
        for j,label in enumerate(['GIVEN','EQ','CHECK','ANS']):
            a.box(35,22+j*65,253,47,fill='white');a.text(53,35+j*65,label,19,kind='mono');a.check(262,44+j*65)
        a.text(160,300,'Recompute declared claims',17,anchor='mm')
    elif slug=='answer-accuracy-and-trace-verifiability':
        a.text(197,24,'Answer',19,anchor='mm');a.text(149,57,'Right',16,anchor='mm');a.text(250,57,'Wrong',16,anchor='mm')
        a.text(48,110,'Trace',15,anchor='mm');a.text(48,131,'accepts',15,anchor='mm')
        a.text(48,211,'Trace',15,anchor='mm');a.text(48,232,'rejects',15,anchor='mm')
        for x,y,label in [(105,79,'Both'),(206,79,'Trace'),(105,180,'Answer'),(206,180,'Neither')]:a.box(x,y,88,88,label,18,fill=a.light if label=='Both' else 'white')
        a.text(160,298,'Two evaluation contracts',17,anchor='mm')
    elif slug=='additive-process-rewards':
        for y,label in [(24,'Compose reward R'),(119,'Subtract mean'),(214,'Divide by spread')]:a.box(42,y,235,59,label,21,fill=a.light if y==119 else 'white')
        a.arrow((160,84),(160,115));a.arrow((160,179),(160,209))
    elif slug=='same-family-halo':
        a.box(72,23,177,62,'Fixed predictions',19,fill=a.light)
        a.arrow((120,90),(72,148));a.arrow((204,90),(256,148))
        a.box(10,159,135,76,'Sibling key',19);a.box(177,159,135,76,'Other key',19)
        a.text(160,280,'Change only the reference',18,anchor='mm')
    elif slug=='high-load-call-categorization':
        a.box(75,18,170,59,'Fast encoder',21,fill=a.light);a.arrow((160,78),(160,111));a.box(75,116,170,59,'Shortlist',21)
        a.arrow((160,177),(160,212));a.box(75,217,170,59,'Final picker',21)
        a.line([(246,47),(291,47),(291,249),(248,249)],a.mid,3);a.text(306,144,'→',22,anchor='mm')
    elif slug=='clusters-are-proposals':
        for cx,cy,color in [(72,88,a.a),(231,78,a.mid),(148,185,a.a)]:
            for j in range(10):
                t=j*2.399;r=11+9*(j%3);a.circle(cx+math.cos(t)*r,cy+math.sin(t)*r,4,color,color,1)
        a.arrow((160,221),(160,250));a.box(38,256,246,42,'Written definitions',19,fill='white')
    elif slug=='skillfed':
        a.box(99,20,122,57,'Task',23,fill=a.light);a.arrow((160,78),(160,112))
        for j in range(3):
            for i in range(4):a.box(50+i*58,121+j*40,45,27,fill=a.a if (i,j)==(1,1) else 'white')
        a.arrow((160,239),(160,263));a.text(160,284,'Find the useful capability',17,anchor='mm')
    else:
        a.circle(160,154,103,a.light,None);a.text(160,154,'AI',57,anchor='mm',kind='serif')
        for x,y,label in [(160,24,'Retain'),(288,154,'Act'),(160,280,'Reason'),(32,154,'See')]:
            a.line([(160,154),(x,y)],a.mid,2);a.box(x-38,y-23,76,46,label,17)

def wrap(c,text,size,width):
    words=text.split();lines=[];row=''
    for w in words:
        trial=(row+' '+w).strip()
        if row and c.width(trial,size,'serif')>width:lines.append(row);row=w
        else:row=trial
    if row:lines.append(row)
    # A short orphan is brought into a more balanced final line when it fits.
    if len(lines)>1 and len(lines[-1].split())==1:
        previous=lines[-2].split()
        if len(previous)>2 and c.width(previous[-1]+' '+lines[-1],size,'serif')<=width:
            lines[-1]=previous.pop()+' '+lines[-1];lines[-2]=' '.join(previous)
    return lines

def save(c,path):
    im=c.im.resize((W,H),Image.Resampling.LANCZOS)
    # A controlled palette retains crisp anti-aliased type without 29 large RGBA images.
    im=im.quantize(colors=192,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    im.save(path,optimize=True)

def make_home_card(profile,papers,patents):
    """A publication-led preview matching the homepage's editorial layout."""
    c=Canvas();accent='#285b42';ink='#172b24';muted='#53625b';line='#d7dfd9'
    c.rect((0,0,W,H),'#fdfefd');c.rect((0,0,W,7),accent)
    c.rect((60,44,94,80),accent,None,r=3);c.text(77,62,'B',24,'#ffffff','bold','mm')
    c.text(108,49,'RESEARCH & INVENTIONS',19,accent,'bold')
    c.text(62,142,'Bennett',70,ink,'bold')
    c.text(64,229,'(Sisong) Bei',51,ink,'sans')
    c.text(65,330,'AI methods, benchmarks,',27,muted)
    c.text(65,370,'and connected systems.',27,muted)
    c.line([(65,433),(599,433)],line)
    count=patents['counts']['granted_us_patents']
    c.text(65,457,str(count),49,accent,'bold')
    c.text(111,464,'granted U.S. patents',23,ink)
    c.text(111,495,'as a co-inventor',18,muted)
    c.text(700,106,'PUBLISHED & ACCEPTED WORK',18,accent,'bold')
    selected=[p for p in papers if p['status'] in ('Published','Accepted')]
    assert len(selected)==3, 'Revise the preview layout if the featured set changes.'
    titles=[]
    for i,p in enumerate(selected):
        y=151+i*122;label=p.get('shortTitle') or p['title'];titles.append(label)
        if c.width(label,23,'bold')>420:raise ValueError('Home preview title overflows: '+label)
        c.line([(700,y-9),(1140,y-9)],line)
        c.text(700,y+7,label,23,ink,'bold')
        c.text(700,y+47,p['venue']+' · '+p['status'],18,muted)
    c.line([(64,552),(1140,552)],line)
    c.text(64,580,'Publications · Patents · Interactive explanations',20,muted)
    c.text(1140,580,'qurini.github.io',22,ink,anchor='rt')
    path=OUT/'home.png';save(c,path)
    return {'file':'assets/social/home.png','title':profile['name'],'status':'','width':W,'height':H,'bytes':path.stat().st_size,'titleFontSize':70,'titleLines':['Bennett','(Sisong) Bei'],'alt':profile['name']+' — publications and patents. Selected work: '+', '.join(titles)+'. '+str(count)+' granted U.S. patents as a co-inventor.'}

def make_card(slug,title,kind,status,footer,home=False):
    c=Canvas();accent=COLORS[slug]
    c.rect((0,0,W,7),accent)
    c.rect((57,42,89,74),None,INK,1.4);c.text(73,58,'B',22,kind='serif',anchor='mm')
    c.text(102,45,'Bennett (Sisong) Bei',23,kind='bold')
    if status:
        size=20;tw=c.width(status,size,'bold');x=1144-tw-28
        c.rect((x,40,1144,80),tint(accent,.91),None,r=5);c.text(x+14,49,status,size,accent,'bold')
    c.text(64,126,kind,18,accent,'bold')
    if home:
        lines=['Bennett','(Sisong) Bei'];size=78;y=190
        for j,line in enumerate(lines):c.text(60,y+j*88,line,size,kind='serif')
        c.text(65,406,'Reliable, efficient, and capable AI.',28,fill=MUTED)
    elif slug in ('telegrapher','skillfed'):
        c.text(60,195,title,76,kind='serif')
        tagline={'telegrapher':['Where language models lose the thread,','and how to preserve it.'],'skillfed':['From an agent’s task','to the capability it needs.']}[slug]
        for j,line in enumerate(tagline):c.text(64,316+j*42,line,28,fill=MUTED)
        lines=[title];size=76
    else:
        for size in range(56,39,-1):
            lines=wrap(c,title,size,705)
            if len(lines)*size*1.17<=315:break
        y=178+(315-len(lines)*size*1.17)/2
        for j,line in enumerate(lines):c.text(61,y+j*size*1.17,line,size,kind='serif')
        if any(c.width(line,size,'serif')>705 for line in lines):raise ValueError(f'Title overflows: {slug}')
    artwork(c,slug,accent)
    c.line([(64,545),(1140,545)],LINE,1)
    c.text(64,574,footer,21,fill=MUTED)
    c.text(1140,574,'qurini.github.io',22,fill=INK,anchor='rt')
    path=OUT/f'{slug}.png';save(c,path)
    return {'file':f'assets/social/{slug}.png','title':title,'status':status,'width':W,'height':H,'bytes':path.stat().st_size,'titleFontSize':size,'titleLines':lines,'alt':f'{title} — {status or kind.title()}. Bennett (Sisong) Bei. Original topic schematic.'}

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    papers=json.loads((ROOT/'content/publications.json').read_text(encoding='utf-8-sig'))
    initiatives=json.loads((ROOT/'content/initiatives.json').read_text(encoding='utf-8-sig'))
    profile=json.loads((ROOT/'content/profile.json').read_text(encoding='utf-8-sig'))
    patents=json.loads((ROOT/'content/patents.json').read_text(encoding='utf-8-sig'))
    cards={'home':make_home_card(profile,papers,patents)}
    for p in papers:
        status=p['status']+(f" · {p['venue']}" if p.get('venue') else '')
        cards[p['slug']]=make_card(p['slug'],p['title'],TOPICS[p['topic']],status,'Explore the paper and its ideas.')
    for p in initiatives:cards[p['slug']]=make_card(p['slug'],p['name'],p['kind'].upper(),'','Research and tools in practice.')
    assert len(cards)==29, f'Expected 29 cards, got {len(cards)}'
    for v in cards.values():v['sha256']=hashlib.sha256((ROOT/v['file']).read_bytes()).hexdigest()
    (OUT/'manifest.json').write_text(json.dumps({'dimensions':[W,H],'art':'Original conceptual diagrams; no empirical charts.','cards':cards},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'cards':len(cards),'bytes':sum(v['bytes']for v in cards.values()),'minimumTitleSize':min(v['titleFontSize']for v in cards.values()),'longest':sorted(((len(v['titleLines']),k)for k,v in cards.items()),reverse=True)[:4]}))

if __name__=='__main__':main()
