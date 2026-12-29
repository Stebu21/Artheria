# Il popolo di Artheria: eroi, Esarchi, guardie, nemici. Usa la sartoria dell'atelier di Memories of Eterna, con abiti, elmi e stirpi disegnati per questo gioco.
import json,os; 
if not os.path.exists('looks.json'): open('looks.json','w').write('{}')
import gente,veste,abiti; from costumi import *; from abiti import tessuto,scuro,chiaro,ossa,misure,scarpe,pantaloni,testa as testa_
from viso import peso
_stile=veste.stile
def stile(V,elfo=0,**k):
    """come lo stile di sempre, con le orecchie a punta"""
    V=_stile(V,**k)
    if elfo:
        w=peso('ears/*-ear-scale-incr'); 
        for q,s in((1,'l'),(-1,'r')):
            m=(w>.05)&(V[:,0]*q>0); p=V[m]; ce=p.mean(0); h0,h1=p[:,1].min(),p[:,1].max(); t=np.clip((V[:,1]-ce[1]+.10)/(h1-ce[1]+.10),0,1)**1.35*w*m; V+=t[:,None]*np.array([.34*q,.62,-.62])*elfo; V[:,2]+=0
    return V
veste.stile=stile
mn_=lambda *a: np.minimum.reduce(np.broadcast_arrays(*a))
H_=lambda: ossa('head')
def ring(X,Y,r,l=.06): return np.exp(-((np.hypot(X,Y)-r)/l)**2)
def seg(X,Y,a,b,l):
    a=np.array(a,float);b=np.array(b,float);d=b-a;t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1])/(d@d),0,1); return sm(l*1.25,l*.75,np.hypot(X-a[0]-d[0]*t,Y-a[1]-d[1]*t))
def raggi(X,Y,n,r0,r1,l=.5): a=np.arctan2(X,Y); r=np.hypot(X,Y); k=np.abs(((a/(2*np.pi)*n+.5)%1)-.5)*2; return sm(l+.1,l-.1,k+(r-r0)/(r1-r0)*l)*(r>r0)*(r<r1)
M=lambda *a: np.clip(np.maximum.reduce(np.broadcast_arrays(*a)),0,1)
def emblema(k,X,Y):
    """i segni dei settori, disegnati in un quadrato da -1 a 1"""
    if k=='sole': return M(sm(.36,.32,np.hypot(X,Y)),raggi(X,Y,12,.44,1.,.55))
    if k=='luce': return M(ring(X,Y,.50,.07),raggi(X,Y,7,.60,1.05,.5),seg(X,Y,(0,-.45),(0,.45),.07),seg(X,Y,(-.28,.12),(.28,.12),.07))
    if k=='martello': return M((np.abs(X)<.62)*(np.abs(Y-.42)<.24)*1.,(np.abs(X)<.13)*(np.abs(Y+.35)<.62)*1.,ring(X,Y,1.0,.05))
    if k=='onda': return M(*[np.exp(-((Y-y-.16*np.sin(X*6+i*1.5))/.075)**2)*(np.abs(X)<w) for i,(y,w) in enumerate(((.42,.62),(.0,.88),(-.42,.62)))],ring(X,Y,1.05,.05))
    if k=='stella': return M(raggi(X,Y,4,.0,1.05,.5),raggi(X*.707+Y*.707,Y*.707-X*.707,4,.0,.62,.45),ring(X,Y,.72,.035))
    if k=='ali': return M(*[seg(np.abs(X),Y,(.10,-.55+.32*i),(1.02-.08*i,.10+.34*i),.085) for i in range(3)],seg(X,Y,(0,-.75),(0,.75),.07))
    if k=='clessidra': return M(((np.abs(X)<np.abs(Y)*.62+.05)&(np.abs(Y)<.72))*1.,(np.abs(X)<.66)*(np.abs(np.abs(Y)-.80)<.08)*1.)*.95
    if k=='velo': return M(ring(X,Y,.62,.07),seg(X,Y,(0,1.),(0,-1.),.07),seg(X,Y,(-.55,-.55),(.55,.55),.05),seg(X,Y,(.55,-.55),(-.55,.55),.05))
    return M(ring(X,Y,.66,.08),*[sm(.17,.13,np.hypot(X-.66*np.sin(a),Y-.66*np.cos(a))) for a in np.arange(6)*np.pi/3],sm(.22,.17,np.hypot(X,Y)))   # il Sigillo dei sei
def segno(k,cy,s,col,x0=0,z=1,w=.95,oro=1): return dict(k='oro' if oro else 'tinta',col=col,f=lambda q:w*emblema(k,(q['x']-x0)/s,(q['y']-cy)/s)*(q['z']*z>0)*(q['A']<.45))
def collo_(C,r,giu=1.1): return lambda q: np.where(q['y']>C.J['neck_01'][1]-giu,np.hypot(q['x'],(q['z']-C.J['neck_01'][2]+.25)*np.where(q['z']<C.J['neck_01'][2]-.25,2.1,1.))-r,9)
MAGLIA=dict(k='mul',col='#3a3e48',f=lambda q:.75*sm(-.2,.6,np.sin(q['x']*34)*np.sin(q['y']*34+q['z']*20)))
def gioia(c): return dict(col=c,ombra=scuro(c,.45),pieghe=0,lucido=1,rid=1)
def orlo_uv(m,W,L,chiusa=0,su=0):
    """bordo netto, misurato sulle coordinate della falda e non sui vertici"""
    m=dict(m); o=m.pop('orlo',None)
    if not o: return m
    a=o.get('a',.1); dist=lambda q:np.minimum((1-q['v'])*L,9 if chiusa else np.minimum(q['u'],1-q['u'])*W); mo=[dict(k='oro' if o.get('oro',1) else 'tinta',col=o['col'],f=lambda q:sm(a*1.15,a*.85,dist(q))),dict(k='mul',col='#55505a',f=lambda q:.55*np.exp(-((dist(q)-a*1.3)/(a*.22))**2))]
    if o.get('doppio'): mo.append(dict(k='oro',col=o['col'],f=lambda q:np.exp(-((dist(q)-a*2.1)/(a*.2))**2)))
    m['motivi']=list(m.get('motivi',[]))+mo; m['rid']=1; return m
def falda_(A,y0,a0,a1,lung,mat,**k):
    chiusa=abs(a1-a0-2*np.pi)<1e-6; L=float(np.mean([lung(a) for a in np.linspace(a0,a1,9)])) if callable(lung) else lung; sv=k.get('svaso',.35); return A.falda(y0,a0,a1,lung,orlo_uv(mat,(a1-a0)*(1.45+sv*L*.5),L,chiusa),**k)
def mantello_(A,mat,y0,lung,**k): return A.mantello(orlo_uv(mat,2*k.get('largo',1.7)*(1.6+.14*lung*.5),lung),y0,lung,**k)
def snuda(A,C,orlo,v,aperto=0):
    """sotto una gonna le gambe non servono: tolte, non possono bucare la stoffa"""
    for p in list(A.pz):
        if 'falda' in p: continue
        W=p['W']; g=sum(W[:,IO[f'{b}_{k}']] for b in('thigh','calf') for k in 'lr'); x,y,z=p['P'].T; via=(g>.25)&(y>orlo+.95)&(y<v-.55)
        if aperto: via&=~((z>.0)&(np.abs(x)<aperto))
        t=via[p['F']].all(1)
        if t.all(): A.pz=[q for q in A.pz if q is not p]
        elif t.any(): p['F']=p['F'][~t]
        if t.all() or not (g>.25).any(): continue
        # quel che resta della gamba sotto la stoffa si assottiglia verso l'osso
        k=.30*(g>.25)*sm(orlo-.05,orlo+.7,y)*sm(v,v-.4,y)
        if aperto: k=k*np.where(z>0,sm(aperto*.8,aperto*1.25,np.abs(x)),1)
        for q,c in((1,'l'),(-1,'r')):
            a,b=C.J['thigh_'+c],C.J['calf_'+c]; u=np.clip((y-b[1])/(a[1]-b[1]),0,1)[:,None]; ax=b+(a-b)*u; m=(k*(x*q>0))[:,None]; p['P'][:,[0,2]]-=((p['P']-ax)*m)[:,[0,2]]
def pelliccia(A,C,col,r=1.0,k=.34,y=None):
    ce=C.J['neck_01']+[0,-.42 if y is None else y,-.22]; pe=dict(col=col,ombra=scuro(col,.35),pieghe=0,motivi=[dict(k='mul',col=scuro(col,.4),f=lambda q:.75*sm(.1,.9,np.sin(q['x']*31+q['y']*9)*np.sin(q['y']*27+q['z']*21)))])
    A.tubo([ce+[np.sin(a)*r*1.22,.05-.42*np.cos(a),np.cos(a)*r*1.05] for a in np.linspace(0,2*np.pi,25)[:-1]],[k*(1+.13*(-1)**i) for i in range(24)],pe,lati=9,chiuso=True)
