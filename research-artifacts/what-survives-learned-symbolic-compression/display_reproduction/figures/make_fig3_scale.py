"""Saved scale scores; position and mark form encode the observations and roles."""
import math
from paper_plot_style import *

NAME = 'figure_3_closure_auc_vs_parameters'
CAPTION = 'Does scale close the measured byte-axis gap? Scores stay below CCL-Min; the larger-Pythia detail resolves seed variation, with circles showing seeds A/B/C from left to right.'
f = Figure(NAME, 356.4, 242)
models = data()['figure_3']['models']
pythia = [m for m in models if m['family']=='Pythia']
qwen = [m for m in models if m['family']=='Qwen3']
baseline = data()['figure_3']['baseline']['normalized_auc']
assert len(pythia) == 6 and sum(len(m['seed_auc']) for m in pythia) == 18
assert len(qwen) == 2
f.text(31, 227, 'Byte closure-AUC', 10.5, font='PaperBold')

def panel(x,w,lo,hi,yl,yh,ticks,yticks,title):
    y,h = 77,120
    X = lambda v:x+(math.log10(v)-math.log10(lo))/(math.log10(hi)-math.log10(lo))*w
    Y = lambda v:y+(v-yl)/(yh-yl)*h
    f.text(x,211,title,9.6,font='PaperBold')
    for value in yticks:
        f.line(x,Y(value),x+w,Y(value),LIGHT,.4)
        f.text(x-5,Y(value)-2.8,f'{value:.2f}' if yl>0 else f'{value:.1f}',9.1,anchor='end')
    f.line(x,y,x,y+h,INK,.6)
    f.line(x,y,x+w,y,INK,.6)
    for val,label in ticks:
        xp=X(val); f.line(xp,y,xp,y-3,INK,.6)
        f.text(xp,y-14,label,9.1,anchor='middle')
    return X,Y

def draw_pythia(group, X, Y):
    f.polyline([(X(m['declared_parameters']),Y(m['mean_auc'])) for m in group],BLUE,1.0)
    for m in group:
        for seed,offset in [('A',-4.0),('B',0),('C',4.0)]:
            f.marker(X(m['declared_parameters'])+offset,Y(m['seed_auc'][seed]),'o',BLUE,'white',1.45)

X,Y=panel(31,164,6e7,3.4e9,0,.92,
          [(7e7,'70M'),(1.6e8,'160M'),(4.1e8,'410M'),(1e9,'1B'),(2.8e9,'2.8B')],
          [0,.2,.4,.6,.8],'All translators')
f.line(31,Y(baseline),195,Y(baseline),BLUE,.65)
f.text(195,198,f'CCL-Min: {baseline:.3f}',9.1,anchor='end')
draw_pythia(pythia, X, Y)
for m in qwen:
    f.marker(X(m['declared_parameters']),Y(m['mean_auc']),'s',BLUE,'white',2.2)

ZX,ZY=panel(228,118,3.5e8,3.3e9,.63,.68,
            [(4.1e8,'410M'),(1e9,'1B'),(1.4e9,'1.4B'),(2.8e9,'2.8B')],
            [.63,.65,.67],'Larger Pythia: detail')
large=[m for m in pythia if m['declared_parameters']>=4.1e8]
draw_pythia(large, ZX, ZY)
f.text(186, 46, 'Translator parameters (log scale in each panel)', 9.5, anchor='middle')
f.line(26,27,46,27,BLUE,1)
f.text(52,24,'Pythia mean',9.5)
f.marker(191,27,'s',BLUE,'white',2.2)
f.text(200,24,'Qwen3 mean',9.5)
f.marker(28,10,'o',BLUE,'white',1.45)
f.text(36,7,'Seeds A / B / C: -4 / 0 / +4 pt horizontal offsets',9.1)
f.finish(['figure_data.json:figure_3.models[*]', 'figure_data.json:figure_3.baseline',
          'SOURCE_MANIFEST.json'], CAPTION, '0.90\\linewidth')
