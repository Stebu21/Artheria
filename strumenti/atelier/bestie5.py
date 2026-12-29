# Le creature di Artheria: scorie e automi dei Settori, spettri del Velo, granchi e la Madre delle Maree
import numpy as np
from scultura import *
from bestie import dorso,occhio,TAU,luminosita
from bestie3 import ombra_sotto
import bestie4,bestie2
def quadrante(s,c,R,r,b,glow,oro='#e2b65a',fondo='#f4e9cf',ora=(-.9,.5),e=.35):
    """quadrante d'orologio: cornice, tacche, lancette; asse y locale fuori"""
    s.giro(c,R,[(0,.0),(r,.0),(r+.002,-.03)],b,fondo,e=e,p=0,lati=30); s.giro(c,R,[(r*.96,-.02),(r*.99,.016),(r*1.12,.020),(r*1.18,-.01),(r*1.14,-.05)],b,oro,lati=30); c=A(*c); up=R@A(0,1,0)
    for i in range(12):
        a=i*TAU/12; d=R@A(np.sin(a),0,-np.cos(a)); s.lama([c+d*r*.76+up*.008,c+d*r*.92+up*.008],[r*.05 if i%3==0 else r*.025]*2,up,b,'#2a2226',p=4,n=2,m=2)
    for a,l,w in((ora[0],.52,.07),(ora[1],.80,.045)): d=R@A(np.sin(a),0,-np.cos(a)); s.lama([c-d*r*.14+up*.014,c+d*r*l*.7+up*.014,c+d*r*l+up*.014],[r*w*.6,r*w,r*w*.1],up,b,'#2a2226',p=4,n=4,m=2)
    s.palla(c+up*.012,r*.09,b,oro,p=4,n=8)
def ruota(s,c,R,r,b,col='#c9973a',n=12,sp=.03,buco=.45):
    """ingranaggio pieno con i denti; asse y locale"""
    s.giro(c,R,[(r*buco,-sp),(r*.86,-sp),(r*.86,sp),(r*buco,sp),(r*buco,-sp)],b,col,lati=26)
    for i in range(n): a=i*TAU/n; s.box(A(*c)+R@A(r*.93*np.cos(a),0,r*.93*np.sin(a)),(r*.20,sp*2,r*TAU/n*.52),b,col,k=0,p=4,R=R@rot(0,-a,0),gr='denti')
    for i in range(4): a=i*TAU/4+.4; s.canna([A(*c),A(*c)+R@A(r*.6*np.cos(a),0,r*.6*np.sin(a))],[r*.07]*2,b,col,p=4,n=2,lati=6)
def falce(s,W,legno,lama,filo,glow,x=-.25,z=.02,y0=.12,y1=1.95,grande=1.,pl=4):
    s.canna([(x,y0,z),(x+.01,(y0+y1)/2,z),(x-.01,y1,z)],[.020*grande,.021*grande,.024*grande],W,legno,p=2,n=12); 
    for y in(y0+.02,.62,1.05,y1-.10): s.giro((x,y,z),None,[(.02*grande,-.03),(.036*grande,-.012),(.036*grande,.012),(.02*grande,.03)],W,lama,p=4,lati=10)
    P=curva([(x-.01,y1-.02,z-.06),(x-.02,y1+.10*grande,z+.18*grande),(x-.02,y1+.09*grande,z+.50*grande),(x-.02,y1-.12*grande,z+.86*grande)],12); s.lama(P,[.05*grande,.085*grande,.075*grande,.004],(1,.0,.0),W,lama,p=pl,n=14,m=3,cop=.10); s.lama(P-A(0,.055,.0)*grande*np.interp(np.linspace(0,1,12),[0,.4,1],[.9,1.3,.1])[:,None],[.012*grande,.016*grande,.002],(1,0,0),W,filo,e=1.6,n=14,m=2)
    s.corno([(x,y1,z),(x,y1+.13*grande,z-.05*grande),(x,y1+.24*grande,z-.02*grande)],.030*grande,W,lama,p=4,lati=7); s.palla((x,y1-.02,z),.045*grande,W,glow,e=1.8,n=10)