def sciarpa(A,C,mat,coda=1):
    ce=C.J['neck_01']+[0,-.12,-.05]
    for r,y,k in((.90,.0,.30),(.82,.28,.23)): A.tubo([ce+[np.sin(a)*r,y-.28*np.cos(a)+.05*np.sin(a*3),np.cos(a)*r] for a in np.linspace(0,2*np.pi,20)[:-1]],k,dict(mat,urto=1),lati=8,chiuso=True,schiaccia=.9)
    if coda: p=ce+[.25,-.45,.95]; A.tubo([p,p+[.05,-.7,.10],p+[.12,-1.5,.06],p+[.10,-2.2,.08]],[.16,.26,.28,.24],mat,lati=8,su=[0,0,1])
def borse(A,v,dove,col,off=.26):
    cu=dict(col=col,tipo='cuoio',s=5); sc=dict(col=scuro(col,.65),tipo='cuoio',s=6)
    for a in dove: p,d=A.punto(v-.42,a,off); A.solido(0,p,(.30,.34,.19),cu,asse=d,n=6,esp=.4,osso='pelvis'); A.solido(0,p+d*.15+[0,.15,0],(.31,.16,.08),sc,asse=d,n=5,esp=.4,osso='pelvis'); A.solido(0,p+d*.24+[0,.03,0],(.05,.05,.03),ORO,asse=d,n=3,esp=.9,osso='pelvis')
