/* yupbash.vip: a memory card in a snowy valley.
   Everything is drawn in one small WebGL picture, scaled up so the pixels show.
   The 3D objects are in models.js, the text is in index.html. */
(function () {
  "use strict";
  var $ = function (q, e) {
      return (e || document).querySelector(q);
    },
    el = function (t, c, x) {
      var e = document.createElement(t);
      if (c) e.className = c;
      if (x != null) e.textContent = x;
      return e;
    };
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, body = document.body;
  var c = $("#gl"), gl = c.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) {
    body.classList.add("nogl");
    var hp = $('#plain [data-file="' + location.hash.slice(1).replace(/[^\w-]/g, "") + '"]');
    if (hp) hp.scrollIntoView();
    return;
  }
  body.classList.remove("plain");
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
    "varying vec3 C,Q;varying float Z;uniform float t,g,gh;uniform vec3 fc;" + DI +
      "void main(){if(gh>.5&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;vec3 k=C;if(Q.r>1.5){float a=hs(floor(gl_FragCoord.xy)+floor(t*14.)*7.13);k=vec3(a*.8+.08)*vec3(.86,.95,1.)*g;}else if(Q.g>1.5)k=vec3(1.,.72,.34)*clamp(g,.9,1.);k=mix(k,fc,Z*Z*.55+Z*.42);gl_FragColor=vec4(q15(k,gl_FragCoord.xy),1);}",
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
  var chair = buf(K3.chair.d),
    lines = buf(K3.lines().d),
    arrow = buf(K3.arrow.d),
    LT = K3.wordmark().map(function (l) {
      return {
        g: buf(l.m.d),
        d: l.m.d,
        sp: [],
        hits: 0,
        f: 0,
        fv: 0,
        dn: 0,
        x: l.x,
        w: l.w,
        caps: l.caps.map(function (q) {
          return { g: buf(q.m.d), x: q.x, y: q.y };
        }),
        cap: 1,
        y: 0,
        v: 0,
        r: 0,
        rv: 0,
      };
    }),
    world = buf(K3.world().d),
    SNB = buf(K3.ball(1, "#f4faff").d),
    quad = buf([-1, -1, 3, -1, -1, 3]);
  var F = K3.files, MINE = null;
  /* ---- his visitors' own board: 144 squares, kept in the browser ---- */
  function design(f) {
    var a = [], i, j;
    for (i = 0; i < 48; i++) for (j = 0; j < 12; j++) a.push(f(j, 47 - i));
    return a;
  }
  /* noise for the drawings: the same picture every time */
  function rnd(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  /* x runs 0 to 11 across the board, y 0 to 47 from the nose down; the colours are K3.INK */
  function sprite(rows, x, y, ink) {
    var k = (rows[y] || "")[x];
    return k && k !== "." ? ink[k] : -1;
  }
  var KOI = "...w...|..wrw..|.wrrrw.|.krrrk.|pwwrwwp|pwwwwwp|.wwrww.|.wrrrw.|..wrw..|..www..|...w...|..pwp..|.pp.pp.".split("|"),
    PINE = "...a...|...a...|..aba..|..abb..|.aabbb.|..abb..|.aabbb.|aaabbbb|...t...".split("|"),
    STAR = ".....g.....|.....g.....|....ggg....|....ggg....|ggggggggggg|.ggggggggg.|..ggggggg..|..ggggggg..|.ggggggggg.|.ggg...ggg.|gg.......gg"
      .split("|");
  var DESIGNS = [
    [
      "Peak",
      0,
      design(function (x, y) {
        if (Math.hypot(x - 7.5, y - 6) < 2.4) return x === 8 && y === 5 || x === 6 && y === 7 ? 6 : 5;
        var p = sprite(PINE, x + 1, y - 37, { a: 13, b: 0, t: 7 }), q = sprite(PINE, x - 6, y - 34, { a: 13, b: 0, t: 7 });
        if (p >= 0 || q >= 0) return Math.max(p, q);
        var m = y - 16 - Math.abs(x - 4.5) * 1.5, n = y - 21 - Math.abs(x - 10) * 1.3;
        if (y > 33 + Math.sin(x * .7) * 1.6) return (x + y * 2) % 7 ? 5 : 4;
        if (m > 0) return m < 5 + (x % 3) * 1.4 ? (x < 5 ? 5 : 4) : x < 5 ? 3 : 2;
        if (n > 0) return n < 4 + (x % 2) * 2 ? 4 : 2;
        return y < 26 && rnd(x, y) > .93 ? 5 : y > 20 || y > 14 && (x + y) % 2 ? 2 : 1;
      }),
    ],
    [
      "Koi",
      0,
      design(function (x, y) {
        var a = sprite(KOI, x - 1, y, { w: 5, r: 8, k: 0, p: 15 }),
          b = sprite(KOI, 10 - x, 30 - y, { w: 5, r: 9, k: 0, p: 11 }),
          c = sprite(KOI, x - 2, y - 35, { w: 8, r: 5, k: 0, p: 15 }),
          k = Math.max(a, b, c);
        if (a >= 0) return a;
        if (b >= 0) return b;
        if (c >= 0) return c;
        if (k >= 0) return k;
        var u = Math.hypot(x - 10, (y - 14) * .9), v = Math.hypot(x - 1, (y - 33) * .9);
        if (Math.abs(u - 3) < .5 || Math.abs(v - 3.2) < .5) return 3;
        if (Math.hypot(x - 1, y - 15) < 2 && !(x > 0 && y === 15)) return 12;
        return rnd(x * 3, y) > .94 ? 3 : 2;
      }),
    ],
    [
      "Retro",
      0,
      design(function (x, y) {
        var q = y < 19 ? Math.hypot(x - 12, y - 19) : 12 - x, k = Math.floor((q - 2.2) / 2);
        return k >= 0 && k < 4 ? [10, 9, 8, 7][k] : 11;
      }),
    ],
    [
      "Aurora",
      0,
      design(function (x, y) {
        var a = sprite(PINE, x + 2, y - 35, { a: 0, b: 0, t: 0 }),
          b = sprite(PINE, x - 3, y - 32, { a: 0, b: 0, t: 0 }),
          c = sprite(PINE, x - 8, y - 36, { a: 0, b: 0, t: 0 });
        if (a >= 0 || b >= 0 || c >= 0 || y > 42) return 0;
        var e = 24 + 5 * Math.sin(x * .55 + .6), d = e - y, s = rnd(x, 3) * 7;
        if (d > 0 && d < 15 + s) return d < 3 ? 4 : d < 8 ? 12 : d < 11 + s * .4 ? ((x + y) % 2 ? 12 : 13) : (x + y) % 2 ? 14 : 13;
        return y > 30 ? ((x + y) % 2 ? 2 : 1) : rnd(x, y) > .93 ? 5 : 1;
      }),
    ],
    [
      "Checker",
      3,
      design(function (x, y) {
        var s = y < 16 ? 2 : y < 32 ? 3 : 4;
        return y === 15 || y === 32 ? 8 : (Math.floor(x / s) + Math.floor(y / s)) % 2 ? 5 : 0;
      }),
    ],
    [
      "Waves",
      5,
      design(function (x, y) {
        for (var n = 18; n >= 0; n--) {
          var cy = n * 3 - 1, dx = ((x + .5 - (n % 2) * 4) % 8 + 8) % 8 - 4, d = Math.hypot(dx, y - cy);
          if (y <= cy + .5 && d < 4.4) return d < 1.3 ? 4 : d < 2.4 ? 3 : d < 3.4 ? 2 : 5;
        }
        return 2;
      }),
    ],
    [
      "Flames",
      8,
      design(function (x, y) {
        var h = 47 - y, best = -9;
        [[.8, 25, 2.6], [5.3, 34, 2.9], [10, 21, 2.7]].forEach(function (q) {
          var u = Math.abs(x + Math.sin(y * .28) * 1.1 - q[0]) / q[2];
          if (u < 1) best = Math.max(best, Math.min((7 + q[1] * (1 - Math.pow(u, 1.5)) - h) * .42, (1 - u) * 9));
        });
        best = Math.max(best, (9 - h) * .9);
        return best > 5.4 ? 5 : best > 3.4 ? 10 : best > 1.5 ? 9 : best > 0 ? 8 : 0;
      }),
    ],
    [
      "Snake",
      12,
      design(function (x, y) {
        var c = 5.5 + 2.7 * Math.sin(y * .3 + .9),
          d = Math.abs(x - c),
          w = y < 9 ? [0, 0, 1.2, 2.2, 3, 3.3, 3.3, 2.9, 2.5][y] : 2.9 - Math.max(0, y - 34) * .2;
        if (y < 2 && d < .7) return 8;
        if (w > 0 && d < w) {
          if (y === 5 && d > 1 && d < 2.2) return 8;
          if (d > w - 1) return 13;
          return y > 8 && Math.abs(y % 6 - 3) + d * 1.2 < 2.6 ? 10 : 12;
        }
        return 0;
      }),
    ],
    [
      "Static",
      16,
      design(function (x, y) {
        return y < 26 ? [6, 10, 4, 12, 14, 8][x >> 1] : y < 30 ? [3, 0, 14, 0, 4, 0][x >> 1] : [0, 1, 6, 5, 0, 6][rnd(x, y) * 6 | 0];
      }),
    ],
    [
      "Gold",
      24,
      design(function (x, y) {
        var s = sprite(STAR, x, y - 18, { g: 5 }), q = (y + Math.floor(Math.abs(x - 5.5)) * (y < 24 ? 1 : -1) + 60) % 10;
        if (s >= 0) return s;
        if (y > 14 && y < 32) return Math.hypot(x - 5.5, y - 23) < 8 ? 9 : 10;
        return q < 1 ? 5 : q < 2 ? 11 : q < 6 ? 10 : 9;
      }),
    ],
  ];
  try {
    var saved = localStorage.getItem("bash_board") || "";
    if (/^[0-9a-f]{576}$/.test(saved)) {
      MINE = saved.split("").map(function (k) {
        return parseInt(k, 16);
      });
    }
  } catch (e) {}
  F[1].splice(2, 0, {
    id: "my-board",
    n: "My board",
    t: "Draw it, then ride it.",
    sway: 1,
    tilt: .22,
    s: .58,
    S: 1.5,
    parts: [{ m: K3.board() }, { dec: 1, lit: 1.22, m: K3.art(MINE || DESIGNS[0][2], .042) }, {
      dec: -1,
      m: K3.print(K3.Mo(), .54, "#2f7fc0", 0, 0, -.036, 3.14159, 1.5708),
    }],
  });
  F.forEach(function (S) {
    S.forEach(function (f) {
      f.parts.concat(f.alt || []).forEach(function (p) {
        p.g = buf(p.m.d);
        p.l = 1;
      });
      f.x = f.y = f.z = 0;
      f.k = 0;
      f.cap = 1;
      f.a = Math.random() * 6;
      f.ry = -.35;
      f.rx = .3;
    });
  });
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
  var W, H, cw, ch, small, FO = 2.55, Dz = 9.2, proj;
  function size() {
    insets = [parseFloat(getComputedStyle($("#top")).paddingTop) || 0, parseFloat(getComputedStyle($("#keys")).paddingBottom) || 0];
    cw = innerWidth;
    ch = innerHeight;
    small = cw < 761 && ch > cw || cw < ch * .95;
    var a = cw / ch;
    H = small ? Math.round(ch / 2.4) : Math.round(Math.min(340, Math.max(240, ch / 3)));
    W = Math.round(H * a);
    c.width = W;
    c.height = H;
    var n = .1, f = 90;
    proj = [FO / a, 0, 0, 0, 0, FO, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
    layout();
  }
  function half() {
    return [Dz / FO * W / H, Dz / FO];
  }
  /* ---- cheat codes: arrows or swipes on the title screen. They go away with the page. ---- */
  var CH = {},
    CODE = [
      ["blizzard", "Blizzard", "dddd"],
      ["moon", "Moon gravity", "uuuu"],
      ["time", "Time warp", "rrrr"],
      ["dance", "Dancing letters", "urdl"],
      ["big", "Big board", "udud"],
      ["all", "Everything", "uuddlrlr"],
    ],
    typed = "",
    typedT = 0,
    warp = 0;
  function arrows(s) {
    return s.replace(/./g, function (q) {
      return { u: "\u2191", d: "\u2193", l: "\u2190", r: "\u2192" }[q];
    });
  }
  function press(d) {
    var e = $("#cheat"), hit = null;
    typed = (typed + d).slice(-8);
    CODE.forEach(function (k) {
      if (typed.slice(-k[2].length) === k[2]) hit = k;
    });
    clearTimeout(typedT);
    typedT = setTimeout(function () {
      typed = "";
      e.textContent = "";
    }, hit ? 2600 : 1800);
    if (!hit) {
      e.className = "";
      e.textContent = arrows(typed);
      blip({ u: 660, r: 590, l: 520, d: 440 }[d]);
      return;
    }
    typed = "";
    cheat(hit[0]);
    e.className = "on";
    e.textContent = hit[1] + (isOn(hit[0]) ? " on" : " off");
  }
  function isOn(id) {
    return id !== "all" ? !!CH[id] : CODE.every(function (k) {
      return k[0] === "all" || CH[k[0]];
    });
  }
  function cheat(id) {
    var on = !isOn(id);
    CODE.forEach(function (k) {
      if (k[0] !== "all" && (id === "all" || id === k[0])) CH[k[0]] = on;
    });
    if (on) credit("code:" + id);
    if (!CH.dance) {
      LT.forEach(function (l) {
        l.ry = 0;
      });
    }
    (on ? [523, 659, 784, 1047, 1319] : [784, 523]).forEach(function (f, i) {
      setTimeout(function () {
        blip(f);
      }, i * 80);
    });
  }
  /* ---- state: title, card, file. The address keeps it, so Back works ---- */
  var mode = "title", slot = 0, sel = 0, cur = null, bits = [], cam = { x: 0, y: 1.55, z: 12, p: 0, w: 0 }, px = 0, py = 0, part = null, drag = null;
  function cols() {
    var n = F[slot].length;
    return small ? 2 : n < 4 ? n : n === 5 || n === 6 ? 3 : 4;
  }
  function spot(i) {
    var n = F[slot].length,
      k = cols(),
      R = Math.ceil(n / k),
      h = half(),
      row = Math.min(k, n - Math.floor(i / k) * k),
      x = i % k - (row - 1) / 2,
      y = (R - 1) / 2 - Math.floor(i / k);
    return [x * Math.min(small ? 2.3 : 2.7, h[0] * 2 / (k + .35)) + (small ? 0 : .32), y * (small ? 1.4 : 2.45) + (small ? .14 : .5)];
  }
  /* the back arrow: a 3D key drawn with everything else, with a real button on top of it */
  var insets = [0, 0], AK = { h: 0, s: 0 }, smoke = [], wbits = [], mx = -1, my = -1, hov = -1;
  function arrowAt() {
    var h = half(),
      u = h[1] * 2 / ch,
      s = small ? 66 : ch < 520 ? 54 : 112,
      l = small ? 16 : ch < 520 ? 16 : 30,
      I = insets,
      y = small ? (mode === "run" || mode === "build" ? h[1] - (76 + I[0] + s / 2) * u : -h[1] + (14 + I[1] + s / 2) * u) : .5;
    return { x: -h[0] + (l + s / 2) * u, y: y, s: s * u, l: l, t: (.5 - y / h[1] * .5) * ch - s / 2, p: s };
  }
  /* touch a letter of the title and it hops, dropping its snow */
  function kick(l, p) {
    if (reduced) return;
    l.v = p;
    l.rv = (Math.random() - .5) * .045;
    if (l.cap < .3) return;
    l.caps.forEach(function (q) {
      for (var i = 0; i < (q.y > 2 ? 30 : 9); i++) {
        wbits.push([
          l.x + q.x + Math.random() * l.w * (q.y > 2 ? .8 : .4),
          q.y + Math.random() * .2,
          .2 + Math.random() * .5,
          (Math.random() - .5) * .03,
          .01 + Math.random() * .04,
          1.2 + Math.random() * 1.3,
        ]);
      }
    });
    l.cap = 0;
    blip(300 + Math.random() * 160);
  }
  /* ================= snowballs: click the title picture ================= */
  var balls = [], lamp = 1, tossed = -9999, chairs = [], rude = 0, SB = SNB, line = $("#title p"), lineWas = line.textContent;
  function poof(p, n, v, fl) {
    for (var i = 0; i < n; i++) {
      wbits.push([
        p[0] + (Math.random() - .5) * .2,
        p[1] + (Math.random() - .5) * .2,
        p[2] + Math.random() * .15,
        (Math.random() - .5) * v,
        Math.random() * v * .9,
        1.2 + Math.random() * 2,
        fl,
      ]);
    }
  }
  /* is this point of the front face really letter, or a hole in it? */
  function solid(l, x, y) {
    var d = l.d;
    for (var i = 0; i < d.length; i += 27) {
      if (d[i + 8] < .95 || d[i + 2] < .3) continue;
      var s = [0, 9, 18].map(function (a, n, q) {
        var b = q[(n + 1) % 3];
        return (d[i + b] - d[i + a]) * (y - d[i + a + 1]) - (d[i + b + 1] - d[i + a + 1]) * (x - d[i + a]);
      });
      if (s[0] >= 0 && s[1] >= 0 && s[2] >= 0) return true;
    }
    return false;
  }
  function toss(e) {
    if (balls.length > 6 || AV) return;
    var x = (e.clientX / cw * 2 - 1) * W / H / FO,
      y = (1 - e.clientY / ch * 2) / FO,
      cp = Math.cos(cam.p),
      sp = Math.sin(cam.p),
      Y = cp * y + sp,
      Z = sp * y - cp,
      C = Math.cos(cam.w),
      S = Math.sin(cam.w),
      n = Math.hypot(x, y, 1),
      d = [(C * x + S * Z) / n, Y / n, (-S * x + C * Z) / n],
      at = function (s) {
        return [cam.x + d[0] * s, cam.y + d[1] * s, cam.z + d[2] * s];
      },
      hit = null,
      s,
      p = at((.42 - cam.z) / d[2]);
    LT.forEach(function (l) {
      if (!hit && l.hits < 3 && l.f < .2 && solid(l, p[0] - l.x, p[1] + .12 - l.y)) hit = { l: l, p: p, k: "letter" };
    });
    for (s = 2; !hit && s < 78; s += .2) {
      p = at(s);
      chairs.forEach(function (q, i) {
        if (!hit && Math.hypot(p[0] - q[0], p[1] - q[1] + .4, p[2] - q[2]) < .62) hit = { c: i, p: p, k: "chair" };
      });
      if (hit) break;
      var g = K3.ht(p[0], p[2]);
      if (Math.abs(p[0] + 7.7) < 1.45 && Math.abs(p[2] + 6) < 1.25 && p[1] < ht0 + 2) hit = { p: p, k: "hut" };
      else if (Math.abs(p[0] - 4.6) < .34 && Math.abs(p[2] - .35) < .3 && p[1] < 2.3) hit = { p: p, k: "snow" };
      else if (
        K3.trees.some(function (q) {
          var h = (p[1] - q[1] - .3 * q[3]) / (2 * q[3]);
          return h > 0 && h < 1 && Math.hypot(p[0] - q[0], p[2] - q[2]) < .72 * q[3] * (1 - h);
        })
      ) hit = { p: p, k: "tree" };
      else if (p[1] < g) hit = { p: [p[0], g, p[2]], k: p[2] < -16 && g > 1.5 ? "peak" : "snow" };
      else if (p[2] < -56) break;
    }
    if (!hit) hit = { p: at(48), k: "sky" };
    hit.o = [cam.x + .7, cam.y - .95, cam.z - 1.6];
    hit.n = Math.hypot(hit.p[0] - hit.o[0], hit.p[1] - hit.o[1], hit.p[2] - hit.o[2]);
    hit.u = 0;
    balls.push(hit);
    tossed = performance.now();
    /* nobody gets up while snowballs are flying */
    LT.forEach(function (l) {
      l.dn = 0;
    });
    blip(240);
  }
  function smack(b) {
    var p = b.p, l = b.l;
    if (b.k === "letter") {
      var x = p[0] - l.x, y = p[1] + .12 - l.y;
      if (l.hits > 2 || !solid(l, x, y)) return poof(p, 20, .06, -.15);
      kick(l, .022);
      l.rv = -x * .035;
      l.hits++;
      if (l.hits > 2) credit("letter");
      l.fv += .035;
      l.sp.push([x, y, .15 + Math.random() * .08, Math.random() * 6]);
      poof(p, 26, .07, -.15);
      if (
        l.hits > 2 && LT.every(function (o) {
          return o.hits > 2;
        })
      ) {
        rude = 1;
        LT.forEach(function (o) {
          o.dn = 0;
        });
        mutter("ok, rude.");
      }
    } else if (b.k === "peak") loosen(p);
    else if (b.k !== "sky") {
      poof(p, b.k === "tree" ? 34 : 24, b.k === "tree" ? .09 : .07, p[1] - 1.2);
      if (b.k === "hut") {
        lamp = !lamp;
        credit("lamp");
      }
      if (b.k === "chair") {
        chairs[b.c][4] += .16;
        credit("chair");
      }
    }
    blip(b.k === "hut" ? 700 : 150 + Math.random() * 60);
  }
  /* three hits and a letter goes over; seven seconds after the last snowball they get back up, one after the other */
  function fall(l, dt) {
    if (l.hits > 2) {
      l.fv += .0042 * dt;
      l.f += l.fv * dt;
      if (l.f > 1.5) {
        l.f = 1.5;
        if (l.fv > .03) {
          for (var i = 0; i < 5; i++) poof([l.x + (i / 4 - .5) * l.w, .1, (l.fw ? 1 : -1) * (1.4 + Math.random())], 9, .07, -.15);
          blip(95);
        }
        l.fv = l.fv > .03 ? -l.fv * .25 : 0;
      }
      l.dn += dt;
      if (l.dn > 420 + LT.indexOf(l) * 16) {
        l.hits = l.dn = 0;
        l.sp = [];
        if (rude) {
          rude = 0;
          mutter(lineWas);
        }
      }
    } else {
      l.fv += (-l.f * .02 - l.fv * .19) * dt;
      l.f += l.fv * dt;
    }
  }
  /* ================= ten snowballs on a mountain and it all comes down =================
     T counts the frames: the slide runs to the camera, buries it, slips off the glass,
     then the letters jump out of the snow one by one */
  var AV = null, peakHits = 0, quake = 0, lineT = 0, AT = { hit: 165, full: 215, clear: 250, jump: 300 };
  function mutter(s, ms) {
    line.textContent = s;
    clearTimeout(lineT);
    if (ms) {
      lineT = setTimeout(function () {
        line.textContent = rude ? "ok, rude." : lineWas;
      }, ms);
    }
  }
  function standUp() {
    LT.forEach(function (l) {
      l.hits = l.dn = 0;
      l.sp = [];
    });
    if (rude) mutter(lineWas);
    rude = 0;
  }
  function loosen(p) {
    peakHits++;
    poof([p[0], p[1] + .5, p[2] + 1], 34, .2, p[1] - 2);
    wbits.slice(-34).forEach(function (w) {
      w[5] *= 3;
    });
    if (peakHits === 5) {
      quake = .5;
      rumble(1, .12);
      mutter("did you hear that?", 2600);
    } else if (peakHits === 8) {
      quake = 1;
      rumble(1.6, .2);
      mutter("maybe stop.", 2600);
    } else if (peakHits > 9) slide(p);
  }
  function rumble(s, v) {
    if (!snd || !ac) return;
    var n = ac.sampleRate * s | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), o = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    o.buffer = b;
    f.type = "lowpass";
    f.frequency.setValueAtTime(90, t);
    f.frequency.linearRampToValueAtTime(420, t + s * .75);
    f.frequency.linearRampToValueAtTime(60, t + s);
    g.gain.setValueAtTime(.001, t);
    g.gain.linearRampToValueAtTime(v, t + s * .75);
    g.gain.linearRampToValueAtTime(.001, t + s);
    o.connect(f);
    f.connect(g);
    g.connect(ac.destination);
    o.start(t);
  }
  function slide(p) {
    peakHits = 0;
    AV = { T: reduced ? AT.hit : 0, p: p, lumps: [], dust: [], splats: [], done: 0, lamp: lamp };
    var i, x, y, c = $("#bury"), w = c.width = W, h = c.height = H, G = Math.max(9, H / 17), r = Math.random;
    if (!reduced) {
      for (i = 0; i < 96; i++) AV.lumps.push([r() * .62, (r() - .5) * 17, .3 + r() * .75, r() * 6, .7 + r() * .7]);
    }
    /* what lands on the glass: one lump per cell, the lowest first, so that no hole is left */
    for (y = G / 2; y < h + G; y += G) {
      for (x = G / 2; x < w + G; x += G) {
        AV.splats.push([x + (r() - .5) * G, y + (r() - .5) * G, G * (.85 + r() * r() * 1.5), (1 - y / h) * .4 + r() * .6, r() * 2 | 0]);
      }
    }
    AV.splats.sort(function (a, b) {
      return a[3] - b[3];
    });
    c.hidden = false;
    c.style.opacity = reduced ? 0 : 1;
    rumble(3.6, .5);
    mutter("oh no.");
  }
  function snowTone(k) {
    return "rgb(" + [[240, 247, 253], [221, 234, 245], [199, 217, 233], [174, 197, 219]][k].map(function (v, i) {
      return Math.round(v * Math.min(1, PAL.w[i] * .8 + .2));
    }) + ")";
  }
  /* one lump on the glass, cut in facets like everything else here, lit from the top left */
  function lump(x, X, Y, r, k) {
    var P = [], n = 7, i, a0 = Math.random() * 6;
    for (i = 0; i < n; i++) {
      var a = a0 + i / n * 6.2832, q = r * (.82 + Math.random() * .36);
      P.push([X + Math.cos(a) * q, Y + Math.sin(a) * q]);
    }
    function fill(Q, c) {
      x.fillStyle = x.strokeStyle = snowTone(c);
      x.beginPath();
      Q.forEach(function (p, i) {
        x[i ? "lineTo" : "moveTo"](p[0], p[1]);
      });
      x.closePath();
      x.fill();
      x.stroke();
    }
    fill(P, 2);
    var T = P.map(function (p) {
      return [X - r * .12 + (p[0] - X) * .48, Y - r * .16 + (p[1] - Y) * .48];
    });
    P.forEach(function (p, i) {
      var q = P[(i + 1) % n], l = ((p[0] + q[0]) / 2 - X) * .55 + ((p[1] + q[1]) / 2 - Y) * .85;
      fill([p, q, T[(i + 1) % n], T[i]], l < -r * .45 ? 0 : l < r * .2 ? 1 : l < r * .62 ? 2 : 3);
    });
    fill(T, k);
  }
  /* the world under the snow: letters gone, light out, lift shaken */
  function wreck() {
    LT.forEach(function (l, i) {
      l.hits = l.dn = l.f = l.fv = l.r = l.rv = l.v = l.cap = 0;
      l.fw = 0;
      l.sp = [];
      if (reduced) return;
      l.y = -3.4;
      l.wait = AT.jump - AT.full + i * 17;
    });
    rude = 0;
    balls = [];
    wbits = [];
    lamp = 0;
    body.classList.add("buried");
    mutter(lineWas);
  }
  function avEnd() {
    if (!AV) return;
    if (AV.T < AT.full) wreck();
    LT.forEach(function (l) {
      if (l.wait) l.wait = l.y = 0;
    });
    lamp = AV.lamp;
    AV = null;
    quake = 0;
    $("#bury").hidden = true;
    body.classList.remove("buried");
  }
  function drawSlide(dt, view) {
    var c = $("#bury"), x = c.getContext("2d"), T0 = AV.T, T = AV.T += dt, w = c.width, h = c.height, i;
    if (T < AT.hit + 20 && !reduced) {
      var u = Math.pow(T / AT.hit, 1.8), front = -99, zc = cam.z + 1.5;
      quake = Math.max(quake, .35 + u * 1.5);
      gl.useProgram(M.p);
      gl.uniform1f(M.u("fg"), 1);
      AV.lumps.forEach(function (l) {
        var k = Math.min(1.1, u * 1.36 - l[0]);
        if (k <= 0) return;
        var z = AV.p[2] + (zc - AV.p[2]) * k, X = AV.p[0] + (cam.x + l[1] - AV.p[0]) * Math.pow(k, .75), a = T * .13 * l[4] + l[3], s = l[2] * (.75 + k * .75);
        if (z > front) front = z;
        if (z > cam.z - 3.6 - s) return;
        var y = Math.max(K3.ht(X, z), -.4) + s * .4 + Math.abs(Math.sin(a * 1.3)) * .5;
        mesh(SNB, mul(tr(X, y, z), mul(mul(rx(a), rz(l[3])), sxyz(s * 1.1, s * .85, s))), .95, .5);
        if (Math.random() < .8 * dt && AV.dust.length < 420) {
          AV.dust.push([X + (Math.random() - .5) * 2, y + Math.random() * .8, z - Math.random() * 2, .012 + Math.random() * .04, 2.5 + Math.random() * 3.5, 1]);
        }
      });
      gl.uniform1f(M.u("fg"), 0);
      /* it takes everything on its way */
      if (front > -6) lamp = 0;
      chairs.forEach(function (q) {
        if (front > q[2] && front < q[2] + 6) q[4] += .012 * dt;
      });
      LT.forEach(function (l, i) {
        if (front < -1.2 + i % 2 * .9 || l.hits > 2) return;
        kick(l, .05);
        l.hits = 3;
        l.fw = 1;
        l.fv = .05;
      });
    }
    var o = [];
    for (i = AV.dust.length; i--;) {
      var d = AV.dust[i];
      d[1] += d[3] * dt;
      d[2] += .05 * dt;
      d[5] -= .017 * dt;
      if (d[5] <= 0) AV.dust.splice(i, 1);
      else if (d[2] < cam.z - 4.5) o.push(d[0], d[1], d[2], d[4] * Math.sqrt(d[5]));
    }
    points(
      o,
      view,
      H * .07,
      PAL.w.map(function (v, i) {
        return [.9, .95, 1][i] * Math.min(1, v * .75 + .1);
      }),
    );
    if (reduced) c.style.opacity = T < AT.full ? Math.min(1, (T - AT.hit) / 25) : Math.max(0, 1 - (T - AT.clear) / 40);
    /* the glass fills up */
    if (T > AT.hit - 24 && T0 < AT.full) {
      var v = reduced ? 2 : (T - AT.hit + 24) / 62;
      while (AV.done < AV.splats.length && AV.splats[AV.done][3] < v) {
        var s = AV.splats[AV.done++], r = s[2];
        lump(x, s[0], s[1], r, s[4]);
      }
      if (T >= AT.full) {
        /* any hole left is closed from behind */
        x.globalCompositeOperation = "destination-over";
        x.fillStyle = snowTone(1);
        x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = "source-over";
        wreck();
        AV.all = document.createElement("canvas");
        AV.all.width = w;
        AV.all.height = h;
        AV.all.getContext("2d").drawImage(c, 0, 0);
        AV.cols = [];
        for (i = 0; i < w; i += 3) AV.cols.push(Math.sin(i * .035 + 1) * 8 + Math.sin(i * .11) * 3.5 + Math.random() * 2.5);
      }
    }
    /* and slips off, in strips */
    if (T > AT.clear && !reduced && !c.hidden) {
      var left = 0;
      x.clearRect(0, 0, w, h);
      AV.cols.forEach(function (q, n) {
        var k = Math.max(0, T - AT.clear - 14 - q), y = k * k * .045 + Math.min(1, (T - AT.clear) / 14) * 3 | 0;
        if (y >= h) return;
        left = 1;
        x.drawImage(AV.all, n * 3, 0, 3, h, n * 3, y, 3, h);
        x.fillStyle = snowTone(0);
        x.fillRect(n * 3, y, 3, 2);
      });
      if (!left) c.hidden = true;
    }
    if (T > AT.jump + 90 || reduced && T > AT.clear + 40) avEnd();
  }
  function sxyz(x, y, z) {
    return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  }
  function drawBalls(dt) {
    for (var i = balls.length; i--;) {
      var b = balls[i], u = b.u += dt / (13 + b.n * .95);
      if (u >= 1) {
        balls.splice(i, 1);
        smack(b);
        continue;
      }
      var q = b.o.map(function (v, j) {
        return v + (b.p[j] - v) * u;
      });
      q[1] += b.n * .3 * u * (1 - u);
      mesh(SB, mul(tr(q[0], q[1], q[2]), mul(rx(-u * 9), sc(.17))), 1.15, 1);
    }
  }
  function arrowCss() {
    var A = arrowAt();
    return "left:" + A.l + "px;top:" + A.t + "px;width:" + A.p + "px;height:" + A.p + "px";
  }
  function layout() {
    $("#back").style.cssText = arrowCss();
    var h = half();
    $("#files").textContent = "";
    F[slot].forEach(function (f, i) {
      var b = el("button"), p = spot(i);
      b.setAttribute("aria-label", f.n);
      b.style.cssText = "left:" + (p[0] / h[0] * .5 + .5) * cw + "px;top:" + (.5 - p[1] / h[1] * .5) * ch + "px;width:" + (small ? 40 : 20) +
        "vw;height:" + (small ? 19 : 33) + "vh";
      b.onpointermove = function (e) {
        if (e.pointerType === "mouse" && (e.clientX !== mx || e.clientY !== my) && document.activeElement !== b) b.focus({ preventScroll: true });
      };
      b.onfocus = function () {
        pick(i);
      };
      b.onclick = function () {
        pick(i);
        go(f.id);
      };
      $("#files").append(b);
    });
    document.querySelectorAll("[data-slot]").forEach(function (b) {
      b.setAttribute("aria-selected", +b.dataset.slot === slot);
    });
  }
  function burst(f, n) {
    if (reduced) return;
    for (var i = 0; i < n; i++) {
      bits.push([
        f.x + (Math.random() - .5) * 1.1,
        f.y + .35 + Math.random() * .35,
        (Math.random() - .5) * .7,
        (Math.random() - .5) * .05,
        Math.random() * .05,
        1.2 + Math.random(),
      ]);
    }
  }
  function pick(i) {
    var f = F[slot][i];
    if (!f) return;
    if (i !== sel || !f.on) {
      sel = i;
      F[slot].forEach(function (o) {
        o.on = o === f;
      });
      if (mode === "card") {
        if (f.cap > .4) burst(f, 26);
        blip(520 + i * 28);
      }
    }
    $("#info h2").textContent = f.n;
    $("#info p").textContent = f.t;
  }
  function go(h) {
    location.hash = h;
  }
  /* addresses of the old site that people may still have */
  var OLD = { socials: "card", contact: "card", faq: "about", "geng-fi": "github" };
  function route() {
    var h = location.hash.slice(1), f = null;
    h = OLD[h] || h;
    var had = GIFT;
    GIFT = h.indexOf("board=") ? null : unpack(h.slice(6));
    if (GIFT) h = "my-board";
    else if (h.indexOf("board=") === 0) h = "slot2";
    SGIFT = h.indexOf("slope=") ? null : unslope(h.slice(6));
    if (SGIFT) h = "my-slope";
    else if (h.indexOf("slope=") === 0) h = "slot2";
    var ride = h === "slope-ride";
    if (ride) {
      h = "my-slope";
      OWN = OWN || { o: SLOPE.o, best: SLOPE.best, from: h };
    } else OWN = null;
    if (h === "race") {
      race = 1;
      h = "drop-in";
    }
    if (h !== "drop-in") GUEST = null;
    if (had && !GIFT) {
      wear(
        F[1].filter(function (o) {
          return o.id === "my-board";
        })[0],
        MINE || DESIGNS[0][2],
      );
    }
    F.forEach(function (S, s) {
      S.forEach(function (o, i) {
        if (o.id === h) {
          f = o;
          if (slot !== s) {
            slot = s;
            layout();
          }
          sel = i;
        }
      });
    });
    if (h === "slot2" && slot !== 1) {
      slot = 1;
      sel = 0;
      layout();
    }
    if (h === "card" && slot !== 0) {
      slot = 0;
      sel = 0;
      layout();
    }
    var was = mode;
    mode = f ? (f.id === "drop-in" || ride ? "run" : f.id === "my-slope" && !SGIFT ? "build" : "file") : h ? "card" : "title";
    cur = mode === "file" ? f : null;
    part = null;
    ["title", "open", "run", "build"].forEach(function (k) {
      body.classList.toggle(k, mode === (k === "open" ? "file" : k));
    });
    if (mode === "run") runStart();
    else if (RUN) runStop();
    if (mode === "build") edStart();
    else edStop();
    $("#back").style.cssText = arrowCss();
    $("#file").hidden = mode !== "file";
    $("#back").hidden = mode === "title";
    $(".hint").textContent = mode === "title"
      ? "Click the picture to throw a snowball"
      : mode === "card"
      ? "Arrows to move, Enter to open"
      : mode === "run" || mode === "build"
      ? ""
      : "Drag the object to turn it";
    if (was !== mode) {
      avEnd();
      if (mode === "title") standUp();
    }
    if (was === "title" && mode === "card") {
      LT.forEach(function (l, i) {
        setTimeout(function () {
          kick(l, .05 + Math.random() * .03);
        }, i * 45);
      });
    }
    if (mode === "card") {
      pick(sel);
      if ((was === "file" || was === "run" || was === "build") && !small) {
        var b = $("#files").children[sel];
        b && b.focus({ preventScroll: true });
      }
    }
    if (mode === "file") {
      if (slot === 0) credit("file:" + f.id);
      f.on = 1;
      f.ry = f.sway ? .2 : -.45;
      f.rx = .28;
      if (f.cap > .3) burst(f, 40);
      show(f);
      blip(780);
      setTimeout(function () {
        blip(1040);
      }, 70);
    } else if (was !== "title" && mode !== "title") blip(360);
  }
  function back() {
    if (mode === "run" && OWN) return go(OWN.from);
    go(mode === "file" || mode === "run" || mode === "build" ? (slot ? "slot2" : "card") : "");
  }
  /* ---- file contents ---- */
  function cmd(s) {
    var p = el("p", "cmd"), b = el("b", "", "bash@peak:~$");
    p.append(b, " " + s);
    return p;
  }
  function para(t) {
    return el("p", "", t);
  }
  function link(t, to) {
    var a = el("a", "go two", t), p = el("p");
    a.href = to;
    p.append(a);
    return p;
  }
  /* the text of a file is in index.html (#plain); a few files do more than show it */
  function text(b, id) {
    var s = $('#plain [data-file="' + id + '"]');
    if (s) {
      [].slice.call(s.children, 1).forEach(function (n) {
        b.append(n.cloneNode(true));
      });
    }
  }
  var VIEW = {
    setup: function (b) {
      var all = b.querySelectorAll("[data-part]");
      all.forEach(function (k) {
        k.onmouseenter = k.onfocus = k.onclick = function () {
          part = k.dataset.part;
          all.forEach(function (o) {
            o.classList.toggle("on", o === k);
          });
          blip(600);
        };
      });
    },
    /* tools/add-video.py fills videos.json; while it is empty the TV only shows static */
    videos: function (b) {
      fetch("/assets/videos/videos.json").then(function (r) {
        return r.json();
      }).then(function (v) {
        v = v.filter(function (o) {
          return /^https:\/\/www\.tiktok\.com\//.test(o.url);
        });
        if (!v.length || !b.contains(none)) return;
        var u = el("ul", "links");
        v.forEach(function (o) {
          var a = el("a", "", o.title), l = el("li");
          a.href = o.url;
          a.target = "_blank";
          a.rel = "noopener";
          l.append(a);
          u.append(l);
        });
        none.replaceWith(u);
      }).catch(function () {});
      var none = $(".none", b);
    },
    cheats: function (b) {
      var u = el("ul", "parts codes"), rows = [];
      function show() {
        rows.forEach(function (q) {
          var on = isOn(q[0]);
          q[1].classList.toggle("on", on);
          q[1].setAttribute("aria-pressed", on);
          q[1].lastChild.textContent = on ? "on" : "off";
        });
      }
      CODE.forEach(function (k) {
        var li = el("li"), q = el("button");
        if (!knows(k[0])) {
          li.className = "lock";
          li.append(el("span", "", k[1]), el("span", "", WAY[k[0]]));
          return u.append(li);
        }
        q.append(el("span", "", k[1]), el("span", "", arrows(k[2])), el("span"));
        q.onclick = function () {
          cheat(k[0]);
          show();
        };
        rows.push([k[0], q]);
        li.append(q);
        u.append(li);
      });
      show();
      b.append(
        cmd("cat cheats.txt"),
        para(!rows.length
          ? "All locked. The Save file teaches them, one by one."
          : coarse
          ? "Swipe them on the title screen, or tap one here."
          : "Type them on the title screen, or click one here."),
        u,
      );
      if (knows("moon") || knows("big")) b.append(para("With Moon gravity or Big board, your score is not kept."));
      if (rows.length < CODE.length) b.append(link("Save file", "#save"));
    },
    email: function (b) {
      var k = $(".copy", b);
      k.onclick = function () {
        navigator.clipboard.writeText(k.dataset.copy).then(function () {
          k.textContent = "Copied";
        }, function () {
          k.textContent = "Copy failed";
        });
      };
    },
    corrupted: function (b, f) {
      if (f.fixed) return found(b);
      var k = el("button", "go", "Repair"), g = el("div", "pbar"), i = el("i"), t = para("This file is damaged. Try to repair it?");
      g.append(i);
      b.append(cmd("cat ???"), t, k);
      k.onclick = function () {
        k.replaceWith(g);
        t.textContent = "Reading sectors...";
        var n = 0,
          id = setInterval(function () {
            if (cur !== f) return clearInterval(id);
            n += Math.random() * 9;
            f.shake = 1;
            i.style.width = Math.min(100, n) + "%";
            blip(180 + n * 6);
            if (n >= 100) {
              clearInterval(id);
              f.shake = 0;
              repaired(f);
              credit("fixed");
              try {
                localStorage.setItem("bash_found", 1);
              } catch (e) {}
              burst(f, 60);
              show(f);
            }
          }, reduced ? 20 : 110);
      };
    },
    mines: function (b) {
      mines(b);
    },
  };
  function rideBoard() {
    var a = GUEST || MINE;
    if (!a && !RM.own) return;
    RM.own = !!a;
    gl.deleteBuffer(RM.board.b);
    RM.board = buf(
      K3.print(
        a ? K3.Mo().put(K3.board(), 0, 0, 0, 1).put(K3.art(a, .06), 0, 0, 0, 1) : K3.deck(K3.board(), .06),
        .54,
        "#2f7fc0",
        0,
        0,
        -.062,
        3.14159,
        1.5708,
      ).d,
    );
  }
  /* a flat picture of a drawing, k pixels per square, nose to the right */
  function inside(i, j, k) {
    return Math.abs((j + .5) / k - 6) * .055 < K3.half(-1.455 + (i + .5) / k * .060625);
  }
  function flatBoard(x, a, k) {
    for (var i = 0; i < 48 * k; i++) {
      for (var j = 0; j < 12 * k; j++) {
        var on = inside(i, j, k), rim = on && k > 2 && !(inside(i - 1, j, k) && inside(i + 1, j, k) && inside(i, j - 1, k) && inside(i, j + 1, k));
        x.fillStyle = rim ? "#aab4c2" : on ? K3.INK[a[(i / k | 0) * 12 + (j / k | 0)]] : "#0b0d10";
        x.fillRect(i, j, 1, 1);
      }
    }
  }
  var INKN = [
    "black",
    "night",
    "deep blue",
    "blue",
    "ice",
    "white",
    "grey",
    "wine",
    "red",
    "orange",
    "yellow",
    "cream",
    "green",
    "forest",
    "purple",
    "pink",
  ];
  /* ---- a board in a link: everything is in the address, nothing is sent anywhere ---- */
  var GIFT = null, GUEST = null;
  function flip(a) {
    return a.map(function (_, i) {
      return a[(i % 48) * 12 + (i / 48 | 0)];
    });
  }
  function pack(a) {
    var known = -1;
    DESIGNS.forEach(function (D, i) {
      if (D[2].join() === a.join()) known = i;
    });
    if (known >= 0) return "d" + known;
    function runs(q) {
      var o = [], i = 0, n;
      while (i < 576) {
        for (n = 1; n < 16 && q[i + n] === q[i];) n++;
        o.push(q[i] << 4 | n - 1);
        i += n;
      }
      return o;
    }
    var raw = [], best;
    for (var i = 0; i < 576; i += 2) raw.push(a[i] << 4 | a[i + 1]);
    best = [["a", runs(a)], ["b", runs(flip(a))], ["c", raw]].sort(function (x, y) {
      return x[1].length - y[1].length;
    })[0];
    return best[0] + btoa(String.fromCharCode.apply(null, best[1])).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
  }
  function unpack(s) {
    var o = [], d;
    if (s[0] === "d") return (d = DESIGNS[+s.slice(1)]) ? d[2].slice() : null;
    if (!/^[abc][\w-]{4,800}$/.test(s)) return null;
    try {
      d = atob(s.slice(1).replace(/-/g, "+").replace(/_/g, "/"));
    } catch (e) {
      return null;
    }
    for (var i = 0; i < d.length && o.length <= 576; i++) {
      var v = d.charCodeAt(i);
      if (s[0] === "c") o.push(v >> 4, v & 15);
      else for (var n = (v & 15) + 1; n--;) o.push(v >> 4);
    }
    if (o.length !== 576) return null;
    return s[0] === "b"
      ? o.map(function (_, i) {
        return o[(i % 12) * 48 + (i / 12 | 0)];
      })
      : o;
  }
  function wear(f, a) {
    gl.deleteBuffer(f.parts[1].g.b);
    f.parts[1].g = buf(K3.art(a, .042).d);
  }
  function gift(b, f) {
    var a = GIFT,
      cv = el("canvas", "paint"),
      ride = el("button", "go", "Ride it"),
      keep = el("button", "go two", "Keep it"),
      own = el("button", "go two", "Paint mine");
    cv.width = 480;
    cv.height = 120;
    cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", "The board you were sent");
    flatBoard(cv.getContext("2d"), a, 10);
    wear(f, a);
    ride.onclick = function () {
      GUEST = a;
      go("drop-in");
    };
    keep.onclick = function () {
      MINE = a.slice();
      try {
        localStorage.setItem(
          "bash_board",
          MINE.map(function (k) {
            return k.toString(16);
          }).join(""),
        );
      } catch (e) {}
      go("my-board");
    };
    own.onclick = function () {
      go("my-board");
    };
    var p = el("p");
    p.append(ride, keep, own);
    b.append(cmd("open board.gift"), para("Someone painted you a board."), cv);
    if (MINE) b.append(para("Keeping it replaces the one you painted."));
    b.append(p);
  }
  VIEW["my-board"] = function (b, f) {
    if (GIFT) return gift(b, f);
    var a = (MINE || DESIGNS[0][2]).slice(),
      got = Object.keys(learnt).length,
      ink = 8,
      wide = 2,
      at = null,
      cur = [24, 5],
      cv = el("canvas", "paint"),
      x = cv.getContext("2d"),
      pal = el("div", "inks"),
      set = el("div", "decks"),
      ride = el("button", "go", "Ride it"),
      wipe = el("button", "go two", "Clear"),
      brush = el("button", "go two", "Brush: big"),
      send = el("button", "go two", "Share");
    cv.width = 480;
    cv.height = 120;
    cv.tabIndex = 0;
    cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", "Your board. Arrows move, Space paints.");
    function draw(save) {
      flatBoard(x, a, 10);
      x.fillStyle = "rgba(11,13,16,.2)";
      for (var i = 1; i < 48; i++) x.fillRect(i * 10, 0, 1, 120);
      for (i = 1; i < 12; i++) x.fillRect(0, i * 10, 480, 1);
      if (document.activeElement === cv && !at) {
        x.strokeStyle = "#ffffff";
        x.lineWidth = 3;
        x.strokeRect(cur[0] * 10 + 1, cur[1] * 10 + 1, wide * 10, wide * 10);
      }
      var P = f.parts[1];
      gl.deleteBuffer(P.g.b);
      P.g = buf(K3.art(a, .042).d);
      if (!save) return;
      MINE = a.slice();
      try {
        localStorage.setItem(
          "bash_board",
          MINE.map(function (k) {
            return k.toString(16);
          }).join(""),
        );
      } catch (e) {}
      credit("board");
    }
    function cell(e) {
      var r = cv.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * 48, (e.clientY - r.top) / r.height * 12];
    }
    function set1(X, Y) {
      var ch = 0;
      for (var i = 0; i < wide; i++) {
        for (var j = 0; j < wide; j++) {
          var u = X + i, v = Y + j;
          if (u < 0 || u > 47 || v < 0 || v > 11 || a[u * 12 + v] === ink) continue;
          a[u * 12 + v] = ink;
          ch = 1;
        }
      }
      return ch;
    }
    function dab(p) {
      var n = at ? Math.ceil(Math.hypot(p[0] - at[0], p[1] - at[1]) * 2) || 1 : 1, q = at || p, ch = 0, o = (wide - 1) / 2;
      for (var i = 1; i <= n; i++) ch |= set1(Math.floor(q[0] + (p[0] - q[0]) * i / n - o), Math.floor(q[1] + (p[1] - q[1]) * i / n - o));
      at = p;
      if (ch) {
        draw(1);
        blip(420 + ink * 25);
      }
    }
    cv.onpointerdown = function (e) {
      cv.setPointerCapture(e.pointerId);
      at = null;
      dab(cell(e));
    };
    cv.onpointermove = function (e) {
      if (at) dab(cell(e));
    };
    cv.onpointerup = cv.onpointercancel = function () {
      at = null;
    };
    cv.onkeydown = function (e) {
      var d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (!d && e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      e.stopPropagation();
      if (d) cur = [Math.max(0, Math.min(48 - wide, cur[0] + d[0])), Math.max(0, Math.min(12 - wide, cur[1] + d[1]))];
      else set1(cur[0], cur[1]);
      draw(!d);
    };
    cv.onfocus = cv.onblur = function () {
      draw();
    };
    K3.INK.forEach(function (k, i) {
      var q = el("button");
      q.style.background = k;
      q.setAttribute("aria-label", INKN[i]);
      q.setAttribute("aria-pressed", i === ink);
      q.onclick = function () {
        ink = i;
        [].forEach.call(pal.children, function (o, n) {
          o.setAttribute("aria-pressed", n === i);
        });
        blip(420 + i * 25);
      };
      pal.append(q);
    });
    DESIGNS.forEach(function (D) {
      var q = el("button"), m = el("canvas"), ok = got >= D[1];
      m.width = 96;
      m.height = 24;
      flatBoard(m.getContext("2d"), D[2], 2);
      q.append(m, el("span", "", ok ? D[0] : D[1] + " tricks"));
      q.disabled = !ok;
      if (!ok) q.title = D[0] + ": find " + D[1] + " tricks in Drop in, you have " + got;
      q.onclick = function () {
        a = D[2].slice();
        draw(1);
        blip(640);
      };
      set.append(q);
    });
    ride.onclick = function () {
      go("drop-in");
    };
    wipe.onclick = function () {
      a = a.map(function () {
        return 5;
      });
      draw(1);
    };
    brush.onclick = function () {
      wide = wide === 2 ? 1 : 2;
      brush.textContent = "Brush: " + (wide === 2 ? "big" : "small");
    };
    var end = el("p");
    send.onclick = function () {
      share(send, "/#board=" + pack(a), "I painted you a board.");
    };
    end.append(ride, send, brush, wipe);
    b.append(cmd("paint my-board"), cv, pal, set, end);
    draw();
  };
  function repaired(f) {
    f.fixed = 1;
    f.t = "You were not supposed to find this.";
    f.n = "BASH Addiction";
  }
  function found(b) {
    var a = el("a", "go", "Open it");
    a.href = "/cases/";
    b.append(para("You were not supposed to find this."), para("BASH Addiction: a CS2 case simulator with the real odds and fake money."), a);
  }
  try {
    if (localStorage.getItem("bash_found")) repaired(F[1][0]);
  } catch (e) {}
  var typing = 0;
  function show(f) {
    var h = $(".panel h2"), b = $(".panel .body");
    h.textContent = "";
    h.append(el("i", "", "~/"), f.fixed ? "bash-addiction" : GIFT ? "a-board-for-you" : SGIFT ? "a-slope-for-you" : f.id);
    b.textContent = "";
    text(b, f.id);
    if (VIEW[f.id]) VIEW[f.id](b, f);
    clearInterval(typing);
    b.classList.remove("wait");
    var q = $(".cmd", b);
    if (q && !reduced) {
      var T = q.lastChild, s = T.data, i = 1;
      T.data = " ";
      b.classList.add("wait");
      typing = setInterval(function () {
        T.data = s.slice(0, ++i);
        if (i >= s.length) {
          clearInterval(typing);
          b.classList.remove("wait");
        }
      }, 22);
    }
    var p = $(".panel");
    p.style.animation = "none";
    p.offsetWidth;
    p.style.animation = "";
  }
  function mines(b) {
    var N = 8,
      B = 10,
      cell,
      on,
      left,
      g = el("div", "mines"),
      s = para(""),
      r = el("button", "go two", "New game"),
      fl = el("button", "go two", "Flag: off"),
      flag = false;
    var bar = el("div", "bar");
    bar.append(s, fl, r);
    b.append(bar, g);
    fl.onclick = function () {
      flag = !flag;
      fl.textContent = "Flag: " + (flag ? "on" : "off");
    };
    r.onclick = start;
    function nb(i, f) {
      var x = i % N, y = i / N | 0;
      for (var a = -1; a < 2; a++) for (var d = -1; d < 2; d++) if ((a || d) && x + a >= 0 && x + a < N && y + d >= 0 && y + d < N) f(i + a + d * N);
    }
    function msg() {
      s.textContent = on === 2 ? "boom" : on === 3 ? "gg" : (B - cell.filter(function (q) {
        return q.f;
      }).length) + " mines";
    }
    function start() {
      cell = [];
      on = 0;
      left = N * N - B;
      g.textContent = "";
      for (var i = 0; i < N * N; i++) {
        (function (i) {
          var e = el("button");
          cell.push({ e: e });
          e.setAttribute("aria-label", "Row " + ((i / N | 0) + 1) + ", column " + (i % N + 1));
          e.onclick = function () {
            hit(i);
          };
          e.oncontextmenu = function (v) {
            v.preventDefault();
            mark(i);
          };
          g.append(e);
        })(i);
      }
      msg();
    }
    function mark(i) {
      var q = cell[i];
      if (on > 1 || q.r) return;
      q.f = !q.f;
      q.e.textContent = q.f ? "!" : "";
      q.e.className = q.f ? "f" : "";
      msg();
    }
    function hit(i) {
      var q = cell[i];
      if (on > 1 || q.r) return;
      if (flag) return mark(i);
      if (q.f) return;
      if (!on) {
        on = 1;
        var safe = {};
        safe[i] = 1;
        nb(i, function (j) {
          safe[j] = 1;
        });
        for (var n = 0; n < B;) {
          var j = Math.random() * N * N | 0;
          if (safe[j] || cell[j].m) continue;
          cell[j].m = 1;
          n++;
        }
      }
      if (q.m) {
        on = 2;
        cell.forEach(function (o) {
          if (o.m) {
            o.e.className = "r m";
            o.e.textContent = "*";
          }
        });
        blip(90);
        return msg();
      }
      open(i);
      if (!left) {
        on = 3;
        credit("mines");
      }
      blip(500);
      msg();
    }
    function open(i) {
      var q = cell[i];
      if (q.r || q.f) return;
      q.r = 1;
      left--;
      var n = 0;
      nb(i, function (j) {
        if (cell[j].m) n++;
      });
      q.e.className = "r";
      q.e.textContent = n || "";
      if (!n) nb(i, open);
    }
    start();
  }
  /* ---- sound: on, unless it was turned off on an earlier visit. A browser only lets it play from the first tap or key ---- */
  var ac = null, snd = true;
  try {
    snd = localStorage.getItem("bash_snd") !== "0";
  } catch (e) {}
  function wake(e) {
    var A = window.AudioContext || window.webkitAudioContext, p;
    if (!snd || !A || e && e.type === "pointerdown" && e.pointerType !== "mouse") return;
    if (!ac) ac = new A();
    if (ac.state !== "running" && (p = ac.resume()) && p.catch) p.catch(function () {});
  }
  ["pointerdown", "pointerup", "touchend", "keydown", "click"].forEach(function (k) {
    addEventListener(k, wake, true);
  });
  function sndUI() {
    $("#snd").textContent = "Sound " + (snd ? "on" : "off");
    $("#snd").setAttribute("aria-pressed", snd);
  }
  sndUI();
  function blip(f) {
    if (!snd || !ac) return;
    var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = "triangle";
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.18, t + .05);
    g.gain.setValueAtTime(.09, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + .16);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + .17);
  }
  $("#snd").onclick = function () {
    snd = !snd;
    wake();
    sndUI();
    try {
      localStorage.setItem("bash_snd", snd ? 1 : 0);
    } catch (e) {}
    if (snd) {
      [523, 659, 784, 1047].forEach(function (f, i) {
        setTimeout(function () {
          blip(f);
        }, i * 90);
      });
    }
  };
  /* ---- input ---- */
  $("#home").append(K3.logo());
  document.querySelectorAll("[data-slot]").forEach(function (b) {
    b.prepend(K3.card());
  });
  $("#home").onclick = function () {
    go("");
  };
  $("#start").onclick = function () {
    go("card");
  };
  $("#back").onclick = back;
  document.querySelectorAll("[data-slot]").forEach(function (b) {
    b.onclick = function () {
      go(+b.dataset.slot ? "slot2" : "card");
    };
  });
  addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape" && mode !== "title") return back();
    if (mode === "run") return runKey(e);
    if (mode === "build") return edKey(e);
    if (mode === "file") {
      var G = e.target.closest && e.target.closest(".mines"), st = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 8, ArrowUp: -8 }[e.key];
      if (G && st) {
        e.preventDefault();
        var B = G.children, ix = [].indexOf.call(B, e.target) + st;
        if (B[ix]) B[ix].focus();
        return;
      }
      if (G && e.key === "f") {
        e.target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "Backspace") {
        e.preventDefault();
        return back();
      }
    }
    if (mode === "title" && (e.key === "Enter" || e.key === " ") && !(e.target.closest && e.target.closest("#snd"))) {
      e.preventDefault();
      return go("card");
    }
    if (mode === "title" && !e.repeat) {
      var w = { ArrowUp: "u", ArrowDown: "d", ArrowLeft: "l", ArrowRight: "r" }[e.key];
      if (w) {
        e.preventDefault();
        return press(w);
      }
    }
    if (mode === "card") {
      var k = cols(), d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: k, ArrowUp: -k }[e.key], n = F[slot].length;
      if (d) {
        e.preventDefault();
        var i = sel + d;
        if (i < 0 || i >= n) i = Math.abs(d) === 1 ? (i + n) % n : sel;
        $("#files").children[i].focus({ preventScroll: true });
      } else if (e.key === "Enter" && document.activeElement === body) go(F[slot][sel].id);
    }
  });
  c.addEventListener("pointerdown", function (e) {
    if (mode === "title") {
      if (e.pointerType === "mouse") toss(e);
      else swipe = [e.clientX, e.clientY];
    }
    if (mode === "file") {
      drag = [e.clientX, e.clientY];
      c.setPointerCapture(e.pointerId);
    }
  });
  $("#back").onpointerenter = $("#back").onfocus = function () {
    AK.h = 1;
  };
  $("#back").onpointerleave = $("#back").onblur = function () {
    AK.h = 0;
  };
  $("#back").onpointerdown = function () {
    AK.s = 1;
  };
  addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse") {
      mx = e.clientX;
      my = e.clientY;
    }
    px = e.clientX / cw - .5;
    py = e.clientY / ch - .5;
    if (drag && cur) {
      cur.ry += (e.clientX - drag[0]) * .011;
      cur.rx = Math.max(-1.2, Math.min(1.2, cur.rx + (e.clientY - drag[1]) * .008));
      drag = [e.clientX, e.clientY];
      cur.held = performance.now();
    }
  });
  /* a finger that slides is an arrow, a finger that taps throws a snowball */
  var swipe = null;
  addEventListener("pointerup", function (e) {
    drag = null;
    if (!swipe) return;
    var dx = e.clientX - swipe[0], dy = e.clientY - swipe[1];
    swipe = null;
    if (mode !== "title") return;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) toss(e);
    else press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : dy > 0 ? "d" : "u");
  });
  addEventListener("resize", size);
  addEventListener("hashchange", route);
  /* ---- draw ---- */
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
  var fl = [];
  for (var i = 0; i < 420; i++) {
    fl.push([(Math.random() - .5) * 22, Math.random() * 13 - 6.5, -Math.random() * 15 - 1.5, .6 + Math.random() * 1.3, Math.random() * 6]);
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
  var ht0 = K3.ht(-7.7, -6) - .15;
  function flakes(dt, t) {
    var pts = [], ang = cam.p * 8, sw = cam.w * 8;
    if (!reduced) {
      fl.forEach(function (f) {
        f[1] -= (.018 + f[3] * .012) * dt;
        f[0] += (Math.sin(t * .7 + f[4]) * .008 + .006) * dt;
        if (f[1] < -6.5) f[1] += 13;
        if (f[0] > 11) f[0] -= 22;
        var x = f[0] + sw, y = f[1] - ang;
        x = ((x + 11) % 22 + 22) % 22 - 11;
        y = ((y + 6.5) % 13 + 13) % 13 - 6.5;
        pts.push(x, y, f[2], f[3]);
        if (CH.blizzard) {
          f[0] += .2 * dt;
          f[1] -= .05 * dt;
          for (var n = 1; n < 6; n++) pts.push((x + 11 + n * 5.7) % 22 - 11, (y + 6.5 + n * 3.1) % 13 - 6.5, f[2] * .7, f[3] * 1.25);
        }
      });
    }
    gl.disable(gl.DEPTH_TEST);
    points(pts, new Float32Array(proj), H * .026);
  }
  /* ================= sky: the valley follows the clock in Belgium ================= */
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
  /* for tests/ and tools/ on this computer only */
  if (location.hostname === "127.0.0.1") {
    window.BASH = {
      run: function () {
        return RUN;
      },
      hour: function (h) {
        hourSet = h;
      },
      letters: LT,
      cam: cam,
      files: F,
      arrow: arrow,
      balls: balls,
      lamp: function () {
        return lamp;
      },
      learnt: learnt,
      cheats: CH,
      slide: function () {
        return AV;
      },
      boardAt: function () {
        return RUN.at || 0;
      },
      sound: function () {
        return ac && ac.state;
      },
      credit: credit,
      learn: learn,
      ghost: function () {
        return GHOST;
      },
      /* the first n blocks of the save file count as found */
      save: function (n) {
        items().forEach(function (q, i) {
          var was = q.has;
          q.has = function () {
            return i < n || was();
          };
        });
        gild();
      },
      slope: function () {
        return SLOPE.o;
      },
      workshop: function () {
        return ED;
      },
      slopeCode: slopeCode,
      unslope: unslope,
      pack: pack,
      unpack: unpack,
    };
  }
  function palette(dt) {
    var h = hourSet === null ? hourNow() : hourSet, i = 0;
    if (CH.time) h = (h + (warp += dt * .016)) % 24;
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
    if (CH.blizzard) {
      T.st = 0;
      T.f = T.f.map(function (v, j) {
        return v * .5 + [.27, .31, .36][j];
      });
      T.s = T.s.map(function (v, j) {
        return v * .3 + T.f[j] * .62;
      });
    }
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
    if (!CH.time) credit("sky:" + (h < 7.2 || h >= 18.4 ? "night" : h < 10.2 ? "dawn" : h < 15.2 ? "day" : "dusk"));
    var day = h > 8.2 && h < 17.4, v = day ? (h - 8.2) / 9.2 : ((h + 24 - 17.4) % 24) / 14.8;
    sun = [(v - .5) * 1.7, .02 + .40 * Math.sin(Math.PI * v), day ? 1 : 2];
    /* above this the valley is pale enough for black text to read better than white */
    body.classList.toggle("bright", PAL.f[1] > .47);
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
    gl.uniform1f(M.u("f0"), CH.blizzard ? f0 * .45 - 2 : f0);
  }
  function drawArrow(dt) {
    gl.useProgram(M.p);
    gl.uniformMatrix4fv(M.u("v"), false, mul(proj, tr(0, 0, -Dz)));
    gl.uniform1f(M.u("fg"), 0);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    var A = arrowAt();
    AK.k = (AK.k || 0) + (AK.h - (AK.k || 0)) * (reduced ? 1 : Math.min(1, .25 * dt));
    AK.s *= Math.pow(.8, dt);
    mesh(
      arrow,
      mul(
        tr(A.x - AK.k * .1 * A.s, A.y, 0),
        mul(mul(mul(ry(Math.atan(-A.x / Dz)), rx(Math.atan(A.y / Dz))), mul(rx(.2), ry(.34 - AK.k * .6))), sc(A.s * (1 + AK.k * .08 - AK.s * .2))),
      ),
      1.05 + AK.k * .3,
      0,
    );
  }

  /* ================= Drop in: his board, one slope, a book of tricks ================= */
  var RUN = null, GL = 48, G = .0064, runBest = 0, learnt = {};
  try {
    runBest = +localStorage.getItem("bash_run_best") || 0;
    (localStorage.getItem("bash_tricks") || "").split("|").forEach(function (k) {
      if (k) learnt[k] = 1;
    });
  } catch (e) {}
  /* the trick book: what it is called, how it is done */
  var BOOK = [
    ["Spins", "in the air, hold \u2190 or \u2192", ["180", "360", "540", "720", "900"]],
    ["Flips", "in the air, hold \u2191 or \u2193", ["Frontflip", "Backflip", "Double frontflip", "Double backflip"]],
    ["Off axis", "flip and spin in one jump", ["Misty", "Cork", "Double misty", "Double cork"]],
    ["Grabs", "hold Space in the air, then an arrow", ["Indy", "Melon", "Mute", "Nose grab", "Tail grab", "Method", "Stalefish"]],
    ["Rails", "ride onto one, then use the arrows", ["50-50", "Boardslide", "Nose press", "Tail press"]],
  ];
  var BOOKN = BOOK.reduce(function (a, b) {
    return a + b[2].length;
  }, 0);
  /* where the glove holds the board (x across, y along) and how the board tilts with it */
  var GRABS = {
    "Indy": [.3, -.12, .3, 0, 0],
    "Melon": [-.3, .12, .15, .35, 0],
    "Mute": [.3, .36, .2, 0, -.4],
    "Nose grab": [0, 1.42, .6, 0, 0],
    "Tail grab": [0, -1.42, -.55, 0, 0],
    "Method": [-.3, .2, .1, .85, .55],
    "Stalefish": [-.3, -.36, .25, -.4, .3],
  };
  function gy(x, s) {
    var a = s * 6.28318 / GL;
    return .22 * Math.sin(a * 3 + x * .35) + .15 * Math.sin(a * 5 - x * .5) + Math.pow(Math.max(0, Math.abs(x) - 10), 1.3) * .13;
  }
  var RM = {};
  function runMeshes() {
    var B = K3.Mo,
      o = B(),
      i,
      j,
      C = ["#c9d8e8", "#c0d0e2", "#d2dfec", "#c6d5e6"],
      P = function (i, j) {
        var x = i * 2, s = j * 2;
        return [x, gy(x, s), -s];
      },
      hh = function (a, b) {
        var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return n - Math.floor(n);
      };
    for (j = 0; j < GL / 2; j++) {
      for (i = -15; i < 15; i++) {
        var a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), k = C[hh(i, j) * 4 | 0], l = C[hh(j, i + 40) * 4 | 0];
        if ((i + j) & 1) {
          o.tri(a, b, c, k);
          o.tri(a, c, d, l);
        } else {
          o.tri(a, b, d, k);
          o.tri(b, c, d, l);
        }
      }
    }
    RM.ground = buf(o.d);
    RM.tree = buf(
      B().box(0, .2, 0, .2, .6, .2, "#4a3b30").cone(0, .4, 0, .85, 1.25, 7, "#31505a").cone(0, 1.15, 0, .66, 1.1, 7, "#3d6470").cone(
        0,
        1.8,
        0,
        .44,
        .95,
        7,
        "#e3edf6",
      ).d,
    );
    var r = B();
    [[0, .95], [1.05, .8], [2.09, 1], [3.14, .75], [4.19, .95], [5.24, .85]].forEach(function (q, n, Q) {
      var w = Q[(n + 1) % 6],
        p = [Math.cos(q[0]) * .7 * q[1], 0, Math.sin(q[0]) * .6 * q[1]],
        v = [Math.cos(w[0]) * .7 * w[1], 0, Math.sin(w[0]) * .6 * w[1]],
        m = function (z) {
          return [z[0] * .55, .55, z[2] * .55];
        };
      r.tri(v, p, m(p), "#56627a");
      r.tri(v, m(p), m(v), "#4c576d");
      r.tri(m(v), m(p), [.05, .74, 0], "#eaf2f9");
    });
    RM.rock = buf(r.d);
    ["#e8505b", "#3f8fd0"].forEach(function (k, n) {
      RM["gate" + n] = buf(B().box(0, .75, 0, .07, 1.6, .07, "#e6eef5").box(.34, 1.2, 0, .62, .55, .05, k, k).d);
    });
    ["#3f8fd0", "#e8505b"].forEach(function (k, n) {
      var w = B(), L = -1.3, R = 1.3, h = .95;
      w.tri([L, 0, 1.4], [R, 0, 1.4], [R, h, -1.2], "#eaf2f9").tri([L, 0, 1.4], [R, h, -1.2], [L, h, -1.2], "#eaf2f9").tri(
        [L, 0, 1.4],
        [L, h, -1.2],
        [L, -.4, -1.2],
        "#8fa6bf",
      ).tri([R, 0, 1.4], [R, -.4, -1.2], [R, h, -1.2], "#8fa6bf");
      [-1, 1].forEach(function (s) {
        w.box(s * 1.22, h + .02, -1.12, .1, .1, .16, "#e8505b").box(s * 1.24, .5, .1, .06, .05, 1.2, k);
      });
      w.box(0, h + .01, -1.1, 1.6, .04, .14, k);
      /* chevrons painted on the ramp */
      [.75, .05].forEach(function (z) {
        [-1, 1].forEach(function (s) {
          var q = [[0, z - .62], [0, z - .3], [s * .72, z + .24], [s * .72, z - .08]].map(function (a) {
            return [a[0], (1.4 - a[1]) * h / 2.6 + .03, a[1]];
          });
          if (s < 0) q.reverse();
          w.tri(q[0], q[1], q[2], k).tri(q[0], q[2], q[3], k);
        });
      });
      RM["kick" + n] = buf(w.d);
    });
    var wedge = function (w) {
      return w.tri([-.6, -1, 2], [.6, -1, 2], [.4, -.03, 0], "#eaf2f9").tri([-.6, -1, 2], [.4, -.03, 0], [-.4, -.03, 0], "#eaf2f9").tri(
        [-.6, -1, 2],
        [-.4, -.03, 0],
        [-.4, -1.4, 0],
        "#8fa6bf",
      ).tri([.6, -1, 2], [.4, -1.4, 0], [.4, -.03, 0], "#8fa6bf");
    };
    var s = wedge(B()).box(0, -.06, -5, .16, .12, 10, "#8fd3ff", "#d8f2ff");
    for (i = 0; i < 5; i++) s.box(0, -1, -.6 - i * 2.2, .1, 1.8, .1, "#39424f");
    RM.rail0 = buf(s.d);
    var g = wedge(B()).ex([[-.2, -.42], [.2, -.42], [.3, -.2], [.2, -.02], [-.2, -.02], [-.3, -.2]], -10, 0, "#b98a5e", "#d3a878").box(
      0,
      -.01,
      -2.6,
      .17,
      .05,
      4.2,
      "#e6eff7",
    ).box(.03, -.01, -7.4, .14, .05, 3.6, "#e6eff7");
    for (i = 0; i < 3; i++) g.box(0, -1.1, -1 - i * 4, .36, 1.5, .3, "#4a3b30");
    RM.rail1 = buf(g.d);
    RM.board = buf(K3.print(K3.deck(K3.board(), .06), .54, "#2f7fc0", 0, 0, -.062, 3.14159, 1.5708).d);
    RM.ghost = buf(
      K3.board().d.map(function (v, i) {
        return i % 9 > 2 && i % 9 < 6 ? [.86, .97, 1][i % 9 - 3] : v;
      }),
    );
    RM.shade = buf(B().drum(0, 0, .5, 0, .01, 8, "#4a6080").d);
    RM.glove = buf(
      B().ex([[-.13, -.1], [.13, -.1], [.15, .1], [.08, .2], [-.08, .2], [-.15, .1]], -.09, .09, "#c33b47", "#e8505b").box(
        .17,
        .02,
        0,
        .09,
        .16,
        .13,
        "#e8505b",
      ).box(0, -.17, 0, .32, .12, .24, "#e6eef5").d,
    );
    var m = B();
    [[-46, 16, 26], [-24, 24, 24], [0, 14, 22], [21, 29, 27], [44, 19, 25], [66, 24, 24], [-68, 22, 26]].forEach(function (q, n) {
      for (var i = 0; i < 7; i++) {
        var A = i / 7 * 6.2832,
          E = (i + 1) / 7 * 6.2832,
          ja = .8 + .4 * hh(n, i),
          je = .8 + .4 * hh(n, (i + 1) % 7),
          t = [q[0] + 2 * hh(n, 9), q[1] - 19, -84],
          pa = [q[0] + Math.sin(A) * q[2] * ja, -24, -84 + Math.cos(A) * 9],
          pe = [q[0] + Math.sin(E) * q[2] * je, -24, -84 + Math.cos(E) * 9],
          s = .4 + .16 * hh(i, n),
          mix = function (p, u) {
            return [t[0] + (p[0] - t[0]) * u, t[1] + (p[1] - t[1]) * u, t[2] + (p[2] - t[2]) * u];
          },
          ma = mix(pa, s),
          me = mix(pe, s);
        m.tri(pa, pe, me, "#5b6b80");
        m.tri(pa, me, ma, "#5b6b80");
        m.tri(ma, me, t, "#dbe7f2");
      }
    });
    RM.peaks = buf(m.d);
  }

  /* ---- the ghost of the best run: same slope, same obstacles, his line and his score ---- */
  var GHOST = null, race = 0, dice = Math.random, dice2 = Math.random;
  function seeded(n) {
    return function () {
      n = n + 0x6D2B79F5 | 0;
      var q = Math.imul(n ^ n >>> 15, 1 | n);
      q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q;
      return ((q ^ q >>> 14) >>> 0) / 4294967296;
    };
  }
  try {
    var gs = JSON.parse(localStorage.getItem("bash_ghost"));
    if (
      gs && gs.s === (gs.s | 0) && gs.p > 0 && gs.r.length > 70 && gs.r.length < 45000 && gs.r.length % 7 === 0 &&
      gs.r.every(function (v) {
        return typeof v === "number" && isFinite(v);
      })
    ) GHOST = gs;
  } catch (e) {}
  /* fifteen times a second: where he is, how the board is turned, what he has */
  function tape(R, dt) {
    while (R.rec.length / 7 * 4 <= R.t && R.rec.length < 44000) {
      var b = R.t - R.rec.length / 7 * 4;
      R.rec.push(
        Math.round((R.d - R.v * b) * 100),
        Math.round((R.x - R.vx * b) * 100),
        Math.round(Math.max(0, R.h - (R.air ? R.vy * b : 0)) * 100),
        Math.round(R.yaw * 100),
        Math.round(R.spin * 100),
        Math.round(R.flip * 100),
        Math.floor(R.d) + R.pts,
      );
    }
  }
  function drawGhost(R, dt, view) {
    // everybody goes at the same speed, so he leaves a little earlier: that way he is in front, in the picture
    var g = R.vs.r,
      n = g.length / 7,
      T = R.t + Math.min(small ? 40 : 24, R.t * .5),
      u = Math.min(n - 1.001, T / 4),
      k = Math.floor(u),
      a = k * 7,
      w = u - k;
    var fall = Math.max(0, T - (n - 1) * 4);
    function at(i, turn) {
      var p = g[a + i] / 100, q = g[a + 7 + i] / 100;
      return turn && Math.abs(q - p) > 1.2 ? (w < .5 ? p : q) : p + (q - p) * w;
    }
    if (!R.dead && !R.pass && Math.floor(R.d) + R.pts > R.vs.p) {
      R.pass = 1;
      say("Ghost beaten", "keep going", 130);
      [523, 659, 784, 1047].forEach(function (f, i) {
        setTimeout(function () {
          blip(f);
        }, i * 80);
      });
    } else if (fall && !R.gone) {
      R.gone = 1;
      if (!R.dead && !R.pass) say("Your ghost fell", R.vs.p + " to beat", 130);
    }
    var d = at(0),
      x = at(1),
      z = R.d - d,
      side = pj(view, x, gy(x, d), z)[0],
      s = R.dead ? "" : fall || R.pass ? "Best was " + R.vs.p : "Ghost " + g[a + 6];
    if (s && !fall) s = (side < 0 ? "\u2190 " : "") + s + (side > cw ? " \u2192" : "");
    R.gx = fall ? R.x : x;
    if (s !== R.gs) $("#gh").textContent = R.gs = s;
    if (fall > 90 || z < -64 || z > 9) return;
    var h = fall ? Math.abs(Math.sin(fall * .09)) * 1.5 * Math.exp(-fall * .03) : at(2),
      gd = (gy(x, d + .6) - gy(x, d - .6)) / 1.2,
      vx = (g[a + 8] - g[a + 1]) / 400;
    gl.uniform1f(M.u("gh"), 1);
    mesh(
      RM.ghost,
      mul(
        tr(x, gy(x, d) + h + .09, z),
        mul(
          mul(ry(at(3, 1)), mul(rx(at(5, 1) + fall * .16), ry(at(4, 1) + fall * .11))),
          mul(mul(rz(-vx * 3.2), rx(h > .1 ? .1 : Math.atan(gd))), mul(rx(-1.5708), sc(.78))),
        ),
      ),
      2.1,
      0,
    );
    gl.uniform1f(M.u("gh"), 0);
  }

  /* ---- the course ---- */
  var KEY = { l: 0, r: 0, u: 0, d: 0, s: 0 }, touches = {}, coarse = matchMedia("(pointer:coarse)").matches;
  function letGo() {
    KEY = { l: 0, r: 0, u: 0, d: 0, s: 0 };
    touches = {};
  }
  function runStart() {
    if (!RM.ground) runMeshes();
    letGo();
    var vs = race && GHOST ? GHOST : null, seed = vs ? vs.s : Math.random() * 1e9 | 0;
    race = 0;
    dice = seeded(seed);
    dice2 = seeded(seed + 7);
    RUN = {
      d: 0,
      v: .2,
      x: 0,
      vx: 0,
      h: 0,
      vy: 0,
      air: 0,
      yaw: 0,
      roll: 0,
      spin: 0,
      sv: 0,
      flip: 0,
      fv: 0,
      auto: 0,
      grab: null,
      gk: 0,
      gt: 0,
      held: {},
      rail: null,
      pts: 0,
      combo: 0,
      ct: 0,
      top: 0,
      topName: "",
      obs: [],
      next: 26,
      row: 0,
      trail: [],
      spray: [],
      dead: 0,
      t: 0,
      sayT: 0,
      seen: {},
      fresh: 0,
      gap: 32,
      nr: 0,
      lumps: [],
      dust: [],
      seed: seed,
      vs: vs,
      rec: [],
      cheat: !!(CH.moon || CH.big),
      own: OWN ? OWN.o.slice() : null,
    };
    if (OWN) {
      RUN.next = 1e9;
      RUN.own.sort(function (a, b) {
        return a.s - b.s;
      });
      if (!RM.finish) finishMesh();
    }
    $("#gh").textContent = "";
    for (var n = 0; n < 150; n++) {
      RUN.lumps.push([
        -11 + 22 * ((n * .618) % 1),
        Math.pow(n / 150, 1.25) * 9,
        .3 + Math.random() * .55,
        Math.random() * 6,
        .8 + Math.random() * .5,
      ]);
    }
    $("#av").textContent = "";
    body.classList.remove("near");
    rideBoard();
    for (var s = 6; s < 80; s += 3) edge(s);
    RUN.e = 80;
    $("#over").hidden = true;
    $("#say").hidden = true;
    $("#hud").hidden = false;
    $("#tip").hidden = false;
    $("#tip").textContent = OWN
      ? (OWN.gift && OWN.best ? "Score to beat: " + OWN.best + ". " : "") + "The finish is " + SL + " m down."
      : coarse
      ? "Hold a side to steer, swipe up to jump. In the air, swipe to flip, add a finger to grab."
      : "Arrows steer, Space jumps. In the air, arrows spin and flip, hold Space to grab.";
    hud();
  }
  function runStop() {
    body.classList.remove("near");
    RUN = null;
    letGo();
    $("#hud").hidden = true;
    $("#over").hidden = true;
  }
  function edge(s) {
    [-1, 1].forEach(function (q) {
      if (dice2() < .8) add("tree", q * (10.6 + dice2() * 4.5), s + dice2() * 2, .9 + dice2() * .8, dice2);
    });
  }
  function add(k, x, s, z, q) {
    var o = { k: k, x: x, s: s, y: gy(x, s) - .06, z: z || 1, r: (q || dice)() * 6, b: 0 };
    RUN.obs.push(o);
    return o;
  }
  function spawn(s) {
    var n = ++RUN.row, i, x = (dice() - .5) * 9;
    if (n % 10 === 3) {
      add("kick0", x, s);
      return 0;
    }
    if (n % 10 === 8) {
      add("kick1", x, s, 1.7);
      return 3;
    }
    if (n % 10 === 5) {
      var o = add("rail" + (dice() * 2 | 0), x, s), y = -9;
      o.len = 10;
      for (i = 0; i <= 10; i++) y = Math.max(y, gy(x, s + i));
      o.y = o.top = y + .62;
      return 9;
    }
    if (n % 4 === 2) {
      var gx = x * 1.2, c = "gate" + ((n / 4 | 0) % 2), g = add(c, gx - 1.7, s);
      g.gate = gx;
      g.pair = add(c, gx + 1.7, s);
      return 0;
    }
    var m = 1 + (dice() * Math.min(3.2, 1 + Math.max(0, s - 78) / 260) | 0), used = [];
    for (i = 0; i < m; i++) {
      x = (dice() - .5) * 18;
      if (
        used.some(function (u) {
          return Math.abs(u - x) < 3.4;
        })
      ) continue;
      used.push(x);
      add(dice() < .72 ? "tree" : "rock", x, s + dice() * 1.5, .8 + dice() * .6);
    }
    return 0;
  }
  /* ---- the avalanche: always a little faster than you, tricks buy you distance ---- */
  function chase(R, dt) {
    if (R.own) {
      $("#av").textContent = R.dead ? "" : Math.max(0, SL - Math.floor(R.d)) + " m to go";
      return;
    }
    if (!R.slide) {
      if (R.d < 150 || R.dead) return;
      R.slide = 1;
      say("Avalanche", "land tricks to push it back", 170);
      [98, 82, 73].forEach(function (f, i) {
        setTimeout(function () {
          blip(f);
        }, i * 140);
      });
    }
    R.gap -= (R.dead ? .22 : .015 + Math.min(.021, (R.d - 150) * .000017)) * dt;
    R.tum = (R.tum || 0) + .13 * dt * (R.dead ? Math.max(0, Math.min(1, (R.gap + 3.6) / 3)) : 1);
    if (R.dead) R.gap = Math.max(-3.6, Math.min(R.gap, 12));
    else if (R.gap < .7) {
      R.why = "Buried";
      crash();
    }
    R.nr += (Math.max(0, Math.min(1, (19 - R.gap) / 16)) - R.nr) * .05 * dt;
    if (R.gap < 22 && !reduced) {
      for (var i = Math.random() < dt % 1 ? 0 : 1; i < 3; i++) {
        if (R.dust.length < 130) {
          R.dust.push([
            (Math.random() - .5) * 22,
            .3 + Math.random(),
            R.gap + Math.random() * 2,
            .01 + Math.random() * .035,
            1.5 + Math.random() * 3,
            1,
          ]);
        }
      }
    }
    var a = $("#av"), m = Math.max(0, Math.round(R.gap));
    a.textContent = R.dead ? "" : "Avalanche " + m + " m";
    a.className = m < 10 ? "hot" : "";
    body.classList.toggle("near", R.gap < 11);
  }
  function drawChase(R, dt, view, cz) {
    if (!R.slide || R.gap > 24) return;
    gl.uniform1f(M.u("fg"), 1);
    R.lumps.forEach(function (l) {
      var z = R.gap + l[1];
      if (z > cz - 1.6) return;
      var s = Math.min(l[2] + l[1] * .05, R.dead ? 1 : .22 + Math.max(0, z) * .1), a = R.tum * l[4] + l[3];
      mesh(
        SNB,
        mul(tr(l[0], gy(l[0], R.d - z) + s * .45 + Math.abs(Math.sin(a * 1.3)) * .35, z), mul(mul(rx(-a), rz(l[3])), sxyz(s * 1.1, s * .85, s))),
        .92,
        .5,
      );
    });
    gl.uniform1f(M.u("fg"), 0);
  }
  function drawDust(R, dt, view, cz) {
    var o = [];
    for (var i = R.dust.length; i--;) {
      var q = R.dust[i];
      q[1] += q[3] * dt;
      q[2] += .02 * dt;
      q[5] -= .02 * dt;
      if (q[5] <= 0) R.dust.splice(i, 1);
      else if (q[2] < cz - 4.5) o.push(q[0], gy(q[0], R.d - q[2]) + q[1], q[2], q[4] * Math.sqrt(q[5]));
    }
    points(
      o,
      view,
      H * .07,
      PAL.f.map(function (v, i) {
        return Math.min(1, v * .8 + [.5, .56, .62][i]);
      }),
    );
  }
  function puff(n, p) {
    for (var i = 0; i < n && RUN.spray.length < 220; i++) {
      RUN.spray.push([
        RUN.x + (Math.random() - .5) * .6,
        gy(RUN.x, RUN.d) + RUN.h + .1,
        RUN.d + (Math.random() - .5) * .6,
        (Math.random() - .5) * p,
        Math.random() * p * .9 + .02,
        (Math.random() - .5) * p + RUN.v * .55,
        1 + Math.random() * 1.8,
      ]);
    }
  }

  /* ---- score ---- */
  function say(a, b, t) {
    var e = $("#say");
    e.textContent = "";
    e.append(el("b", "", a));
    if (b) e.append(el("span", "", b));
    e.hidden = false;
    RUN.sayT = t || 110;
  }
  function hud() {
    $("#score").textContent = (RUN.dead ? RUN.end : Math.floor(RUN.d)) + RUN.pts;
    var m = RUN.combo > 0 && !RUN.dead;
    $("#best").textContent = m
      ? "Combo x" + Math.min(5, RUN.combo + 1)
      : (OWN ? OWN.best : runBest)
      ? (OWN && OWN.gift ? "To beat " : "Best ") + (OWN ? OWN.best : runBest)
      : "";
    $("#best").className = m ? "on" : "";
  }
  function learn(k) {
    if (learnt[k] || RUN.cheat) return;
    learnt[k] = 1;
    RUN.fresh++;
    try {
      localStorage.setItem("bash_tricks", Object.keys(learnt).join("|"));
    } catch (e) {}
    var c = taught();
    if (c.length) toast("", c);
    return true;
  }
  /* same trick again in one run is worth half; tricks chained without a pause multiply */
  function score(name, p, keys) {
    var R = RUN, m = Math.min(5, R.combo + 1), nw = keys.map(learn).some(Boolean), k = name;
    p = Math.round(p * (R.seen[k] ? .5 : 1) * m / 10) * 10;
    R.seen[k] = 1;
    R.pts += p;
    if (R.slide) R.gap = Math.min(34, R.gap + Math.min(13, p / 42));
    R.combo++;
    R.ct = 170;
    if (p > R.top) {
      R.top = p;
      R.topName = name;
    }
    say(name, "+" + p + (m > 1 ? "  x" + m : "") + (nw ? "  new trick" : ""), 130);
    [660, 880, 1175].forEach(function (f, i) {
      setTimeout(function () {
        blip(f + m * 60);
      }, i * 60);
    });
  }
  function trickName(n, f, right, grabs) {
    var a = Math.abs(f), deg = n * 180, s = "";
    if (a && n) s = (a > 1 ? "Double " : "") + (f > 0 ? "cork " : "misty ") + (deg + a * 180);
    else if (a) s = (a > 2 ? "Triple " : a > 1 ? "Double " : "") + (f > 0 ? "backflip" : "frontflip");
    else if (n) s = (right ? "Backside " : "Frontside ") + deg;
    s += (s && grabs.length ? " " : "") + grabs.join(" to ");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function near(a, p) {
    var n = Math.round(Math.abs(a) / p);
    return { n: n, off: Math.abs(Math.abs(a) - n * p) };
  }
  /* touching down: false when it ends in the snow */
  function land() {
    var R = RUN,
      S = near(R.spin, Math.PI),
      F = near(R.flip, 2 * Math.PI),
      grabs = Object.keys(R.held).filter(function (k) {
        return R.held[k] > 9;
      }),
      dirR = R.spin < 0,
      f = Math.min(3, F.n) * (R.flip < 0 ? -1 : 1),
      any = S.n || F.n || grabs.length;
    resume();
    if (F.off > 1.25) {
      R.why = "Upside down";
      crash();
      return false;
    }
    R.yaw += R.spin - (R.spin < 0 ? -1 : 1) * S.n * Math.PI;
    while (R.yaw > Math.PI) R.yaw -= 2 * Math.PI;
    while (R.yaw < -Math.PI) R.yaw += 2 * Math.PI;
    if (S.off > 1.05) {
      R.v *= .6;
      R.combo = 0;
      if (any) say("Sketchy");
    } else if (any) {
      var p = [0, 100, 250, 450, 700, 1000, 1400, 1800][Math.min(7, S.n)] + [0, 300, 900, 1800][Math.min(3, F.n)];
      if (S.n && F.n) p *= 1.4;
      grabs.forEach(function (k) {
        p += 80 + Math.min(200, R.held[k] * 4);
      });
      var keys = grabs.slice();
      if (S.n && !F.n) keys.push(String(Math.min(900, S.n * 180)));
      if (F.n && !S.n) keys.push((F.n > 1 ? "Double " : "") + (F.n > 1 ? (f > 0 ? "backflip" : "frontflip") : (f > 0 ? "Backflip" : "Frontflip")));
      if (F.n && S.n) keys.push((F.n > 1 ? "Double " : "") + (F.n > 1 ? (f > 0 ? "cork" : "misty") : (f > 0 ? "Cork" : "Misty")));
      var clean = S.off < .3 && F.off < .35;
      score(trickName(S.n, f, dirR, grabs) + (clean && (S.n > 1 || F.n) ? ", clean" : ""), p * (clean ? 1.2 : 1), keys);
    }
    R.spin =
      R.flip =
      R.sv =
      R.fv =
      R.auto =
        0;
    R.held = {};
    R.grab = null;
    return true;
  }
  function hop(p) {
    var R = RUN;
    if (!R || R.dead || R.air) return;
    R.vy = p;
    R.air = 1;
    R.spin =
      R.flip =
      R.sv =
      R.fv =
      R.auto =
        0;
    R.held = {};
    R.grab = null;
    rest();
    KEY.u = KEY.d = 0;
    blip(p > .15 ? 420 : 560);
  }
  function grabKind() {
    return KEY.gd && KEY.gl
      ? "Method"
      : KEY.gd && KEY.gr
      ? "Stalefish"
      : KEY.gu
      ? "Nose grab"
      : KEY.gd
      ? "Tail grab"
      : KEY.gl
      ? "Melon"
      : KEY.gr
      ? "Mute"
      : "Indy";
  }
  function railOn(o) {
    var R = RUN;
    R.rail = o;
    R.rd = 0;
    R.rs = {};
    R.air = 0;
    R.vy = 0;
    blip(240);
    puff(8, .08);
  }
  function railOff(p) {
    var R = RUN;
    if (!R.rail) return;
    var S = Object.keys(R.rs).filter(function (k) {
      return R.rs[k] > 9;
    });
    R.rail = null;
    if (R.rd > 2) {
      if (!S.length) S = ["50-50"];
      score(S.join(" to "), R.rd * 18 + S.length * 60, S);
    }
    hop(p);
    R.lock = steer();
  }
  function crash() {
    var R = RUN;
    if (R.dead) return;
    R.dead = 1;
    R.end = Math.floor(R.d);
    R.rail = null;
    R.grab = null;
    R.vy = .17;
    R.air = 1;
    puff(80, .22);
    blip(80);
    $("#tip").hidden = true;
    $("#say").hidden = true;
    $("#gh").textContent = "";
    var tot = R.end + R.pts, nb = tot > (R.own ? SLOPE.best : runBest) && !R.cheat && !(OWN && OWN.gift), old = R.vs && R.vs.p;
    if (!R.cheat && !R.own && R.rec.length > 70 && (!GHOST || tot > GHOST.p)) {
      GHOST = { s: R.seed, p: tot, r: R.rec };
      try {
        localStorage.setItem("bash_ghost", JSON.stringify(GHOST));
      } catch (e) {}
    }
    if (nb && R.own) {
      OWN.best = SLOPE.best = tot;
      keepSlope();
    } else if (nb) {
      runBest = tot;
      try {
        localStorage.setItem("bash_run_best", tot);
      } catch (e) {}
    }
    if (old && tot > old) credit("ghost");
    hud();
    result(R, nb ? "New best" : R.why || "Wiped out", [
      nb && R.why === "Buried" ? "The avalanche got you." : "",
      tot + " points, " + R.end + " m down the mountain.",
      old ? (tot > old ? "You beat your ghost by " + (tot - old) + "." : "Your ghost had " + old + ".") : "",
    ]);
  }
  function result(R, title, lines) {
    setTimeout(function () {
      if (RUN !== R) return;
      $("#over h2").textContent = title;
      var b = $("#res");
      b.textContent = "";
      lines.forEach(function (s) {
        if (s) b.append(para(s));
      });
      if (R.cheat) b.append(para("Cheats on, score not kept."));
      $("#race").hidden = !GHOST || !!R.own;
      $("#edit").hidden = !R.own;
      $("#edit").textContent = OWN && OWN.gift ? "Build mine" : "Edit slope";
      if (R.top) b.append(para("Best trick: " + R.topName + ", " + R.top + "."));
      b.append(para("Tricks found: " + Object.keys(learnt).length + " of " + BOOKN + (R.fresh ? ", " + R.fresh + " new." : ".")));
      $("#book").hidden = true;
      $("#res").hidden = false;
      $("#over").classList.remove("wide");
      $("#bookb").textContent = "Trick book";
      $("#over").hidden = false;
      $("#again").focus({ preventScroll: true });
    }, 750);
  }
  function book() {
    var b = $("#book"), show = b.hidden;
    $("#over").classList.toggle("wide", show);
    b.hidden = !show;
    $("#res").hidden = show;
    $("#bookb").textContent = show ? "Close book" : "Trick book";
    $("#over h2").textContent = show ? "Tricks, " + Object.keys(learnt).length + " of " + BOOKN : "Drop in";
    b.textContent = "";
    if (show) {
      BOOK.forEach(function (g) {
        var d = el("div"), h = el("p", "how", g[0]);
        h.append(el(
          "i",
          "",
          ", " + (coarse
            ? {
              Spins: "in the air, hold a side",
              Flips: "in the air, swipe up or down",
              "Off axis": "flip and spin in one jump",
              Grabs: "in the air, add a finger and slide it",
              Rails: "ride onto one, hold a side or swipe",
            }[g[0]]
            : g[1]),
        ));
        var u = el("ul");
        g[2].forEach(function (k) {
          u.append(el("li", learnt[k] ? "got" : "", k));
        });
        d.append(h, u);
        b.append(d);
      });
    }
  }

  /* ---- one frame ---- */
  function steer() {
    var d = KEY.r - KEY.l;
    var now = performance.now();
    for (var k in touches) {
      var q = touches[k];
      if (!q.g && !(RUN && RUN.air && (q.still || now - q.t < q.w))) d += q.d;
    }
    return Math.max(-1, Math.min(1, d));
  }
  /* a thumb on the snow: the last one down leads, further from the middle turns harder, and it eases in */
  function thumb() {
    var q = null, k;
    for (k in touches) if (!touches[k].g && (!q || touches[k].t0 >= q.t0)) q = touches[k];
    if (!q) return 0;
    var u = Math.max(0, Math.min(1, (performance.now() - q.t0) / 200)), far = Math.min(1, Math.abs(q.cx - cw / 2) / (cw * .38));
    return q.d * (.3 + .7 * far) * u * u * (3 - 2 * u);
  }
  /* a phone held upright shows a narrow strip of the slope: the same slide would leave the screen in half a second */
  function reach() {
    for (var k in touches) return Math.max(.44, Math.min(1, W / H * .62));
    return 1;
  }
  /* in the air, a thumb that was only steering or flicking does not spin: it has to slide sideways, or press again */
  function rest() {
    for (var k in touches) {
      touches[k].still = 1;
      touches[k].hx = touches[k].cx;
    }
  }
  /* back on the snow, a thumb that is still there steers again, from its side of the screen */
  function resume() {
    for (var k in touches) {
      var q = touches[k];
      q.still = q.g = 0;
      q.hx = undefined;
      q.d = q.cx < cw / 2 ? -1 : 1;
      q.t0 = performance.now();
    }
  }
  function runFrame(dt, t) {
    var R = RUN, i, o, dir = R.dead ? 0 : steer(), base;
    R.t += dt;
    if (!R.dead) {
      R.v += (Math.min(.68, .2 + R.d * .00036) - R.v) * .02 * dt;
      if (R.rail) {
        R.x += (R.rail.x - R.x) * .3 * dt;
        R.vx = 0;
      } else {
        var push = R.air ? dir * (R.grab ? .2 : .55) : KEY.r - KEY.l || thumb();
        R.vx += (push * reach() * (.085 + R.v * .3) - R.vx) * (R.air ? .04 : .13) * dt;
      }
    } else {
      R.v *= Math.pow(.955, dt);
      R.vx *= Math.pow(.95, dt);
    }
    var g0 = gy(R.x, R.d);
    R.d += R.v * dt;
    R.x = Math.max(-10.2, Math.min(10.2, R.x + R.vx * dt));
    base = gy(R.x, R.d);
    if (R.rail) {
      o = R.rail;
      R.h = o.top - base;
      R.rd += R.v * dt;
      var ty = KEY.u ? 0 : KEY.d ? 0 : dir * 1.45, st = Math.abs(R.yaw) > .8 ? "Boardslide" : KEY.u ? "Nose press" : KEY.d ? "Tail press" : "50-50";
      R.yaw += (-ty - R.yaw) * .16 * dt;
      R.press = (R.press || 0) + ((KEY.u ? -.42 : KEY.d ? .42 : 0) - (R.press || 0)) * .2 * dt;
      R.roll *= .8;
      R.rs[st] = (R.rs[st] || 0) + dt;
      say(st, "", 12);
      if (Math.random() < .5 * dt) puff(1, .09);
      if (R.d > o.s + o.len) railOff(.085);
    } else if (R.air) {
      R.press = 0;
      if (R.lock && dir !== R.lock) R.lock = 0;
      if (R.lock) dir = 0;
      R.vy -= G * (CH.moon ? .42 : 1) * dt;
      R.h += R.vy * dt - (base - g0) * .5;
      if (R.dead) {
        R.spin += .12 * dt;
        R.flip += .17 * dt;
      } else {
        var grab = KEY.s && R.gk !== -1, k;
        if (!grab) { for (k in touches) if (touches[k].g) grab = true; }
        if (grab) {
          R.grab = grabKind();
          R.held[R.grab] = (R.held[R.grab] || 0) + dt;
        } else {
          R.grab = null;
          R.sv += (-dir * .15 - R.sv) * .25 * dt;
          R.fv += ((KEY.d - KEY.u) * .17 - R.fv) * .3 * dt;
        }
        if (R.auto) {
          var a = Math.min(Math.abs(R.auto), .17 * dt) * (R.auto < 0 ? -1 : 1);
          R.flip += a;
          R.auto -= a;
        }
        R.spin += R.sv * dt;
        R.flip += R.fv * dt;
        // coming down with nothing held: the board settles onto the nearest clean angle
        if (R.vy < 0 && R.h < 2.2 && !dir && !grab && !KEY.u && !KEY.d && !R.auto) {
          R.spin += (Math.round(R.spin / Math.PI) * Math.PI - R.spin) * .14 * dt;
          R.flip += (Math.round(R.flip / 6.28318) * 6.28318 - R.flip) * .14 * dt;
        }
        var S = near(R.spin, Math.PI),
          F = near(R.flip, 2 * Math.PI),
          gs = Object.keys(R.held).filter(function (q) {
            return R.held[q] > 9;
          });
        if (S.n || F.n || gs.length) say(trickName(S.n, F.n * (R.flip < 0 ? -1 : 1), R.spin < 0, gs), "", 14);
      }
      if (R.h <= 0) {
        R.h = 0;
        if (R.dead) {
          R.vy = Math.abs(R.vy) * .45;
          if (R.vy < .03) {
            R.air = 0;
            R.vy = 0;
          } else puff(10, .1);
        } else {
          R.air = 0;
          R.vy = 0;
          puff(18, .11);
          land();
        }
      }
    } else if (!R.dead) {
      R.press = 0;
      if (Math.random() < (.25 + Math.abs(R.vx) * 9) * dt) puff(1 + (Math.abs(R.vx) * 14 | 0), .05 + Math.abs(R.vx) * .3);
      if (R.combo && (R.ct -= dt) <= 0) R.combo = 0;
    }
    if (!R.rail) {
      R.yaw += (-R.vx * 2.9 - R.yaw) * .18 * dt;
      R.roll += (-R.vx * 3.2 - R.roll) * .2 * dt;
    }
    R.gt += ((R.grab ? 1 : 0) - R.gt) * .28 * dt;
    if (R.grab) R.gl = R.grab;
    while (R.next < R.d + 78) R.next += Math.max(5.6, 8.8 - Math.max(0, R.next - 78) * .0036) + spawn(R.next);
    while (R.e < R.d + 80) {
      edge(R.e);
      R.e += 3;
    }
    while (R.own && R.own.length && R.own[0].s < R.d + 80) R.obs = R.obs.concat(onSnow(R.own.shift()));
    if (R.own && !R.dead && !R.air && !R.rail && R.d >= SL) arrive();
    var sw = R.v * dt;
    for (i = R.obs.length; i--;) {
      o = R.obs[i];
      if (o.s + (o.len || 0) < R.d - 8) {
        R.obs.splice(i, 1);
        continue;
      }
      if (R.dead) continue;
      var ds = o.s - R.d, dx = o.x - R.x, K = o.k.slice(0, 4);
      if (o.gate !== undefined && !o.ok && ds < 0) {
        o.ok = 1;
        if (Math.abs(o.gate - R.x) < 1.75) {
          R.pts += 50;
          if (R.slide) R.gap = Math.min(34, R.gap + 1.5);
          o.b = o.pair.b = 1;
          if (!R.air) say("+50", "", 50);
          blip(990);
        }
      }
      if (K === "kick") {
        if (!o.ok && ds < .9 * o.z && ds + sw > -1.1 * o.z && Math.abs(dx) < 1.35 * o.z && !R.air && !R.rail) {
          o.ok = 1;
          R.h = .8 * o.z;
          hop(o.z > 1 ? .185 + R.v * .17 : .135 + R.v * .13);
        }
      } else if (K === "rail") {
        if (!R.rail && !o.ok) {
          if (!R.air && ds < .5 && ds > -1.6 && Math.abs(dx) < .85) {
            o.ok = 1;
            railOn(o);
          } else if (R.air && R.vy <= 0 && ds < .2 && -ds < o.len - 1 && Math.abs(dx) < .8 && base + R.h <= o.top + .3 && base + R.h >= o.top - .7) {
            o.ok = 1;
            if (land()) railOn(o);
          }
        }
      } else if (
        K === "tree" && ds < .5 && ds + sw > -.4 && Math.abs(dx) < .5 * o.z && R.h < 1.9 * o.z ||
        K === "rock" && ds < .55 && ds + sw > -.4 && Math.abs(dx) < .68 * o.z && R.h < .5 * o.z
      ) crash();
    }
    if (R.sayT > 0 && (R.sayT -= dt) <= 0) $("#say").hidden = true;
    if (R.t > 420) $("#tip").hidden = true;
    chase(R, dt);
    if (!R.dead) {
      tape(R, dt);
      hud();
    }
    drawRun(R, dt, t, base);
  }
  function drawRun(R, dt, t, base) {
    var i,
      cy = R.cy = R.cy === undefined ? base : R.cy + (base + R.h * .86 - R.cy) * .16 * dt,
      cx = R.cx = R.cx === undefined
        ? 0
        : R.cx + (R.x * (small ? .94 : .82) + (R.vs && small ? Math.max(-.45, Math.min(.45, (R.gx - R.x) * .3 || 0)) : 0) - R.cx) * (small ? .2 : .16) * dt,
      nr = R.nr,
      jol = R.slide && R.gap < 12 && !reduced ? (12 - Math.max(0, R.gap)) * .0045 : 0,
      back = (small ? (R.vs ? 9.6 : 7.6) : 5.8) + nr * 5.4 + (R.cz = (R.cz || 0) + (Math.min(7, R.h) * .22 - (R.cz || 0)) * .1 * dt),
      tilt = (small ? .27 : .2) + nr * .06,
      P = mul(proj, mul(rz(reduced ? 0 : R.vx * .22), rx(tilt))),
      view = mul(P, tr(-cx + (Math.random() - .5) * jol, -(cy + (small ? 2.9 : 2.45) + nr * 1.7) + (Math.random() - .5) * jol, -back));
    R.at = (R.x - cx) * proj[0] / back;
    drawSky(-R.x * .012, -tilt, t);
    begin(mul(P, tr(-cx * .12, -1, 0)), t, 66);
    mesh(RM.peaks, ID, .8, 0);
    begin(view, t, 20);
    for (var k = Math.floor((R.d - 8) / GL), e = k + 3; k < e; k++) mesh(RM.ground, tr(0, 0, R.d - k * GL), .8, 0);
    var ln = [];
    for (i = 1; i < R.trail.length; i++) {
      var a = R.trail[i - 1], b = R.trail[i];
      if (!a || !b) continue;
      [-.15, .15].forEach(function (q) {
        [a, b].forEach(function (p) {
          ln.push(p[0] + q, gy(p[0] + q, p[1]) + .05, R.d - p[1], .42, .53, .66, 0, 1, .4);
        });
      });
    }
    if (!R.lt || R.d - R.lt > .35) {
      R.lt = R.d;
      R.trail.push(R.air || R.dead || R.rail ? null : [R.x, R.d]);
      if (R.trail.length > 26) R.trail.shift();
    }
    if (ln.length) {
      gl.bindBuffer(gl.ARRAY_BUFFER, RM.lb = RM.lb || gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ln), gl.DYNAMIC_DRAW);
      mesh({ b: RM.lb, n: ln.length / 9 }, ID, .9, 0, gl.LINES);
    }
    R.obs.forEach(function (o) {
      if (o.b > .01) o.b *= Math.pow(.95, dt);
      mesh(
        RM[o.k],
        mul(tr(o.x, o.y, R.d - o.s), mul(mul(ry(o.k === "tree" || o.k === "rock" ? o.r : 0), rz(o.b ? Math.sin(R.t * .5) * o.b * .4 : 0)), sc(o.z))),
        .86,
        0,
      );
    });
    if (R.own && R.d > SL - 90) mesh(RM.finish, tr(0, gy(0, SL), R.d - SL), .9, 0);
    if (R.vs) drawGhost(R, dt, view);
    var gd = (gy(R.x, R.d + .6) - gy(R.x, R.d - .6)) / 1.2;
    if (R.h > .12 && !R.rail) mesh(RM.shade, mul(tr(R.x, base + .06, 0), mul(rx(-1.5708), sc(Math.max(.4, 1 - R.h * .12)))), .8, 0);
    var q = GRABS[R.gl || "Indy"],
      w = R.gt || 0,
      pose = mul(rx(q[2] * w), mul(rz(q[3] * w), ry(q[4] * w))),
      pitch = R.rail ? (R.press || 0) : R.air ? (R.dead ? 0 : .1) : Math.atan(gd),
      lift = R.rail ? Math.abs(R.press || 0) * .9 : 0;
    var m = mul(
      tr(R.x, base + R.h + (CH.big ? .22 : .09) + lift, 0),
      mul(mul(ry(R.yaw), mul(rx(R.flip), ry(R.spin))), mul(pose, mul(mul(rz(R.roll), rx(pitch)), mul(rx(-1.5708), sc(CH.big ? 1.9 : .78))))),
    );
    gl.uniform1f(M.u("fg"), 0);
    mesh(RM.board, m, 1.12, 0);
    // the glove comes in from above, closes on the edge, and leaves with the grab
    if (w > .04) {
      var far = (1 - w) * 1.5, out = q[0] > 0 ? 1 : q[0] < 0 ? -1 : 0, end = q[1] > 1 ? 1 : q[1] < -1 ? -1 : 0;
      mesh(
        RM.glove,
        mul(
          m,
          mul(
            tr(q[0] + out * (.1 + far * .5), q[1] - end * .04, (end ? .2 : .08) + far),
            mul(end ? rx(-1.5708) : rz(out * 1.5708), sc(end ? 1.25 : 1.6)),
          ),
        ),
        1.15,
        0,
      );
    }
    drawChase(R, dt, view, back);
    drawDust(R, dt, view, back);
    var sp = [];
    for (i = R.spray.length; i--;) {
      var u = R.spray[i];
      u[4] -= .0055 * dt;
      u[0] += u[3] * dt;
      u[1] += u[4] * dt;
      u[2] += u[5] * dt;
      if (u[1] < gy(u[0], u[2]) - .1 || u[2] < R.d - 6) R.spray.splice(i, 1);
      else sp.push(u[0], u[1], R.d - u[2], u[6]);
    }
    points(sp, view, H * .06);
    var fk = [];
    if (!reduced) {
      for (i = 0; i < 150; i++) {
        var f = fl[i];
        if (CH.blizzard) {
          for (var bz = 1; bz < 5; bz++) {
            fk.push(
              ((f[0] + bz * 4.4 + R.t * .16) % 22 + 22) % 22 - 11 + cx,
              ((f[1] + bz * 2.7 + 6.5 - R.t * .06) % 8 + 8) % 8 - 1 + cy,
              ((f[2] * 2 + R.d + bz * 7) % 32 + 32) % 32 - 28,
              f[3] * 1.2,
            );
          }
        }
        fk.push(f[0] * 1.1 + cx, ((f[1] + 6.5 - R.t * .02 * (.6 + f[3] * .3)) % 8 + 8) % 8 - 1 + cy, ((f[2] * 2 + R.d) % 32 + 32) % 32 - 28, f[3]);
      }
    }
    points(fk, view, H * .03);
    drawArrow(dt);
  }

  /* ---- controls ---- */
  var CODES = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", Space: "s" };
  function runKey(e) {
    if (e.key === "Backspace") {
      e.preventDefault();
      return back();
    }
    if (RUN && RUN.dead) {
      if (!$("#over").hidden && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        var B = [].filter.call(document.querySelectorAll(".acts button"), function (q) {
          return !q.hidden;
        });
        B[(B.indexOf(document.activeElement) + (e.key === "ArrowLeft" ? B.length - 1 : 1)) % B.length].focus({ preventScroll: true });
      }
      return;
    }
    var k = CODES[e.code] || CODES[e.key] || (e.key === " " ? "s" : null);
    if (!k || !RUN) return;
    e.preventDefault();
    if (e.repeat) return;
    if (k === "s") {
      KEY.s = 1;
      KEY.gl =
        KEY.gr =
        KEY.gu =
        KEY.gd =
          0;
      if (RUN.rail) {
        RUN.gk = -1;
        railOff(.15);
      } else if (RUN.air) RUN.gk = 0;
      else {
        RUN.gk = -1;
        hop(.14);
      }
      return;
    }
    if (RUN.air && KEY.s && RUN.gk === 0) {
      KEY["g" + k] = 1;
      if (k === "l" || k === "r") KEY[k === "l" ? "gr" : "gl"] = 0;
      if (k === "u") KEY.gd = 0;
      if (k === "d") KEY.gu = 0;
      return;
    }
    if ((k === "u") && !RUN.air && !RUN.rail) {
      hop(.14);
      return;
    }
    KEY[k] = 1;
  }
  document.addEventListener("keyup", function (e) {
    var k = CODES[e.code] || CODES[e.key] || (e.key === " " ? "s" : null);
    if (!k) return;
    KEY[k] = 0;
    if (k === "s" && RUN) RUN.gk = 0;
  });
  addEventListener("blur", letGo);
  /* on a phone, no text selection, magnifier or "back" gesture starts from the picture */
  c.addEventListener("touchstart", function (e) {
    e.preventDefault();
  }, { passive: false });
  c.addEventListener("pointerdown", function (e) {
    if (mode !== "run" || !RUN || RUN.dead) return;
    var n = Object.keys(touches).length;
    touches[e.pointerId] = {
      d: e.clientX < cw / 2 ? -1 : 1,
      x: e.clientX,
      y: e.clientY,
      ly: e.clientY,
      yt: performance.now(),
      t: performance.now(),
      t0: performance.now(),
      cx: e.clientX,
      w: 130,
      g: n > 0 && RUN.air ? 1 : 0,
    };
    KEY.gl =
      KEY.gr =
      KEY.gu =
      KEY.gd =
        0;
  });
  addEventListener("pointermove", function (e) {
    var q = touches[e.pointerId];
    if (!q || mode !== "run" || !RUN) return;
    var dx = e.clientX - q.x, dy = e.clientY - q.y;
    if (q.g) {
      KEY.gl = dx < -24 ? 1 : 0;
      KEY.gr = dx > 24 ? 1 : 0;
      KEY.gu = dy < -24 ? 1 : 0;
      KEY.gd = dy > 24 ? 1 : 0;
      return;
    }
    q.cx = e.clientX;
    if (q.still && Math.abs(q.cx - q.hx) > 24) q.still = 0;
    q.d = q.cx < (q.hx === undefined ? cw / 2 : q.hx) ? -1 : 1;
    var now = performance.now();
    if (q.w > 200 && now - q.t < 260) {
      q.y = q.ly = e.clientY;
      q.yt = now;
      return;
    }
    if (now - q.yt > 220) {
      q.y = q.ly;
      q.yt = now;
      dy = e.clientY - q.y;
    }
    q.ly = e.clientY;
    /* a new thumb that leaves upwards at once is a jump, not a turn */
    if (!RUN.air && now - q.t0 < 200 && dy < -8 && -dy > Math.abs(dx) && -dy > (now - q.yt) * .2) q.t0 = now;
    if (Math.abs(dy) > 42) {
      q.y = e.clientY;
      q.yt = q.t = now;
      q.w = 260;
      var up = dy < 0;
      if (RUN.rail) { if (up) railOff(.15); }
      else if (RUN.air) RUN.auto += (up ? -1 : 1) * 6.28318;
      else if (up) hop(.14);
    }
  });
  ["pointerup", "pointercancel"].forEach(function (n) {
    addEventListener(n, function (e) {
      delete touches[e.pointerId];
    });
  });
  $("#again").onclick = function () {
    runStart();
    document.activeElement.blur();
  };
  $("#race").onclick = function () {
    race = 1;
    runStart();
    document.activeElement.blur();
  };
  $("#edit").onclick = function () {
    go("my-slope");
  };
  $("#bookb").onclick = book;

  /* ================= My slope: a slope you build with your own hands, 300 metres, kept in the address of a link ================= */
  var SL = 300, FULL = 120, OWN = null, SGIFT = null, ED = null, SLOPE = null;
  /* name, half width, where it begins and ends along the slope, height; the order is the one used in links */
  var KIND = [
    ["tree", "Tree", .8, 0, 0, 2.5],
    ["rock", "Rock", .8, 0, 0, .5],
    ["kick0", "Kicker", 1.3, -1, 1, .5],
    ["kick1", "Big kicker", 2.1, -2, 2, .8],
    ["rail0", "Rail", .7, 0, 10, .6],
    ["rail1", "Log", .7, 0, 10, .6],
    ["gate", "Gate", 2, 0, 0, 1],
  ];
  var FIRST =
    "2,0,24 0,-5,30 0,5,30 6,-2,44 0,3,46 6,3,58 1,-3,60 4,0,74 0,-4,76 0,4,80 3,0,100 0,-6,104 0,6,104 0,-7,112 0,7,112 6,0,128 5,-3,142 4,4,142 0,0,146 2,-3,168 2,3,168 1,0,170 6,0,186 0,-3,196 0,3,198 0,0,206 6,-5,216 6,5,228 3,0,250 0,-8,252 0,8,252 4,0,274"
      .split(" ").map(function (q) {
        q = q.split(",");
        return { k: +q[0], x: +q[1], s: +q[2] };
      });
  /* two bytes for each object: 3 bits for what, 5 for across, 8 for along. In front, the score to beat */
  function slopeCode(o, best) {
    var b = "";
    o.slice().sort(function (p, q) {
      return p.s - q.s || p.x - q.x;
    }).forEach(function (q) {
      b += String.fromCharCode(q.k << 5 | q.x + 9, q.s / 2);
    });
    return (best || 0).toString(36) + "." + btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
  }
  function unslope(t) {
    var m = /^([0-9a-z]{1,5})\.([\w-]{2,330})$/.exec(t || ""), o = [], d;
    if (!m) return null;
    try {
      d = atob(m[2].replace(/-/g, "+").replace(/_/g, "/"));
    } catch (e) {
      return null;
    }
    if (d.length % 2 || d.length > FULL * 2) return null;
    for (var i = 0; i < d.length; i += 2) {
      var a = d.charCodeAt(i), q = { k: a >> 5, x: (a & 31) - 9, s: d.charCodeAt(i + 1) * 2 };
      if (q.k > 6 || q.x > 9 || q.s < 14 || q.s > SL - 6) return null;
      o.push(q);
    }
    return { o: o, best: parseInt(m[1], 36) };
  }
  try {
    SLOPE = unslope(localStorage.getItem("bash_slope"));
  } catch (e) {}
  SLOPE = SLOPE || { o: FIRST, best: 0 };
  function keepSlope() {
    try {
      localStorage.setItem("bash_slope", slopeCode(SLOPE.o, SLOPE.best));
    } catch (e) {}
  }
  /* what an object of the drawing is on the snow */
  function onSnow(q) {
    var h = rnd(q.x + 20, q.s), K = KIND[q.k][0];
    function one(k, x, z) {
      return { k: k, x: x, s: q.s, y: gy(x, q.s) - .06, z: z, r: h * 6, b: 0, q: q };
    }
    if (K === "gate") {
      var c = "gate" + (q.s / 2 & 1), g = one(c, q.x - 1.7, 1);
      g.gate = q.x;
      g.pair = one(c, q.x + 1.7, 1);
      return [g, g.pair];
    }
    var o = one(K, q.x, K === "tree" ? .85 + h * .5 : K === "rock" ? .9 + h * .4 : K === "kick1" ? 1.7 : 1);
    if (K.slice(0, 4) === "rail") {
      var y = -9;
      for (var i = 0; i <= 10; i++) y = Math.max(y, gy(q.x, q.s + i));
      o.len = 10;
      o.y = o.top = y + .62;
    }
    return [o];
  }
  function drawThing(o, d, g) {
    mesh(
      RM[o.k],
      mul(tr(o.x, o.y, d - o.s), mul(ry(o.k === "tree" || o.k === "rock" ? o.r : 0), sc(o.z * (o.pop === undefined ? 1 : o.pop)))),
      g || .86,
      0,
    );
  }
  function finishMesh() {
    var o = K3.Mo();
    [-1, 1].forEach(function (s) {
      o.box(s * 9.6, 2.2, 0, .3, 4.8, .3, "#e6eef5").box(s * 9.6, .3, 0, .7, .6, .7, "#e8505b");
    });
    for (var i = 0; i < 24; i++) for (var j = 0; j < 2; j++) o.box(-9.2 + i * .8, 3.7 + j * .7, 0, .8, .7, .12, (i + j) & 1 ? "#141a22" : "#eef4fa");
    RM.finish = buf(o.d);
  }
  /* ---- the whole slope seen from above, start on the left ---- */
  var DOT = ["#2f5a55", "#6a7690", "#3f8fd0", "#e8505b", "#2f7fc0", "#9a6d42", "#e8505b"];
  function slopeMap(cv, o, a, b) {
    var x = cv.getContext("2d");
    cv.width = SL;
    cv.height = 25;
    x.fillStyle = "#c3d3e4";
    x.fillRect(0, 0, SL, 25);
    x.fillStyle = "#b3c5d9";
    for (var i = 50; i < SL; i += 50) x.fillRect(i, 0, 1, 25);
    for (i = 0; i < 25; i++) {
      x.fillStyle = i & 2 ? "#141a22" : "#fff";
      x.fillRect(SL - 4, i, 2, 1);
      x.fillStyle = i & 2 ? "#fff" : "#141a22";
      x.fillRect(SL - 2, i, 2, 1);
    }
    o.forEach(function (q) {
      var y = q.x + 12;
      x.fillStyle = DOT[q.k];
      if (q.k === 0) {
        x.fillRect(q.s - 1, y - 1, 3, 3);
        x.fillStyle = "#4d857b";
        x.fillRect(q.s, y - 1, 1, 1);
      } else if (q.k === 1) x.fillRect(q.s - 1, y, 3, 2);
      else if (q.k === 2) x.fillRect(q.s - 1, y - 1, 3, 4);
      else if (q.k === 3) x.fillRect(q.s - 2, y - 2, 4, 5);
      else if (q.k < 6) x.fillRect(q.s, y, 10, 1);
      else {
        x.fillStyle = q.s / 2 & 1 ? "#2f7fc0" : "#e8505b";
        x.fillRect(q.s, y - 2, 2, 1);
        x.fillRect(q.s, y + 2, 2, 1);
      }
    });
    if (a !== undefined) {
      x.strokeStyle = "#0b0d10";
      x.lineWidth = 2;
      x.strokeRect(Math.max(1, a), 1, Math.min(SL - 1, b) - Math.max(1, a), 23);
    }
  }
  /* small pictures of the objects, made with the real models */
  function icons() {
    var w = 44, h = 34, P = [FO * h / w, 0, 0, 0, 0, FO, 0, 0, 0, 0, -1.002, -1, 0, 0, -.2, 0], far = [4.7, 2.5, 5.6, 4.6, 6.4, 6.4, 5];
    KIND.forEach(function (K, n) {
      var cv = $("#kit button:nth-child(" + (n + 1) + ") canvas"), x = cv.getContext("2d"), px = new Uint8Array(w * h * 4);
      cv.width = w;
      cv.height = h;
      gl.viewport(0, 0, w, h);
      gl.clearColor(1, 0, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      begin(
        mul(
          P,
          mul(
            tr(n > 3 && n < 6 ? .5 : 0, [-1.3, -.3, -.35, -.35, .3, .3, -.75][n], -far[n]),
            mul(rx(n > 3 ? .3 : .36), ry([0, -.5, -1, -1, 1, 1, -.4][n])),
          ),
        ),
        0,
        90,
      );
      gl.uniform3fv(M.u("tw"), [1.15, 1.18, 1.22]);
      gl.uniform2f(M.u("r"), w, h);
      if (n === 6) {
        mesh(RM.gate0, tr(-1.1, 0, 0), 1, 0);
        mesh(RM.gate0, tr(.7, 0, 0), 1, 0);
      } else mesh(RM[K[0]], n > 3 ? mul(tr(0, 0, 2.6), sxyz(2.6, 1.5, .52)) : ID, 1, 0);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      var im = x.createImageData(w, h);
      for (var i = 0; i < w * h; i++) {
        var a = ((h - 1 - (i / w | 0)) * w + i % w) * 4;
        if (px[a] > 250 && px[a + 1] < 5 && px[a + 2] > 250) continue;
        for (var j = 0; j < 3; j++) im.data[i * 4 + j] = px[a + j];
        im.data[i * 4 + 3] = 255;
      }
      x.putImageData(im, 0, 0);
    });
    gl.clearColor(0, 0, 0, 1);
  }
  /* ---- the workshop ---- */
  function edStart() {
    if (!RM.ground) runMeshes();
    if (!RM.finish) finishMesh();
    rideBoard();
    if (!ED) {
      ED = { s: 14, go: 14, k: 0, at: null, hit: null, things: [], edges: [], puffs: [], pic: 0 };
      var die = seeded(5);
      for (var s = -33; s < SL + 90; s += 3) {
        [-1, 1].forEach(function (q) {
          if (die() < .8) {
            var x = q * (11 + die() * 5), z = s + die() * 2;
            ED.edges.push({ k: "tree", x: x, s: z, y: gy(x, z) - .06, z: .9 + die() * .8, r: die() * 6 });
          }
        });
      }
    }
    ED.at = ED.hit = null;
    ED.down = null;
    $("#build").hidden = false;
    $("#how").textContent = coarse
      ? "Tap the snow to place, tap an object to remove it. Slide to move along."
      : "Click the snow to place, click an object to remove it. Drag or scroll to move along.";
    tool(ED.k);
    fresh();
  }
  function edStop() {
    $("#build").hidden = true;
    if (ED) ED.at = ED.hit = null;
  }
  function tool(k) {
    ED.k = k;
    document.querySelectorAll("#kit button").forEach(function (b, i) {
      b.setAttribute("aria-pressed", i === k);
    });
  }
  /* after every change */
  function fresh(q) {
    ED.things = [];
    SLOPE.o.forEach(function (o) {
      onSnow(o).forEach(function (t) {
        if (o === q) t.pop = .2;
        ED.things.push(t);
      });
    });
    ED.map = null;
    $("#many").textContent = SLOPE.o.length + " of " + FULL;
  }
  function changed(q) {
    ED.was = null;
    $("#mix").textContent = "Random";
    $("#wipe").textContent = "Clear";
    SLOPE.best = 0;
    keepSlope();
    fresh(q);
  }
  function edView() {
    var D = (small ? 11 : 12.4) * FO / (W / H), t = small ? .92 : .58;
    return { D: D, t: t, Y: D * Math.sin(t), Z: D * Math.cos(t) };
  }
  /* the spot of snow under a point of the screen */
  function under(px, py) {
    var V = edView(),
      a = (px / cw * 2 - 1) * W / H / FO,
      b = (1 - py / ch * 2) / FO,
      c = Math.cos(V.t),
      s = Math.sin(V.t),
      dy = c * b - s,
      dz = -s * b - c,
      h = 0,
      x = 0,
      z = 0;
    if (dy > -.05) return null;
    for (var i = 0; i < 4; i++) {
      var u = (h - V.Y) / dy;
      x = a * u;
      z = V.Z + dz * u;
      h = gy(x, ED.s - z);
    }
    return { x: x, s: ED.s - z };
  }
  function snap(p) {
    if (!p || Math.abs(p.x) > 10.4 || p.s < 12 || p.s > SL - 2) return null;
    return { x: Math.max(-9, Math.min(9, Math.round(p.x))), s: Math.max(14, Math.min(SL - 6, Math.round(p.s / 2) * 2)) };
  }
  /* the object under a point of the screen: the nearest one, seen from the camera */
  function aim(px, py) {
    var best = null, far = 1;
    if (!ED.view) return null;
    SLOPE.o.forEach(function (o) {
      var K = KIND[o.k], z = ED.s - o.s;
      if (Math.abs(z) > 90) return;
      var y = gy(o.x, o.s),
        rail = K[4] > 5,
        A = rail ? pj(ED.view, o.x, y + .5, z) : pj(ED.view, o.x - (o.k === 6 ? 1.7 : 0), y + .1, z),
        B = rail ? pj(ED.view, o.x, y + .5, z - 10) : pj(ED.view, o.x + (o.k === 6 ? 1.7 : 0), y + K[5], z),
        U = Math.abs(pj(ED.view, o.x + 1, y, z)[0] - pj(ED.view, o.x, y, z)[0]),
        dx = B[0] - A[0],
        dy = B[1] - A[1],
        u = Math.max(0, Math.min(1, ((px - A[0]) * dx + (py - A[1]) * dy) / (dx * dx + dy * dy || 1))),
        d = Math.hypot(px - A[0] - dx * u, py - A[1] - dy * u) / Math.max(coarse ? 15 : 10, U * (o.k === 6 ? .7 : K[2]));
      if (d < far) {
        far = d;
        best = o;
      }
    });
    return best;
  }
  function over(x, s) {
    return SLOPE.o.filter(function (o) {
      var K = KIND[o.k];
      return Math.abs(o.x - x) < Math.min(1, K[2]) && s >= o.s + Math.min(K[3], 0) && s <= o.s + K[4];
    })[0] || null;
  }
  function snowPuff(o) {
    for (var i = 0; i < 26; i++) {
      var z = o.s + (KIND[o.k][4] > 5 ? Math.random() * 10 : 0);
      ED.puffs.push([
        o.x + (Math.random() - .5) * 1.6,
        gy(o.x, z) + .1,
        z,
        (Math.random() - .5) * .09,
        .04 + Math.random() * .08,
        (Math.random() - .5) * .09,
        1 + Math.random() * 1.6,
      ]);
    }
  }
  function act(at, hit) {
    if (hit) {
      SLOPE.o = SLOPE.o.filter(function (o) {
        return o !== hit;
      });
      snowPuff(hit);
      blip(260);
      changed();
    } else if (at) {
      if (SLOPE.o.length >= FULL) {
        $("#how").textContent = "The slope is full. Click an object to remove it.";
        return blip(140);
      }
      var q = { k: ED.k, x: at.x, s: at.s };
      SLOPE.o = SLOPE.o.concat(q);
      snowPuff(q);
      blip(560 + ED.k * 45);
      changed(q);
    }
  }
  function edFrame(dt, t) {
    var V = edView(), P = mul(proj, rx(V.t)), i;
    ED.go = Math.max(4, Math.min(SL - 8, ED.go));
    ED.s += (ED.go - ED.s) * (reduced ? 1 : 1 - Math.pow(.78, dt));
    var view = ED.view = mul(P, tr(0, -V.Y, -V.Z));
    if (ED.mouse && !ED.down) {
      ED.hit = aim(ED.mouse[0], ED.mouse[1]);
      ED.at = snap(under(ED.mouse[0], ED.mouse[1]));
    }
    /* the pictures of the tools need the colours of the hour, known from the first frame on */
    if (!ED.pic) {
      ED.pic = 1;
      icons();
      gl.viewport(0, 0, W, H);
    }
    drawSky(0, -V.t, t);
    begin(view, t, V.D + 22);
    for (var k = Math.floor((ED.s - 60) / GL), e = k + 4; k < e; k++) mesh(RM.ground, tr(0, 0, ED.s - k * GL), .8, 0);
    /* a line of blue paint every ten metres, as on a race slope */
    var ln = [], z, x;
    for (z = 0; z < SL; z += 10) {
      if (z < ED.s - 50 || z > ED.s + 70) continue;
      for (x = -10; x < 10; x += 2) {
        if (z % 50 && (x + 10) % 4) continue;
        [x, x + (z % 50 ? 1 : 2)].forEach(function (a) {
          ln.push(a, gy(a, z) + .05, ED.s - z, .34, .52, .72, 0, 1, .4);
        });
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, RM.lb = RM.lb || gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ln), gl.DYNAMIC_DRAW);
    if (ln.length) mesh({ b: RM.lb, n: ln.length / 9 }, ID, .9, 0, gl.LINES);
    ED.edges.forEach(function (o) {
      if (o.s > ED.s - 40 && o.s < ED.s + 75) drawThing(o, ED.s);
    });
    mesh(RM.finish, tr(0, gy(0, SL), ED.s - SL), .9, 0);
    mesh(RM.board, mul(tr(0, gy(0, 2) + .1, ED.s - 2), mul(rx(-1.5708), sc(.9))), 1.12, 0);
    ED.things.forEach(function (o) {
      if (o.pop !== undefined && (o.pop += (1.02 - o.pop) * (reduced ? 1 : 1 - Math.pow(.8, dt))) > .99) o.pop = undefined;
      if (o.s < ED.s - 45 || o.s > ED.s + 75) return;
      if (o.q === ED.hit && !ED.down) {
        gl.uniform1f(M.u("gh"), 1);
        drawThing(o, ED.s, 1.7);
        gl.uniform1f(M.u("gh"), 0);
      } else drawThing(o, ED.s);
    });
    if (ED.at && !ED.hit && !ED.down) {
      gl.uniform1f(M.u("gh"), 1);
      onSnow({ k: ED.k, x: ED.at.x, s: ED.at.s }).forEach(function (o) {
        drawThing(o, ED.s, 1.5);
      });
      gl.uniform1f(M.u("gh"), 0);
    }
    var sp = [];
    for (i = ED.puffs.length; i--;) {
      var u = ED.puffs[i];
      u[4] -= .0055 * dt;
      u[0] += u[3] * dt;
      u[1] += u[4] * dt;
      u[2] += u[5] * dt;
      if (u[1] < gy(u[0], u[2]) - .1) ED.puffs.splice(i, 1);
      else sp.push(u[0], u[1], ED.s - u[2], u[6]);
    }
    points(sp, view, H * (small ? .2 : .1));
    flakes(dt, t);
    gl.disable(gl.DEPTH_TEST);
    drawArrow(dt);
    var m = Math.round(ED.s);
    if (ED.map !== m) {
      ED.map = m;
      slopeMap($("#map"), SLOPE.o, m - (small ? 22 : 9), m + (small ? 34 : 26));
    }
    c.style.cursor = ED.hit || ED.at ? "pointer" : "";
  }
  function edKey(e) {
    var b = e.target.closest && e.target.closest("button"),
      d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[e.key];
    if (/^[1-7]$/.test(e.key)) return tool(e.key - 1);
    if (d) {
      e.preventDefault();
      if (b) b.blur();
      var a = ED.at || { x: 0, s: Math.round(ED.s / 2) * 2 + 4 };
      ED.mouse = null;
      ED.at = { x: Math.max(-9, Math.min(9, a.x + d[0])), s: Math.max(14, Math.min(SL - 6, a.s + d[1])) };
      ED.hit = over(ED.at.x, ED.at.s);
      if (ED.at.s > ED.go + 14 || ED.at.s < ED.go - 2) ED.go = ED.at.s - 6;
    } else if (!b && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      act(ED.at, ED.hit);
      if (ED.at) ED.hit = over(ED.at.x, ED.at.s);
    } else if ((e.key === "Backspace" || e.key === "Delete") && ED.hit) {
      e.preventDefault();
      act(null, ED.hit);
      ED.hit = null;
    }
  }
  c.addEventListener("pointerdown", function (e) {
    if (mode !== "build" || e.button) return;
    ED.down = { x: e.clientX, y: e.clientY, s: ED.go, id: e.pointerId, moved: 0 };
    c.setPointerCapture(e.pointerId);
  });
  c.addEventListener("pointermove", function (e) {
    if (mode !== "build") return;
    if (e.pointerType === "mouse") ED.mouse = [e.clientX, e.clientY];
    var q = ED.down;
    if (!q || q.id !== e.pointerId) return;
    if (Math.abs(e.clientY - q.y) > 9 || Math.abs(e.clientX - q.x) > 12) q.moved = 1;
    if (q.moved) ED.go = q.s + (e.clientY - q.y) / ch * (small ? 62 : 30);
  });
  c.addEventListener("pointerup", function (e) {
    if (mode !== "build" || !ED.down) return;
    var q = ED.down;
    ED.down = null;
    if (!q.moved) act(snap(under(e.clientX, e.clientY)), aim(e.clientX, e.clientY));
  });
  c.addEventListener("pointercancel", function () {
    if (ED) ED.down = null;
  });
  c.addEventListener("pointerleave", function () {
    if (ED && !ED.down) ED.mouse = ED.at = ED.hit = null;
  });
  c.addEventListener("wheel", function (e) {
    if (mode !== "build") return;
    e.preventDefault();
    ED.go -= Math.max(-60, Math.min(60, e.deltaY)) * .09;
  }, { passive: false });
  (function () {
    var held = 0, m = $("#map"), kit = $("#kit");
    function to(e) {
      var r = m.getBoundingClientRect();
      ED.go = (e.clientX - r.left) / r.width * SL - 6;
    }
    m.onpointerdown = function (e) {
      held = 1;
      m.setPointerCapture(e.pointerId);
      to(e);
    };
    m.onpointermove = function (e) {
      if (held) to(e);
    };
    m.onpointerup = m.onpointercancel = function () {
      held = 0;
    };
    KIND.forEach(function (K, i) {
      var b = el("button");
      b.append(el("canvas"));
      b.title = K[1] + " (" + (i + 1) + ")";
      b.setAttribute("aria-label", K[1]);
      b.onclick = function () {
        tool(i);
        blip(560 + i * 45);
      };
      kit.append(b);
    });
    $("#ride").onclick = function () {
      OWN = { o: SLOPE.o, best: SLOPE.best, from: "my-slope" };
      go("slope-ride");
    };
    $("#send").onclick = function () {
      share(
        $("#send"),
        "/#slope=" + slopeCode(SLOPE.o, SLOPE.best),
        SLOPE.best ? "I built you a slope. Beat " + SLOPE.best + "." : "I built you a slope.",
      );
    };
    /* both throw the slope away: the same button brings it back until the next change */
    [["#mix", 700, shuffle], ["#wipe", 200, function () {
      return [];
    }]].forEach(function (q) {
      $(q[0]).onclick = function () {
        var back = ED.was && ED.was[0] === q[0] ? ED.was : null, old = [q[0], SLOPE.o, SLOPE.best];
        SLOPE.o = back ? back[1] : q[2]();
        ED.go = 14;
        blip(q[1]);
        changed();
        if (back) {
          SLOPE.best = back[2];
          keepSlope();
        } else if (old[1].length) {
          ED.was = old;
          $(q[0]).textContent = "Undo";
        }
      };
    });
  })();
  /* a slope made by chance, but one that can be ridden */
  function shuffle() {
    var o = [], s = 22, n = 0;
    function put(k, x, at) {
      o.push({ k: k, x: Math.max(-9, Math.min(9, Math.round(x))), s: Math.round(at / 2) * 2 });
    }
    function die(a, b) {
      return a + Math.random() * (b - a);
    }
    while (s < SL - 22) {
      var r = n++ % 5, x = die(-5, 5);
      if (r === 0) {
        put(Math.random() < .3 ? 3 : 2, x, s);
        put(0, x - 6, s + 4);
        put(0, x + 6, s + 4);
        s += 20;
      } else if (r === 1) {
        put(6, x, s);
        put(6, x + die(-4, 4), s + 10);
        s += 18;
      } else if (r === 2) {
        put(Math.random() < .5 ? 4 : 5, x, s);
        put(1, x + (x > 0 ? -5 : 5), s + 4);
        s += 20;
      } else {
        put(0, -8 + die(0, 3), s);
        put(Math.random() < .3 ? 1 : 0, die(-2.5, 2.5), s + 4);
        put(0, 8 - die(0, 3), s + 2);
        s += 14;
      }
    }
    return o;
  }
  /* a link in the clipboard, or the phone's own share sheet */
  function share(b, path, text) {
    var u = location.origin + path, was = b.textContent;
    function said(s) {
      b.textContent = s;
      setTimeout(function () {
        b.textContent = was;
      }, 1800);
    }
    if (navigator.share && coarse) navigator.share({ title: "BASH", text: text, url: u }).catch(function () {});
    else {
      navigator.clipboard.writeText(u).then(function () {
        said("Copied");
      }, function () {
        said("Copy failed");
      });
    }
  }
  /* a slope that came in a link */
  VIEW["my-slope"] = function (b) {
    var g = SGIFT,
      cv = el("canvas", "map"),
      ride = el("button", "go", "Ride it"),
      keep = el("button", "go two", "Keep it"),
      own = el("button", "go two", "Build mine"),
      p = el("p");
    slopeMap(cv, g.o);
    cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", "The slope you were sent, from above");
    ride.onclick = function () {
      OWN = { o: g.o, best: g.best, from: location.hash.slice(1), gift: 1 };
      go("slope-ride");
    };
    keep.onclick = function () {
      SLOPE = { o: g.o, best: 0 };
      keepSlope();
      go("my-slope");
    };
    own.onclick = function () {
      go("my-slope");
    };
    p.append(ride, keep, own);
    b.append(cmd("open slope.gift"), para("Someone built you a slope." + (g.best ? " Their score to beat: " + g.best + "." : "")), cv);
    if (localStorage.getItem("bash_slope")) b.append(para("Keeping it replaces the one you built."));
    b.append(p);
  };
  /* over the line, on the board */
  function arrive() {
    var R = RUN, tot = SL + R.pts, was = OWN.best;
    R.dead = R.done = 1;
    R.end = SL;
    for (var i = 0; i < 90; i++) {
      R.spray.push([
        R.x + (Math.random() - .5) * 5,
        gy(R.x, R.d) + .3,
        R.d + 1 + Math.random() * 4,
        (Math.random() - .5) * .1,
        .09 + Math.random() * .13,
        R.v * .8,
        1 + Math.random() * 2,
      ]);
    }
    [523, 659, 784, 1047].forEach(function (f, i) {
      setTimeout(function () {
        blip(f);
      }, i * 90);
    });
    if (!OWN.gift) {
      credit("slope");
      if (tot > SLOPE.best && !R.cheat) {
        OWN.best = SLOPE.best = tot;
        keepSlope();
      }
    }
    $("#tip").hidden = $("#say").hidden = true;
    hud();
    result(R, OWN.gift && was ? (tot > was ? "You beat it" : "Finished") : was && tot > was ? "New best" : "Finished", [
      tot + " points, all the way down.",
      OWN.gift && was ? "Score to beat: " + was + "." : "",
    ]);
  }

  /* ================= Save file: fifty things to find, one block each ================= */
  var SAVED = {}, ITEMS = null, wasGold = 0;
  try {
    (JSON.parse(localStorage.getItem("bash_save")) || []).forEach(function (k) {
      if (typeof k === "string") SAVED[k] = 1;
    });
  } catch (e) {}
  if (MINE) SAVED.board = 1;
  if (F[1][0].fixed) SAVED.fixed = 1;
  /* secrets: what it is called once found, and the hint before that */
  var SECRETS = [
    ["letter", "Knocked a letter down", "Those letters are not glued to the ground."],
    ["lamp", "Played with the light", "Somebody left a light on, up there."],
    ["chair", "Hit the ski lift", "The ski lift is within range."],
    ["mines", "Cleared the mines", "The minesweeper can be won."],
    ["fixed", "Repaired the damaged file", "One of the files is broken. Do something."],
    ["board", "Painted a board", "Every board here was painted by someone."],
    ["slope", "Built a slope and rode it to the end", "Your own slope has a finish line."],
    ["ghost", "Beat your ghost", "Somebody rides exactly like you. Go faster."],
  ];
  /* the blocks that teach a cheat code. The last code, Everything, comes with half of the save file */
  var TEACH = { chair: "blizzard", Backflip: "moon", mines: "time", letter: "dance", board: "big" }, HALF = 25, KNOWN = {},
    WAY = { blizzard: "Near the ski lift", moon: "Land a Backflip", time: "In the mines", dance: "Near the letters", big: "Paint a board", all: "Find " + HALF + " blocks" };
  /* a code is known once its block is found, or once somebody typed it without being told */
  function knows(id) {
    return !!SAVED["code:" + id] || (id === "all" ? count() >= HALF : items().some(function (q) {
      return q.code === id && q.has();
    }));
  }
  /* the codes known since the last time this was asked */
  function taught() {
    return CODE.filter(function (k) {
      return !KNOWN[k[0]] && knows(k[0]) && (KNOWN[k[0]] = 1);
    });
  }
  function items() {
    if (ITEMS) return ITEMS;
    ITEMS = [];
    BOOK.forEach(function (g) {
      g[2].forEach(function (k) {
        ITEMS.push({
          g: "trick",
          n: k,
          code: TEACH[k],
          hint: "A trick to land in Drop in: " + k + ".",
          has: function () {
            return learnt[k];
          },
        });
      });
    });
    function saved(g, id, n, hint) {
      ITEMS.push({
        g: g,
        n: n,
        code: TEACH[id],
        use: g === "code" && id.slice(5),
        hint: hint,
        has: function () {
          return SAVED[id];
        },
      });
    }
    CODE.forEach(function (k) {
      saved("code", "code:" + k[0], "Cheat code: " + k[1], "A cheat code you have not used: " + k[1] + ".");
    });
    F[0].forEach(function (f) {
      saved("file", "file:" + f.id, "Opened " + f.n, "Slot 1, a file you have not opened: " + f.n + ".");
    });
    [["dawn", "Dawn"], ["day", "Broad daylight"], ["dusk", "Sunset"], ["night", "Night"]].forEach(function (k) {
      saved("sky", "sky:" + k[0], k[1] + " over the valley", "The valley follows the clock in Belgium. Not seen yet: " + k[1].toLowerCase() + ".");
    });
    SECRETS.forEach(function (k) {
      saved("secret", k[0], k[1], k[2]);
    });
    return ITEMS;
  }
  function count() {
    return items().filter(function (q) {
      return q.has();
    }).length;
  }
  function credit(id) {
    if (SAVED[id]) return;
    SAVED[id] = 1;
    if (id.slice(0, 5) === "code:") KNOWN[id.slice(5)] = 1;
    try {
      localStorage.setItem("bash_save", JSON.stringify(Object.keys(SAVED)));
    } catch (e) {}
    var s = SECRETS.filter(function (k) {
      return k[0] === id;
    })[0], c = taught();
    if (s || c.length) toast(s ? s[1] : "", c);
    else if (count() === items().length) toast("");
  }
  var toastT = 0;
  function toast(s, codes) {
    var n = count(), all = n === items().length, e = $("#toast");
    e.textContent = "";
    e.append(
      K3.card(),
      el("b", "", "Save file " + n * 100 / items().length + "%"),
      el("span", "", all ? "That was all of it. Go look at the title." : s),
    );
    (codes || []).forEach(function (k) {
      e.append(el("span", "code", "Cheat code: " + k[1] + " " + arrows(k[2])));
    });
    e.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () {
      e.hidden = true;
    }, all || codes && codes.length ? 7000 : 3400);
    [784, 1175].forEach(function (f, i) {
      setTimeout(function () {
        blip(f);
      }, i * 90);
    });
    gild();
  }
  /* 100 %: everything that says BASH turns to gold */
  function gold(r, g, b) {
    var v = r * .3 + g * .59 + b * .11, R = [[0, .1, .05, .01], [.3, .47, .25, .04], [.55, .87, .56, .13], [.8, 1, .82, .35], [1, 1, .97, .8]], i = 0;
    while (i < 3 && v > R[i + 1][0]) i++;
    var u = Math.max(0, Math.min(1, (v - R[i][0]) / (R[i + 1][0] - R[i][0])));
    return [1, 2, 3].map(function (k) {
      return R[i][k] + (R[i + 1][k] - R[i][k]) * u;
    });
  }
  function gild() {
    if (wasGold || count() < items().length) return;
    wasGold = 1;
    LT.forEach(function (l, i) {
      var a = l.d.slice();
      for (var j = 0; j < a.length; j += 9) {
        var k = gold(a[j + 3], a[j + 4], a[j + 5]);
        a[j + 3] = k[0];
        a[j + 4] = k[1];
        a[j + 5] = k[2];
      }
      gl.deleteBuffer(l.g.b);
      l.g = buf(a);
      setTimeout(function () {
        kick(l, .09);
      }, i * 90);
    });
    var cv = $("#home canvas"), x = cv.getContext("2d"), im = x.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i] > 250 && d[i + 1] > 250) continue;
      var k = gold(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
      for (var j = 0; j < 3; j++) d[i + j] = k[j] * 255;
    }
    x.putImageData(im, 0, 0);
  }
  /* 8 by 8 pictures, one for each family */
  var GLYPH = {
    trick: ["......11", ".....112", "....112.", "...112..", "..112...", ".112....", "112.....", "12......"],
    code: ["...11...", "...11...", "...22...", "112..211", "112..211", "...22...", "...11...", "...11..."],
    file: [".11111..", ".1...11.", ".1....1.", ".1.22.1.", ".1....1.", ".1.22.1.", ".1....1.", ".111111."],
    sky: ["...11...", "........", "..1111..", ".112211.", "11222211", "........", "22222222", ".222222."],
    secret: ["..1111..", ".11..11.", ".....11.", "....11..", "...11...", "...22...", "........", "...22..."],
  };
  var TINT = {
    trick: ["#0f3350", "#8fd3ff"],
    code: ["#4a3408", "#ffc94d"],
    file: ["#2b3440", "#e6eef5"],
    sky: ["#4d2513", "#ff9d5c"],
    secret: ["#4a1220", "#ff6b7d"],
  };
  VIEW.save = function (b) {
    var g = el("div", "blocks"), what = el("p", "what"), n = count(), N = items().length, top = el("p", "pct");
    var a = el("a", "", "Codes " + CODE.filter(function (k) {
      return knows(k[0]);
    }).length + "/" + CODE.length);
    a.href = "#cheats";
    a.setAttribute("aria-label", "Cheat codes, " + a.textContent.slice(6).replace("/", " of "));
    top.append(el("b", "", n * 100 / N + "%"), el("span", "", n + " of " + N), a);
    function code(id) {
      return CODE.filter(function (k) {
        return k[0] === id;
      })[0];
    }
    function told(k) {
      return ", " + arrows(k[2]) + " on the title.";
    }
    function tell(q) {
      var k = q && code(q.code || q.use);
      what.textContent = !q
        ? (n === N
          ? "Nothing left to find. BASH is gold now."
          : "Each block is something to find. A yellow corner teaches a cheat code. At 100%, BASH changes.")
        : q.use
        ? (knows(q.use)
          ? (q.has() ? "Used: " : "To try: ") + k[1] + told(k)
          : "Cheat code: " + k[1] + ". " + WAY[q.use] + ".")
        : q.has()
        ? q.n + "." + (k ? " Cheat code: " + k[1] + told(k) : "")
        : q.hint + (k ? " It teaches a cheat code." : "");
    }
    items().forEach(function (q) {
      var k = el("button"), cv = el("canvas"), x = cv.getContext("2d"), has = q.has();
      cv.width = cv.height = 12;
      if (has) {
        x.fillStyle = TINT[q.g][0];
        x.fillRect(0, 0, 12, 12);
        GLYPH[q.g].forEach(function (r, j) {
          for (var i = 0; i < 8; i++) {
            if (r[i] === ".") continue;
            x.globalAlpha = r[i] === "2" ? .55 : 1;
            x.fillStyle = TINT[q.g][1];
            x.fillRect(i + 2, j + 2, 1, 1);
          }
        });
      }
      k.className = (has ? "has" : "") + (q.code ? " teach" : "");
      k.setAttribute("aria-label", has ? q.n : (q.code ? "Empty block, teaches a cheat code. " : "Empty block. ") + q.hint);
      k.append(cv);
      k.onmouseenter = k.onfocus = k.onclick = function () {
        tell(q);
      };
      g.append(k);
    });
    g.onmouseleave = function () {
      tell();
    };
    tell();
    b.append(
      cmd("cat save.dat"),
      top,
      g,
      what,
    );
  };
  (function () {
    /* the blocks can be walked with the arrows */
    $("#file").addEventListener("keydown", function (e) {
      var g = e.target.closest(".blocks"), d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.key];
      if (!g || !d) return;
      e.preventDefault();
      e.stopPropagation();
      var n = g.children[[].indexOf.call(g.children, e.target) + d];
      if (n) n.focus();
    });
  })();

  gild();
  taught();

  /* ================= boot: the star, drawn in one stroke, then the picture comes in ================= */
  var BAYER = [
    0,
    32,
    8,
    40,
    2,
    34,
    10,
    42,
    48,
    16,
    56,
    24,
    50,
    18,
    58,
    26,
    12,
    44,
    4,
    36,
    14,
    46,
    6,
    38,
    60,
    28,
    52,
    20,
    62,
    30,
    54,
    22,
    3,
    35,
    11,
    43,
    1,
    33,
    9,
    41,
    51,
    19,
    59,
    27,
    49,
    17,
    57,
    25,
    15,
    47,
    7,
    39,
    13,
    45,
    5,
    37,
    63,
    31,
    55,
    23,
    61,
    29,
    53,
    21,
  ];
  function boot() {
    var o = $("#boot"),
      x = o.getContext("2d"),
      w = o.width = Math.ceil(innerWidth / 5),
      h = o.height = Math.ceil(innerHeight / 5),
      S = Math.min(w, h) * .36 / 420,
      ox = w / 2 - 207 * S,
      oy = h * .44 - 205 * S,
      P = [[25, 387], [194, 20], [400, 385], [12, 157], [407, 157]].map(function (p) {
        return [ox + p[0] * S, oy + p[1] * S];
      }),
      seg = [],
      T = 0,
      i,
      t1,
      logo = K3.logo(),
      over = false;
    for (i = 0; i < 4; i++) {
      var l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
      seg.push(l);
      T += l;
    }
    o.hidden = false;
    body.classList.add("booting");
    var end = function () {
      if (over) return;
      over = true;
      t1 = performance.now();
    };
    function skip(e) {
      if (over) return;
      e.preventDefault();
      e.stopPropagation();
      end();
    }
    addEventListener("keydown", skip, true);
    o.onpointerdown = skip;
    var t0b = performance.now(), said = 0;
    (function step(n) {
      var t = n - t0b, k = Math.min(1, Math.max(0, (t - 250) / 1050)), L = k * T, j, th = Math.max(3, 26 * S);
      x.fillStyle = "#0b0d10";
      x.fillRect(0, 0, w, h);
      [[th * .42, "#1d4f7c"], [0, "#f4faff"]].forEach(function (q) {
        var rem = L;
        x.fillStyle = q[1];
        for (j = 0; j < 4 && rem > 0; j++) {
          var u = Math.min(1, rem / seg[j]);
          rem -= seg[j];
          for (var d = 0; d <= seg[j] * u; d += .5) {
            var X = P[j][0] + (P[j + 1][0] - P[j][0]) * d / seg[j], Y = P[j][1] + (P[j + 1][1] - P[j][1]) * d / seg[j];
            x.fillRect(Math.round(X - th / 2 + q[0]), Math.round(Y - th / 2 + q[0]), Math.round(th), Math.round(th));
          }
        }
      });
      if (k >= 1) {
        if (!said) {
          said = 1;
          [523, 784, 1175].forEach(function (f, i) {
            setTimeout(function () {
              blip(f);
            }, i * 110);
          });
        }
        var r = Math.min(1, (t - 1300) / 260), lw = logo.width, lh = logo.height;
        x.drawImage(logo, 0, 0, lw * r | 0 || 1, lh, Math.round(w / 2 - lw / 2), Math.round(oy + 430 * S), lw * r | 0 || 1, lh);
      }
      if (t > 2300) end();
      if (over) {
        var g = Math.min(1, (n - t1) / 420) * 64, im = x.getImageData(0, 0, w, h), D = im.data;
        for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) if (BAYER[(yy & 7) * 8 + (xx & 7)] < g) D[(yy * w + xx) * 4 + 3] = 0;
        x.putImageData(im, 0, 0);
        if (g >= 64) {
          o.hidden = true;
          body.classList.remove("booting");
          removeEventListener("keydown", skip, true);
          return;
        }
      }
      requestAnimationFrame(step);
    })(performance.now());
  }
  /* old TV: a filter over the whole page, off with one button */
  function tv(on) {
    body.classList.toggle("tv", on);
    $("#tvb").textContent = "TV " + (on ? "on" : "off");
    $("#tvb").setAttribute("aria-pressed", on);
    if (!reduced) {
      $("#tv").style.animation = "none";
      $("#tv").offsetWidth;
      $("#tv").style.animation = "";
    }
  }
  $("#tvb").onclick = function () {
    var on = !body.classList.contains("tv");
    tv(on);
    blip(300);
    try {
      localStorage.setItem("bash_tv", on ? 1 : 0);
    } catch (e) {}
  };
  try {
    if (localStorage.getItem("bash_tv") === "1") tv(true);
  } catch (e) {}
  var last = 0, t0 = 0;
  function frame(now) {
    var dt = Math.min(3, (now - last) / 16.7 || 1);
    last = now;
    var t = now / 1000;
    if (!t0) t0 = t;
    palette(dt);
    if (mode === "run") {
      runFrame(dt, t);
      requestAnimationFrame(frame);
      return;
    }
    if (mode === "build") {
      edFrame(dt, t);
      requestAnimationFrame(frame);
      return;
    }
    var e = 1 - Math.pow(.925, dt), q = 1 - Math.pow(.84, dt);
    var fit = Math.max(8.6, 4.75 * FO / (W / H)),
      a = W / H,
      T = mode === "title"
        ? { x: px * 1.6, y: 1.62 - py * .5 + (small ? 1.2 : 0), z: fit, p: small ? -.075 : -.03, w: px * .1 }
        : mode === "card"
        ? { x: px * .8, y: 5.2, z: 9, p: .36 - py * .03, w: px * .05 + slot * .75 }
        : { x: -2, y: 4, z: 7, p: .27, w: .42 + slot * .75 };
    if (reduced) cam = T;
    else for (var k in T) cam[k] += (T[k] - cam[k]) * e * (k === "p" || k === "w" ? 1 : .9);
    var jx = 0, jy = 0;
    if (quake > .02 && !reduced) {
      jx = (Math.random() - .5) * .16 * quake;
      jy = (Math.random() - .5) * .12 * quake;
      quake *= Math.pow(.96, dt);
    }
    var view = mul(mul(proj, rx(-cam.p)), mul(ry(-cam.w), tr(-cam.x - jx, -cam.y - jy, -cam.z)));
    drawSky(cam.w, cam.p, t);
    begin(view, t, Math.max(7, cam.z - 1.5));
    mesh(world, ID, .8, 0);
    mesh(lines, ID, .8, 0, gl.LINES);
    var ld = K3.lift;
    for (i = 0; i < 10; i++) {
      var c0 = ((reduced ? 0 : t * .055) + i / 5) % 1,
        up = i < 5,
        cq = (up ? (c0 + (i % 5) / 5) % 1 : 1 - (c0 + (i % 5) / 5 + .1) % 1) * 5,
        cs = Math.min(4, cq | 0),
        cf = cq - cs,
        pa = ld[cs],
        pb2 = ld[cs + 1],
        hc = chairs[i] = chairs[i] || [0, 0, 0, 0, 0];
      hc[0] = pa[0] + (pb2[0] - pa[0]) * cf + (up ? .55 : -.55);
      hc[1] = pa[1] + (pb2[1] - pa[1]) * cf;
      hc[2] = pa[2] + (pb2[2] - pa[2]) * cf;
      hc[4] += (-hc[3] * .03 - hc[4] * .02) * dt;
      hc[3] += hc[4] * dt;
      mesh(chair, mul(tr(hc[0], hc[1], hc[2]), rx(hc[3])), .95, 0);
    }
    if (!lamp) {
      mesh(RM.dark || (RM.dark = buf(K3.Mo().box(-.45, .68, .79, .54, .5, .05, "#141a22").d)), mul(mul(tr(-7.7, ht0, -6), ry(.5)), sc(1.05)), 1, 0);
    }
    gl.uniform1f(M.u("fg"), 0);
    if (cam.p < .34) {
      var hit = -1;
      LT.forEach(function (l, i) {
        if (CH.dance && !reduced && l.hits < 3) {
          var bt = (t * 2.1 + i * .25) % 4;
          if (bt < (l.bt || 0) || Math.floor(bt) !== Math.floor(l.bt || 0)) l.v = l.y < .05 ? (CH.moon ? .034 : .07) : l.v;
          l.bt = bt;
          l.ry = bt > 3 ? (1 - Math.cos((bt - 3) * Math.PI)) * Math.PI : Math.sin(t * 6.6 + i) * .16;
        }
        if (l.wait > 0) {
          l.wait -= dt;
          if (l.wait <= 0) {
            l.wait = 0;
            l.v = CH.moon ? .105 : .203;
            for (var n = 0; n < 5; n++) poof([l.x + (n / 4 - .5) * l.w, .1, .5], 12, .11, -.15);
            quake = Math.max(quake, .3);
            blip([523, 659, 784, 1047][i]);
          }
        } else if (!reduced) {
          l.v -= (CH.moon ? .0014 : .0052) * dt;
          l.y += l.v * dt;
          if (l.y < 0 && l.v < 0) {
            l.y = 0;
            l.v = l.v < -.03 ? -l.v * .32 : 0;
          }
          l.rv += (-l.r * .07 - l.rv * .13) * dt;
          l.r += l.rv * dt;
          l.cap = Math.min(1, l.cap + .0022 * dt);
        }
        fall(l, dt);
        var bk = l.fw ? -1 : 1;
        var W0 = mul(
          tr(l.x, -.12 + l.y, 0),
          l.f ? mul(mul(tr(0, 0, -.62 * bk), rx(-l.f * bk)), mul(tr(0, 0, .62 * bk), rz(l.r))) : l.ry ? mul(ry(l.ry), rz(l.r)) : rz(l.r),
        );
        l.sp.forEach(function (q) {
          mesh(SB, mul(W0, mul(tr(q[0], q[1], .43), mul(rz(q[3]), sxyz(q[2] * 1.25, q[2], q[2] * .5)))), 1.2, 1);
        });
        mesh(l.g, W0, 1.08, 0);
        if (l.cap > .03) {
          l.caps.forEach(function (q) {
            mesh(q.g, mul(W0, mul(tr(q.x, q.y, 0), sy(l.cap))), 1.1, 0);
          });
        }
        if (mode === "title" && mx >= 0) {
          var A = pj(view, l.x - l.w / 2 + .1, 0, .4), B = pj(view, l.x + l.w / 2 + .25, 2.3, .4);
          if (mx > A[0] && mx < B[0] && my < A[1] && my > B[1]) hit = i;
        }
      });
      if (hit !== hov) {
        hov = hit;
        if (hit >= 0 && now - tossed > 1500 && !AV) kick(LT[hit], .075);
      }
      drawBalls(dt);
      var wp = [];
      for (i = wbits.length; i--;) {
        var w = wbits[i];
        w[4] -= .0036 * dt;
        w[0] += w[3] * dt;
        w[1] += w[4] * dt;
        if (w[1] < (w[6] === undefined ? -.15 : w[6])) wbits.splice(i, 1);
        else wp.push(w[0], w[1], w[2], w[5]);
      }
      points(wp, view, H * .055);
      if (AV) drawSlide(dt, view);
      if (!reduced) {
        if (Math.random() < .05 * dt) smoke.push([-7.7 + .32, ht0 + 2.25, -6.6, .8, Math.random() * 6]);
        var sp = [];
        for (i = smoke.length; i--;) {
          var u = smoke[i];
          u[1] += .011 * dt;
          u[0] += (.006 + Math.sin(t + u[4]) * .003) * dt;
          u[3] += .011 * dt;
          if (u[3] > 3.4) smoke.splice(i, 1);
          else sp.push(u[0], u[1], u[2], u[3] * 2.2);
        }
        points(
          sp,
          view,
          H * .05,
          PAL.f.map(function (v, i) {
            return Math.min(1, v * .75 + [.27, .32, .39][i]);
          }),
        );
      }
      gl.useProgram(M.p);
    }
    gl.useProgram(M.p);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    var iv = mul(proj, tr(0, 0, -Dz)), h = half();
    gl.uniformMatrix4fv(M.u("v"), false, iv);
    gl.uniform1f(M.u("fg"), 0);
    F.forEach(function (S, s) {
      S.forEach(function (f, i) {
        var p = s === slot ? spot(i) : [f.x, f.y], on = s === slot && i === sel && mode !== "title", x = p[0], y = p[1], z = 0, k = 0;
        if (s === slot && mode === "card") k = (on ? 1.24 : .92) * (small ? .62 : 1);
        if (mode === "title") y -= 4;
        if (f === cur) {
          x = small ? 0 : -h[0] * .41;
          y = small ? h[1] * .5 : .1;
          k = (small ? 1.12 : 2.05) * (f.S || 1);
        }
        if (s !== slot && !f.k) return;
        k *= f.s || 1;
        if (reduced) {
          f.x = x;
          f.y = y;
          f.k = k;
        } else {
          f.x += (x - f.x) * q;
          f.y += (y - f.y) * q;
          f.k += (k - f.k) * q;
        }
        if (f.k < .02) {
          f.k = 0;
          return;
        }
        f.cap += ((on ? 0 : 1) - f.cap) * (on ? .25 : .004) * dt;
        f.a += .016 * dt;
        var Y, X, b = on ? 1.32 : .86;
        if (f === cur) {
          if (!drag && now - (f.held || 0) > 1800 && !reduced) {
            if (f.sway) {
              f.ry += ((part === "mouse" || part === "key" ? -.2 : .3) + Math.sin(t * .8) * .3 - f.ry) * .04 * dt;
              f.rx += (.3 - f.rx) * .03 * dt;
            } else f.ry += .0085 * dt;
          }
          Y = f.ry;
          X = f.rx;
        } else {
          Y = reduced ? -.35 : on ? Math.sin(f.a * 1.7) * .95 : -.28 + Math.sin(f.a * .7) * .22;
          X = .3;
        }
        var j = f.shake
            ? (Math.random() - .5) * .35
            : f.bad && !f.fixed && !reduced && Math.sin(t * 2.7 + Math.sin(t * 9)) > .86
            ? (Math.random() - .5) * .22
            : 0,
          m = mul(mul(tr(f.x + j, f.y + (on && !reduced ? Math.sin(t * 2.2) * .04 : 0), 0), mul(rx(X), ry(Y))), sc(f.k));
        if (f.tilt) m = mul(m, [Math.cos(-.5), Math.sin(-.5), 0, 0, -Math.sin(-.5), Math.cos(-.5), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
        f.lid = (f.lid || 0) + ((f.fixed ? 1 : 0) - (f.lid || 0)) * .05 * dt;
        (f.fixed ? f.alt : f.parts).forEach(function (P) {
          if (P.near && (f !== cur || P.near > 1 && small)) return;
          var want = f === cur && part ? (P.k === part ? 1.55 : .34) : 1;
          P.l += (want - P.l) * .22;
          var mm = m;
          if (P.spin) {
            if ((on || f === cur) && !reduced) P.a = (P.a || 0) + P.spin[2] * dt;
            mm = mul(m, mul(tr(P.spin[0], P.spin[1], 0), mul(rz(P.a || 0), tr(-P.spin[0], -P.spin[1], 0))));
          }
          if (P.lid) mm = mul(m, mul(tr(0, .18, -.45), mul(rx(-f.lid * 1.75), tr(0, 0, 0))));
          if (P.dec) {
            if (mm[10] * P.dec < .03) return;
            gl.enable(gl.POLYGON_OFFSET_FILL);
            gl.polygonOffset(-3, -6);
          }
          mesh(P.g, mm, b * P.l * (P.lit || 1), P.dec ? 0 : f.cap > .5 ? Math.min(1, f.cap * 1.4) : f.cap);
          if (P.dec) gl.disable(gl.POLYGON_OFFSET_FILL);
        });
      });
    });
    if (mode !== "title") drawArrow(dt);
    flakes(dt, t);
    gl.disable(gl.DEPTH_TEST);
    var bp = [];
    for (i = bits.length; i--;) {
      var B = bits[i];
      B[4] -= .0042 * dt;
      B[0] += B[3] * dt;
      B[1] += B[4] * dt;
      if (B[1] < -4.5) bits.splice(i, 1);
      else bp.push(B[0], B[1], B[2], B[5]);
    }
    points(bp, iv, H * .06);
    requestAnimationFrame(frame);
  }
  console.log("%cBASH", "font:46px DotGothic16,monospace;color:#8fd3ff;text-shadow:3px 3px 0 #1d4f7c");
  console.log("%cYou opened the console. Curious one, huh.", "font-size:13px");
  size();
  route();
  if (mode === "card" || mode === "file") {
    F[slot].forEach(function (f, i) {
      var p = spot(i);
      f.x = p[0];
      f.y = p[1];
    });
  } else {F[0].forEach(function (f, i) {
      var p = spot(i);
      f.x = p[0];
      f.y = p[1] - 4;
    });}
  requestAnimationFrame(frame);
  var booted = false;
  try {
    booted = sessionStorage.getItem("bash_boot");
    sessionStorage.setItem("bash_boot", 1);
  } catch (e) {}
  if (!booted && !reduced && mode === "title") boot();
})();