# ------------------------------------------------ pietra e lava di Vulcan
def testa_scoria(s,M,C_,cs,glow,tipo):
    H=3; g=np.random.default_rng(4)
    M((0,1.735,.09),(.185,.165,.175),H,40,facce=18); M((0,1.655,.185),(.135,.070,.095),H,41,col=C_*.85); M((0,1.835,.185),(.175,.050,.085),H,42,col=C_*1.12)
    s.lama([(-.115,1.712,.262),(-.06,1.690,.288),(0,1.682,.296),(.06,1.690,.288),(.115,1.712,.262)],[.004,.020,.026,.020,.004],(0,0,1),H,glow,e=2.4,n=9,m=2); [s.lama([(x,1.712-abs(x)*.02,.299-abs(x)*.12),(x,1.672+abs(x)*.12,.301-abs(x)*.12)],[.010,.002],(0,0,1),H,C_*.7,p=6,n=2,m=2) for x in(-.066,-.022,.022,.066)]
    for q in(1,-1): s.lama([(q*.030,1.768,.262),(q*.075,1.782,.264),(q*.130,1.802,.222)],[.014,.024,.006],(q*.3,0,1),H,glow,e=2.8,n=5,m=2)
    if tipo=='scoria':
        for q in(1,-1): s.corno([(q*.12,1.84,.06),(q*.22,1.93,.02),(q*.24,2.06,.05)],.052,H,C_*.8,p=6,n=6,lati=6,punta=glow)
        for i,(x,y,z,l) in enumerate(((-.24,1.62,-.20,.30),(0,1.70,-.26,.38),(.24,1.62,-.20,.30),(-.12,1.45,-.28,.26),(.13,1.43,-.28,.26),(.47,1.66,-.02,.20),(-.47,1.66,-.02,.20))): s.corno([(x,y-.08,z+.05),(x*1.15,y+l*.45,z-l*.22),(x*1.2,y+l*.8,z-l*.30)],.075,2 if i<5 else (4 if x>0 else 6),C_*.8,p=6,n=6,lati=6,punta=glow)
    else:
        # corona di corna di ferro e fornace nel petto, ciminiere accese sulle spalle
        for q in(1,-1): s.corno([(q*.14,1.82,.04),(q*.34,1.90,.02),(q*.46,2.06,.06),(q*.42,2.24,.14)],.075,H,'#5a5450',p=4,n=10,lati=9,anelli=.10,punta=glow)
        for i in range(5): a=(i-2)*.45; s.corno([(.13*np.sin(a),1.87,.09+.10*np.cos(a)),(.17*np.sin(a),2.00,.09+.12*np.cos(a)),(.19*np.sin(a),2.10-.03*abs(i-2),.07+.11*np.cos(a))],.032,H,'#6a625c',p=4,n=5,lati=6)
        R=rot(1.5708); s.giro((0,1.36,.27),R,[(0,.02),(.150,.02)],2,'#ff9a3a',e=1.7,lati=22); s.giro((0,1.36,.27),R,[(.145,.0),(.150,.055),(.20,.065),(.225,.02),(.21,-.05)],2,'#4c4744',lati=22); [s.canna([(x,1.36-np.sqrt(max(.0225-x*x,0)),.315),(x,1.36+np.sqrt(max(.0225-x*x,0)),.315)],[.012,.012],2,'#38332f',p=4,n=2,lati=6) for x in(-.10,-.05,0,.05,.10)]; bestie4.bulloni(s,(0,1.36,.335),R,.185,10,2,'#8a7a68',.015)
        for q,h in((1,.0),(-1,.10)):
            s.canna([(q*.24,1.50,-.24),(q*.27,1.75,-.32),(q*.27,2.02+h,-.34)],[.085,.080,.075],2,'#4a4542',p=4,n=8,lati=12); s.giro((q*.27,2.03+h,-.34),None,[(.07,-.05),(.105,-.03),(.112,.04),(.085,.05),(.075,-.01)],2,'#6a625c',lati=14); s.giro((q*.27,2.04+h,-.34),None,[(0,.0),(.078,.0)],2,glow,e=2.2,lati=12)
            b=4 if q>0 else 6; l=b+1; M((q*.50,1.66,-.02),(.20,.09,.24),b,60+q,col=C_*.8); [s.corno([(q*(.42+.07*t),1.70,-.10+.10*t),(q*(.47+.08*t),1.86,-.12+.10*t),(q*(.50+.09*t),1.96,-.10+.10*t)],.055,b,'#5a5450',p=4,n=6,lati=7,punta=glow) for t in range(3)]
            s.giro((q*.455,.93,.03),None,[(.15,-.10),(.205,-.08),(.215,.0),(.205,.09),(.16,.11)],l,'#4c4744',p=4,lati=18); bestie4.bulloni(s,(q*.455,.93,.03),np.eye(3),.215,8,l,'#8a7a68',.016)
            f=8 if q>0 else 10; s.giro((q*.18,.42,.0),None,[(.13,-.06),(.175,-.04),(.175,.05),(.13,.07)],f+1,'#4c4744',p=4,lati=16)
        for i in range(4): s.corno([(0,1.60-.16*i,-.27),(0,1.72-.16*i,-.40),(0,1.80-.16*i,-.46)],.07,2,C_*.8,p=6,n=5,lati=6,punta=glow)
    for x,y,z,b in((-.24,1.40,.23,2),(.25,1.42,.23,2),(.0,.98,.19,1)): bestie4.crepe(s,[(x,y+.12,z),(x+.04,y+.03,z+.02),(x-.02,y-.05,z+.03),(x+.02,y-.14,z)],b,glow,w=.016)
    s.dipingi(lambda V,N,K:K*(1-.35*sm(.2,.9,np.sin(V[:,0]*17+V[:,1]*9)*np.sin(V[:,2]*21-V[:,1]*12))[:,None]*(np.ptp(K,1)<.2)[:,None]))
# ------------------------------------------------ gli automi
def armilla(s):
    H=3; ot='#dcb254'
    for R,r in((rot(.35,0,.25),.29),(rot(1.45,.5),.27),(rot(1.5,-.7),.25)): T=np.linspace(0,TAU,26); s.canna(np.stack([r*np.cos(T),0*T,r*np.sin(T)],1)@R.T+A(0,1.78,.06),[.010]*26,H,ot,p=4,n=44,lati=6)
    for i in range(5): a=i*TAU/5; s.palla(A(.29*np.cos(a),0,.29*np.sin(a))@rot(.35,0,.25).T+A(0,1.78,.06),.022,H,'#bfe4ff',e=1.8,n=8)
    # stella nel petto e bordi runici
    for i in range(8): a=i*TAU/8; l=.115 if i%2==0 else .06; d=A(np.sin(a),np.cos(a),0); s.lama([A(0,1.345,.350)+d*.0,A(0,1.345,.356)+d*l*.45,A(0,1.345,.350)+d*l],[.012,.017,.001],(0,0,1),2,'#fff6dc',e=1.2,n=3,m=2)
    for q in(1,-1): s.lama([(q*.10,1.62,-.20),(q*.20,1.30,-.36),(q*.24,.85,-.38),(q*.28,.45,-.46)],[.10,.16,.17,.19],(0,.1,-1),14,'#26357a',p=0,cop=.2,n=8,m=5,punta='#5a78d0'); s.lama([(q*.28,.47,-.465),(q*.285,.43,-.468)],[.19,.19],(0,.1,-1),14,ot,p=4,cop=.2,n=2,m=5)
