/* The small WebGL picture behind the simulator: same pixels, sky, snow and arrow as the home page. */
var SCENE = function (c) {
  "use strict";
  var gl = c.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, body = document.body, W, H, cw, ch, small, FO = 2.55, Dz = 9.2, proj;
  function prog(v, f) {
    var P = gl.createProgram(), U = {}, A = {};
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, "precision mediump float;" + f]].forEach(function (s) {
      var S = gl.createShader(s[0]);
      gl.shaderSource(S, s[1]);
      gl.compileShader(S);
      if (!gl.getShaderParameter(S, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(S));
      gl.attachShader(P, S);
    });
    gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) console.error("link: " + gl.getProgramInfoLog(P));
    return {
      p: P,
      u: function (n) {
        return n in U ? U[n] : U[n] = gl.getUniformLocation(P, n);
      },
      a: function (n) {
        return n in A ? A[n] : A[n] = gl.getAttribLocation(P, n);
      },
    };
  }
  var DI =
    "float dth(vec2 p){vec2 q=mod(floor(p),4.);float a=mod(q.x+q.y*2.,4.);return(mod(q.x*3.+q.y*5.+a*2.,16.)+.5)/16.-.5;}vec3 q15(vec3 c,vec2 p){return floor(clamp(c+dth(p)/31.,0.,1.)*31.+.5)/31.;}float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.55);}";
  // vertices snap to the pixel grid, like the console that could not do sub-pixels
  var M = prog(
    "attribute vec3 p,k,n;uniform mat4 m,v;uniform vec2 r;uniform mediump float g;uniform float s,fg,f0;uniform vec3 tw;varying vec3 C,Q;varying float Z;void main(){vec4 q=v*m*vec4(p,1);q.xy=floor(q.xy/q.w*r*.5+.5)/(r*.5)*q.w;gl_Position=q;vec3 N=normalize((m*vec4(n,0)).xyz);float l=max(dot(N,normalize(vec3(-.5,.8,.75))),0.)*.85+max(dot(N,normalize(vec3(.9,-.2,.3))),0.)*.22+.25;vec3 b=mix(k,vec3(.93,.97,1.),step(.72,n.y)*s*step(max(k.r,k.g),1.5));C=b*l*g*mix(vec3(.66,.9,1.22),vec3(1.),smoothstep(.22,.85,l))*mix(vec3(1.),tw,fg);Q=k;Z=fg*clamp((q.w-f0)/46.,0.,1.);}",
    "varying vec3 C,Q;varying float Z;uniform float t,g;uniform vec3 fc;" + DI +
      "void main(){vec3 k=C;if(Q.r>1.5){float a=hs(floor(gl_FragCoord.xy)+floor(t*14.)*7.13);k=vec3(a*.8+.08)*vec3(.86,.95,1.)*g;}else if(Q.g>1.5)k=vec3(1.,.72,.34)*clamp(g,.9,1.);k=mix(k,fc,Z*Z*.55+Z*.42);gl_FragColor=vec4(q15(k,gl_FragCoord.xy),1);}",
  );
  var SKY = prog(
    "attribute vec2 p;void main(){gl_Position=vec4(p,.999,1);}",
    "uniform vec2 r,o;uniform float t,st;uniform vec3 fc,sk,su;" + DI +
      "void main(){vec2 f=gl_FragCoord.xy;float y=(f.y/r.y-o.y);vec3 c=mix(fc*1.25,sk,smoothstep(0.,.75,y));if(su.z>.5){vec2 d=vec2((f.x-r.x*.5-o.x)/r.y-su.x,y-su.y);float q=length(d);if(su.z<1.5){c+=vec3(.5,.36,.2)*max(0.,1.-q*3.2)*.55;if(q<.052)c=vec3(1.,.95,.8);}else if(q<.04){c=vec3(.86,.92,.98)-.13*step(length(d-vec2(.012,.01)),.011)-.13*step(length(d+vec2(.014,.008)),.008);}}vec2 s=floor(f-vec2(o.x,o.y*r.y));float a=hs(s);if(a>.9968&&y>.02)c+=st*vec3(.55,.72,.85)*(.35+.65*hs(s+3.))*step(.12,fract(hs(s+9.)+t*.13));gl_FragColor=vec4(q15(c,f),1);}",
  );
  var PT = prog(
    "attribute vec4 p;uniform mat4 v;uniform float z;void main(){gl_Position=v*vec4(p.xyz,1);gl_PointSize=max(1.,floor(z*p.w/gl_Position.w+.5));}",
    "uniform vec3 c;void main(){gl_FragColor=vec4(c,1);}",
  );
  function buf(d) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
    return { b: b, n: d.length / 9 };
  }
  var quad = buf([-1, -1, 3, -1, -1, 3]);
  /* ---- matrices ---- */
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var i = 0; i < 4; i++) {
      for (var j = 0; j < 4; j++) o[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3];
    }
    return o;
  }
  function rx(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
  }
  function ry(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  }
  function tr(x, y, z) {
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  }
  function rz(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }
  function sy(k) {
    return [1, 0, 0, 0, 0, k, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }
  function sc(k) {
    return [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1];
  }
  var ID = sc(1);
  function bind(P, b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.b);
    ["p", "k", "n"].forEach(function (q, w) {
      var L = P.a(q);
      if (L < 0) return;
      gl.enableVertexAttribArray(L);
      gl.vertexAttribPointer(L, 3, gl.FLOAT, false, 36, w * 12);
    });
  }
  function mesh(b, m, g, s, M2) {
    gl.uniformMatrix4fv(M.u("m"), false, new Float32Array(m));
    gl.uniform1f(M.u("g"), g);
    gl.uniform1f(M.u("s"), s);
    bind(M, b);
    gl.drawArrays(M2 || gl.TRIANGLES, 0, b.n);
  }
  var pb = gl.createBuffer();
  function points(a, v, z, k) {
    if (!a.length) return;
    gl.useProgram(PT.p);
    gl.uniform3fv(PT.u("c"), k || [.87, .94, 1]);
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW);
    var L = PT.a("p");
    for (var i = 0; i < 4; i++) if (i !== L) gl.disableVertexAttribArray(i);
    gl.enableVertexAttribArray(L);
    gl.vertexAttribPointer(L, 4, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(PT.u("v"), false, v);
    gl.uniform1f(PT.u("z"), z);
    gl.drawArrays(gl.POINTS, 0, a.length / 4);
  }
  function pj(v, x, y, z) {
    var w = v[3] * x + v[7] * y + v[11] * z + v[15];
    return [((v[0] * x + v[4] * y + v[8] * z + v[12]) / w * .5 + .5) * cw, (.5 - (v[1] * x + v[5] * y + v[9] * z + v[13]) / w * .5) * ch];
  }
  var NIGHT = { f: [.085, .125, .18], s: [.03, .04, .058], w: [.60, .77, .93], st: 1 },
    DAWN = { f: [.55, .46, .41], s: [.09, .20, .38], w: [.90, .92, 1.06], st: .12 },
    DAY = { f: [.44, .63, .79], s: [.09, .29, .57], w: [1.38, 1.44, 1.46], st: 0 },
    DUSK = { f: [.60, .35, .25], s: [.07, .11, .26], w: [.88, .78, .90], st: .2 };
  var KEYS = [[0, NIGHT], [7.2, NIGHT], [8.7, DAWN], [10.2, DAY], [15.2, DAY], [16.9, DUSK], [18.4, NIGHT], [24, NIGHT]],
    hourSet = null,
    PAL = null,
    sun = [0, -1, 0];
  function hourNow() {
    var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date())
      .split(":");
    return (+p[0] % 24) + p[1] / 60;
  }
  function palette(dt) {
    var h = hourSet === null ? hourNow() : hourSet, i = 0;
    while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++;
    var a = KEYS[i],
      b = KEYS[i + 1],
      u = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))),
      L = function (k) {
        return a[1][k].map(function (v, j) {
          return v + (b[1][k][j] - v) * u;
        });
      },
      T = { f: L("f"), s: L("s"), w: L("w"), st: a[1].st + (b[1].st - a[1].st) * u };
    if (!PAL) PAL = T;
    else {
      var e = reduced ? 1 : Math.min(1, .12 * dt);
      ["f", "s", "w"].forEach(function (k) {
        PAL[k] = PAL[k].map(function (v, j) {
          return v + (T[k][j] - v) * e;
        });
      });
      PAL.st += (T.st - PAL.st) * e;
    }
    var day = h > 8.2 && h < 17.4, v = day ? (h - 8.2) / 9.2 : ((h + 24 - 17.4) % 24) / 14.8;
    sun = [(v - .5) * 1.7, .02 + .40 * Math.sin(Math.PI * v), day ? 1 : 2];
    body.classList.toggle("bright", PAL.f[1] > .27);
  }
  function drawSky(w, p, t) {
    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(SKY.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad.b);
    for (var i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
    var L = SKY.a("p");
    gl.enableVertexAttribArray(L);
    gl.vertexAttribPointer(L, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(SKY.u("r"), W, H);
    gl.uniform2f(SKY.u("o"), Math.round(w * FO * H / 2), .5 - Math.tan(p) * FO / 2);
    gl.uniform1f(SKY.u("t"), reduced ? 0 : t);
    gl.uniform3fv(SKY.u("fc"), PAL.f);
    gl.uniform3fv(SKY.u("sk"), PAL.s);
    gl.uniform1f(SKY.u("st"), PAL.st);
    gl.uniform3fv(SKY.u("su"), sun);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function begin(view, t, f0) {
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(M.p);
    gl.uniform2f(M.u("r"), W, H);
    gl.uniform1f(M.u("t"), reduced ? 1 : t);
    gl.uniform1f(M.u("fg"), 1);
    gl.uniform3fv(M.u("fc"), PAL.f);
    gl.uniform3fv(M.u("tw"), PAL.w);
    gl.uniformMatrix4fv(M.u("v"), false, view);
    gl.uniform1f(M.u("f0"), f0);
  }
  var S = {
    gl: gl, M: M, reduced: reduced, FO: FO, Dz: Dz, buf: buf, mul: mul, rx: rx, ry: ry, rz: rz, tr: tr, sc: sc, mesh: mesh, points: points, pj: pj,
    palette: palette, drawSky: drawSky, begin: begin,
    pal: function () {
      return PAL;
    },
    hour: function (h) {
      hourSet = h;
    },
    half: function () {
      return [Dz / FO * W / H, Dz / FO];
    },
    size: function () {
      cw = innerWidth;
      ch = innerHeight;
      small = cw < 761 && ch > cw || cw < ch * .95;
      var a = cw / ch, n = .1, f = 90;
      H = small ? Math.round(ch / 2.4) : Math.round(Math.min(340, Math.max(240, ch / 3)));
      W = Math.round(H * a);
      c.width = W;
      c.height = H;
      proj = [FO / a, 0, 0, 0, 0, FO, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
      S.W = W;
      S.H = H;
      S.cw = cw;
      S.ch = ch;
      S.small = small;
      S.proj = proj;
    },
  };
  S.size();
  return S;
};