def curva(P,n=5):
    P=np.array(P,float); Q=np.concatenate([[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]); o=[]
    for i in range(1,len(Q)-2):
        for t in np.arange(n)/n: a,b,c_,d=Q[i-1:i+3]; o.append(.5*(2*b+(c_-a)*t+(2*a-5*b+4*c_-d)*t*t+(3*b-a-3*c_+d)*t**3))
    return np.array(o+[P[-1]])
def griglia(f,na,nl):
    P=np.array([f(i/na,j/nl) for j in range(nl+1) for i in range(na+1)]);U=np.array([[i/na,j/nl] for j in range(nl+1) for i in range(na+1)]);n1=na+1
    return P,U,np.array([t for j in range(nl) for i in range(na) for k in[j*n1+i] for t in((k,k+n1,k+1),(k+1,k+n1,k+n1+1))])
def lastra(A,f,na,nl,mat,sp=.05,largo=1.5,osso='head'):
    """superficie a due facce"""
    P,U,F=griglia(f,na,nl); N=normali(P,F); ce=P.mean(0)
    if ((P-ce-[0,0,-.4])*N).sum()<0: F=F[:,::-1]; N=-N
    n=len(P); F2=np.concatenate([F,F[:,::-1]+n]); P2=np.concatenate([P,P-N*sp]); U2=np.concatenate([U,U]); fo=np.minimum(np.minimum(U2[:,0],1-U2[:,0])*largo,np.minimum(U2[:,1],1-U2[:,1])*largo); return A._agg(P2,normali(P2,F2),F2,np.tile(ossa(osso),(2*n,1)),fo,mat,U2)
def capo(A,o,C):
    """copricapi di Artheria e corna"""
    ab=o['ab']; e,Mi=misure(C); rx=Mi['rx']; zc=(Mi['z0']+Mi['z1'])/2; rz=(Mi['z1']-Mi['z0'])/2; ci=Mi['cima']; g=o.get('gonfio',.14); trim=ab['trim']; h=ab.get('capo'); y0=e[1]+.62; H=H_(); ME=ab.get('metal') or '#9aa7b8'
    def viso_(y1,y2,an,k,mat,sporge=.22,**kw):
        def f(u,t):
            a=(u*2-1)*an; y=y1+(y2-y1)*t; pr=max(0,np.cos(a))**8; kk=k+pr*sporge*np.sin(min(1,.15+t*1.0)*np.pi); st=1-.17*t**2; return [np.sin(a)*(rx+kk)*st,y-.16*max(0,np.cos(a))**3*t,zc+np.cos(a)*(rz+kk)*(1-.06*t**2)]
        return lastra(A,f,30,10,mat,**kw)
    G=lambda an,y,k:[np.sin(an)*(rx+k),y,zc+np.cos(an)*(rz+k+.10*np.cos(an)**6)]
    if h=='cappuccio' or ab.get('capp'):
        cm=tessuto(o,ab.get('cappc',ab['coat']),pieghe=.4,orlo=dict(col=trim,a=.13)); yc=e[1]-.20; ry=ci-yc+.42; av=ab.get('avanti',.16)
        def f(u,t):
            th=(u*2-1)*2.45; R=np.sqrt(max(0,1-t**2.6)); z=(Mi['z1']+av)*(1-t)+(Mi['z0']-.42)*t; su=np.cos(th); x=np.sin(th)*(rx+.34)*R*(1.08 if su<0 else 1); y=yc+(su*ry if su>0 else su*(ry*.92))*(R if su>0 else (.35+.65*R)); z+=(-.62 if su<0 else -.22*(1-su))*abs(su)**1.0*(1-t)*(1 if su<0 else .5); y-=.30*t**3; return [x,y,z]
        P,U,F=griglia(f,34,12); N=normali(P,F); 
        if (N*(P-[0,yc,zc])).sum()<0: F=F[:,::-1]
        n=len(P); N=normali(P,F); P2=np.concatenate([P,P-N*.07]); F2=np.concatenate([F,F[:,::-1]+n]); W=np.tile(H,(2*n,1)); lo=np.clip((yc-.3-P2[:,1])/1.2,0,1)[:,None]*.75; W=W*(1-lo)+ossa('spine_03')*lo; A._agg(P2,normali(P2,F2),F2,W,np.concatenate([U[:,1]*3.2,U[:,1]*3.2]),cm,np.concatenate([U,U]))
        ce=C.J['neck_01']+[0,-.30,-.18]; A.tubo([ce+[np.sin(a)*1.08,-.02-.30*np.cos(a),np.cos(a)*.98] for a in np.linspace(0,2*np.pi,21)[:-1]],.34,dict(cm,orlo=None) if 0 else {k:v for k,v in cm.items() if k!='orlo'},lati=8,chiuso=True)
        if ab.get('buio'): viso_(y0+.35,e[1]-1.25,1.25,.02,dict(col='#08060c',pieghe=0,ombra='#020103'),sporge=.05)
    if ab.get('fazzoletto'):
        viso_(e[1]-.18,e[1]-1.75,1.55,.09,tessuto(o,ab['fazzoletto'],pieghe=.8,orlo=dict(col=chiaro(ab['fazzoletto'],.25),a=.05,oro=0)),sporge=.30,sp=.04)
    if h=='maschera':
        m=dict(ACCIAIO,col=ab.get('maschc',ME),orlo=dict(col=trim,a=.07)); ey=C.J['occhio_l'][0]
        occ=dict(k='mul',col='#0a0a10',f=lambda q:.97*sm(1.15,.9,np.hypot((np.abs(q['x'])-ey)/.26,(q['y']-e[1]-.04+.12*(np.abs(q['x'])-ey))/.13))); fes=dict(k='mul',col='#15151c',f=lambda q:.9*(q['y']<e[1]-.62)*(q['y']>e[1]-1.12)*(np.abs(q['x'])<.42)*(np.sin(q['x']*24)>.35)); lin=dict(k='oro',col=trim,f=lambda q:.9*np.exp(-((np.abs(q['x'])-.10-.55*np.clip((e[1]-.3-q['y'])/1.2,0,1))/.022)**2)*(q['y']<e[1]-.25)+.9*np.exp(-(q['x']/.03)**2)*(q['y']>e[1]+.2))
        viso_(y0+.12,e[1]-1.42,1.42,.10,dict(m,motivi=[fes,lin,occ]),sporge=.34,sp=.08)
        A.tubo([G(a,y0+.10,.14) for a in np.linspace(0,2*np.pi,29)[:-1]],.07,dict(col='#241a1c',tipo='cuoio'),lati=6,chiuso=True,schiaccia=.5,su=[0,1,0],W=H)
        for s in(-1,1): c0=np.array(C.J['occhio_l' if s>0 else 'occhio_r']); A.solido(0,[c0[0],e[1]+.03,Mi['z1']+.17],(.16,.060,.05),dict(tipo='luce',col=ab.get('visiera') or '#ffb05a',forza=1.1),asse=[.30*s,0,1],su=[-.18*s,1,0],n=5,esp=.9,osso='head')
        if ab.get('becco'): A.tubo([[0,e[1]-.35,Mi['z1']+.2],[0,e[1]-.50,Mi['z1']+.75],[0,e[1]-.85,Mi['z1']+1.25]],[.36,.24,.03],m,lati=8,W=H)
    if h=='mitra':
        m=tessuto(o,ab.get('mitrac',chiaro(ab['coat'],.3)),pieghe=.1); fas=lambda q:M((np.abs(q['x'])<.13)*1.,(np.abs(q['v']-.10)<.075)*1.)*(q['A']<9)
        def f(u,t):
            a=u*2*np.pi; k=g+.10; w=1.0+.10*np.sin(min(1,t*1.6)*np.pi)-(max(0,t-.42)/.58)**1.4*1.02; d=(1-.70*t); y=y0-.05+t*2.45-.55*t*(1-abs(np.cos(a)))**2; return [np.sin(a)*(rx+k)*max(w,.03),y,zc+np.cos(a)*(rz+k)*d-.18*t]
        P,U,F=griglia(f,32,12); F=F[:,::-1] if (normali(P,F)*(P-[0,y0+1,zc])).sum()<0 else F; A._agg(P,normali(P,F),F,np.tile(H,(len(P),1)),np.minimum(U[:,1]*3,9),dict(m,motivi=[dict(k='oro',col=trim,f=fas),segno('luce',y0+1.25,.42,trim)]),U)
        A.solido(0,(0,y0+.22,zc+rz+g+.18),(.13,.17,.07),dict(tipo='luce',col='#ffe9a0',forza=.9),n=5,esp=.9,osso='head')
        for s in(-1,1): lastra(A,lambda u,t,s=s:[s*.45+(u-.5)*.42*(1+.3*t),y0+.05-2.3*t,Mi['z0']-g-.12-.35*t],3,6,dict(m,orlo=dict(col=trim,a=.08)))
    if h=='tricorno':
        c=dict(tessuto(o,ab.get('hatc',scuro(ab['coat'],.55)),pieghe=.15,orlo=dict(col=trim,a=.10)))
        def f(u,t): f_=np.cos(t*np.pi/2)**.6; a=u*2*np.pi; return [np.sin(a)*(rx+g+.08)*f_,y0-.02+(ci+.34-y0)*np.sin(t*np.pi/2),zc+np.cos(a)*(rz+g+.08)*f_]
        P,U,F=griglia(f,28,8); F=F[:,::-1] if (normali(P,F)*(P-[0,y0,zc])).sum()<0 else F; A._agg(P,normali(P,F),F,np.tile(H,(len(P),1)),np.full(len(P),9.),{k:v for k,v in c.items() if k!='orlo'},U)
        def t_(u,t): a=u*2*np.pi; al=.5-.5*np.cos(3*(a+np.pi)); k=1.15*t*(1-.62*al*t); return [np.sin(a)*(rx+g+k),y0+.02+.82*al*t**1.3-.05*t,zc+np.cos(a)*(rz+g+k)]
        lastra(A,t_,42,5,c,sp=.06,largo=1.2); A.tubo([G(a,y0+.14,g+.13) for a in np.linspace(0,2*np.pi,25)[:-1]],.09,dict(ORO,col=trim),lati=6,chiuso=True,schiaccia=.4,su=[0,1,0],W=H)
        if ab.get('piuma'): A.tubo(curva([[rx+.35,y0+.35,zc],[rx+.75,y0+1.25,zc-.35],[rx+.70,y0+1.75,zc-1.1],[rx+.4,y0+1.6,zc-1.9]],5),curva([[k,0,0] for k in(.05,.20,.24,.03)],5)[:,0],dict(col=ab['piuma'],ombra=scuro(ab['piuma'],.4),pieghe=0),lati=6,schiaccia=.35,W=H)
    if h=='turbante':
        for i in range(4): A.tubo([[np.sin(a)*(rx+.22-.14*i),y0+.05+.26*i+.16*np.sin(a*1+i*1.6),zc+np.cos(a)*(rz+.22-.16*i)] for a in np.linspace(0,2*np.pi,25)[:-1]],.25,tessuto(o,chiaro(ab['coat'],.1*(i%2)) if not ab.get('hatc') else chiaro(ab['hatc'],.12*(i%2)),pieghe=.3),lati=8,chiuso=True,W=H)
        A.solido(0,(0,ci+.02,zc),(rx*.8,.30,rz*.8),tessuto(o,ab.get('hatc',ab['coat'])),n=8,esp=.95,osso='head'); A.solido(0,(0,y0+.32,zc+rz+.36),(.13,.18,.08),dict(tipo='luce',col=ab.get('gemma','#ffcf6a'),forza=.8),n=5,osso='head')
    if ab.get('fronte'):   # diadema di ferro o cerchio d'oro con gemma
        A.tubo([G(a,y0+.02-.10*np.cos(a),g*.55) for a in np.linspace(0,2*np.pi,33)[:-1]],.062,gioia(ab.get('frontec',trim)),lati=6,chiuso=True,schiaccia=.6,su=[0,1,0],W=H); A.solido(0,G(0,y0-.10,g*.55+.05),(.12,.16,.06),dict(tipo='luce',col=ab['fronte'],forza=.95),n=5,esp=.9,osso='head')
        if ab.get('raggi'):
            for i,a in enumerate(np.linspace(-1.3,1.3,9)): L=.95-.32*abs(a); p=np.array(G(a,y0+.0,g*.5)); A.tubo([p,p+[np.sin(a)*.18,L*.6,-.05],p+[np.sin(a)*.30,L*(1 if i%2==0 else .62),-.12]],[.075,.055,.010],gioia(trim),lati=5,W=H)
    if ab.get('corna'):
        cc=dict(col=ab['corna'],tipo='cuoio',punti=0,lucido=.4,motivi=[dict(k='mul',col='#6a5a60',f=lambda q:.6*sm(.4,.9,np.sin(q['u']*46)))])
        for s in(-1,1):
            K=[[s*rx*.55,y0+.10,zc+rz*.50],[s*(rx*.78),y0+.62,zc+rz*.42],[s*(rx+.20),y0+1.12,zc-.10],[s*(rx+.50),y0+1.22,zc-.85],[s*(rx+.62),y0+.80,zc-1.45],[s*(rx+.52),y0+.30,zc-1.55],[s*(rx+.42),y0+.10,zc-1.30]]; r=curva([[x,0,0] for x in(.30,.27,.23,.18,.13,.07,.012)],4)[:,0]; A.tubo(curva(K,4),r,cc,lati=9,W=H)
    if ab.get('fregi'):   # sfregi o vene di luce sotto la pelle
        pass
def fantasia(A,o,C):
    J=C.J; ab=o['ab']; f=ab.get('f'); v=J['spine_01'][1]+(.28 if f else .1); col=J['neck_01'][1]; pe=J['spine_03'][1]; coat,trim=ab['coat'],ab['trim']; ME=ab.get('metal') or '#9aa7b8'; so=ab.get('sotto',scuro(coat,.55)); cuo=ab.get('cuoio','#4a3024'); giro=lambda r,giu=1.1:collo_(C,r,giu); t=ab.get('t','tunica'); em=ab.get('segno')
    m=tessuto(o,coat,zona=1,pieghe=.6,orlo=dict(col=trim,a=.11,doppio=ab.get('doppio',0))); cu=dict(col=cuo,tipo='cuoio'); acc=dict(ACCIAIO,col=ME,orlo=dict(col=trim,a=.09)); mag=dict(col=ab.get('magliac','#7d8590'),tipo='metallo',motivi=[MAGLIA])
    # gambe
    pc=ab.get('pants','#2f2a30'); y_=J['spine_01'][1]+.1; t1=.96 if ab.get('schinieri') else ab.get('alte',1.08)+.12; A.guscio(lambda q:braghe(q,y_+.6,t1),.12,tessuto(o,pc,pieghe=.8),lisci=5)
    if ab.get('schinieri'):
        A.guscio(stivali(C,.80),lambda q:.18+.07*sm(1.0,.8,q['tl'])+.10*np.exp(-((q['tl']-1.0)/.10)**2),acc,lisci=5,dopo=piede); suola(A,off=.24)
        for k in(1.2,1.45): fascia(A,k,k+.03,.24,dict(ORO,col=trim),arto='tl')
        fascia(A,.30,.76,.24,acc,arto='tl',sub=1)
    else:
        al=ab.get('alte',1.08); st=ab.get('boots','#3a2620'); A.guscio(stivali(C,al),lambda q:.14+.06*sm(al+.17,al,q['tl'])+.05*sm(1.9,2.2,q['tl']),dict(col=st,tipo='cuoio',s=2,orlo=dict(col=chiaro(st,.25) if not ab.get('ricco') else trim,a=.10,oro=1 if ab.get('ricco') else 0)),lisci=3,dopo=piede); suola(A)
        for k in(al+.22,al+.47): fascia(A,k,k+.035,.21,dict(cu,col=chiaro(st,.18)),arto='tl')
    # sotto
    man=ab.get('man',1.93); smt=mag if ab.get('cotta') else tessuto(o,so,pieghe=.7); LM=ab.get('largh',0); mo={'giaco':.42,'cappotto':1.88}.get(t,ab.get('manica',1.86 if LM else .62)); ap=lambda y:.30+.24*np.clip((y-v)/3.6,0,1)
    def vis(q):
        fuori=np.where(q['A']>.5,(q['tb']-(mo-.20))*2.4,q['y']-(col-1.15))
        if t=='cappotto': fuori=np.maximum(fuori,np.where((q['A']<.5)&(q['z']>.1),ap(q['y'])+.42-np.abs(q['x']),-9))
        return 9 if (t=='corazza' or ab.get('cotta')) else fuori
    A.guscio(lambda q:mn_(maglia(q,v-(1.0 if ab.get('cotta') else .5),1.60 if ab.get('cotta') else man,giro(.86)),vis(q)),lambda q:.13+.05*(q['A']>.5),dict(smt,urto=1),lisci=4)
    if ab.get('collo',1): colletto(A,C,tessuto(o,ab.get('colloc',so),orlo=dict(col=trim,a=.06)),r=.77,h=ab.get('colloh',.52),svaso=.05,davanti=.20,apri=ab.get('colloa',.0))
    L=ab.get('lung',3.0); off=lambda q:.25+.07*(q['A']>.5)+LM*sm(1.15,1.9,q['tb'])**1.4*(q['A']>.5)
    mt=[segno(em,pe+.95,ab.get('segnok',.80),ab.get('segnoc',trim))] if em and t in('tunica','veste') else []
    bordi=[dict(k='oro',col=trim,f=lambda q:.9*(np.exp(-((np.abs(q['x'])-(.14+.32*np.clip((q['y']-v)/3.2,0,1)))/.026)**2))*(q['z']>0)*(q['A']<.4))] if ab.get('ricco') else []
    rune=[dict(k='oro',col=trim,f=lambda q:.85*((np.abs(q['v']-.90)<.045)*(np.abs(((q['u']*22)%1)-.5)*2+np.abs(q['v']-.90)/.045<.95)+(np.abs(np.abs(q['v']-.90)-.055)<.006)))] if ab.get('ricco') else []
    if t in('tunica','veste'):
        A.guscio(lambda q:maglia(q,v-.5,ab.get('manica',1.86 if LM else .62),giro(.94)),off,dict(m,urto=1,motivi=mt+bordi),lisci=6)
        falda_(A,v-.30,0,2*np.pi,L if t=='tunica' else ab.get('lung',8.0),dict(m,motivi=rune),svaso=.17 if t=='tunica' else .13,na=32,nl=8 if t=='tunica' else 12,pieghe=.11,npieghe=10,stacco=.12,dietro=.35)
    if t=='cappotto':
        ri=dict(tessuto(o,ab.get('risvolto',so),pieghe=.2),orlo=dict(col=trim,a=.05))
        A.guscio(lambda q:maglia(q,v-.45,1.88,giro(1.0),ap),off,dict(m,urto=1),lisci=6,sub=1)
        A.guscio(lambda q:np.where((q['A']>.35)|(q['z']<.0),-9,mn_(q['y']-(pe-.4),np.abs(q['x'])-ap(q['y'])+.02,(.42+.66*np.clip((q['y']-pe+.4)/2.6,0,1))-np.abs(q['x'])+.14,giro(1.0)(q))),lambda q:off(q)+.09,ri,lisci=4,sub=1)
        falda_(A,v-.3,.32,2*np.pi-.32,lambda a:L+.9*(1-np.cos(a))/2,dict(m,motivi=rune),svaso=.20,na=30,nl=10,pieghe=.10,npieghe=7,stacco=.12,dietro=.5)
        if ab.get('panno'): falda_(A,v-.12,-.62,.62,min(L*.8,4.4),dict(tessuto(o,ab['panno']),orlo=dict(col=trim,a=.10),motivi=[segno(em,v-2.4,.55,trim)] if em else []),svaso=.12,na=12,nl=8,pieghe=.04,npieghe=2,stacco=.10,catena='f')
        for i in range(ab.get('bottoni',4)):
            for s in(-1,1): y=v+.45+.55*i; x=ap(y)+.17; p,d=A.punto(y,s*np.arctan2(x,1.4),.0); A.solido(0,p,(.075,.075,.04),dict(ORO,col=trim),asse=d,n=4,esp=.9)
    if t=='giaco':   # cuoio imbottito, stretto, con punta davanti
        tra=[dict(k='mul',col='#6a6070',f=lambda q:.65*sm(.86,.98,np.maximum(np.abs(np.sin((q['x']+q['y']*.8)*4.4)),np.abs(np.sin((q['x']-q['y']*.8)*4.4))))*(q['A']<.45))]
        A.guscio(lambda q:maglia(q,v-.55,.42,giro(.96)),.22,dict(col=coat,tipo='cuoio',s=4,lucido=.02,urto=1,orlo=dict(col=trim,a=.09),motivi=tra+bordi),lisci=6)
        for a0,a1,l_ in((-.95,-.10,2.3),(.10,.95,2.3),(1.15,2*np.pi-1.15,2.7)): falda_(A,v-.35,a0,a1,l_,dict(col=coat,tipo='cuoio',s=4,lucido=.02,orlo=dict(col=trim,a=.10)),svaso=.16,na=12 if a1<2 else 20,nl=6,pieghe=.03,npieghe=2,stacco=.12,catena='g' if a1>2 else 'f')
    if ab.get('corazza') or t=='corazza':
        cen=dict(k='mul',col='#606a78',f=lambda q:.7*np.exp(-(q['x']/.045)**2)*(q['z']>0)); arc_=dict(k='mul',col='#59616e',f=lambda q:.6*np.exp(-((q['y']-pe-.05+.32*np.abs(q['x']))/.04)**2)*(q['A']<.4)+.6*np.exp(-((q['y']-pe+.55+.32*np.abs(q['x']))/.04)**2)*(q['A']<.4))
        A.guscio(lambda q:np.where(q['A']>.42,-9,mn_(q['y']-v+.40,giro(1.0)(q))),lambda q:.30+.10*np.exp(-((q['y']-pe-.9)/1.1)**2)*(q['z']>0),dict(acc,urto=1,orlo=dict(col=trim,a=.12),motivi=[cen,arc_]+([segno(em,pe+1.0,ab.get('segnok',.80),ab.get('segnoc',trim))] if em else [])),lisci=8)
        for i in range(3):
            p=falda_(A,v-.12-.52*i,.0,2*np.pi,.80,dict(acc,orlo=dict(col=trim,a=.09)),svaso=.10,na=28,nl=2,pieghe=0,stacco=.12+.05*i,catena=''); W=np.zeros_like(p['W']); W[:,IO['pelvis']]=1; p['W']=p['W']*.35+W*.65; p['mat']['solido']=0
        if ab.get('tabarro',1): tb=dict(m,motivi=[segno(em,v-3.1,.62,trim)] if em else []); falda_(A,v-.25,-.62,.62,ab.get('lung',4.6),tb,svaso=.10,na=14,nl=9,pieghe=.04,npieghe=3,stacco=.36,catena='f'); falda_(A,v-.25,np.pi-1.25,np.pi+1.25,ab.get('lung',4.6)+.4,m,svaso=.13,na=18,nl=9,pieghe=.09,npieghe=4,stacco=.36)
    if ab.get('stola'):
        for s in(-1,1): A.guscio(lambda q,s=s:np.where((q['A']>.4)|(q['s']!=s)|(q['z']<-.0),-9,mn_(.27-np.abs(np.abs(q['x'])-.66),q['y']-v)),.38 if not ab.get('corazza') else .52,dict(tessuto(o,ab['stola']),orlo=dict(col=trim,a=.06)),lisci=2,sub=1); falda_(A,v+.05,.32*s-.18+.12*s,.32*s+.18+.12*s,ab.get('stolal',4.8),dict(tessuto(o,ab['stola']),orlo=dict(col=trim,a=.06),motivi=[dict(k='oro',col=trim,f=lambda q,s=s:.9*(np.abs(q['v']-.80)<.10)*emblema('luce',(q['u']-.5)*2.6,(q['v']-.80)*16))]),svaso=.10,na=5,nl=8,pieghe=0,stacco=.32,catena='f')
    if t in('tunica','veste'): snuda(A,C,v-.30-(L if t=='tunica' else ab.get('lung',8.0)),v)
    if t=='cappotto': snuda(A,C,v-.3-L,v,1.15)
    # cinture, borse, tracolle
    of=.44 if ab.get('corazza') or t=='corazza' else .30; cintura(A,v,.42,cu,of); fibbia(A,v,0,(.27,.24,.07),dict(ORO,col=trim),of,esp=.4)
    if ab.get('gemmacinta'): p,d=A.punto(v,0,of+.06); A.solido(0,p,(.12,.12,.06),dict(tipo='luce',col=ab['gemmacinta'],forza=1),asse=d,n=5,esp=.9,osso='pelvis')
    if ab.get('fuscia'): cintura(A,v+.05,.85,tessuto(o,ab['fuscia'],pieghe=.9),of-.04)
    borse(A,v,ab.get('borse',()),cuo,of-.04)
    if ab.get('tracolla'):
        tracolla(A,(-.60,.80,0),.80*(pe+1.05),.30,cu,of+.06,v+.35,col+.2)
        if ab.get('coltelli'):
            for i in range(4): y=pe+1.75-.52*i; x=.75-.42*i; zz=max((h[0][2] for h in(b.ray_cast(Vector([x,y,6]),Vector([0,0,-1]),9) for b in A.bv()) if h[0] is not None),default=1.2); p=np.array([x,y,zz+.05]); A.solido(0,p+[-.07,-.12,0],(.05,.26,.04),dict(ACCIAIO,col='#b8c2d0'),su=[.35,1,0],n=3,osso='spine_03'); A.solido(0,p+[.05,.14,.02],(.055,.12,.05),dict(col='#241a20',tipo='cuoio'),su=[.35,1,0],n=4,osso='spine_03')
    if ab.get('faretra'):
        q0=np.array([-.75,pe-.3,-1.45]);q1=np.array([.75,col+.35,-1.45]); W=ossa('spine_03'); A.tubo([q0,q0*.5+q1*.5,q1],[.27,.30,.33],dict(cu,s=9),lati=10,W=W)
        for i in range(6): b=q1+[np.cos(i)*.16,0,np.sin(i)*.16]; dd=(q1-q0)/np.linalg.norm(q1-q0); A.tubo([b,b+dd*.55],.025,dict(col='#d8c8a0',pieghe=0),lati=4,W=W); A.solido(0,b+dd*.48,(.09,.17,.02),dict(col=trim if i%2 else '#e8e4d8',pieghe=0),asse=np.cross(dd,[0,0,1.]),su=dd,n=3,osso='spine_03')
    if ab.get('libro'): p,d=A.punto(v-.62,-1.05,of); A.solido(0,p,(.36,.46,.14),dict(col=ab['libro'],tipo='cuoio'),asse=d,n=4,esp=.2,osso='pelvis'); A.solido(0,p,(.33,.43,.10),dict(col='#efe4c8',pieghe=0),asse=d,n=3,esp=.2,osso='pelvis'); A.solido(0,p+d*.13,(.10,.14,.03),dict(ORO,col=trim),asse=d,n=4,osso='pelvis')
    if ab.get('fiale'):
        for a,cc in ab['fiale']: p,d=A.punto(v-.32,a,of+.02); A.tubo([p-[0,.24,0],p-[0,.10,0],p+[0,.08,0],p+[0,.14,0],p+[0,.22,0]],[.085,.095,.09,.045,.045],dict(tipo='luce',col=cc,forza=.9),lati=7,W=ossa('pelvis')); A.solido(0,p+[0,.25,0],(.05,.05,.05),dict(col='#8a5a38',pieghe=0),n=3,osso='pelvis')
    # braccia
    br=ab.get('bracciali'); 
    if br=='metallo': fascia(A,.92,1.12,.34,acc,sub=1); fascia(A,1.18,1.92,.28,acc,sub=1); guanti(A,C,dict(col=scuro(ME,.85),tipo='metallo'),off=.05)
    elif br=='cuoio':
        fascia(A,1.28,1.92,.24,dict(cu,orlo=dict(col=trim,a=.07)),sub=1); [fascia(A,k,k+.05,.28,dict(cu,col=chiaro(cuo,.2)),sub=1) for k in(1.42,1.72)]
        if ab.get('guanti',1): guanti(A,C,cu,mezze=ab.get('mezzi',1))
    elif br=='oro': fascia(A,1.68,1.90,.10+LM,dict(ORO,col=trim),sub=1)
    # spalle
    sp=ab.get('spalle')
    if sp=='metallo':
        for g_,k in((.42,.40),(.33,.66)): spallaccio(A,acc,g_,k,None,.18 if k<.5 else .45)
        for s in 'lr': p=J['upperarm_'+s]+np.array([.10 if s=='l' else -.10,.66,0]); d=np.array([.35 if s=='l' else -.35,1,.1]); A.solido(0,p,(.16,.16,.10),dict(ORO,col=trim),asse=d,n=6,esp=.95,osso='clavicle_'+s)
    elif sp=='grandi':
        for g_,k in((.58,.38),(.46,.60),(.35,.82)): spallaccio(A,acc,g_,k,None,.18+.2*(k>.5)+.15*(k>.8))
        for s in 'lr':
            for i in range(3): q_=1 if s=='l' else -1; p=J['upperarm_'+s]+np.array([q_*(-.10+.28*i),.80-.16*i,0]); A.tubo([p,p+np.array([q_*.16,.42,0])],[.12,.01],dict(ACCIAIO,col=trim),lati=6,W=ossa('clavicle_'+s)*.5+ossa('upperarm_'+s)*.5)
    elif sp=='cuoio': [spallaccio(A,dict(cu,orlo=dict(col=trim,a=.09)),g_,k,None,.18 if k<.5 else .45) for g_,k in((.34,.40),(.27,.64))]
    elif sp=='una': [spallaccio(A,acc,g_,k,'l',.18 if k<.5 else .45) for g_,k in((.44,.40),(.34,.66))]
    elif sp=='braccio':   # braccio destro di ferro e braci
        fe=dict(ACCIAIO,col='#3a3a42',orlo=dict(col=trim,a=.05)); [spallaccio(A,fe,g_,k,'r',.18 if k<.5 else .45) for g_,k in((.60,.42),(.48,.70))]; fascia(A,.55,.92,.30,fe,lato='r',sub=1); fascia(A,1.02,1.95,.32,dict(fe,motivi=[dict(k='tinta',col='#ff7a2a',f=lambda q:sm(.55,.9,np.sin(q['tb']*30))*sm(.3,.6,np.sin(q['ang2']*6)))]),lato='r',sub=1)
    if ab.get('mantellina'):
        A.guscio(lambda q:np.where((q['A']>.5)&(q['tb']>.10),(.62-q['tb'])*2.4,mn_(q['y']-(pe+.55),giro(1.10)(q),np.where(q['z']>-.1,np.abs(q['x'])-.42,9))),lambda q:.46+.12*sm(.1,.6,q['tb'])*(q['A']>.4),dict(tessuto(o,ab['mantellina']),urto=1,orlo=dict(col=trim,a=.11,doppio=1)),lisci=8,sub=1)
    if ab.get('pelliccia'): pelliccia(A,C,ab['pelliccia'],r=1.02,k=.38)
    if ab.get('sciarpa'): sciarpa(A,C,tessuto(o,ab['sciarpa'],pieghe=.8),ab.get('coda',1))
    if ab.get('gorgiera'): colletto(A,C,acc,r=.97,h=.48,davanti=.20,svaso=.16)
    if ab.get('cape'):
        ca=ab['cape']; mc=[segno(em,pe-1.0,1.15,trim,z=-1,w=.85)] if em and ab.get('capesegno',1) else []; rm=[dict(k='oro',col=trim,f=lambda q:.85*((np.abs(q['v']-.945)*9+np.abs(((q['u']*22)%1)-.5)*.42<.14)|(np.abs(np.abs(q['v']-.945)-.026)<.0026)))] if ab.get('ricco') else []
        mantello_(A,dict(tessuto(o,ca),pieghe=.6,orlo=dict(col=trim,a=.12),motivi=rm+mc),col-.60,ab.get('capeL',11.),largo=ab.get('capew',1.5),svaso=.14,na=22,nl=14,pieghe=.13,stacco=.17+(.25 if sp in('metallo','grandi') else 0))
        for s in(-1,1): p,d=A.punto(col-.95,s*.52,.02); A.solido(0,p,(.19,.19,.08),dict(ORO,col=trim),asse=d,n=6,esp=.95,osso='spine_03')
        y=np.linspace(-1,1,9); A.tubo([A.punto(col-1.02-.24*(1-k*k),k*.50,.05)[0] for k in y],.035,gioia(trim),lati=5,W=ossa('spine_03'))
    if ab.get('medal'): p,d=A.punto(pe+1.30,0,.10); A.solido(0,p,(.24,.28,.06),dict(ORO,col=trim),asse=d,n=6,esp=.9,osso='spine_03'); A.solido(0,p+d*.06,(.15,.19,.06),dict(tipo='luce',col=ab['medal'],forza=1.05),asse=d,n=5,esp=.9,osso='spine_03'); y=np.linspace(-1,1,11); A.tubo([A.punto(pe+1.55+.95*abs(k)**1.5,k*.62,.06)[0] for k in y],.028,gioia(trim),lati=4,W=ossa('spine_03'))
    if ab.get('grembiule'): abiti.grembiule(A,o,C,ab['grembiule'],lung=ab.get('grem',3.6),trim=trim)
    testa_(A,o,C); capo(A,o,C)
    mu=1.9 if br or ab.get('mezzi') else man-.12; A.pelle=lambda q:((q['A']>.5)&(q['tb']>min(mu,1.84)-.10))|((q['A']<=.5)&(q['y']>col-1.3))
# ---------------------------------------------------------------- chi e' chi
R=dict  # f donna, eta, peso, muscoli, statura, fine = tavole grandi
C_={}
def chi(n,look,ab,ht=None,eta=0,peso_=None,mu=None,det=None,stile_=None,fine=0,viso=None): C_[n]=(look,ab,ht,eta,peso_,mu,det or {},stile_ or {},fine,viso or {})
OROC='#d9a83c'
def eroi():
    for f in(0,1):
        s='f' if f else 'm'; L=dict(skin='#dfb091',fem=f,eyes='#6a4a2a')
        chi('guerriero_'+s,dict(L,coat='#8a2a2c',trim=OROC,hair='#5a3420',hs='treccia' if f else 'corti',beard=0 if f else 3),R(corazza=1,t='corazza',cotta=1,segno='sigillo',spalle='metallo',bracciali='metallo',schinieri=1,cape='#8e1b24',capeL=10.5,pelliccia='#5a4030',metal='#b4bdca',pants='#2c2428',borse=(1.3,),ricco=1,colloh=.40),ht=1.74 if f else 1.86,mu=.72 if f else .84,peso_=.46 if f else .5,fine=1)
        chi('arcanista_'+s,dict(L,coat='#2c3c8c',trim='#d8bc68',hair='#2c2430',hs='lisci' if f else 'lunghi'),R(t='cappotto',lung=6.6,largh=.46,sotto='#e6dcc6',panno='#e8dec8',risvolto='#1c2658',segno='stella',mantellina='#1f2a5c',cape=None,medal='#8fd0ff',libro='#6a2a34',fiale=((.75,'#7ac8ff'),(1.0,'#c78aff')),ricco=1,alte=1.15,bottoni=3,colloh=.62,pants='#1c2038',gemmacinta='#8fd0ff'),ht=1.72 if f else 1.82,mu=.45,peso_=.42,fine=1)
        chi('ombra_'+s,dict(L,coat='#2e2838',trim='#9a7ac0',hair='#1e1a22',hs='coda' if f else 'sfumati',beard=0 if f else 3),R(t='giaco',sotto='#1c1824',tracolla=1,coltelli=1,bracciali='cuoio',spalle='cuoio',sciarpa='#5a2f7a',coda=0,cape='#241e2e',capeL=7.4,capew=1.25,capesegno=0,cuoio='#2c2028',pants='#1e1a26',boots='#1c161c',alte=.98,borse=(1.25,-1.25),ricco=1,colloh=.40),ht=1.68 if f else 1.78,mu=.6,peso_=.42,fine=1)
        chi('chierico_'+s,dict(L,coat='#efe6d2',trim=OROC,hair='#c89a5a',hs='raccolti' if f else 'indietro'),R(t='tunica',lung=6.2,corazza=1,tabarro=0,segno='luce',spalle='metallo',bracciali='metallo',schinieri=1,metal='#dcb75e',stola='#8e1b24',cape='#f4ecda',capeL=10.6,sotto='#f8f2e4',colloc='#8e1b24',pants='#8a7a5a',ricco=1,medal='#ffe9a0',magliac='#a89a78'),ht=1.71 if f else 1.83,mu=.6,peso_=.48,fine=1)
def cast():
    S='#8a4a50'
    chi('marga',dict(fem=1,skin='#d9a07a',hair='#a0522a',hs='raccolti',coat='#7a3a3a',trim='#efe0c0',eyes='#5a7a3a'),R(tipo='abito',man=.85,corpetto='#4a2a24',apron='#efe4cc',grem=5.0,lung=6.6,scollo=1.1),ht=1.68,eta=.16,peso_=.70,fine=1)
    chi('elio',dict(coat='#2a2630',trim='#a07aa8',hair='#8a8a92',hs='normali',skin='#d8b09a',beard=3),R(t='cappotto',lung=5.0,tracolla=1,borse=(1.2,-1.2),segno='clessidra',panno='#5a4a66',sotto='#d8ccb8',bracciali='cuoio'),ht=1.76,eta=.12,peso_=.38)
    chi('sira',dict(fem=1,skin='#a4585a',hair='#2c1c30',hs='treccia',coat='#3a4250',trim='#c0a468',eyes='#ffc24a'),R(t='giaco',corna='#2a1c22',cuoio='#4a3428',bracciali='cuoio',spalle='cuoio',tracolla=1,faretra=1,cape='#2a2f3a',capeL=8.4,capew=1.2,sotto='#26303c',pants='#2a2630',alte=.95,borse=(1.25,),sciarpa='#6a3040',coda=0,ricco=1,capesegno=0),ht=1.74,mu=.58,peso_=.40,fine=1,viso=dict(iride=['#8a3a08','#ffd050'],labbra='#7a2430',sopr='#241826',guance=.25))
    nano=dict(det={'armslegs/upperlegs-height-decr':.7,'armslegs/lowerlegs-height-decr':.7,'torso/torso-scale-horiz-incr':.8,'torso/torso-scale-depth-incr':.5,'armslegs/*-upperarm-fat-incr':.4,'neck/neck-scale-horiz-incr':.5,'nose/nose-scale-horiz-incr':.5},stile_=dict(testa=1.34,naso=1.08))
    chi('dorrin',dict(skin='#c98a62',hair='#8a2f16',coat='#5a4038',trim='#c0702e',hs='indietro',beard=1,beardL=1.1),R(t='tunica',lung=2.6,corazza=0,bracciali='metallo',spalle='metallo',metal='#5a5a62',cuoio='#6a4028',grembiule='#4a3024',grem=2.6,sotto='#b89a72',segno='martello',borse=(1.3,-1.3),schinieri=0,alte=1.2),ht=1.44,mu=.9,peso_=.70,eta=.10,fine=1,**nano)
    chi('voren',dict(skin='#b87a58',hair='#1d1716',coat='#4a1a1e',trim='#c98a4a',hs='indietro',beard=1,beardL=1.2,eyes='#ff9a3a'),R(t='tunica',lung=4.6,corazza=1,tabarro=0,spalle='braccio',metal='#4a4a54',bracciali='cuoio',segno='martello',pelliccia='#2a1c1a',cape='#2c1214',capeL=8.8,ricco=1,cuoio='#3a2420',medal='#ff8a2a'),ht=1.52,mu=.95,peso_=.72,eta=.24,fine=1,det=nano['det'],stile_=dict(testa=1.30))
    chi('aurelia',dict(fem=1,skin='#f0d6c0',hair='#efe0b4',hs='chignon',coat='#f4ecdc',trim=OROC,eyes='#8ab04a'),R(tipo='sera',lung=8.6,gemma='#ffe08a',oro=1,cape='#a01c28',capeL=11.4,fronte='#ffe9a0',raggi=1,fantasia_capo=1),ht=1.84,eta=.06,peso_=.38,stile_=dict(elfo=.9),fine=1)
    chi('valen',dict(skin='#c89a7a',hair='#a8a8a4',hs='mossi_m',coat='#1c2c5a',trim=OROC,beard=1,beardL=.55,eyes='#3aa0a0'),R(t='cappotto',lung=6.2,segno='onda',panno='#7a1c24',risvolto='#7a1c24',spalle='una',metal='#c9a24a',medal='#ff4a2a',fuscia='#7a1c24',capo='tricorno',hatc='#141c38',piuma='#c83a3a',ricco=1,bracciali='oro',bottoni=5,sotto='#efe6d4'),ht=1.86,eta=.18,peso_=.50,mu=.62,stile_=dict(elfo=.6),fine=1)
    chi('orin',dict(skin='#c4c0d4',hair='#dfe2ea',hs='lisci_m',coat='#1f2f7a',trim='#d0cbb0',beard=1,beardL=1.2,eyes='#8fc0ff'),R(t='veste',lung=9.0,largh=.62,segno='stella',medal='#8fc0ff',cape='#16205a',capeL=11.6,mantellina='#2a3c90',ricco=1,fronte='#a8d0ff',sotto='#c9cce0',stola='#c9c6d8'),ht=1.88,eta=.34,peso_=.36,mu=.4,stile_=dict(elfo=1.),fine=1,viso=dict(sopr='#dfe2ea'))
    chi('lyra',dict(fem=1,skin='#94b8cc',hair='#eef4f8',hs='ricci_f',coat='#5a646e',trim='#6ab4e0',eyes='#d0f0ff'),R(t='giaco',hat='occhiali',tracolla=1,bracciali='cuoio',spalle='una',metal='#aebccc',cape='#4a5a6a',capeL=8.6,sciarpa='#dfeaf2',segno='ali',cuoio='#5a4030',pants='#e4dccb',alte=.90,ricco=1,sotto='#dfe8ee'),ht=1.80,mu=.62,peso_=.40,fine=1,viso=dict(iride=['#3a7aa0','#d8f4ff'],labbra='#5a7a9a',sopr='#dfe8f0',guance=.15))
    chi('cassian',dict(skin='#e0c4b4',hair='#b8b8bc',hs='indietro',coat='#17141c',trim='#a07aa8',beard=3,eyes='#7a6a9a'),R(t='cappotto',lung=7.6,segno='clessidra',panno='#2c2236',risvolto='#3a2a46',medal=OROC,mantellina='#221c2c',ricco=1,bottoni=6,sotto='#e8e2ea',colloh=.70),ht=1.87,eta=.24,peso_=.36,fine=1)
    chi('severian',dict(skin='#e0b898',hair='#d9d4c8',hs='corti',coat='#f0e6cf',trim=OROC,beard=1,beardL=.95,eyes='#c8a040'),R(t='veste',lung=9.2,largh=.66,segno='luce',capo='mitra',cape='#8e1b24',capeL=11.8,stola='#8e1b24',stolal=6.6,medal='#ffe9a0',ricco=1,mantellina='#8e1b24',sotto='#f8f2e6'),ht=1.90,eta=.38,peso_=.46,fine=1)
    chi('bice',dict(fem=1,skin='#d8a688',hair='#c9c4bc',hs='raccolti',coat='#4a3a5a',trim='#e0c890',hat='tondi'),R(tipo='abito',man=1.85,colletto=1,sbuffo=.08,lung=6.6,scialle='#8a7a5a'),ht=1.36,eta=.30,peso_=.66,det={'armslegs/upperlegs-height-decr':.6,'armslegs/lowerlegs-height-decr':.6},stile_=dict(testa=1.36))
    chi('ilda',dict(fem=1,skin='#8a5a3e',hair='#2a1a14',hs='coda',coat='#6a6458',trim=OROC),R(t='corazza',corazza=1,cotta=1,spalle='metallo',bracciali='metallo',schinieri=1,segno='sigillo',cape='#a8925a',capeL=10.2,metal='#b9b6a8',ricco=1),ht=1.80,eta=.10,mu=.75,peso_=.46)
    chi('tobia',dict(skin='#d09a72',hair='#7a4a24',hs='ricci',coat='#2f6a5a',trim='#e0c060',beard=0),R(t='tunica',lung=3.4,fuscia='#c05a2a',capo='turbante',hatc='#c05a2a',tracolla=1,borse=(1.2,-1.2,2.4),sotto='#efe0c0',manica=1.2),ht=1.38,peso_=.76,det={'armslegs/upperlegs-height-decr':.5,'armslegs/lowerlegs-height-decr':.5},stile_=dict(testa=1.36))
    chi('greta',dict(fem=1,skin='#d8a48a',hair='#5a3a24',hs='raccolti',coat='#5a4a42',trim='#a08a6a'),R(tipo='abito',man=1.8,colletto=1,scialle='#2c2628',lung=6.8,sbuffo=.06),ht=1.64,eta=.22,peso_=.48)
    chi('ansel',dict(skin='#d8a684',hair='#c9b89a',hs='calvo',coat='#b89a6a',trim='#efe0c0',beard=1,beardL=.8),R(tipo='tonaca',fascia='#efe0c0',lung=7.4),ht=1.76,eta=.30,peso_=.78)
    chi('perla',dict(fem=1,skin='#a8704a',hair='#e0e0dc',hs='raccolti',coat='#2f6a6a',trim='#e8d8c0'),R(tipo='abito',man=1.2,scialle='#e8d8c0',lung=6.4,apron='#c8b898'),ht=1.56,eta=.44,peso_=.60)
    chi('tullio',dict(skin='#e2b89c',hair='#c9762a',hs='ricci',coat='#3a4a9a',trim='#d0d8f0',hat='tondi'),R(t='tunica',lung=5.4,manica=1.86,largh=.26,segno='stella',tracolla=1,libro='#7a4a2a'),ht=1.72,peso_=.36,stile_=dict(elfo=.9))
    chi('eda',dict(fem=1,skin='#a4c0ce',hair='#3a2a22',hs='treccia',coat='#8a7458',trim='#e8e4dc',eyes='#5a9ac0'),R(t='tunica',f=1,lung=3.6,cape='#b0a898',capeL=8.,pelliccia='#cfc6b8',bracciali='cuoio',capesegno=0,sotto='#d8d0c0'),ht=1.62,peso_=.42,viso=dict(labbra='#6a7a90',guance=.2))
    chi('ottone',dict(skin='#d09a7a',hair='#c9c4bc',hs='stempiato',coat='#4a4038',trim=OROC,beard=1,beardL=.9,hat='occhiali'),R(t='tunica',lung=2.6,grembiule='#6a4a30',grem=2.8,bracciali='cuoio',borse=(1.25,-1.25),sotto='#d8c8a8',manica=1.1),ht=1.40,eta=.34,mu=.8,peso_=.72,**nano)
    chi('mira',dict(fem=1,skin='#a4585a',hair='#2a1e30',hs='lisci',coat='#b8a888',trim='#7a5a3a',eyes='#ffc24a'),R(t='veste',f=1,lung=8.0,largh=.32,corna='#2a1c22',capp=0,mantellina='#8a7450',sotto='#6a5a48'),ht=1.62,peso_=.38,viso=dict(iride=['#8a3a08','#ffd050'],labbra='#7a2430',guance=.2))
def guardie():
    chi('g_conflusso',dict(coat='#9a7a3a',trim=OROC,hair='#3a2a20',beard=3,skin='#d8a684'),R(t='corazza',corazza=1,cotta=1,spalle='metallo',bracciali='metallo',schinieri=1,metal='#b9b6a8',segno='sigillo',hat='elmo',lung=4.),ht=1.86,mu=.8,peso_=.52)
    chi('g_vulcan',dict(coat='#4a2c26',trim='#c87a3a',hair='#1a1414',beard=1,beardL=.7,skin='#b87a5a'),R(t='corazza',corazza=1,cotta=1,spalle='grandi',bracciali='metallo',schinieri=1,metal='#565660',segno='martello',capo='maschera',hat='elmo',visiera='#ff8a3a',lung=3.6),ht=1.88,mu=.95,peso_=.62)
    chi('g_celestus',dict(coat='#f4ecdc',trim=OROC,hair='#d8b878'),R(t='corazza',corazza=1,cotta=1,spalle='metallo',bracciali='metallo',schinieri=1,metal='#e8c05a',segno='sole',cape='#a01c28',capeL=8.4,hat='cimiero',visiera='#ffe9a0',pennacchio='#a01c28',ricco=1),ht=1.92,mu=.75,peso_=.48)
    chi('g_oceanus',dict(coat='#1f5a66',trim='#7ad0bc',hair='#2a2220',beard=3,skin='#b8805e'),R(t='cappotto',lung=4.8,panno='#d8ccb0',segno='onda',capo='tricorno',fuscia='#a8482a',tracolla=1,bracciali='cuoio',sotto='#efe6d4',bottoni=4),ht=1.80,mu=.62,peso_=.5)
    chi('g_ailos',dict(coat='#26347a',trim='#c4cee8',hair='#cfd6ea',skin='#c0bcd4'),R(t='tunica',lung=6.8,largh=.36,corazza=1,tabarro=0,segno='stella',capo='cappuccio',spalle='una',metal='#b8c4e0',visiera='#9fd0ff',medal='#9fd0ff',ricco=1,bracciali='oro'),ht=1.86,mu=.5,peso_=.42,stile_=dict(elfo=.9))
    chi('g_velitos',dict(fem=0,coat='#5a6a78',trim='#7ac0e8',hair='#e8f0f4',hs='ricci',skin='#a4c0ce'),R(t='giaco',hat='occhiali',tracolla=1,sciarpa='#dfeaf2',spalle='una',metal='#aebccc',bracciali='cuoio',cape='#4a5a6a',capeL=8.,segno='ali',cuoio='#5a4030',pants='#d8d2c4'),ht=1.82,mu=.62,peso_=.42,viso=dict(labbra='#6a86a0',guance=.1))
    chi('g_aeternus',dict(coat='#1c1822',trim='#a07ab0',hair='#8a8a92'),R(t='cappotto',lung=6.6,panno='#2c2438',segno='clessidra',capo='maschera',maschc='#cfc6b4',visiera='#c9a0ff',capp=1,cappc='#17141c',spalle='una',metal='#4a4656',bracciali='cuoio',mantellina='#221c2c'),ht=1.84,mu=.55,peso_=.42)
def nemici():
    chi('velato',dict(coat='#2a2032',trim='#8a5ab8',hair='#1a1420',skin='#c8a898',eyes='#c07aff'),R(t='giaco',capo='cappuccio',cappc='#1c1524',buio=0,fazzoletto='#3a2a48',tracolla=1,coltelli=1,bracciali='cuoio',cape='#1a1420',capeL=7.,capesegno=0,segno='velo',cuoio='#241a24',pants='#1a1420',boots='#120e16',mezzi=0),ht=1.78,mu=.6,peso_=.40,viso=dict(iride=['#5a1a9a','#e0b0ff']))
    chi('officiante',dict(coat='#3a2050',trim='#b88ae0',hair='#1a1420',skin='#b8a0a8',eyes='#c07aff'),R(t='veste',lung=8.8,largh=.62,capo='cappuccio',cappc='#2a163c',fazzoletto='#120c1a',segno='velo',stola='#17101f',medal='#c07aff',mantellina='#2a163c',ricco=1),ht=1.86,mu=.45,peso_=.38,viso=dict(iride=['#6a2aaa','#f0d0ff']))
    chi('bandito',dict(coat='#6a5236',trim='#a8804a',hair='#2a1a14',hs='ricci',beard=3,skin='#c98e66',eyes='#3a2416',hat='bandana'),R(t='giaco',fazzoletto='#8a3024',tracolla=1,spalle='una',metal='#7a6a5a',bracciali='cuoio',sotto='#b8a078',borse=(1.2,),hatc='#8a3024'),ht=1.80,mu=.82,peso_=.54)
    chi('bandita',dict(fem=1,coat='#5a4a3a',trim='#a8804a',hair='#7a2f1a',hs='coda',skin='#d0a080',eyes='#3a5a2a'),R(t='giaco',fazzoletto='#3a5a4a',tracolla=1,coltelli=1,spalle='cuoio',bracciali='cuoio',sotto='#a89878',borse=(-1.2,)),ht=1.70,mu=.65,peso_=.42)
    chi('corsaro',dict(coat='#7a2c26',trim='#d8b060',hair='#241a18',hs='ricci',beard=1,beardL=.5,skin='#b07a54'),R(t='cappotto',lung=4.6,capo='tricorno',hatc='#241a1c',piuma='#e8e0d0',fuscia='#2a5a60',tracolla=1,bracciali='cuoio',sotto='#e8dcc4',risvolto='#2a5a60',bottoni=3),ht=1.83,mu=.75,peso_=.55)
    chi('pistolero',dict(coat='#3a4a4e',trim='#b8905a',hair='#4a3020',hs='corti',beard=3,skin='#c8946e'),R(t='cappotto',lung=5.6,capo='tricorno',hatc='#2a2420',fazzoletto='#5a6a4a',tracolla=1,borse=(1.2,-1.2),bracciali='cuoio',sotto='#8a7a60',bottoni=3),ht=1.79,mu=.55,peso_=.44)
    chi('predone',dict(coat='#6a5a4a',trim='#7ab0d8',hair='#3a2a20',hs='sfumati',skin='#a8785a'),R(t='giaco',hat='occhiali',fazzoletto='#3d5a72',tracolla=1,spalle='cuoio',bracciali='cuoio',cape='#3d5266',capeL=7.4,capesegno=0,pelliccia='#8a7a68',cuoio='#4a3428'),ht=1.84,mu=.75,peso_=.48)
    chi('malachia',dict(coat='#d8cdb4',trim='#a88a4a',hair='#201814'),R(t='corazza',corazza=1,cotta=1,spalle='grandi',bracciali='metallo',schinieri=1,metal='#8a8478',segno='sole',segnoc='#3a2a4a',cape='#4a1a24',capeL=11.4,hat='cimiero',visiera='#c07aff',pennacchio='#3a2a4a',corna_e=1,ricco=1,magliac='#4a4650'),ht=2.0,mu=.95,peso_=.55,fine=1)
    chi('giustiziere',dict(coat='#6a1420',trim=OROC,hair='#201814'),R(t='corazza',corazza=1,cotta=1,spalle='grandi',bracciali='metallo',schinieri=1,metal='#a8adb8',segno='luce',cape='#a01c28',capeL=10.4,hat='cimiero',visiera='#ffd76a',pennacchio='#efe6d2',ricco=1),ht=1.94,mu=.9,peso_=.54)
def folla():
    chi('p_conf_m',dict(coat='#6a4a34',trim='#d8c49a',hair='#4a3020',beard=3),R(t='tunica',lung=2.9,sotto='#d8c8a8',manica=1.1,borse=(1.2,),cuoio='#5a3a24'),ht=1.79)
    chi('p_conf_f',dict(fem=1,coat='#3a6a5a',trim='#efe0c0',hair='#6a3a20',hs='mossi'),R(tipo='abito',man=1.0,corpetto='#5a3a2a',lung=6.4),ht=1.67)
    chi('p_ferro_m',dict(coat='#5a3a30',trim='#c0702e',hair='#241a16',beard=1,beardL=.6,skin='#c08a68'),R(t='tunica',lung=2.4,grembiule='#3a2a22',bracciali='cuoio',sotto='#8a7a68',man=1.0,manica=.6),ht=1.76,mu=.9,peso_=.6)
    chi('p_ferro_f',dict(fem=1,coat='#7a4a30',trim='#d89a5a',hair='#2a1a14',hs='raccolti',skin='#c89070'),R(t='tunica',f=1,lung=3.0,grembiule='#4a342a',bracciali='cuoio',sotto='#c8b898',alte=1.05),ht=1.66,mu=.7)
    chi('p_sole_m',dict(coat='#efe4cc',trim=OROC,hair='#c8a060',skin='#e8c0a0'),R(t='cappotto',lung=5.4,panno='#a01c28',risvolto='#a01c28',segno='sole',sotto='#fbf6ea',ricco=1),ht=1.82,stile_=dict(elfo=.8))
    chi('p_sole_f',dict(fem=1,coat='#e8d8b8',trim=OROC,hair='#e0c080',hs='lisci',skin='#f0d0b8'),R(tipo='sera',lung=8.0,gemma='#ffe08a',oro=1,cape='#c8a050',capeL=8.),ht=1.74,stile_=dict(elfo=.8))
    chi('p_mare_m',dict(coat='#2a5a7a',trim='#e8e0cc',hair='#3a2a20',beard=3,skin='#b8825e',hat='bandana'),R(t='tunica',lung=2.2,sotto='#efe8d8',manica=.5,fuscia='#a8482a',alte=1.3,man=1.2,hatc='#a8482a'),ht=1.78,mu=.7)
    chi('p_mare_f',dict(fem=1,coat='#c86a4a',trim='#efe6d0',hair='#1e1614',hs='mossi',skin='#a8704e'),R(tipo='abito',man=.7,corpetto='#2a5a60',lung=5.6),ht=1.66)
    chi('p_stelle_m',dict(coat='#34408c',trim='#c9cde8',hair='#d8dcec',hs='lunghi_m',skin='#c4c0d8'),R(t='veste',lung=8.4,largh=.50,segno='stella',mantellina='#222c66',libro='#5a3a6a'),ht=1.84,eta=.2,stile_=dict(elfo=1.))
    chi('p_stelle_f',dict(fem=1,coat='#4a4a9a',trim='#dfe2f4',hair='#b8c0e0',hs='lisci',skin='#c8c4dc'),R(t='veste',f=1,lung=8.2,largh=.46,segno='stella',medal='#a8d0ff',sotto='#dfe0f0'),ht=1.74,stile_=dict(elfo=1.))
    chi('p_vento_m',dict(coat='#7a8a96',trim='#e8f0f4',hair='#eef4f8',hs='ricci',skin='#a0c4d8'),R(t='giaco',sciarpa='#c86a3a',bracciali='cuoio',sotto='#e8e2d4',pants='#8a7a64',cuoio='#6a4a34'),ht=1.80,viso=dict(labbra='#6a86a0',guance=.1))
    chi('p_vento_f',dict(fem=1,coat='#5a7a94',trim='#e8f0f4',hair='#dfe8ee',hs='coda',skin='#a8cadc'),R(t='tunica',f=1,lung=4.0,sciarpa='#e8c45a',bracciali='cuoio',sotto='#efeae0'),ht=1.70,viso=dict(labbra='#6a80a0',guance=.1))
    chi('p_tempo_m',dict(coat='#2a2430',trim='#b89a5a',hair='#6a6670',skin='#e0c4b4',hat='occhialini'),R(t='cappotto',lung=6.4,panno='#4a3a56',segno='clessidra',risvolto='#5a4466',sotto='#efe8ea',bottoni=6),ht=1.80,eta=.2)
    chi('p_tempo_f',dict(fem=1,coat='#3a2c48',trim='#c8a868',hair='#4a3c50',hs='raccolti',skin='#e4c8ba'),R(tipo='abito',man=1.85,colletto=1,sbuffo=.12,lung=7.6,corpetto='#1c1824'),ht=1.70)
eroi();cast();guardie();nemici();folla()
MASCHI={'mossi_m':'lunghi','lisci_m':'lunghi','lunghi_m':'lunghi','ricci_f':'ricci'}
def scheda(n):
    look,ab,ht,eta,pe,mu,det,st,fine,viso=C_[n]; look=dict(look); f=bool(look.get('fem')); look['hs']=MASCHI.get(look.get('hs'),look.get('hs')); look={k:v for k,v in look.items() if v is not None}
    gente.K[n]=look; ab=dict(ab); donna=ab.get('tipo'); gente.TIPI[n]=ab
    if eta: gente.E[n]=eta
    if pe is not None: gente.P[n]=pe
    if mu is not None: gente.Mu[n]=mu
    d=gente.scheda(n); o=d['o']; o['ab']['f']=f; d['corpo']['det'].update(det); d['stile'].update(st); o.update(viso); d['ht']=ht or d['ht']
    if not f: o['ciglia_l']=.6; o['trucco']=.12
    if f and look.get('hs')=='ricci': o['taglio']='ricci'
    if ab.get('capo') in('cappuccio','tricorno','turbante','mitra') or ab.get('capp'): o['vol']=.3; o['gonfio']=.16; o['taglio']='corti' if o.get('taglio') in('normali','sfumati','ricci') else o.get('taglio')
    if ab.get('hat')=='cimiero': o['taglio']=None
    if donna:
        base=d['fn']
        def fn(A,o,C):
            base(A,o,C); a=o['ab']; v=C.J['spine_01'][1]+(.30 if f else .1); capo(A,o,C); snuda(A,C,v-.15-a.get('lung',5.6),v)
        d['fn']=fn
    else: d['fn']=fantasia
    if fine: d['fine']=1
    return d
def fai(n,out='gioco'):
    d=scheda(n); fn=d.pop('fn'); fine=d.pop('fine',0); ht=d.pop('ht'); d['rid']=.75 if fine else .5; NT=1024
    pz,C,V,e=veste.monta(n,d,fn,NT=NT,verb=0)
    gente.esporta(n,pz,C,V,e,out,tav=(1024,1024),q_webp=84,k_=ht/(max(float(p['P'][:,1].max()) for p in pz if p['gr']=='testa')/10+.05),tinta=[d['o']['ab']['coat'],d['o']['capelli']])
if __name__=='__main__':
    import sys,traceback; os.makedirs('gioco',exist_ok=True); os.makedirs('mod',exist_ok=True)
    if sys.argv[1]=='lista': print(' '.join(C_)); print(' '.join(n for n in C_ if C_[n][8]),file=sys.stderr); sys.exit()
    for n in sys.argv[1:]:
        try: fai(n)
        except Exception: print('ERR',n); traceback.print_exc()