def orologio(s):
    quadrante(s,(0,1.345,.335),rot(1.5708),.128,2,'#ffb04a'); ruota(s,(-.02,1.30,-.35),rot(1.5708),.22,2,n=14); ruota(s,(.20,1.50,-.34),rot(1.5708),.12,2,'#dcb254',n=10); ruota(s,(0,2.0,.02),rot(1.5708),.09,3,'#dcb254',n=9,sp=.016)
    # chiave di carica sulla schiena
    s.canna([(-.02,1.30,-.36),(-.02,1.30,-.52)],[.022,.022],15,'#7c868e',p=4,n=2); T=np.linspace(0,TAU,14); [s.canna(np.stack([-.02+o*.075+.07*np.cos(T),1.30+.055*np.sin(T),np.full(14,-.53)],1),[.016]*14,15,'#dcb254',p=4,n=22,lati=6) for o in(1,-1)]
def carnefice():
    def x(s):
        H=3; ot='#dcb254'
        # la testa e' un quadrante, il cappuccio la incornicia
        quadrante(s,(0,1.80,.235),rot(1.5708-.08),.165,H,'#ffb04a',ora=(-2.6,.35),e=.9); t=np.linspace(-2.5,2.5,15); s.lama([(.215*np.sin(a),1.80+.225*np.cos(a),.20-.03*np.cos(a)) for a in t],[.045]*15,A(0,.2,1),H,'#8c2a40',p=0,cop=.9,n=26,m=5)
        s.giro((0,1.78,.05),rot(1.35),[(.225,.17),(.265,.05),(.25,-.10),(.16,-.24),(.0,-.33)],H,'#8c2a40',p=0,lati=26); s.lama([(0,2.00,-.10),(0,1.98,-.30),(0,1.80,-.48)],[.12,.08,.01],(0,1,-.4),H,'#8c2a40',p=0,cop=.8,n=6,m=5)
        # mantello a brandelli
        g=np.random.default_rng(5)
        for i in range(9): u=(i-4)/4; s.lama([(u*.36,1.62-.05*abs(u),-.20+.10*abs(u)),(u*.46,1.20,-.38+.12*abs(u)),(u*.52,.72,-.44+.12*abs(u)),(u*.56,.26+g.uniform(-.05,.14),-.52+.12*abs(u))],[.085,.105,.10,.004],(u*.5,.1,-1),[(2,.35),(14,.65)] if i%2 else 14,esa('#94304a')*g.uniform(.85,1.1),punta='#3a1020',cop=.22,n=9,m=4,radice=0)
        # ingranaggi alle spalle come un'aureola
        ruota(s,(0,1.86,-.30),rot(1.5708),.52,2,'#c9973a',n=20,sp=.022,buco=.74); ruota(s,(.40,1.60,-.26),rot(1.5708),.20,2,'#8a6a42',n=12,sp=.02); ruota(s,(-.42,1.58,-.26),rot(1.5708),.17,2,'#8a6a42',n=11,sp=.02)
        for q,u in((1,4),(-1,6)): [s.corno([(q*(.36+.08*t),1.58,.05-.06*t),(q*(.42+.10*t),1.76,.02-.06*t),(q*(.45+.11*t),1.88,-.02-.06*t)],.036,u,ot,p=4,n=6,lati=6) for t in range(3)]
        # catene e pesi d'orologio in vita
        for i,a in enumerate((-.8,-.3,.3,.8)): X,Z=.27*np.sin(a),.27*np.cos(a); s.canna([(X,.93,Z),(X*1.05,.74-.05*(i%2),Z*1.05)],[.008,.008],1,ot,p=4,n=3,lati=5); s.giro((X*1.05,.66-.05*(i%2),Z*1.05),None,[(0,-.09),(.030,-.08),(.036,.05),(.018,.08),(0,.085)],1,ot,lati=10)
        falce(s,12,'#3a2a26','#c8d0da','#ffd27a','#ffb04a',x=-.45,z=.10,y0=.02,y1=2.15,grande=1.45)
    bestie4.automa('b_carnefice','#5c5668','#3a3444','#ffb04a',tri=6500,extra=x)
