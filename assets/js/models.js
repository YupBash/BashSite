/* Tiny low-poly modeller. A mesh is a flat list: position 3, colour 3, normal 3.
   Colour tricks: red 2 = TV static, green 2 = lit window (ignores the light). */
var K3 = {};
(function () {
  function hx(s) {
    return Array.isArray(s) ? s : [1, 3, 5].map(function (i) {
      return parseInt(s.slice(i, i + 2), 16) / 255;
    });
  }
  function cr(a, b, c) {
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }
  function same(a, b) {
    return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  }
  function ear(P) {
    var I = P.map(function (_, i) {
        return i;
      }),
      T = [],
      e = 0,
      g = 0;
    while (I.length > 3 && g++ < 400) {
      var hit = false;
      for (var i = 0; i < I.length; i++) {
        var a = I[(i + I.length - 1) % I.length], b = I[i], d = I[(i + 1) % I.length], k = cr(P[a], P[b], P[d]);
        if (e > 1 && Math.abs(k) < 1e-7) {
          I.splice(i, 1);
          hit = true;
          break;
        }
        if (k <= 1e-7) continue;
        var E = e ? 1e-9 : 0;
        if (
          I.some(function (q) {
            if (same(P[q], P[a]) || same(P[q], P[b]) || same(P[q], P[d])) return false;
            var u = cr(P[a], P[b], P[q]), v = cr(P[b], P[d], P[q]), w = cr(P[d], P[a], P[q]);
            return e ? u > E && v > E && w > E : u >= 0 && v >= 0 && w >= 0;
          })
        ) continue;
        T.push([a, b, d]);
        I.splice(i, 1);
        hit = true;
        break;
      }
      if (hit) e = 0;
      else if (++e > 2) break;
    }
    if (I.length === 3) T.push(I);
    if (I.length > 3) (K3.bad = K3.bad || []).push({ n: P.length, left: I.length, P: P });
    return T;
  }
  function Mo() {
    var a = [], o = { d: a };
    o.tri = function (p, q, r, k) {
      var F = typeof k === "function" ? k : null;
      if (!F) k = hx(k);
      var u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
        v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(n[0], n[1], n[2]) || 1;
      [p, q, r].forEach(function (z) {
        var K = F ? F(z) : k;
        a.push(z[0], z[1], z[2], K[0], K[1], K[2], n[0] / l, n[1] / l, n[2] / l);
      });
      return o;
    };
    o.ex = function (P, z0, z1, c, f) {
      f = f || c;
      var n = P.length, A = 0, i;
      for (i = 0; i < n; i++) {
        var j = (i + 1) % n;
        A += P[i][0] * P[j][1] - P[j][0] * P[i][1];
      }
      if (A < 0) P = P.slice().reverse();
      ear(P).forEach(function (t) {
        var A = P[t[0]], B = P[t[1]], C = P[t[2]];
        o.tri([A[0], A[1], z1], [B[0], B[1], z1], [C[0], C[1], z1], f);
        o.tri([C[0], C[1], z0], [B[0], B[1], z0], [A[0], A[1], z0], c);
      });
      for (i = 0; i < n; i++) {
        var p = P[i], q = P[(i + 1) % n];
        o.tri([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], c);
        o.tri([p[0], p[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], c);
      }
      return o;
    };
    o.box = function (x, y, z, w, h, d, c, f) {
      return o.ex([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], z - d / 2, z + d / 2, c, f);
    };
    o.drum = function (x, y, r, z0, z1, n, c, f) {
      var P = [];
      for (var i = 0; i < n; i++) P.push([x + Math.cos(i / n * 6.2832 + .39) * r, y + Math.sin(i / n * 6.2832 + .39) * r]);
      return o.ex(P, z0, z1, c, f);
    };
    o.cone = function (x, y, z, r, h, n, c) {
      if (h < 0) {
        for (var j = 0; j < n; j++) {
          var D = j / n * 6.2832, E = (j + 1) / n * 6.2832;
          o.tri([x + Math.sin(E) * r, y, z + Math.cos(E) * r], [x + Math.sin(D) * r, y, z + Math.cos(D) * r], [x, y + h, z], c);
        }
        return o;
      }
      for (var i = 0; i < n; i++) {
        var A = i / n * 6.2832, B = (i + 1) / n * 6.2832;
        o.tri([x + Math.sin(A) * r, y, z + Math.cos(A) * r], [x + Math.sin(B) * r, y, z + Math.cos(B) * r], [x, y + h, z], c);
      }
      return o;
    };
    o.put = function (m, x, y, z, s, ry, rz) {
      var d = m.d, c = Math.cos(ry || 0), q = Math.sin(ry || 0), e = Math.cos(rz || 0), f = Math.sin(rz || 0);
      for (var i = 0; i < d.length; i += 9) {
        [0, 6].forEach(function (t) {
          var X = d[i + t], Y = d[i + t + 1], Z = d[i + t + 2], x1 = X * e - Y * f, y1 = X * f + Y * e, x2 = x1 * c + Z * q, z2 = -x1 * q + Z * c;
          if (!t) a.push(x + x2 * s, y + y1 * s, z + z2 * s, d[i + 3], d[i + 4], d[i + 5]);
          else a.push(x2, y1, z2);
        });
      }
      return o;
    };
    /* bevelled extrusion, with holes: C[0] is the outline, the rest are holes. open: no back */
    o.bev = function (C, z0, z1, b, face, side, edge, open) {
      C = C.map(function (P, i) {
        return (area(P) > 0) === (i === 0) ? P : P.slice().reverse();
      });
      var N = C.map(function (P) {
          return off(P, b);
        }),
        J = join(N[0], N.slice(1)),
        K = join(C[0], C.slice(1));
      ear(J).forEach(function (t) {
        var A = J[t[0]], B = J[t[1]], D = J[t[2]];
        o.tri([A[0], A[1], z1], [B[0], B[1], z1], [D[0], D[1], z1], face);
      });
      if (!open) ear(K).forEach(function (t) {
        var A = K[t[0]], B = K[t[1]], D = K[t[2]];
        o.tri([D[0], D[1], z0], [B[0], B[1], z0], [A[0], A[1], z0], side);
      });
      C.forEach(function (P, c) {
        for (var i = 0; i < P.length; i++) {
          var j = (i + 1) % P.length, p = P[i], q = P[j], r = N[c][i], s = N[c][j], y = z1 - b;
          o.tri([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], y], side);
          o.tri([p[0], p[1], z0], [q[0], q[1], y], [p[0], p[1], y], side);
          o.tri([p[0], p[1], y], [q[0], q[1], y], [s[0], s[1], z1], edge || face);
          o.tri([p[0], p[1], y], [s[0], s[1], z1], [r[0], r[1], z1], edge || face);
        }
      });
      return o;
    };
    return o;
  }
  function area(P) {
    var A = 0;
    P.forEach(function (p, i) {
      var q = P[(i + 1) % P.length];
      A += p[0] * q[1] - q[0] * p[1];
    });
    return A;
  }
  function off(P, b) {
    var n = P.length;
    return P.map(function (p, i) {
      var a = P[(i + n - 1) % n],
        c = P[(i + 1) % n],
        u = [p[0] - a[0], p[1] - a[1]],
        v = [c[0] - p[0], c[1] - p[1]],
        k = Math.hypot(u[0], u[1]),
        l = Math.hypot(v[0], v[1]),
        x = -u[1] / k,
        y = u[0] / k,
        X = -v[1] / l,
        Y = v[0] / l,
        d = Math.max(.4, 1 + x * X + y * Y);
      return [p[0] + (x + X) * b / d, p[1] + (y + Y) * b / d];
    });
  }
  function cross(a, b, c, d) {
    return cr(a, b, c) * cr(a, b, d) < -1e-12 && cr(c, d, a) * cr(c, d, b) < -1e-12;
  }
  function join(P, Hs) {
    Hs.forEach(function (H) {
      var m = null;
      P.forEach(function (p, i) {
        if (
          P.some(function (q, k) {
            return k !== i && same(p, q);
          })
        ) return;
        H.forEach(function (h, j) {
          var d = Math.hypot(p[0] - h[0], p[1] - h[1]);
          if (m && d >= m[0]) return;
          if (
            [P].concat(Hs).some(function (Q) {
              return Q.some(function (q, k) {
                return cross(p, h, q, Q[(k + 1) % Q.length]);
              });
            })
          ) return;
          m = [d, i, j];
        });
      });
      P = P.slice(0, m[1] + 1).concat(H.slice(m[2]), H.slice(0, m[2] + 1), P.slice(m[1]));
    });
    return P;
  }
  function mixc(a, b, t) {
    a = hx(a);
    b = hx(b);
    t = Math.max(0, Math.min(1, t));
    return [0, 1, 2].map(function (i) {
      return a[i] + (b[i] - a[i]) * t;
    });
  }
  K3.Mo = Mo;
  var LET = {
    B: ["1111110", "1100011", "1111110", "1100011", "1111110"],
    A: ["0111110", "1100011", "1111111", "1100011", "1100011"],
    S: ["1111111", "1100000", "1111111", "0000011", "1111111"],
    H: ["1100011", "1100011", "1111111", "1100011", "1100011"],
  };
  K3.LET = LET;
  /* The wordmark: cut like the logo of a snowboard game, 10 units tall, leaning forward.
   o outline, h holes, s the ledges where snow can lie [x0,x1,y], i icicles [x,y,length] */
  var TY = {
    B: {
      w: 7.5,
      g: .55,
      o: [[0, 0], [5.6, 0], [7.5, 1.9], [7.5, 4], [6.3, 5.2], [7.1, 6.1], [7.1, 8.4], [5.5, 10], [0, 10], [.9, 7.6], [0, 7.6]].filter(
        function (p, i) {
          return i < 9;
        },
      ),
      h: [[[2.6, 2.3], [4.4, 2.3], [4.9, 2.8], [4.9, 3.7], [4.4, 4.2], [2.6, 4.2]], [[2.6, 6.2], [4.1, 6.2], [4.6, 6.7], [4.6, 7.3], [4.1, 7.8], [
        2.6,
        7.8,
      ]]],
      s: [[0, 5.5, 10], [2.6, 4.4, 2.3], [2.6, 4.1, 6.2]],
      i: [[3.1, 7.8, .9]],
    },
    A: {
      w: 9,
      g: .35,
      o: [[0, 0], [2.8, 0], [3.45, 2.2], [5.55, 2.2], [6.2, 0], [9, 0], [6.1, 10], [2.9, 10]],
      h: [[[4.05, 4.3], [4.95, 4.3], [4.7, 7.3], [4.3, 7.3]]],
      s: [[2.9, 6.1, 10]],
      i: [[4, 2.2, 1], [4.7, 2.2, .6]],
    },
    S: {
      w: 7.6,
      g: 1.15,
      o: [
        [0, 0],
        [5.7, 0],
        [7.5, 1.8],
        [7.5, 4.4],
        [5.8, 6.1],
        [2.7, 6.1],
        [2.7, 7.6],
        [6.7, 7.6],
        [7.6, 10],
        [1.7, 10],
        [0, 8.3],
        [0, 5.6],
        [1.7, 3.9],
        [4.8, 3.9],
        [4.8, 2.4],
        [.9, 2.4],
      ],
      h: [],
      s: [[1.7, 7.6, 10], [2.7, 5.8, 6.1], [.9, 4.8, 2.4]],
      i: [[5.4, 7.6, .8], [4.8, 7.6, .5], [2.5, 3.9, .7]],
    },
    H: {
      w: 7.8,
      g: 0,
      o: [[0, 0], [2.7, 0], [2.7, 3.8], [5.1, 3.8], [5.1, 0], [7.8, 0], [7.8, 10], [5.1, 10], [5.1, 6.2], [2.7, 6.2], [2.7, 10], [0, 10]],
      h: [],
      s: [[0, 2.7, 10], [5.1, 7.8, 10], [2.7, 5.1, 6.2]],
      i: [[3.4, 3.8, .9], [4.2, 3.8, .5]],
    },
  };
  var LEAN = .17,
    U = .222,
    WT = "BASH".split("").reduce(function (a, l) {
      return a + TY[l].w + TY[l].g;
    }, 0);
  function lean(p) {
    return [p[0] + p[1] * LEAN, p[1]];
  }
  function snow(w, h, drip, sd, z0, z1) {
    var P = [], n = Math.max(4, Math.round(w / .17)), i, t;
    for (i = 0; i <= n; i++) P.push([i / n * w, i === 0 || i === n ? -.01 : -drip * (.15 + .85 * h2(i, sd))]);
    for (i = n; i >= 0; i--) {
      t = i / n;
      P.push([t * w, h * Math.pow(Math.sin(Math.PI * (.07 + .86 * t)), .55) * (.78 + .44 * h2(i, sd + 5))]);
    }
    return Mo().bev(
      [P],
      z0,
      z1,
      h * .15,
      function (p) {
        return mixc("#b4d3ea", "#ffffff", (p[1] + drip) / (drip + h * .35));
      },
      "#dce9f4",
      "#ffffff",
    );
  }
  /* one entry per letter, standing on its own base so it can hop */
  K3.wordmark = function () {
    var x = -(WT + 10 * LEAN) / 2, out = [];
    "BASH".split("").forEach(function (l, n) {
      var L = TY[l],
        c = x + L.w / 2,
        T = function (P) {
          return P.map(function (p) {
            p = lean(p);
            return [(p[0] + x - c) * U, p[1] * U];
          });
        };
      var m = Mo().bev([T(L.o)].concat(L.h.map(T)), -.62, .42, .075, function (p) {
        var t = p[1] / (10 * U);
        return t > .5 ? mixc("#8fd3ff", "#d8f2ff", (t - .5) * 2) : mixc("#3f8fd0", "#8fd3ff", t * 2);
      }, function (p) {
        return mixc("#0f2f50", "#2a6a9f", p[1] / (10 * U));
      }, function (p) {
        return mixc("#69b7ee", "#ffffff", p[1] / (10 * U));
      });
      L.i.forEach(function (q) {
        var p = T([[q[0], q[1]]])[0];
        m.cone(p[0], p[1] + .02, .2, .055, -q[2] * U * 1.25, 5, "#e4f5ff");
      });
      out.push({
        m: m,
        x: c * U,
        w: L.w * U,
        caps: L.s.map(function (s, k) {
          var a = T([[s[0], s[2]]])[0], w = (s[1] - s[0]) * U, big = s[2] > 9;
          return {
            x: a[0] - (big ? .07 : 0),
            y: a[1] - .01,
            m: snow(w + (big ? .14 : 0), big ? .21 : .13, big ? .15 : .05, n * 7 + k * 3, -.7, big ? .53 : .47),
          };
        }),
      });
      x += L.w + L.g;
    });
    return out;
  };
  /* the same letters, flat, to print on things */
  function flat(o, P, z, c) {
    if (area(P) < 0) P = P.slice().reverse();
    ear(P).forEach(function (t) {
      var A = P[t[0]], B = P[t[1]], D = P[t[2]];
      o.tri([A[0], A[1], z], [B[0], B[1], z], [D[0], D[1], z], c);
    });
    return o;
  }
  function print(o, s, col, x, y, z, ry, rz) {
    var m = Mo(), c = -(WT + 10 * LEAN) / 2;
    "BASH".split("").forEach(function (l) {
      var L = TY[l],
        T = function (P) {
          return P.map(function (p) {
            p = lean(p);
            return [(p[0] + c) * .1, (p[1] - 5) * .1];
          });
        };
      flat(
        m,
        join(
          T(L.o),
          L.h.map(function (h) {
            return area(h) < 0 ? T(h) : T(h).reverse();
          }),
        ),
        0,
        col,
      );
      c += L.w + L.g;
    });
    return o.put(m, x, y, z, s, ry, rz);
  }
  K3.arrow = Mo().bev(
    [[[-.52, 0], [.02, -.52], [.02, -.22], [.5, -.22], [.5, .22], [.02, .22], [.02, .52]]],
    -.16,
    .16,
    .07,
    function (p) {
      return mixc("#5fb0ea", "#b9e4ff", p[1] + .5);
    },
    "#1d4f7c",
    function (p) {
      return mixc("#7cc4f5", "#ffffff", p[1] + .5);
    },
  );
  function deck(o, z) {
    flat(o, [[-.27, .76], [.27, .76], [.04, 1.3]], z, "#8fd3ff");
    flat(o, [[-.105, 1.02], [-.03, .95], [.04, 1.03], [.1, .96], [.142, 1.06], [.04, 1.3]], z + .004, "#ffffff");
    flat(o, [[-.27, -.86], [.27, -.86], [.27, -.8], [-.27, -.8]], z, "#8fd3ff");
    return flat(o, [[-.27, -1.06], [.27, -1.06], [.27, -.92], [-.27, -.92]], z, "#8fd3ff");
  }
  var board = function () {
    var P = [], i, n = 9;
    for (i = 0; i <= n; i++) {
      var a = Math.PI * i / n;
      P.push([Math.cos(a) * .33, 1.18 + Math.sin(a) * .3]);
    }
    P.push([-.27, 0]);
    for (i = 0; i <= n; i++) {
      a = Math.PI + Math.PI * i / n;
      P.push([Math.cos(a) * .33, -1.18 + Math.sin(a) * .3]);
    }
    P.push([.27, 0]);
    var o = Mo().bev(
      [P],
      -.035,
      .04,
      .02,
      function (p) {
        return mixc("#16263a", "#2f689a", p[1] / 2.9 + .5);
      },
      "#e6eef5",
      "#e6eef5",
    );
    [.55, -.55].forEach(function (y) {
      o.box(0, y, .07, .5, .3, .06, "#3a4452", "#4c596b").box(-.2, y, .2, .07, .32, .26, "#aab4c2").box(0, y + .03, .32, .42, .09, .07, "#e8505b")
        .box(0, y - .1, .27, .42, .07, .07, "#e8505b");
    });
    return o;
  };
  K3.board = board;
  function fan(o, x, y, r, z) {
    return o.drum(x, y, r, z, z + .04, 8, "#1b222c", "#1b222c");
  }
  function blades(k, x, y, r, z) {
    return {
      k: k,
      spin: [x, y, .11],
      m: Mo().box(x, y, z + .05, r * 1.6, r * .3, .03, "#8fd3ff").box(x, y, z + .05, r * .3, r * 1.6, .03, "#8fd3ff"),
    };
  }
  /* outlines of the app logos (Instagram, Discord) */
  function ring(x, y, r, n) {
    var P = [];
    for (var i = 0; i < n; i++) P.push([x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r]);
    return P;
  }
  /* a square 2h wide with corners of radius r, a few points along each side */
  function soft(h, r) {
    var P = [], k = h - r;
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function (c, q) {
      for (var i = 0; i <= 4; i++) {
        var a = (q + i / 4) * Math.PI / 2;
        P.push([c[0] * k + Math.cos(a) * r, c[1] * k + Math.sin(a) * r]);
      }
      var u = [[-1, 0], [0, -1], [1, 0], [0, 1]][q], z = P[P.length - 1];
      for (i = 1; i < 4; i++) P.push([z[0] + u[0] * k * i / 2, z[1] + u[1] * k * i / 2]);
    });
    return P;
  }
  /* a drawing cut out of a plate: white on both faces, the colour of the brand on the edge.
     C[0] is the outline, the rest are holes one can see through. The two halves overlap a little, so no crack shows */
  function sign(o, C, d, edge) {
    function flip(p) {
      return [-p[0], p[1]];
    }
    var back = Mo().bev(
      C.map(function (P) {
        return P.map(flip);
      }),
      -.04,
      d,
      .014,
      "#ffffff",
      function (p) {
        return edge(flip(p));
      },
      "#ffffff",
      1,
    );
    return o.bev(C, -.04, d, .014, "#ffffff", edge, "#ffffff", 1).put(back, 0, 0, 0, 1, Math.PI);
  }
  K3.files = [[
    {
      id: "about",
      n: "About me",
      t: "Some random dude, idk.",
      parts: [{ m: board() }, { dec: 1, m: deck(Mo(), .041) }, { dec: -1, m: print(Mo(), .54, "#2f7fc0", 0, 0, -.036, 3.14159, 1.5708) }, {
        dec: 1,
        near: 2,
        m: print(Mo(), .165, "#e8f7ff", 0, -.03, .041, 0, 1.5708),
      }],
      tilt: .22,
      s: .58,
      S: 1.5,
    },
    {
      id: "setup",
      n: "Setup",
      t: "What I play and build on.",
      s: .86,
      S: 1,
      sway: 1,
      parts: [
        {
          m: Mo().box(-.3, .2, -.36, 1.12, 1.3, .08, "#8a97a8", "#56627a").box(-.3, -.43, 0, 1.12, .07, .8, "#a9b5c4").box(
            -.3,
            .86,
            0,
            1.12,
            .07,
            .8,
            "#a9b5c4",
          ).box(-.83, .2, 0, .06, 1.3, .8, "#a9b5c4").box(-.36, .24, -.29, .86, .98, .05, "#245a4c"),
        },
        { k: "cpu", m: fan(Mo().box(-.42, .48, -.18, .36, .36, .2, "#c3ccd8"), -.42, .48, .16, -.08) },
        blades("cpu", -.42, .48, .16, -.08),
        blades("gpu", -.56, 0, .12, .12),
        blades("gpu", -.14, 0, .12, .12),
        { k: "ram", m: Mo().box(-.12, .48, -.18, .05, .44, .18, "#e8505b").box(-.02, .48, -.18, .05, .44, .18, "#e8505b") },
        { k: "gpu", m: fan(fan(Mo().box(-.34, .0, -.05, .92, .3, .34, "#39424f", "#4c596b"), -.56, 0, .12, .12), -.14, 0, .12, .12) },
        {
          k: "key",
          m: (function () {
            var o = Mo().box(.0, -.62, .72, 1.1, .1, .4, "#c9d2dc", "#e6ebf1");
            for (var r = 0; r < 3; r++) {
              for (var c = 0; c < 9; c++) {
                o.box(-.46 + c * .115, -.55, .6 + r * .12, .085, .05, .085, r === 1 && c === 4 ? "#8fd3ff" : "#56627a");
              }
            }
            return o;
          })(),
        },
        { k: "mouse", m: Mo().box(.86, -.61, .74, .2, .12, .32, "#f2f5f8").box(.86, -.54, .64, .03, .04, .1, "#e8505b") },
      ],
    },
    {
      id: "github",
      n: "GitHub",
      t: "@YupBash, where I put my projects.",
      s: .88,
      parts: [{
        /* the GitHub mark: a white disc with the cat in it, on both sides */
        m: (function () {
          var cat = [
              [-0.203, -0.74],
              [-0.204, -0.588],
              [-0.331, -0.594],
              [-0.421, -0.565],
              [-0.462, -0.526],
              [-0.53, -0.406],
              [-0.602, -0.336],
              [-0.57, -0.32],
              [-0.512, -0.333],
              [-0.39, -0.461],
              [-0.304, -0.493],
              [-0.2, -0.472],
              [-0.182, -0.408],
              [-0.148, -0.362],
              [-0.28, -0.335],
              [-0.378, -0.288],
              [-0.451, -0.217],
              [-0.498, -0.121],
              [-0.518, -0.016],
              [-0.517, 0.094],
              [-0.49, 0.184],
              [-0.437, 0.263],
              [-0.451, 0.394],
              [-0.429, 0.48],
              [-0.411, 0.483],
              [-0.319, 0.461],
              [-0.202, 0.397],
              [0.003, 0.424],
              [0.207, 0.397],
              [0.335, 0.466],
              [0.433, 0.481],
              [0.457, 0.369],
              [0.441, 0.264],
              [0.494, 0.186],
              [0.521, 0.097],
              [0.515, -0.069],
              [0.475, -0.185],
              [0.402, -0.273],
              [0.296, -0.331],
              [0.151, -0.362],
              [0.185, -0.408],
              [0.203, -0.47],
              [0.205, -0.739],
              [0.2, -0.79],
              [-0.2, -0.79],
            ],
            o = Mo().drum(0, 0, .82, -.13, .13, 24, "#c3ccd8", "#f4f8fc");
          [0, Math.PI].forEach(function (a) {
            o.put(Mo().ex(cat, .1, .165, "#141a22", "#1f2733"), 0, 0, 0, 1, a);
          });
          return o;
        })(),
      }],
    },
    {
      id: "videos",
      n: "Videos",
      t: "Im too lazy to start :p",
      parts: [{
        m: Mo().box(0, -.08, 0, 1.4, 1.05, .7, "#7a5236", "#8d6243").box(-.16, -.06, .35, 1.0, .84, .05, "#15171f").box(
          -.16,
          -.06,
          .38,
          .86,
          .7,
          .04,
          [2, 0, 0],
        ).box(.53, .16, .37, .14, .14, .08, "#d8d2c0").box(.53, -.06, .37, .14, .14, .08, "#d8d2c0").box(.53, -.33, .36, .18, .22, .03, "#3c2a1e").ex(
          [[-.02, .44], [.03, .44], [-.42, .98], [-.47, .95]],
          -.03,
          .03,
          "#b9bdc9",
        ).ex([[-.03, .44], [.02, .44], [.47, .95], [.42, .98]], -.03, .03, "#b9bdc9"),
      }],
    },
    {
      id: "tiktok",
      n: "TikTok",
      t: "@yupbash",
      s: .95,
      parts: [{
        m: (function () {
          var o = Mo(),
            N = function (d, z, k) {
              o.ex(
                [[.0 + d, .9], [.24 + d, .9], [.34 + d, .62], [.66 + d, .46], [.66 + d, .2], [.24 + d, .3], [.24 + d, -.5], [.0 + d, -.5]],
                z,
                z + .14,
                k,
              );
              o.drum(-.18 + d, -.5, .42, z, z + .14, 9, k);
            };
          N(-.07, -.2, "#25f4ee");
          N(.07, -.06, "#fe2c55");
          N(0, .08, "#f4f5fa");
          return o;
        })(),
      }],
    },
    {
      id: "instagram",
      n: "Instagram",
      t: "@yupbash",
      parts: [{
        /* the Instagram mark: the white camera alone, its edge going from yellow to purple */
        m: (function () {
          var INK = ["#ffd166", "#fa7e1e", "#e1306c", "#a033b8", "#5b51d8"],
            fade = function (p) {
              var t = Math.max(0, Math.min(3.99, (p[0] + p[1] + 1.25) * 1.6)), i = t | 0;
              return mixc(INK[i], INK[i + 1], t - i);
            },
            o = sign(Mo(), [soft(.76, .24), soft(.6, .13)], .1, fade);
          sign(o, [ring(0, 0, .39, 20), ring(0, 0, .235, 16)], .1, fade);
          return sign(o, [ring(.4, .4, .09, 10)], .1, fade);
        })(),
      }],
    },
    {
      id: "discord",
      n: "Discord",
      t: "Come say hi.",
      s: .86,
      parts: [{
        /* the Discord mark: the white face alone, one sees through its eyes */
        m: (function () {
          var face = [
              [0.693, 0.636],
              [0.491, 0.713],
              [0.285, 0.762],
              [0.229, 0.655],
              [0.001, 0.672],
              [-0.227, 0.655],
              [-0.284, 0.762],
              [-0.501, 0.71],
              [-0.697, 0.633],
              [-0.849, 0.362],
              [-0.949, 0.081],
              [-0.996, -0.208],
              [-0.991, -0.507],
              [-0.748, -0.658],
              [-0.487, -0.762],
              [-0.389, -0.61],
              [-0.384, -0.585],
              [-0.542, -0.508],
              [-0.506, -0.474],
              [-0.257, -0.558],
              [-0.001, -0.587],
              [0.255, -0.558],
              [0.505, -0.474],
              [0.541, -0.508],
              [0.379, -0.588],
              [0.485, -0.762],
              [0.747, -0.659],
              [0.99, -0.508],
              [0.996, -0.209],
              [0.948, 0.086],
              [0.847, 0.367],
            ],
            eye = function (x) {
              return ring(0, 0, .19, 14).map(function (p) {
                return [x + p[0] * .95, p[1] * 1.06 - .066];
              });
            };
          return sign(Mo(), [face, eye(-.332), eye(.332)], .12, function () {
            return hx("#5865f2");
          });
        })(),
      }],
    },
    {
      id: "email",
      n: "Email",
      t: "yupbash@gmail.com",
      parts: [{
        m: Mo().box(0, 0, 0, 1.5, .98, .16, "#cfd3df", "#eef0f6").ex(
          [[-.75, .49], [0, -.1], [.75, .49], [.75, .4], [0, -.2], [-.75, .4]],
          .08,
          .13,
          "#9aa2b8",
          "#b4bbcd",
        ).drum(0, -.12, .15, .1, .19, 8, "#b01f35", "#e23b52"),
      }],
    },
  ], [
    {
      id: "corrupted",
      n: "Corrupted data",
      t: "This file is damaged.",
      bad: 1,
      S: .88,
      parts: [{
        m: (function () {
          var o = Mo(), K = ["#5c6779", "#4a5466", "#6f7b8f", "#5c6779", [2, 0, 0], "#e23bd0"];
          for (var x = 0; x < 3; x++) {
            for (var y = 0; y < 3; y++) {
              for (var z = 0; z < 3; z++) {
                var a = h2(x * 3 + y, z + 4), b = h2(z * 5 + x, y + 9);
                if (a > .9 || (x === 1 && y === 1 && z === 1)) continue;
                var j = b > .72 ? .12 : 0;
                o.box(
                  (x - 1) * .33 + (a > .5 ? j : 0),
                  (y - 1) * .33 + (a < .3 ? j : 0),
                  (z - 1) * .33 + j,
                  .325,
                  .325,
                  .325,
                  K[Math.min(5, b * 6.2 | 0)],
                );
              }
            }
          }
          return o;
        })(),
      }],
      alt: [{
        m: Mo().box(0, -.2, 0, 1.5, .7, .9, "#3f4a3c", "#56634f").box(-.45, -.2, .46, .16, .72, .04, "#e08a2e").box(
          .45,
          -.2,
          .46,
          .16,
          .72,
          .04,
          "#e08a2e",
        ).box(0, -.02, .47, .22, .2, .05, "#c3ccd8").box(0, .17, 0, 1.36, .06, .76, [1, 2, 0]),
      }, {
        lid: 1,
        m: Mo().box(0, .12, .45, 1.54, .24, .94, "#4b5847", "#66755e").box(-.45, .12, .93, .16, .25, .03, "#e08a2e").box(
          .45,
          .12,
          .93,
          .16,
          .25,
          .03,
          "#e08a2e",
        ),
      }],
    },
    {
      id: "drop-in",
      n: "Drop in",
      t: "One slope, your best score.",
      parts: [{
        m: (function () {
          var P = [[-.82, .28], [-.62, .44], [.62, .44], [.82, .28], [.82, -.14], [.56, -.42], [.2, -.42], [0, -.22], [-.2, -.42], [-.56, -.42], [
            -.82,
            -.14,
          ]];
          return Mo().box(0, .04, -.34, 1.74, .32, .12, "#c33b47", "#e8505b").bev([P], -.3, .14, .06, "#e6eef5", "#aab4c2", "#ffffff").bev(
            [off(area(P) > 0 ? P : P.slice().reverse(), .12)],
            .1,
            .22,
            .05,
            function (p) {
              return p[0] * .6 + p[1] > .12 ? [.9, .97, 1] : mixc("#2f7fc0", "#8fd3ff", p[1] + .6);
            },
            "#1b222c",
            function (p) {
              return mixc("#3f8fd0", "#d8f2ff", p[1] + .6);
            },
          );
        })(),
      }],
    },
    {
      id: "my-slope",
      n: "My slope",
      t: "Build it, then ride it.",
      parts: [{
        m: Mo().put(
          Mo().ex([[-.86, -.62], [.86, -.62], [.86, -.36], [.4, -.3], [-.3, .12], [-.86, .3]], -.5, .5, "#dbe7f2", "#7f93ab").box(
            -.62,
            .34,
            -.22,
            .07,
            .2,
            .07,
            "#4a3b30",
          ).cone(-.62, .38, -.22, .24, .42, 6, "#31505a").cone(-.62, .62, -.22, .17, .36, 6, "#e3edf6").box(-.12, .1, -.3, .07, .2, .07, "#4a3b30")
            .cone(
              -.12,
              .14,
              -.3,
              .2,
              .36,
              6,
              "#3d6470",
            ).cone(-.12, .34, -.3, .14, .3, 6, "#e3edf6").ex([[-.1, -.14], [.26, -.3], [.3, .04]], .02, .36, "#eaf2f9", "#3f8fd0").box(
              .66,
              -.02,
              -.34,
              .05,
              .72,
              .05,
              "#e6eef5",
            ).box(.66, -.02, .36, .05, .72, .05, "#e6eef5").box(.66, .28, .01, .06, .2, .74, "#e8505b"),
          0,
          -.02,
          0,
          .84,
        ),
      }],
    },
    {
      id: "mines",
      n: "Mines",
      t: "8 by 8, 10 of them.",
      parts: [{
        m: (function () {
          var o = Mo(), n = 8, R = .52, i, j;
          function q(a, b) {
            return [Math.cos(b) * Math.sin(a) * R, Math.sin(b) * R, Math.cos(b) * Math.cos(a) * R];
          }
          for (i = 0; i < n; i++) {
            for (j = 0; j < 5; j++) {
              var a = i / n * 6.2832, b = (i + 1) / n * 6.2832, c = -1.5708 + j * .6283, d = c + .6283;
              o.tri(q(a, c), q(b, c), q(b, d), "#39424f").tri(q(a, c), q(b, d), q(a, d), "#39424f");
            }
          }
          [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]].forEach(function (p) {
            o.box(p[0] * .58, p[1] * .58, 0, .14, .14, .14, "#aab4c2");
          });
          return o.box(0, 0, .58, .14, .14, .14, "#e8505b").box(0, 0, -.58, .14, .14, .14, "#aab4c2");
        })(),
      }],
    },
    {
      id: "cheats",
      n: "Cheat codes",
      t: "Every code is in there.",
      parts: [{
        /* a cartridge: grip on top, pins at the bottom, four arrows on the label */
        m: (function () {
          var o = Mo().ex(
            [[-.62, -.6], [.62, -.6], [.62, .52], [.52, .52], [.52, .74], [-.52, .74], [-.52, .52], [-.62, .52]],
            -.17,
            .17,
            "#b57a1e",
            "#e2a336",
          ).box(0, -.68, 0, .92, .2, .16, "#2a2e3c").box(0, .1, .17, .98, .9, .05, "#10151c", "#1b222c");
          for (var i = 0; i < 6; i++) o.box(-.375 + i * .15, -.7, .085, .08, .14, .03, "#ffd34d");
          for (i = 0; i < 3; i++) o.box(0, .59 + i * .055, .18, .8, .022, .03, "#8a5a12");
          [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(function (d) {
            function q(a, b) {
              return [d[0] * a - d[1] * b, .1 + d[1] * a + d[0] * b];
            }
            o.ex([q(.38, 0), q(.2, .15), q(.2, .06), q(.1, .06), q(.1, -.06), q(.2, -.06), q(.2, -.15)], .19, .25, "#2f7fc0", "#8fd3ff");
          });
          return o;
        })(),
      }],
    },
    {
      id: "save",
      n: "Save file",
      t: "Everything you found on this site.",
      parts: [{
        /* a memory card */
        m: Mo().ex([[-.56, -.74], [.56, -.74], [.56, .56], [.4, .74], [-.4, .74], [-.56, .56]], -.1, .1, "#77839a", "#aab4c2").box(
          0,
          .2,
          .1,
          .82,
          .6,
          .05,
          "#10151c",
          "#1b222c",
        ).box(-.2, .2, .14, .16, .34, .03, "#8fd3ff").box(0, .2, .14, .16, .34, .03, "#8fd3ff").box(.2, .2, .14, .16, .34, .03, "#2b4256").box(
          0,
          -.5,
          .1,
          .84,
          .28,
          .05,
          "#2a2e3c",
        ).box(-.3, -.5, .13, .1, .2, .03, "#ffd34d").box(-.1, -.5, .13, .1, .2, .03, "#ffd34d").box(.1, -.5, .13, .1, .2, .03, "#ffd34d").box(
          .3,
          -.5,
          .13,
          .1,
          .2,
          .03,
          "#ffd34d",
        ).box(0, -.22, .11, .5, .06, .03, "#77839a"),
      }],
    },
  ]];
  /* ---- the mountain ---- */
  function h2(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function vn(x, y) {
    var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
  }
  function ht(x, z) {
    var far = Math.max(0, (-z - 9) / 46), r = 1 - Math.abs(vn(x * .07 + 3, z * .07) * 2 - 1), q = 1 - Math.abs(vn(x * .16, z * .16 + 9) * 2 - 1);
    var h = Math.pow(far, 1.15) * (r * 15 + q * 5);
    [[11, -37, 19, 13], [-15, -43, 17, 15], [33, -46, 14, 14], [-36, -40, 12, 13]].forEach(function (p) {
      var d = Math.hypot(x - p[0], z - p[1]);
      h = Math.max(h, p[2] * (1 - d / p[3]) + (q - .5) * 3.4);
    });
    var near = Math.min(1, Math.max(0, (Math.hypot(x * .7, z * 1.4) - 4.5) / 7));
    return h + near * (vn(x * .22 + 7, z * .22) * 1.7 - .5) + (z > 7.5 ? -.05 * (z - 7.5) : 0);
  }
  K3.ht = ht;
  function liftX(z) {
    return 7.6 + (-7 - z) * .16;
  }
  function runX(z) {
    var t = Math.max(0, Math.min(1, (-z) / 25));
    return 4.6 + t * 3.2 + Math.sin(z * .55) * (.35 + t * 1.9);
  }
  K3.lift = [];
  for (var li = 0; li < 6; li++) {
    var lz = -7 - li * 4.6, lx = liftX(lz);
    K3.lift.push([lx, ht(lx, lz) + 2.35, lz]);
  }
  K3.chair = Mo().box(0, -.28, 0, .05, .56, .05, "#10151c").box(0, -.62, .05, .62, .08, .26, "#e8505b").box(0, -.46, -.08, .62, .3, .06, "#c33b47");
  K3.lines = function () {
    var o = Mo(), z, i;
    function seg(a, b, c) {
      [a, b].forEach(function (p) {
        c = hx(c);
        o.d.push(p[0], p[1], p[2], c[0], c[1], c[2], 0, 1, .4);
      });
    }
    for (i = 0; i < 5; i++) {
      [-.55, .55].forEach(function (s) {
        var a = K3.lift[i], b = K3.lift[i + 1];
        seg([a[0] + s, a[1], a[2]], [b[0] + s, b[1], b[2]], "#1b222c");
      });
    }
    for (z = -25; z < .1; z += .4) {
      [-.09, .09].forEach(function (s) {
        seg([runX(z) + s, ht(runX(z), z) + .1, z], [runX(z + .4) + s, ht(runX(z + .4), z + .4) + .1, z + .4], "#6f8aa8");
      });
    }
    return o;
  };
  /* a lump of snow: 20 flat sides */
  K3.ball = function (r, k) {
    var o = Mo(), n = r / 1.902, g = 1.618 * n;
    var V = [[-n, g, 0], [n, g, 0], [-n, -g, 0], [n, -g, 0], [0, -n, g], [0, n, g], [0, -n, -g], [0, n, -g], [g, 0, -n], [g, 0, n], [-g, 0, -n], [
      -g,
      0,
      n,
    ]];
    "0b5 051 017 07a 0ab 159 5b4 ba2 a76 718 394 342 326 368 389 495 24b 62a 867 981".split(" ").forEach(function (f) {
      o.tri(V[parseInt(f[0], 16)], V[parseInt(f[1], 16)], V[parseInt(f[2], 16)], k);
    });
    return o;
  };
  /* a drawing on the board: 48 squares from tail to nose, 12 across, cut to its outline */
  K3.INK = [
    "#101318",
    "#16263a",
    "#1d4f7c",
    "#2f7fc0",
    "#8fd3ff",
    "#f4faff",
    "#aab4c2",
    "#7a1f2e",
    "#e8505b",
    "#f08a3c",
    "#ffc04d",
    "#f1e3c6",
    "#58b368",
    "#1f5a4a",
    "#7b5cd6",
    "#f59ab5",
  ];
  K3.half = function (y) {
    y = Math.abs(y);
    return (y < 1.18 ? .27 + .06 * y / 1.18 : .33 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 1.18) / .3, 2)))) - .012;
  };
  K3.art = function (a, z) {
    var o = Mo(), i, j, s;
    function cl(x, w) {
      return Math.max(-w, Math.min(w, x));
    }
    for (i = 0; i < 48; i++) {
      for (j = 0; j < 12; j++) {
        var n = i < 5 || i > 42 ? 2 : 1, x = (j - 6) * .055, k = K3.INK[a[i * 12 + j]];
        for (s = 0; s < n; s++) {
          var y = -1.455 + (i + s / n) * .060625, Y = y + .060625 / n, w = Math.max(0, K3.half(y)), v = Math.max(0, K3.half(Y));
          var A = [cl(x, w), y, z], B = [cl(x + .055, w), y, z], C = [cl(x + .055, v), Y, z], D = [cl(x, v), Y, z];
          if (B[0] - A[0] > 1e-4) o.tri(A, B, C, k);
          if (C[0] - D[0] > 1e-4) o.tri(A, C, D, k);
        }
      }
    }
    return o;
  };
  K3.deck = deck;
  K3.print = print;
  K3.trees = [];
  K3.world = function () {
    var o = Mo(), st = 2, x, z;
    function P(i, j) {
      var X = i * st + (h2(i, j) - .5) * 1.1, Z = j * st + (h2(j, i) - .5) * 1.1;
      return [X, ht(X, Z), Z];
    }
    function face(a, b, c) {
      var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(n[0], n[1], n[2]),
        up = n[1] / l;
      o.tri(a, b, c, up > .62 - .1 * h2(a[0], a[2]) ? "#c9d8e8" : up > .45 ? "#7f8fa3" : "#3a4656");
    }
    for (z = -29; z < 14; z++) {
      for (x = -26; x < 26; x++) {
        var a = P(x, z), b = P(x + 1, z), c = P(x + 1, z + 1), d = P(x, z + 1);
        face(a, d, c);
        face(a, c, b);
      }
    }
    for (var i = 0; i < 74; i++) {
      var X = (h2(i, 3) - .5) * 46, Z = -26 + h2(i, 8) * 29;
      if (Math.abs(X) < 5.4 && Z > -9) continue;
      if (Z > -34 && Z < -4 && Math.abs(X - liftX(Z)) < 1.9) continue;
      if (Math.abs(X - runX(Z)) < 1.1) continue;
      if (Math.abs(X + 7.7) < 2.7 && Z > -8.5 && Z < 0) continue;
      var y = ht(X, Z) - .1, s = .8 + h2(i, 5) * .9;
      K3.trees.push([X, y, Z, s]);
      o.box(X, y + .15 * s, Z, .16 * s, .4 * s, .16 * s, "#4a3b30");
      o.cone(X, y + .3 * s, Z, .72 * s, 1.1 * s, 6, "#31505a").cone(X, y + .95 * s, Z, .55 * s, .95 * s, 6, "#3d6470").cone(
        X,
        y + 1.5 * s,
        Z,
        .36 * s,
        .8 * s,
        6,
        "#e3edf6",
      );
    }
    var cy = ht(-7.7, -6) - .15;
    var cb = Mo().box(0, .62, 0, 2.1, 1.24, 1.5, "#6d4a34", "#7c573d").ex([[-1.3, 1.15], [1.3, 1.15], [0, 2.05]], -.98, .98, "#e6eff7").box(
      -.45,
      .68,
      .76,
      .5,
      .46,
      .04,
      [1, 2, 0],
    ).box(.5, .5, .76, .46, .96, .04, "#3f2a1d").box(.62, 1.9, -.3, .26, .7, .26, "#4b5563");
    o.put(cb, -7.7, cy, -6, 1.05, .5);
    o.put(deck(board(), .075), 4.6, 1.0, .35, .92, -.5, .14);
    K3.lift.forEach(function (p) {
      var g = p[1] - 2.35;
      o.box(p[0], g + 1.15, p[2], .16, 2.5, .16, "#39424f").box(p[0], p[1], p[2], 1.35, .12, .14, "#39424f");
    });
    [[-2.6, 3.9, .2, 3], [1.5, 4.6, .24, 8], [4.7, 1.6, .2, 12]].forEach(function (q) {
      var P = [], n = 9, i;
      P.push([q[0] - q[1] / 2, -.5]);
      P.push([q[0] + q[1] / 2, -.5]);
      for (i = n; i >= 0; i--) P.push([q[0] - q[1] / 2 + q[1] * i / n, -.2 + q[2] * Math.sin(Math.PI * i / n) * (.7 + .6 * h2(i, q[3]))]);
      o.bev([P], -.8, .95, .16, "#c9d8e8", "#c9d8e8");
    });
    return o;
  };
  /* flat pixel version for the corner, snow included */
  K3.logo = function () {
    var q = 1.7,
      c = document.createElement("canvas"),
      W = c.width = Math.ceil((WT + 10 * LEAN) * q) + 3,
      H = c.height = 21,
      x = c.getContext("2d"),
      cx = 1;
    "BASH".split("").forEach(function (l) {
      var L = TY[l];
      x.beginPath();
      [L.o].concat(L.h).forEach(function (P) {
        P.forEach(function (p, i) {
          p = lean(p);
          x[i ? "lineTo" : "moveTo"](1 + (p[0] + cx - 1) * q, H - 2 - p[1] * q);
        });
        x.closePath();
      });
      x.fill("evenodd");
      cx += L.w + L.g;
    });
    var A = x.getImageData(0, 0, W, H).data,
      on = function (i, j) {
        return i >= 0 && j >= 0 && i < W && j < H && A[(j * W + i) * 4 + 3] > 115;
      };
    x.clearRect(0, 0, W, H);
    for (var j = 0; j < H; j++) {
      for (var i = 0; i < W; i++) {
        var k = null;
        if (on(i, j)) {
          k = j < 8 ? "#c4e9ff" : j < 14 ? "#8fd3ff" : "#559fd9";
          if (!on(i, j - 1) && on(i, j + 1)) k = "#fff";
          else if (!on(i, j - 2) && j < 5 && h2(i, 3) > .5) k = "#fff";
        } else if (on(i, j + 1) && j < 3 && h2(i >> 1, 8) > .35) k = "#fff";
        else if (on(i - 1, j - 1)) k = "#1d4f7c";
        if (k) {
          x.fillStyle = k;
          x.fillRect(i, j, 1, 1);
        }
      }
    }
    return c;
  };
  K3.card = function () {
    var c = document.createElement("canvas"),
      x = c.getContext("2d"),
      R = [
        "..11111111..",
        ".1222222221.",
        "122222222221",
        "123333333321",
        "123444444321",
        "123444444321",
        "123333333321",
        "122222222221",
        "122122122121",
        "122122122121",
        "122122122121",
        "111111111111",
      ],
      K = { 1: "#5d6878", 2: "#aab4c2", 3: "#dfe6ee", 4: "#8fd3ff" };
    c.width = c.height = 12;
    R.forEach(function (r, j) {
      for (var i = 0; i < 12; i++) {
        if (K[r[i]]) {
          x.fillStyle = K[r[i]];
          x.fillRect(i, j, 1, 1);
        }
      }
    });
    return c;
  };
})();
