// Draws the real 3D iPhone 4 with WebGL. No library, so nothing has to come from another (https) site.
// Model: "iPhone 4" by Sexy Dog, https://skfb.ly/onLnO, CC BY 4.0. Converted from Blender to iphone4.bin.
// Units are the page's own pixels: 376 x 739, y down, z towards you, so CSS and WebGL can share one matrix.
(function(){
  var FILES=["p-back.png","p-home.png","p-mesh.jpg","p-cam.png"], data=null, imgs=[], waiting=[], state=0;
  function done(ok){ if(state>1) return; state=ok?2:3; while(waiting.length) waiting.shift()(ok); }
  function load(fn){
    if(state>1) return fn(state===2);
    waiting.push(fn); if(state) return; state=1;
    var left=FILES.length+1; function one(){ if(!--left) done(true); }
    FILES.forEach(function(f,i){ var m=imgs[i]=new Image(); m.onload=one; m.onerror=function(){ done(false); }; m.src="site/"+f; });
    var x=new XMLHttpRequest(); x.open("GET","site/iphone4.bin",true); x.responseType="arraybuffer";
    x.onload=function(){ if(x.status===200 && x.response.byteLength>40){ data=x.response; one(); } else done(false); };
    x.onerror=function(){ done(false); }; x.send();
  }

  var VS="attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform mat4 M;uniform mat4 P;varying vec3 N;varying vec3 W;varying vec2 T;varying vec3 L;varying vec3 F;"+
  "void main(){L=p/64.;F=n;vec4 w=M*vec4(L,1.);W=w.xyz;N=mat3(M)*n;T=t/8192.;gl_Position=P*w;}";
  var FS="#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"+
  "varying vec3 N;varying vec3 W;varying vec2 T;varying vec3 L;varying vec3 F;uniform float E;uniform int K;uniform float C;uniform sampler2D S;"+
  // a photo studio: a big light overhead, a strip each side, a dim floor. b blurs it for brushed steel
  "float env(vec3 r,float b){float u=-r.y;"+
  "float e=.05+.10*smoothstep(-1.,1.,u);"+
  "e+=1.15*smoothstep(.42-b,.62+b,u)*(1.-.55*smoothstep(.80-b,1.+b,u));"+
  "e+=.85*smoothstep(.62-b,.80+b,abs(r.x))*(1.-smoothstep(.93,1.+b,abs(r.x)));"+
  "e+=.32*smoothstep(.55-b,.85+b,-u);return e;}"+
  "vec3 lin(vec3 c){return c*c;}"+
  "void main(){vec3 n=normalize(N),v=normalize(vec3(0.,0.,E)-W);if(dot(n,v)<0.)n=-n;"+
  "vec3 r=normalize(reflect(-v,n)+W*vec3(.0011,.0011,.0004));float nv=max(dot(n,v),0.),f=pow(1.-nv,5.);vec3 c;"+
  "float key=max(dot(n,normalize(vec3(-.35,-.55,.8))),0.);"+
  "if(K==0||K==4){float b=K==4?.12:.30;float h=.5+.5*sin(r.x*5.+r.y*3.6+1.2);c=vec3(.80,.81,.84)*(env(r,b)*.60+env(n,.5)*.20+key*.22+.42*h*h);c+=f*.25;c*=mix(vec3(1.),vec3(.50,.49,.475),C);}"+
  "else if(K==5){c=vec3(.012)+env(r,.2)*.05;}"+
  "else if(K==6||K==7){vec3 m=lin(texture2D(S,K==6?T*1.6:T).rgb);c=m*(.25+key*.75)*.7;}"+
  "else{vec3 a=vec3(0.);float ink=0.,cam=0.;"+
  "if(K==1){a=lin(texture2D(S,vec2(T.x,1.-T.y)).rgb);cam=1.-smoothstep(.074,.080,length((vec2(T.x,1.-T.y)-vec2(.153,.0855))*vec2(1.,1.983)));"+
  "cam=max(cam,1.-smoothstep(.026,.030,length((vec2(T.x,1.-T.y)-vec2(.259,.0855))*vec2(1.,1.983))));}"+
  "if(K==2){vec2 q=(vec2(T.x,1.-T.y)*2000.-vec2(938.,253.))/128.;a=lin(texture2D(S,q).rgb)*2.2;cam=1.-smoothstep(.17,.19,length(q-.5));}"+
  "if(K==3)a=lin(texture2D(S,vec2(T.x,1.-T.y)).rgb);"+
  "ink=clamp(max(a.r,max(a.g,a.b))*2.2,0.,1.);"+
  // the white one: bright glass with a soft diagonal shine, a dark seam at the steel, a mirror logo, sensor holes
  "vec2 e=abs(L.xy-vec2(.8,2.6))-vec2(133.,313.);float sd=length(max(e,0.))+min(max(e.x,e.y),0.)-49.;"+
  "float wall=1.-smoothstep(.5,.85,abs(F.z)),seam=K==3?0.:smoothstep(-2.6,-1.,sd)*(1.-wall);"+
  "vec3 w=vec3(.93,.935,.94)*(.87+.10*key+.06*smoothstep(3.,-3.,L.x*.9+L.y*.43-30.));"+
  "w*=(1.-.8*seam)*(1.-.45*wall);"+
  "if(K==2){vec2 g=L.xy-vec2(1.,-334.);if(abs(g.x)<21.&&abs(g.y)<5.9)w*=1.-.45*(1.-smoothstep(1.,1.6,length(mod(g+vec2(2.),4.)-2.)));}"+
  "if(K==3){float d=length(L.xy-vec2(.9,303.8));w*=1.-.38*smoothstep(31.,34.5,d);}"+
  "w=mix(w,K==3?vec3(.40):vec3(.018)+env(r,.12)*.22,ink);"+
  "vec3 k=a+vec3(.0008);"+
  "c=mix(k*(.7+.5*key),mix(w,a,cam),C);"+
  "float g=K==3?env(r,.35)*.35:env(r,.05);"+
  "c+=(.012+.75*f)*g*(K==1?1.4:.6);}"+
  "gl_FragColor=vec4(sqrt(c/(1.+max(max(c.r,max(c.g,c.b))-.92,0.))),1.);}";

  // persp: the CSS perspective of the element the canvas sits in; its middle is the point you look at
  window.Phone3D=function(canvas,persp,ready){
    var gl=null, U={}, tex=[], parts=[], last=null, self={ok:false};
    var opt={alpha:true,antialias:true,premultipliedAlpha:true};
    try{ gl=canvas.getContext("webgl2",opt) || canvas.getContext("webgl",opt); }catch(e){}
    if(!gl) return null;
    var two=!!(window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext);
    function sh(t,s){ var o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; }
    function setup(){
      var pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));
      gl.linkProgram(pr); if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw new Error("link");
      gl.useProgram(pr);
      "M P E K C S".split(" ").forEach(function(k){ U[k]=gl.getUniformLocation(pr,k); });
      var h=new Uint32Array(data,0,10), from=0; parts=[];
      for(var i=0;i<8;i++){ parts.push([from*2,h[2+i]]); from+=h[2+i]; }
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(data,40,h[0]*16),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(data,40+h[0]*16,h[1]*2),gl.STATIC_DRAW);
      [["p",3,gl.SHORT,false,0],["n",3,gl.BYTE,true,8],["t",2,gl.SHORT,false,12]].forEach(function(a){
        var l=gl.getAttribLocation(pr,a[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,a[1],a[2],a[3],16,a[4]); });
      tex=imgs.map(function(m,i){
        var t=gl.createTexture(), rep=i===2?gl.REPEAT:gl.CLAMP_TO_EDGE, mip=two || i>0; // old WebGL can't shrink odd sizes smoothly
        gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rep); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,rep);
        if(mip) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
        return t;
      });
      gl.enable(gl.DEPTH_TEST); gl.clearColor(0,0,0,0);
    }
    canvas.addEventListener("webglcontextlost",function(e){ e.preventDefault(); self.ok=false; },false);
    canvas.addEventListener("webglcontextrestored",function(){ try{ setup(); self.ok=true; if(last) self.draw(last[0],last[1]); }catch(e){} },false);
    // w and h: the canvas in CSS pixels
    self.size=function(w,h){
      var d=Math.min(2,window.devicePixelRatio||1); self.w=w; self.h=h;
      canvas.style.width=w+"px"; canvas.style.height=h+"px";
      if(canvas.width!==Math.round(w*d) || canvas.height!==Math.round(h*d)){ canvas.width=Math.round(w*d); canvas.height=Math.round(h*d); }
    };
    self.draw=function(m,white){
      last=[m,white]; if(!self.ok || !self.w) return;
      var R=460*Math.sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2])+30, n=Math.max(20,persp-R), f=persp+R, a=(f+n)/(f-n), b=2*f*n/(f-n);
      gl.viewport(0,0,canvas.width,canvas.height); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(U.M,false,m);
      gl.uniformMatrix4fv(U.P,false,[2*persp/self.w,0,0,0, 0,-2*persp/self.h,0,0, 0,0,-a,-1, 0,0,a*persp-b,persp]);
      gl.uniform1f(U.E,persp); gl.uniform1f(U.C,white||0);
      [-1,0,3,1,-1,-1,2,2].forEach(function(t,i){
        gl.uniform1i(U.K,i); gl.bindTexture(gl.TEXTURE_2D,tex[t<0?1:t]);
        gl.drawElements(gl.TRIANGLES,parts[i][1],gl.UNSIGNED_SHORT,parts[i][0]);
      });
    };
    load(function(ok){
      if(ok) try{ setup(); self.ok=true; }catch(e){ ok=false; if(window.console) console.warn("3D phone: "+e.message); }
      ready(ok);
    });
    return self;
  };
  // the same order as CSS: translate scale rotateX rotateY rotateZ (degrees)
  window.Phone3D.matrix=function(tx,ty,s,rx,ry,rz){
    var d=Math.PI/180, a=Math.cos(rx*d), b=Math.sin(rx*d), c=Math.cos(ry*d), e=Math.sin(ry*d), f=Math.cos(rz*d), g=Math.sin(rz*d);
    return [s*c*f, s*(b*e*f+a*g), s*(-a*e*f+b*g),0, -s*c*g, s*(-b*e*g+a*f), s*(a*e*g+b*f),0, s*e, -s*b*c, s*a*c,0, tx,ty,0,1];
  };
})();