# ------------------------------------------------ gli spettri del Velo
def spettri(s,g,tipo,C_,trim,occhi,luce,fine,cappuccio,E):
    H=3; W=12
    if tipo in('astrale','eco'):
        cappuccio(C_*1.02,trim,1.06 if tipo=='eco' else 1.); E(occhi)
        for i in range(12): # stelle che girano nella veste
            a=i*2.4; y=.45+.075*i; r=np.interp(y,[.42,.9,1.4],[.265,.19,.20])+.02; c=A(r*np.sin(a),y,r*np.cos(a)-.03); 
            for k in range(4): d=A(np.cos(a)*np.cos(k*TAU/8),np.sin(k*TAU/8),-np.sin(a)*np.cos(k*TAU/8)); s.lama([c-d*.030,c,c+d*.030],[.001,.007,.001],A(np.sin(a),0,np.cos(a)),1 if y<1 else 2,'#dff0ff',e=2,n=3,m=2)
        T=np.linspace(0,TAU,24); 
        for r,y,ax,ph in((.44,.80,.30,0),(.36,1.12,-.35,2)): Q=np.stack([r*np.cos(T),0*T,r*np.sin(T)],1)@rot(ax,0,ax*.6).T+A(0,y,-.02); s.canna(Q,[.006]*24,14,trim,p=4,n=40,lati=5); s.palla(Q[int(ph*3)],.030,14,luce,e=1.8,n=9); s.palla(Q[int(ph*3+11)],.020,14,'#fff2c8',e=1.6,n=8)
        s.lama([(0,1.46,.15),(0,1.22,.205),(0,.90,.17)],[.030,.042,.030],(0,.1,1),2,trim,p=4,cop=.2,n=6)
        z0=.02; x=-.25; s.canna([(x,.22,z0),(x-.005,.86,z0),(x,1.60,z0)],[.016,.018,.018],W,'#6a5a8a' if tipo=='astrale' else trim,p=4,n=9); gr=1. if tipo=='astrale' else 1.45; cy=1.60+.14*gr
        t=np.linspace(-2.6,2.6,16); s.canna(np.stack([x+.125*gr*np.sin(t),cy-.125*gr*np.cos(t+np.pi)*-1*1.0,np.full(16,z0)],1) if 0 else np.stack([x+.125*gr*np.sin(t+np.pi),cy+.125*gr*np.cos(t),np.full(16,z0)],1),[.004,.016,.020,.016,.004],W,trim,p=4,n=26,lati=7); s.palla((x,cy,z0),.058*gr,W,luce,e=2.2,n=14)
        if tipo=='eco':
            # l'Astronomo: corona di raggi, anelli dorati attorno al busto, mantello di cielo
            for i in range(9): a=(i-4)*.36; d=A(np.sin(a),np.cos(a),0); c=A(0,1.70,-.10); s.corno([c+d*.20,c+d*(.33+.07*(i%2==0)),c+d*(.42+.12*(i%2==0))],.016,H,trim,p=4,n=4,lati=6)
            Q=np.stack([.30*np.cos(T),.30*np.sin(T)+1.70,np.full(24,-.10)],1); s.canna(Q,[.012]*24,H,trim,p=4,n=40,lati=6)
            for R,r in((rot(.5,0,.2),.62),(rot(-.35,0,-.45),.56),(rot(1.35,.5),.50)): Q=np.stack([r*np.cos(T),0*T,r*np.sin(T)],1)@R.T+A(0,1.25,-.02); s.canna(Q,[.011]*24,2,trim,p=4,n=46,lati=6); [s.palla(Q[j],q,2,co,e=ee,n=10,p=0) for j,q,co,ee in((3,.05,'#ffcf7a',1.2),(14,.036,'#8fc0ff',1.6),(9,.028,'#ff9a7a',1.1))]
            for i in range(7): u=(i-3)/3; s.lama([(u*.19,1.50,-.13+.05*abs(u)),(u*.30,1.10,-.30+.08*abs(u)),(u*.38,.62,-.40+.08*abs(u)),(u*.44,.18+.05*(i%2),-.55+.08*abs(u))],[.06,.085,.095,.02],(u*.4,.1,-1),14,'#1c2a72',punta='#7a5ad0',cop=.2,n=8,m=4,radice=0)
            s.lama([(-.055,1.60,.10),(0,1.52,.135),(.055,1.60,.10)],[.018,.030,.018],(0,0,1),H,'#dfe6f4',p=11,n=6); s.lama([(0,1.575,.11),(.01,1.44,.165),(0,1.27,.18)],[.045,.050,.004],(0,.1,1),H,'#dfe6f4',punta='#a8c4ff',p=11,cop=.4,n=7,m=5)
    else:
        # l'Ombra del Sigillo: corona spezzata, spine, costole di luce, falce
        cappuccio(C_*1.1,trim,1.12); E(occhi)
        for q in(1,-1): s.lama([(q*.020,1.668,.100),(q*.050,1.680,.100),(q*.085,1.705,.085)],[.006,.018,.002],(0,0,1),H,occhi,e=3,n=5,m=2)
        for i in range(9): a=(i-4)*.36; l=.17+.12*(i%2==0)-.018*abs(i-4); b0=A(.155*np.sin(a),1.80+.02*np.cos(a),-.02+.13*np.cos(a)); s.corno([b0,b0+A(.05*np.sin(a),l*.55,.01),b0+A(.03*np.sin(a),l,-.03)],.022,H,'#8a7ab0',p=4,n=6,lati=6,punta='#e0b0ff')
        T=np.linspace(-1.75,1.75,18); s.canna(np.stack([.165*np.sin(T),1.80+0*T,-.02+.145*np.cos(T)],1),[.022]*18,H,'#6a5a90',p=4,n=26,lati=7); s.palla((0,1.815,.135),(.022,.030,.014),H,'#ff7ae0',e=2,n=9)
        for i in range(5): y=1.38-.066*i; w=.15-.012*i; [s.lama([(q*.012,y,.200-.004*i),(q*w*.6,y+.018,.185),(q*w,y+.035,.125)],[.013,.012,.003],(q*.3,.1,1),2 if i<4 else 1,'#c89aff',e=1.5,n=5,m=2) for q in(1,-1)]
        s.lama([(0,1.44,.195),(0,1.08,.195)],[.010,.007],(0,0,1),2,'#c89aff',e=1.5,n=4,m=2); s.palla((0,1.27,.17),.046,2,'#ff9af0',e=2.4,n=12)
        for q,u in((1,4),(-1,6)):
            for t in range(4): s.corno([(q*(.20+.045*t),1.47-.012*t,-.05),(q*(.27+.07*t),1.62-.03*t,-.09),(q*(.31+.10*t),1.76-.06*t,-.05)],.030,u,'#4a3a6a',p=6,n=6,lati=6,punta='#c07aff')
        # il Sigillo spezzato che gli gira dietro
        for i in range(7):
            if i==4: continue
            a0=i*TAU/7+.1; t=np.linspace(a0,a0+TAU/7*.78,7); s.lama(np.stack([.50*np.sin(t),1.42+.50*np.cos(t),np.full(7,-.26)],1),[.036]*7,(0,0,1),2,'#7a4ad0',p=4,e=.9,n=9,m=3,cop=.3); s.lama([(.40*np.sin(a0+.3),1.42+.40*np.cos(a0+.3),-.26),(.31*np.sin(a0+.3),1.42+.31*np.cos(a0+.3),-.26)],[.020,.003],(0,0,1),2,'#e0b0ff',e=1.8,n=3,m=2)
        for i in range(11): u=(i-5)/5; s.lama([(u*.20,1.50,-.12+.06*abs(u)),(u*.38,1.10,-.28+.12*abs(u)),(u*.54,.62,-.40+.18*abs(u)),(u*.66,.02+.10*(i%2),-.62+.30*abs(u))],[.06,.10,.12,.004],(u*.6,.1,-1),14,esa('#1c1030')*(.9+.2*(i%2)),punta='#7a3ad0',cop=.2,n=9,m=4,radice=0)
        falce(s,W,'#2a1c3a','#8a7ab8','#e0a0ff','#ff9af0',y0=.10,y1=1.92,grande=1.12)
