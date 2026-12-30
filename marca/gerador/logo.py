import math,json,os,sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
OUT=sys.argv[1] if len(sys.argv)>1 else 'saida';os.makedirs(OUT,exist_ok=True)
COR=dict(primary='#5F7A61',accent='#A4492B',text='#2B2F2A',dark='#3C5540',white='#FFFFFF',black='#000000')
# ---- símbolo, nas coordenadas da referência aprovada (1254 px) ----
FUNDO=['M',(307,440),'C',(309,423),(324,411),(343,411),'L',(366,413),'C',(375,414),(380,420),(379,430),'L',(345,833),'C',(470,816),(622,832),(735,896),'C',(750,905),(759,920),(758,932),'C',(757,940),(750,943),(741,939),'C',(600,881),(425,881),(287,928),'C',(265,935),(246,919),(248,899),'Z']
FRENTE=['M',(417,352),'C',(418,331),(440,319),(480,319),'C',(570,319),(662,364),(729,438),'C',(793,365),(866,322),(948,322),'C',(964,322),(975,323),(984,325),'C',(1001,329),(1009,340),(1006,356),'L',(1001,381),'C',(999,390),(993,394),(984,394),'L',(951,393),'C',(868,393),(800,447),(725,528),'C',(655,444),(566,392),(481,391),'L',(462,724),'C',(606,730),(741,810),(781,902),'C',(785,914),(777,921),(766,915),'C',(686,828),(556,781),(408,785),'C',(399,785),(394,780),(394,771),'Z']
def check(p,q,s,r):
    # contorno de um traço de largura 2r por p-q-s, com pontas e canto redondos
    def u(a,b):
        d=math.dist(a,b);return((b[0]-a[0])/d,(b[1]-a[1])/d)
    a,b=u(p,q),u(q,s);na,nb=(a[1],-a[0]),(b[1],-b[0]) # normal para cima/dentro
    P=lambda c,n,k=1:(c[0]+n[0]*r*k,c[1]+n[1]*r*k)
    k=1+na[0]*nb[0]+na[1]*nb[1];inn=(q[0]+(na[0]+nb[0])*r/k,q[1]+(na[1]+nb[1])*r/k)
    return ['M',P(p,na),'L',inn,'L',P(s,nb),'A',r,P(s,nb,-1),'L',P(q,nb,-1),'A',r,P(q,na,-1),'L',P(p,na,-1),'A',r,P(p,na),'Z']
CK=check((630,622),(740,734),(947,514),45.5)
# versão para 32 px ou menos: mesma capa e mesmo check, sem a página de trás
def tr(cmds,s,dx,dy):
    o=''
    f=lambda p:f'{round((p[0]+dx)*s,2):g} {round((p[1]+dy)*s,2):g}'
    i=0
    while i<len(cmds):
        c=cmds[i]
        if c=='A':o+=f'A{round(cmds[i+1]*s,2):g} {round(cmds[i+1]*s,2):g} 0 0 1 {f(cmds[i+2])}';i+=3
        elif isinstance(c,str):o+=c;i+=1
        else:o+=(' ' if o[-1] not in 'MLCZ' else '')+f(c);i+=1
    return o
X0,Y0,X1,Y1=248,319,1007,942
def simbolo(s,x,y,cv,cc):
    dx,dy=x/s-X0,y/s-Y0
    return f'<path fill="{cv}" d="{tr(FUNDO,s,dx,dy)}"/><path fill="{cv}" d="{tr(FRENTE,s,dx,dy)}"/><path fill="{cc}" d="{tr(CK,s,dx,dy)}"/>'
def pequeno(s,x,y,cv,cc):
    dx,dy=x/s-394,y/s-319
    return f'<path fill="{cv}" stroke="{cv}" stroke-width="{round(14*s,2):g}" stroke-linejoin="round" d="{tr(FRENTE,s,dx,dy)}"/><path fill="{cc}" d="{tr(check((630,622),(740,734),(947,514),50),s,dx,dy)}"/>'
