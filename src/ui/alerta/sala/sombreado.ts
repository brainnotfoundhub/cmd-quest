// Sombreado de la sala de Zion: caras planas, luz de la brecha, ventanas, bóveda que se rompe y onda verde.

const COMUN = `
uniform float uT,uBreI,uOnda,uOndaA,uVerde,uOsc,uApaga,uHueco; uniform vec3 uBre,uOri,uCam;
varying vec3 vW,vCol; varying float vEm,vJ; varying vec2 vK;`;
export const VERT = `${COMUN}
attribute vec3 aCol; attribute float aEm; attribute vec2 aK;
#ifdef BICHO
attribute vec3 aDat; // fase, apertura, encendido
#endif
void main(){ vec3 q=position; vCol=aCol; vEm=aEm; vK=aK;
#ifdef BICHO
 float s=aK.x, fa=aK.y+aDat.x;
 float am=s*(.35+s*.55);
 q.x+=sin(uT*4.2-s*5.+fa)*am; q.y+=cos(uT*3.6-s*4.4+fa*1.7)*am;
 if(aDat.y>0.&&s>0.){ vec2 d=normalize(position.xy+vec2(.0001)); float L=-(position.z+.85); q.xy+=d*L*(.92-.25*s)*aDat.y; q.z+=L*(.86+.35*s*s)*aDat.y; }
 vEm*=aDat.z; vJ=aDat.y;
 vec4 w=modelMatrix*instanceMatrix*vec4(q,1.);
#else
 vec4 w=modelMatrix*vec4(q,1.);
#endif
 vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const FRAG = `${COMUN}
float roca(float a){ return 1.+.16*sin(a*3.+.7)+.11*sin(a*7.+2.)+.08*sin(a*13.)+.05*sin(a*23.+1.); }
void main(){
 vec3 N=normalize(cross(dFdx(vW),dFdy(vW))), V=uCam-vW; float dc=length(V); V/=dc; if(dot(N,V)<0.) N=-N;
 vec3 L=uBre-vW; float d=length(L); L/=d; vec3 col=vCol; float em=vEm; vec3 brillo=col*em*1.5;
#ifdef BOVEDA
 vec2 c=vW.xz-uBre.xz; float a=atan(c.y,c.x), r=length(c), h=uHueco*roca(a); if(r<h) discard;
 float bor=exp(-(r-h)*1.5); brillo+=vec3(1.,.42,.2)*bor*1.5*uBreI;
 float gr=smoothstep(.045,.0,abs(fract(a*1.75+.12*sin(r*2.1)+.05*sin(r*5.))-.5)*r*.16)*smoothstep(h*2.5,h,r); brillo+=vec3(1.,.38,.18)*gr*uBreI;
#endif
#ifdef VENTANA
 float on=1.-smoothstep(0.,.25,uApaga-.4-vK.x*.4-vK.y*.8); float par=step(.12*(1.-uVerde),fract(vK.y*17.+uT*(.12+vK.y*.2)));
 brillo=mix(col,vec3(.35,1.,.55),uVerde)*em*on*mix(.25,1.,par);
#endif
 float dif=max(dot(N,L),0.)*uBreI*40./(14.+d*d*.075); float esp=pow(max(dot(N,normalize(L+V)),0.),28.)*uBreI;
 vec3 luz=vec3(1.,.42,.27)*dif*.62; 
 luz+=mix(vec3(.075,.028,.034),vec3(.2,.075,.07),N.y*.5+.5)*(1.-uVerde*.5)*uOsc;
 luz+=vec3(.09,.42,.21)*uVerde*(.3+.7*max(dot(N,normalize(uOri-vW)),0.));
 vec3 o=col*luz*1.75+brillo;
#ifndef BICHO
 o+=vec3(1.,.4,.24)*esp*.10;
#endif
#ifdef BICHO
 o+=col*vec3(1.,.6,.52)*(.25+max(dot(N,normalize(V+vec3(-.5,.6,0.))),0.)*1.15)*vJ;
 o+=vec3(1.,.42,.33)*pow(1.-max(dot(N,V),0.),3.)*.42*uOsc; o+=col*vec3(.75,.85,1.)*max(dot(N,normalize(vec3(-.35,.75,.45))),0.)*.62*uOsc; o+=vec3(1.,.62,.48)*esp*.7*(1.-vK.x);
#endif
 float dd=length(vW-uOri)-uOnda; o+=vec3(.3,1.,.5)*exp(-dd*dd*.9)*uOndaA*.75;
 float nie=1.-exp(-dc*dc*.00022); o=mix(o,mix(vec3(.115,.024,.022)*uOsc,vec3(.012,.075,.036),uVerde),nie*(1.-min(em,1.)*.75));
 gl_FragColor=vec4(1.-exp(-o*1.55),1.); }`;