# ------------------------------------------------ Oceanus
def granchio():
    B=[[-1,0,0,0],[0,0,.42,0],[1,.42,.45,.28],[1,-.42,.45,.28],[1,.3,.42,0],[1,-.3,.42,0],[1,.3,.42,-.2],[1,-.3,.42,-.2]]
    s=Scultura(B,.8); g=np.random.default_rng(8); c,d,ch='#c2583a','#6e2620','#f0c89a'; C_=esa(c); P=1
    s.ell((0,.47,-.02),(.45,.215,.36),1,c,k=.05,p=P); s.ell((0,.40,.02),(.40,.15,.33),1,ch,k=.03,p=P); s.ell((0,.56,-.06),(.34,.155,.27),1,C_*1.08,k=.06,p=P)
    for q in(1,-1): s.ell((q*.17,.585,-.03),(.14,.10,.17),1,C_*1.1,k=.05,p=P); s.ell((q*.33,.50,.05),(.09,.10,.18),1,c,k=.05,p=P)
    for i in range(9): a=(i-4)*.30; s.corno([(.42*np.sin(a),.50,-.01+.33*np.cos(a)),(.49*np.sin(a),.53,.02+.39*np.cos(a))],.030,1,C_*.8,p=5,lati=6,n=4,punta=ch)
    for i in range(7): a=np.pi+(i-3)*.42; s.corno([(.40*np.sin(a),.52,-.03+.32*np.cos(a)),(.47*np.sin(a),.60,-.05+.40*np.cos(a))],.034,1,C_*.75,p=5,lati=6,n=4)
    # cirripedi, corallo e alghe sul guscio
    for i in range(16):
        a=i*2.4; r=.30*np.sqrt((i+.5)/16); x,z=r*np.sin(a),-.06+r*np.cos(a)*.8; y=.47+.235*np.sqrt(max(0,1-(x/.42)**2-((z+.03)/.36)**2)); q_=g.uniform(.022,.045); s.giro((x,y,z),rot(z*1.2,0,-x*1.2),[(q_,-.01),(q_*.8,q_*.9),(q_*.45,q_*1.05),(q_*.40,q_*.5)],1,'#e9dcc0' if i%3 else '#9ac4b0',p=5,lati=8)
    for x,z,k_ in((-.14,-.16,'#ff7a6a'),(.16,-.20,'#ffa85a'),(.02,-.24,'#ff7a9a')):
        for j in range(5): a=j*TAU/5+x*9; b0=A(x,.64,z); e_=b0+A(.07*np.sin(a),.15+.05*(j%2),.07*np.cos(a)); s.canna([b0,(b0+e_)/2+A(0,.02,0),e_],[.020,.015,.011],1,k_,p=6,n=5,lati=6); s.palla(e_,.017,1,k_,n=6); s.canna([(b0+e_)/2,(b0+e_)/2+A(.045*np.cos(a),.06,-.045*np.sin(a))],[.012,.008],1,k_,p=6,n=3,lati=5)
    for i in range(7): a=2.2+i*.35; b0=A(.30*np.sin(a),.56,-.05+.27*np.cos(a)); d_=A(np.sin(a),0,np.cos(a)); s.lama([b0,b0+d_*.10+A(0,-.02,0),b0+d_*.16+A(0,-.18,0),b0+d_*.13+A(0,-.32,0)],[.022,.032,.026,.004],d_+A(0,.6,0),1,'#3f7a5a',punta='#7ab86a',cop=.3,n=7)
    # occhi su peduncoli, bocca a palette, antenne
    for q in(1,-1):
        s.canna([(q*.10,.54,.28),(q*.125,.66,.36),(q*.13,.735,.37)],[.026,.022,.030],1,c,p=P,n=7); s.palla((q*.13,.755,.375),(.052,.058,.052),1,'#1a1418',n=12,p=1); s.palla((q*.138,.765,.402),(.032,.036,.028),1,'#8fffe0',e=2,n=10); s.palla((q*.142,.768,.424),(.010,.026,.008),1,'#0a1a18',n=6)
        s.lama([(q*.03,.47,.355),(q*.06,.40,.385),(q*.04,.34,.360)],[.028,.036,.010],(q*.2,0,1),1,ch,p=5,cop=.5,n=5); s.lama([(q*.10,.46,.335),(q*.12,.39,.355),(q*.09,.33,.335)],[.026,.032,.008],(q*.4,0,1),1,C_*.9,p=5,cop=.5,n=5); s.canna([(q*.05,.52,.35),(q*.14,.62,.52),(q*.30,.60,.62)],[.009,.006,.003],1,d,p=5,n=8,lati=5)
    # chele: la destra e' un maglio
    for b,q,f in((2,1,1.32),(3,-1,1.)):
        s.tubo([(q*.34,.44,.22),(q*.47,.47,.34),(q*.52,.50,.46)],[.075,.085,.080],b,c,k=.03,p=P); s.ell((q*.50,.51,.60),(.125*f,.125*f,.175*f),b,c,k=.05,p=P); s.ell((q*.50,.56,.58),(.09*f,.09*f,.13*f),b,C_*1.12,k=.05,p=P)
        s.tubo([(q*(.50+.055*f),.50,.68),(q*(.50+.095*f),.495,.60+.22*f),(q*(.50+.055*f),.49,.60+.34*f)],[.070*f,.052*f,.016*f],b,C_*.92,k=.03,p=P); s.tubo([(q*(.50-.055*f),.545,.68),(q*(.50-.085*f),.575,.60+.19*f),(q*(.50-.02*f),.545,.60+.33*f)],[.060*f,.046*f,.014*f],b,ch,k=.012,p=5)
        for i in range(4): z=.60+f*(.13+.045*i); s.corno([(q*(.50+.062*f),.50,z),(q*(.50+.026*f),.507,z+.008)],.016*f,b,'#fff2dc',p=5,lati=5,n=3); s.corno([(q*(.50-.056*f),.560,z),(q*(.50-.024*f),.545,z+.008)],.014*f,b,'#fff2dc',p=5,lati=5,n=3)
        for i in range(6): a=i*TAU/6; s.corno([(q*(.50+.115*f*np.sin(a)),.52+.105*f*np.cos(a),.56),(q*(.50+.165*f*np.sin(a)),.53+.155*f*np.cos(a),.55)],.022*f,b,C_*.8,p=5,lati=5,n=3,punta=ch)
        s.palla((q*.50,.63*1,.56),(.03,.02,.03),b,'#e9dcc0',p=5,n=7)
    for b,q,z in((4,1,.10),(5,-1,.10),(6,1,-.18),(7,-1,-.18)):
        for k_,dz in((0,.03),(1,-.11)):
            zz=z+dz; s.tubo([(q*.32,.44,zz),(q*.54,.60,zz+(zz*.25)),(q*.66,.56,zz*1.35)],[.052,.050,.040],b,c,k=.03,p=P); s.tubo([(q*.66,.56,zz*1.35),(q*.78,.36,zz*1.5)],[.042,.030],b,C_*.88,k=.02,p=P); s.corno([(q*.775,.38,zz*1.5),(q*.86,.16,zz*1.62),(q*.84,.0,zz*1.62)],.034,b,d,p=5,lati=7,n=6,punta='#2a1210')
            s.corno([(q*.56,.62,zz*1.25),(q*.60,.70,zz*1.25)],.020,b,ch,p=5,lati=5,n=3)
    def macchie(V,N,K): n=np.sin(V[:,0]*31+V[:,2]*17)*np.sin(V[:,2]*37-V[:,0]*13); q=sm(.45,.7,n)*.5*sm(.45,.55,V[:,1])*(K[:,0]>K[:,2]*2); return K*(1-q[:,None])+esa('#f2a060')*q[:,None]
    s.dipingi(macchie); s.dipingi(ombra_sotto('#5a1c18',.4)); s.finisci('b_granchio',tri=6000,h=.0100)