# ---- nome em curvas ----
def fonte(w):return TTFont(f'node_modules/@fontsource/montserrat/files/montserrat-latin-{w}-normal.woff2')
F={w:fonte(w) for w in(500,700)}
def texto(t,w,cap,x,base,esp=0):
    """devolve (path, x0, x1) com a altura da maiúscula = cap e a tinta começando em x"""
    f=F[w];gs=f.getGlyphSet();cm=f.getBestCmap();k=cap/f['OS/2'].sCapHeight
    adv=0;pos=[]
    for ch in t:
        g=cm[ord(ch)];pos.append((g,adv));adv+=gs[g].width+esp
    bp=BoundsPen(gs);gs[pos[0][0]].draw(bp);x0=x-bp.bounds[0]*k
    pen=SVGPathPen(gs,ntos=lambda v:f'{round(v,2):g}');fim=0
    for g,a in pos:
        gs[g].draw(TransformPen(pen,(k,0,0,-k,x0+a*k,base)));bp=BoundsPen(gs);gs[g].draw(bp);fim=x0+(a+bp.bounds[2])*k
    return pen.getCommands(),x,fim
def nome(cap,x,base,c,junto=True,larg=None):
    # traço da mesma cor em "Luia": engrossa e arredonda os cantos, como na referência
    e=cap*.075
    a,ax,af=texto('Luia',700,cap-e,x+e/2,base-e/2,22)
    p1=f'<path fill="{c}" stroke="{c}" stroke-width="{round(e,2):g}" stroke-linejoin="round" d="{a}"/>'
    return p1,af+e/2
def svg(w,h,corpo,t='Luia Concursos'):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {round(w,2):g} {round(h,2):g}" role="img" aria-label="{t}"><title>{t}</title>{corpo}</svg>\n'
def horizontal(cv,cc,ct):
    H=200;s=H/(Y1-Y0);W=(X1-X0)*s;cap=104;base=154
    p1,f=nome(cap,W+34,base,ct)
    p2,_,g=texto('Concursos',500,cap*.93,f+24,base)
    return svg(g+2,H,simbolo(s,0,0,cv,cc)+p1+f'<path fill="{ct}" d="{p2}"/>')
def vertical(cv,cc,ct):
    W=430;cap=80
    _,_,g=texto('Concursos',500,cap,0,0);cap2=cap*W/g
    a,f=nome(125,0,0,ct);k=125*(W*.78)/f;x=(W-W*.78)/2
    sw=W*.6;s=sw/(X1-X0);sh=(Y1-Y0)*s;b1=sh+30+k+5;b2=b1+26+cap2
    p1,_=nome(k,x,b1,ct);p2,_,_=texto('Concursos',500,cap2,0,b2)
    return svg(W,b2+3,simbolo(s,(W-sw)/2,0,cv,cc)+p1+f'<path fill="{ct}" d="{p2}"/>')
def so(cv,cc,lado=256,m=8):
    s=(lado-2*m)/(X1-X0);h=(Y1-Y0)*s
    return svg(lado,lado,simbolo(s,m,(lado-h)/2,cv,cc))
def fav(cv,cc,lado=64,m=3,fundo=''):
    s=(lado-2*m)/(1007-394);h=(921-319)*s
    return svg(lado,lado,fundo+pequeno(s,m,(lado-h)/2,cv,cc))
V={'':('primary','accent','text'),'-verde':('dark',)*3,'-branca':('white',)*3,'-preta':('black',)*3}
def w(n,t):open(f'{OUT}/{n}','w').write(t)
for suf,cs in V.items():
    c=[COR[x] for x in cs]
    w(f'logo-horizontal{suf}.svg',horizontal(*c));w(f'logo-vertical{suf}.svg',vertical(*c))
    w(f'simbolo{suf.replace("branca","branco").replace("preta","preto")}.svg',so(c[0],c[1]))
w('favicon.svg',fav(COR['primary'],COR['accent']))
