/* writes the address that does not exist in the window */
(function () {
  var p = location.pathname;
  try { p = decodeURIComponent(p); } catch (e) {}
  if (p.length > 1) document.getElementById("path").textContent = p.length > 48 ? p.slice(0, 47) + "..." : p;
})();