def kraken():
    T=8; B=[[-1,0,0,0],[0,0,.6,0]]
    for t in range(T):
        a=t*TAU/T+.2
        for j in range(5): B.append([len(B)-1 if j else 1,np.sin(a)*(.5+j*.5),.35,np.cos(a)*(.5+j*.5)])
    s=Scultura(B,1.2); g=np.random.default_rng(6); c,d,ch,lu='#2f7480','#143a4a','#e8b8a0','#8ff0d8'; C_=esa(c); P=0
    # mantello alto e inclinato all'indietro, testa, corona di carne
    s.tubo([(0,.62,.02),(0,1.05,.0),(0,1.55,-.16),(0,2.05,-.42),(0,2.45,-.74)],[.50,.52,.60,.46,.13],1,c,k=.14,p=P); s.ell((0,.98,.12),(.56,.40,.46),1,c,k=.12,p=P); s.ell((0,.58,0),(.62,.24,.62),1,C_*.9,k=.12,p=P)
    for q in(1,-1):
        s.lama([(q*.30,1.55,-.30),(q*.62,1.95,-.52),(q*.70,2.35,-.80),(q*.18,2.52,-.82)],[.10,.26,.22,.03],(q*.2,.35,1),1,'#4aa0a4',punta=lu,p=0,e=.12,cop=.2,n=13,m=7)
        # occhi grandi, palpebra pesante, pupilla a fessura
        s.ell((q*.40,1.02,.36),(.185,.175,.150),1,C_*.82,k=.06,p=P); s.palla((q*.435,1.03,.445),(.125,.130,.085),1,'#ffcf5a',e=1.2,n=18,p=1); s.palla((q*.447,1.03,.502),(.080,.022,.030),1,'#120d10',n=12); s.lama([(q*.27,1.10,.47),(q*.42,1.185,.52),(q*.56,1.11,.42)],[.035,.065,.02],(q*.3,.6,1),1,d,p=1,cop=.7,n=8,m=5)
        for i in range(4): s.corno([(q*(.22+.09*i),1.24+.05*i,.36-.10*i),(q*(.26+.12*i),1.42+.07*i,.38-.12*i),(q*(.27+.15*i),1.56+.08*i,.32-.14*i)],.050,1,C_*.75,p=5,lati=7,n=7,punta=lu)
    # corona di corallo della Madre
    for i in range(9): a=(i-4)*.38; b0=A(.50*np.sin(a),1.80-.035*abs(i-4),-.27+.50*np.cos(a)); h=.42-.05*abs(i-4); s.canna([b0,b0+A(.10*np.sin(a),h*.6,.06),b0+A(.18*np.sin(a),h,.02)],[.055,.038,.018],1,'#ff8a72',p=6,n=7,lati=7,punta='#ffd8b0'); [s.canna([b0+A(.05*np.sin(a),h*u,.02),b0+A(.05*np.sin(a)+o*.10,h*u+.13,.03)],[.022,.010],1,'#ff8a72',p=6,n=3,lati=6,punta='#ffd8b0') for u,o in((.45,1),(.62,-1))]
    s.palla((0,1.52,.455),(.075,.095,.040),1,'#bffff0',e=1.7,n=14); s.giro((0,1.52,.44),rot(1.45),[(.095,-.01),(.125,.015),(.095,.025)],1,'#e2b65a',lati=20)
    # becco e collana di perle
    s.corno([(0,.80,.58),(0,.74,.74),(0,.60,.76)],.120,1,'#1c1614',p=5,lati=10,n=8,punta='#6a5a4a'); s.corno([(0,.62,.56),(0,.60,.68),(0,.67,.74)],.085,1,'#241c18',p=5,lati=9,n=6)
    for i in range(22): a=g.uniform(-2.6,2.6); y=g.uniform(1.25,2.1); r=np.interp(y,[1.2,1.55,2.05,2.4],[.53,.60,.46,.2]); zc=np.interp(y,[1.05,1.55,2.05],[0,-.16,-.42]); s.palla((r*np.sin(a),y,zc+r*np.cos(a)),g.uniform(.022,.055)*np.array([1,1,1]),1,lu,e=1.1,n=8)
    # tentacoli con le ventose
    for t in range(T):
        a=t*TAU/T+.2; D=A(np.sin(a),0,np.cos(a)); Q=[D*(.30)+A(0,.45,0)]+[D*(.5+j*.5)+A(0,.35-.01*j,0) for j in range(5)]+[D*2.98+A(0,.30,0)]; bs=[1]+[2+t*5+j for j in range(5)]+[2+t*5+4]
        s.tubo(Q,[.24,.215,.175,.135,.100,.062,.012],bs,c,k=.07,p=P); X=np.cross(D,A(0,1,0))
        for i in range(13):
            u=.55+i*.19; r=np.interp(u,[.5,1,1.5,2,2.5,3],[.205,.170,.130,.095,.060,.012]); j=min(int((u-.5)/.5),4); b=2+t*5+j
            for q in(1,-1): c0=D*u+A(0,.35-r*.72,0)+X*q*r*.42; s.giro(c0,rot(np.pi),[(r*.33,.0),(r*.36,r*.14),(r*.22,r*.18),(r*.18,r*.05)],b,ch,p=1,lati=8)
            if i%2==0: s.palla(D*u+A(0,.35+r*.80,0),r*.2,b,lu,e=.9,n=6)
    def pelle_(V,N,K):
        n=np.sin(V[:,0]*9+V[:,1]*5)*np.sin(V[:,2]*11-V[:,1]*7)+.5*np.sin(V[:,0]*23)*np.sin(V[:,2]*19+V[:,1]*17); su=sm(-.1,.8,N[:,1]+n*.2); m=((K[:,2]>K[:,0]*1.1)&(K[:,1]<.35))[:,None]; q=(su*.55)[:,None]*m; K=K*(1-q)+esa(d)*q; q=(sm(.1,-.8,N[:,1])*.6)[:,None]*m; return K*(1-q)+esa('#b98a86')*q
    s.dipingi(pelle_); s.finisci('b_kraken',tri=9500,h=.0215,tb=.05)
