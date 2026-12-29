// Townsfolk are first cut to a lighter budget; then every character gets two lighter index buffers (about 45% and 16% of the triangles).
import fs from 'fs';
const {MeshoptSimplifier:S}=await import('./mopt/package/meshopt_simplifier.js');await S.ready;S.useExperimentalFeatures=true;
const EROI=/^(guerriero|arcanista|ombra|chierico)_[mf]$/,FINI=['marga','sira','dorrin','voren','aurelia','valen','orin','lyra','cassian','severian','malachia'];
for(const f of process.argv.slice(2)){
 const b=fs.readFileSync(f),n=b.readUInt32LE(4),h=JSON.parse(b.subarray(8,8+n));if(b.toString('latin1',0,4)!=='MOE1')continue;const o=8+n;let vb=b.subarray(o,o+h.nv*24);const nome=f.split('/').pop().slice(0,-4);
 const n0=h.lod?h.lod[0]:h.ni;let I=new Uint32Array(n0);for(let i=0;i<n0;i++)I[i]=b.readUInt16LE(o+h.nv*24+i*2);
 const dati=()=>{const P=new Float32Array(h.nv*3),A=new Float32Array(h.nv*5);for(let i=0;i<h.nv;i++){for(let j=0;j<3;j++){P[i*3+j]=vb.readInt16LE(i*24+j*2)/32767*h.s;A[i*5+j]=vb.readInt8(i*24+8+j)/127}A[i*5+3]=vb.readUInt16LE(i*24+12)/65535;A[i*5+4]=vb.readUInt16LE(i*24+14)/65535}return[P,A]};
 let [P,A]=dati();const tetto=EROI.test(nome)?24000:FINI.includes(nome)?15000:9000;
 // the eye area (lids, lashes, iris) is never simplified: it is what you look at in a dialogue
 const ferma=()=>{const L=new Uint8Array(h.nv);for(const s of 'lr'){const k=h.ossa.indexOf('occhio_'+s);if(k<0)continue;const c=h.pos[k];for(let i=0;i<h.nv;i++)if(Math.hypot(P[i*3]-c[0],P[i*3+1]-c[1],P[i*3+2]-c[2])<(EROI.test(nome)||FINI.includes(nome)?.05:.036))L[i]=1}return L};
 if(tetto&&I.length/3>tetto*1.02){const [r]=S.simplifyWithAttributes(I,P,3,A,5,[.03,.03,.03,.15,.15],ferma(),tetto*3,1,[]);const m=new Int32Array(h.nv).fill(-1);let k=0;I=new Uint32Array(r.length);const v=[];r.forEach((x,i)=>{if(m[x]<0){m[x]=k++;v.push(vb.subarray(x*24,x*24+24))}I[i]=m[x]});vb=Buffer.concat(v);h.nv=k;[P,A]=dati()}
 const out=[I],LK=ferma();for(const q of [.45,.16]){const [r]=S.simplifyWithAttributes(I,P,3,A,5,[.02,.02,.02,0,0],q>.3?LK:null,Math.floor(I.length*q/3)*3,1,q<.3?['Prune']:[]);out.push(r)}
 h.lod=out.map(x=>x.length);h.ni=h.lod.reduce((a,c)=>a+c);let j=Buffer.from(JSON.stringify(h));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]);const H=Buffer.alloc(8);H.write('MOE1');H.writeUInt32LE(j.length,4);
 const X=new Uint16Array(h.ni);let k=0;for(const x of out){X.set(x,k);k+=x.length}
 fs.writeFileSync(f,Buffer.concat([H,j,vb,Buffer.from(X.buffer)]));console.log(nome,h.lod.map(x=>x/3).join(' '),fs.statSync(f).size>>10,'KB')}
