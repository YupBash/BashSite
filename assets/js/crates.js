/* The simulator's objects, built with the modeller of models.js. */
(function () {
  "use strict";
  var Mo = K3.Mo;
  function hex(c) {
    return [1, 3, 5].map(function (i) {
      return parseInt(c.slice(i, i + 2), 16) / 255;
    });
  }
  function shade(c, k) {
    return hex(c).map(function (v) {
      return Math.max(0, Math.min(1, k > 1 ? v + (1 - v) * (k - 1) : v * k));
    });
  }
  /* turn a profile [radius, height] around the vertical axis */
  function lathe(o, P, n, col) {
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.2832, b = (i + 1) / n * 6.2832;
      for (var j = 0; j < P.length - 1; j++) {
        var p = P[j], q = P[j + 1], k = Array.isArray(col[0]) || col.length === P.length - 1 ? col[j] : col;
        var A = [Math.sin(a) * p[0], p[1], Math.cos(a) * p[0]], B = [Math.sin(b) * p[0], p[1], Math.cos(b) * p[0]];
        var C = [Math.sin(b) * q[0], q[1], Math.cos(b) * q[0]], D = [Math.sin(a) * q[0], q[1], Math.cos(a) * q[0]];
        if (p[0] > 1e-4) o.tri(A, B, C, k);
        if (q[0] > 1e-4) o.tri(A, C, D, k);
      }
    }
    return o;
  }
  function star(r, R, n, x, y) {
    var P = [];
    for (var i = 0; i < n * 2; i++) {
      var a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R;
      P.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
    }
    return P;
  }
  /* the badge on the front: one of six shapes, always the same for one case */
  function badge(i, x, y) {
    if (i === 0) return star(.075, .17, 5, x, y);
    if (i === 1) return [[x, y + .18], [x + .17, y - .12], [x - .17, y - .12]];
    if (i === 2) return [[x, y + .18], [x + .14, y], [x, y - .18], [x - .14, y]];
    if (i === 3) return star(.1, .17, 8, x, y);
    if (i === 4) return [[x - .15, y + .14], [x + .15, y + .14], [x + .15, y - .02], [x, y - .18], [x - .15, y - .02]];
    return [[x - .05, y + .17], [x + .13, y + .17], [x + .03, y + .03], [x + .13, y + .03], [x - .08, y - .19], [x - .02, y - .03], [
      x - .13,
      y - .03,
    ]];
  }
  /* a container: two meshes (body, lid), the lid turning around hinge */
  K3.crate = function (body, accent, kind, seed) {
    var o = Mo(), l = Mo(), dark = shade(body, .5), mid = shade(body, .78), lite = shade(body, 1.16);
    if (kind === "capsule") {
      lathe(o, [[0, 0], [.42, .02], [.66, .2], [.76, .5], [.76, .62]], 12, [dark, mid, hex(body), lite]);
      lathe(o, [[.8, .6], [.8, .72], [.7, .72]], 12, ["#39424f", "#6b7480"]);
      lathe(o, [[.7, .71], [0, .71]], 12, [[1, 2, 0]]);
      o.ex(star(.12, .24, 5, 0, .36), .68, .78, accent);
      lathe(l, [[.72, 0], [.7, .26], [.52, .56], [.26, .7], [0, .74]], 12, ["#8fbfe0", "#b9dcf2", "#d8eefb", "#f4faff"]);
      return { body: o, lid: l, hinge: [0, .72, -.7], h: 1.45 };
    }
    o.box(0, .37, 0, 1.7, .74, 1.1, body).box(0, .06, 0, 1.78, .12, 1.18, dark).box(0, .73, 0, 1.52, .04, .94, [1, 2, 0]);
    [-.64, .64].forEach(function (x) {
      o.box(x, .38, 0, .13, .72, 1.18, mid);
    });
    [-.88, .88].forEach(function (x) {
      o.box(x, .46, 0, .07, .1, .42, "#39424f");
    });
    o.box(0, .4, .56, .62, .5, .05, dark).ex(badge(seed % 6, 0, .4), .58, .63, accent);
    l.box(0, .14, .55, 1.78, .28, 1.18, lite).box(0, .29, .55, 1.5, .05, .92, body);
    [-.64, .64].forEach(function (x) {
      l.box(x, .15, .55, .15, .32, 1.22, mid).box(x * .62, .0, 1.16, .2, .26, .07, "#aab4c2");
    });
    if (kind === "big") {
      [-.86, .86].forEach(function (x) {
        [-.56, .56].forEach(function (z) {
          o.box(x, .1, z, .16, .2, .16, "#ffc04d");
          l.box(x, .22, z + .55, .16, .18, .16, "#ffc04d");
        });
      });
    }
    return { body: o, lid: l, hinge: [0, .75, -.55], h: 1.05 };
  };
  K3.coin = function () {
    var o = Mo(), s = Mo().ex(star(.2, .46, 5, 0, 0), .1, .16, "#e8932e", "#fff0c0");
    o.drum(0, 0, .8, -.09, .09, 14, "#b8691f", "#ffc04d").drum(0, 0, .64, -.12, .12, 14, "#d98a2b", "#f0a83a");
    return o.put(s, 0, 0, 0, 1).put(s, 0, 0, 0, 1, 3.1416);
  };
  K3.mineBall = K3.files[1].filter(function (f) {
    return f.id === "mines";
  })[0].parts[0].m;
  function pair() {
    var o = Mo(), a = K3.crate("#2f7fc0", "#d8f2ff", "case", 0), b = K3.crate("#c33b47", "#ffd9dc", "case", 2);
    [[a, -.5, .12, .35], [b, .5, -.14, -.35]].forEach(function (q) {
      o.put(q[0].body, q[1], q[2] - .45, 0, .6, q[3]).put(
        q[0].lid,
        q[1] - Math.sin(q[3]) * .275,
        q[2] - .45 + .375,
        -Math.cos(q[3]) * .275,
        .5,
        q[3],
      );
    });
    return o;
  }
  function whole(c, s) {
    return Mo().put(c.body, 0, -.52 * s, 0, s).put(c.lid, c.hinge[0], (c.hinge[1] - .52) * s, c.hinge[2] * s, s);
  }
  /* the eight objects of the menu */
  K3.sim = {
    cases: whole(K3.crate("#d6a43c", "#16263a", "case", 0), .68),
    daily: Mo().box(0, -.12, 0, 1.12, .82, .9, "#d8f2ff", "#f4faff").box(0, .38, 0, 1.24, .22, 1.02, "#c3e4f7", "#e3f4fd").box(
      0,
      -.02,
      0,
      .2,
      1.04,
      1.06,
      "#c33b47",
      "#e8505b",
    )
      .box(0, .0, 0, 1.28, .2, .2, "#c33b47").ex([[0, .5], [.34, .8], [.42, .56]], -.08, .08, "#e8505b").ex(
        [[0, .5], [-.42, .56], [-.34, .8]],
        -.08,
        .08,
        "#e8505b",
      ),
    battle: pair(),
    tradeup: (function () {
      var o = Mo().box(0, 0, 0, 1.08, 1.4, .1, "#6d4a34", "#7c573d").box(0, -.05, .06, .92, 1.2, .04, "#cfd3df", "#eef0f6").box(
        0,
        .62,
        .09,
        .42,
        .16,
        .1,
        "#aab4c2",
      );
      for (var i = 0; i < 10; i++) o.box((i % 5 - 2) * .165, .32 - (i / 5 | 0) * .2, .09, .12, .14, .03, i < 5 ? "#4b69ff" : "#8847ff");
      return o.box(0, -.12, .09, .7, .035, .02, "#9aa2b8").box(-.1, -.24, .09, .5, .035, .02, "#9aa2b8").drum(
        .24,
        -.44,
        .15,
        .08,
        .13,
        9,
        "#c33b47",
        "#e8505b",
      );
    })(),
    mines: K3.mineBall,
    inventory: Mo().bev(
      [[[-.5, -.66], [.5, -.66], [.58, -.2], [.5, .42], [.28, .66], [-.28, .66], [-.5, .42], [-.58, -.2]]],
      -.24,
      .26,
      .08,
      "#3f7a5a",
      "#1f5a4a",
      "#58b368",
    )
      .box(0, -.3, .3, .74, .42, .16, "#2c6650", "#3f8a63").box(0, -.12, .39, .74, .08, .03, "#1b3d32").box(0, .2, .27, .8, .1, .06, "#1b3d32").box(
        0,
        .2,
        .31,
        .16,
        .16,
        .05,
        "#ffc04d",
      )
      .box(0, .72, 0, .3, .1, .1, "#1b3d32").box(-.62, -.2, 0, .1, .44, .3, "#2c6650").box(.62, -.2, 0, .1, .44, .3, "#2c6650"),
    money: K3.coin(),
    awards: lathe(
      Mo(),
      [[0, -.7], [.42, -.7], [.42, -.52], [.12, -.44], [.1, -.14], [.34, .02], [.5, .36], [.52, .66], [.44, .66], [.36, .3], [0, .16]],
      10,
      [
        "#5a3d22",
        "#6d4a34",
        "#7c573d",
        "#d98a2b",
        "#e8a13a",
        "#ffc04d",
        "#ffcf6b",
        "#fff0c0",
        "#b8691f",
        "#b8691f",
      ],
    ).box(-.62, .38, 0, .08, .34, .1, "#e8a13a").box(-.56, .54, 0, .18, .08, .1, "#e8a13a").box(-.54, .2, 0, .18, .08, .1, "#e8a13a")
      .box(.62, .38, 0, .08, .34, .1, "#e8a13a").box(.56, .54, 0, .18, .08, .1, "#e8a13a").box(.54, .2, 0, .18, .08, .1, "#e8a13a"),
  };
})();