# ------------------------------------------------ lupi
def spine(col,punta):
    def f(s,g):
        for i in range(8): z=.38-.12*i; l=.24-.012*abs(i-2)*1.5; s.corno([(0,.93-.012*i,z),(0,.93-.012*i+l*.7,z-l*.35),(0,.93-.012*i+l*.95,z-l*.8)],.034,1 if i>1 else 2,col,p=5,lati=6,n=6,punta=punta); [s.corno([(q*.09,.90-.012*i,z-.05),(q*.17,.90-.012*i+l*.45,z-l*.4),(q*.21,.90-.012*i+l*.55,z-l*.75)],.022,1 if i>1 else 2,col,p=5,lati=5,n=5,punta=punta) for q in(1,-1) if i%2==0]
        for q in(1,-1): [bestie4.crepe(s,[(q*.155,.80-.02*i,.18-.20*i),(q*.168,.74,.14-.20*i),(q*.160,.69,.18-.20*i)],1,punta,e=1.8,w=.010,su=(q,0,0)) for i in range(3)]
    return f
def sella(s,g):
    ro,cu,ot='#8e2f1e','#6a3f26','#dcae48'
    for u in(0,1): s.lama([(-.215,.60,-.06),(-.225,.78,-.06),(-.15,.945,-.06),(0,.985,-.06),(.15,.945,-.06),(.225,.78,-.06),(.215,.60,-.06)],[.20-.03*u]*7,A([-1,0,0],[-1,.2,0],[-.6,1,0],[0,1,0],[.6,1,0],[1,.2,0],[1,0,0]),1,ot if u==0 else ro,p=0 if u else 4,n=19,m=5) if u==0 else s.lama([(-.222,.63,-.06),(-.232,.78,-.06),(-.155,.953,-.06),(0,.993,-.06),(.155,.953,-.06),(.232,.78,-.06),(.222,.63,-.06)],[.172]*7,A([-1,0,0],[-1,.2,0],[-.6,1,0],[0,1,0],[.6,1,0],[1,.2,0],[1,0,0]),1,ro,p=0,n=19,m=5)
    s.lama([(0,1.02,.11),(0,1.005,.02),(0,.995,-.08),(0,1.045,-.20)],[.075,.11,.13,.12],(0,1,0),1,cu,p=1,cop=-.12,n=9,m=7); s.canna([(-.07,1.03,.10),(0,1.10,.12),(.07,1.03,.10)],[.022]*3,1,cu,p=1,n=8); s.canna([(-.13,1.02,-.20),(0,1.10,-.23),(.13,1.02,-.20)],[.024]*3,1,cu,p=1,n=8); s.palla((0,1.115,.125),.022,1,ot,p=4,n=8)
    T=np.linspace(0,TAU,20); s.canna(np.stack([.225*np.sin(T),.755+.205*np.cos(T),0*T-.02],1),[.012]*20,1,cu,p=1,n=30,lati=5); s.canna(np.stack([.225*np.sin(T),.775+.225*np.cos(T),.32+0*T+.10*np.cos(T)],1),[.016]*20,1,cu,p=1,n=30,lati=6); s.giro((0,.565,.27),rot(1.9),[(0,.02),(.045,.015),(.055,.0)],1,ot,lati=14)
    for q in(1,-1): s.canna([(q*.232,.64,-.02),(q*.25,.50,.0)],[.007]*2,1,cu,n=2,lati=5); T=np.linspace(0,TAU,12); s.canna(np.stack([np.full(12,q*.252),.455+.05*np.cos(T),.04*np.sin(T)],1),[.009]*12,1,ot,p=4,n=18,lati=5); s.canna([(q*.05,.965,.72),(q*.17,.95,.45),(q*.09,1.03,.12)],[.008]*3,[(1,.5),(2,.5)],cu,p=1,n=9,lati=5); s.box((q*.20,.80,-.30),(.09,.15,.18),1,cu,k=0,p=1,t=.4,gr='borse'); s.lama([(q*.245,.87,-.30),(q*.262,.80,-.30)],[.09,.09],(q,.2,0),1,esa(cu)*.8,n=2,p=1)
    s.giro((0,.965,.71),rot(1.35),[(.070,-.012),(.080,0),(.070,.012)],2,cu,p=1,lati=16)
def registra(C):
    a=bestie4
    C['scoria']=lambda:a.golem_pietra('b_scoria','#5a4c48','#3a302e','#ff6a1a','scoria',7000); C['colosso']=lambda:a.golem_pietra('b_colosso','#4e4343','#332a2a','#ff5a10','colosso',9000)
    C['custode']=lambda:a.automa('b_custode','#5468b8','#d9dcea','#8fd0ff',extra=armilla); C['ingranaggio']=lambda:a.automa('b_ingranaggio','#a87a44','#4a4454','#ffb04a',extra=orologio); C['carnefice']=carnefice
    C['ombra_velo']=lambda:a.fantasma('b_ombra_velo','#4a3568','#a884d8','#d08aff','spettro',luce='#a860ff',scuro='#0c0614'); C['astrale']=lambda:a.fantasma('b_astrale','#3450b0','#cfd8ff','#bfe4ff','astrale',luce='#7ab8ff',scuro='#080c20')
    C['eco']=lambda:a.fantasma('b_eco','#22348c','#e2b65a','#d8f0ff','eco',luce='#8fc8ff',scuro='#060a1c',tri=6500); C['ombra']=lambda:a.fantasma('b_ombra','#1e1234','#8a5ad0','#ff9af0','ombra',luce='#9a4aff',scuro='#050208',tri=7000)
    C['granchio']=granchio; C['kraken']=kraken
    C['lupo_mutato']=lambda:bestie2.lupo('b_lupo_mutato','#5a5264','#2a2432','#8a8094','#ff5a2a','#4a4256','#6a5a80',extra=spine('#2a2030','#c07aff')); C['lupo_sella']=lambda:bestie2.lupo('b_lupo_sella','#d3dae2','#7d8ba4','#ffffff','#ffd76a','#c2ccd8','#f2f6fa',extra=sella)
    C['rapace']=lambda:bestie2.uccello('b_rapace','#5f7890','#2c3a4c','#d8e6f0','#e8b84a','#8fe6ff',coda=7,tri=4200); C['strige']=lambda:bestie2.uccello('b_strige','#4a5a78','#1c2438','#bcd0e8','#d9c08a','#ffe27a',regina=1,coda=9,tri=5600)
