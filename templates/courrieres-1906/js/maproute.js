/* The path the lights take across the 1906 map. It was traced from the map's own
   dark lines (the road and the railway it draws), and every point is in the map
   image's own pixels (1238 x 983). thread.js walks the lights along it, so on the
   map they move with the scroll exactly as they do everywhere else. */
(function () {
  "use strict";
  var SEG = {"trunk":[[618,2],[618,10],[580,50],[576,186],[622,230],[642,230],[662,240],[750,300],[750,308],[734,324],[728,340],[738,366],[738,384],[728,394],[730,446],[738,460],[726,476],[736,486],[738,502],[742,506],[756,506],[768,520],[768,564],[754,578],[754,592],[750,596],[754,624],[768,642],[768,690],[750,706],[730,716]],"west":[[730,716],[682,720],[668,706],[640,706],[634,700],[624,702],[606,720],[510,720],[500,710],[488,720],[282,724],[270,736],[248,738],[244,734]],"east":[[730,716],[778,726],[786,734],[960,734],[964,738],[1114,740],[1150,704],[1212,704],[1236,692]],"south":[[500,710],[488,720],[462,720],[444,730],[444,774],[430,788],[428,862],[420,888],[432,900],[444,928],[440,972],[470,980]]};
  // down the road from the top, along the railway through pits 2, 3 and 4, then
  // south and round to the bottom edge, straight down onto the line of the dots
  var RAW = SEG.trunk.concat(SEG.west.slice(1, 3), SEG.south.slice(1, 10), [[500, 930], [575, 934], [619, 940], [619, 990]]);
  function chaikin(p, n) {                         // rounds the corners a little, so the line flows
    while (n--) {
      var q = [p[0]];
      for (var i = 0; i < p.length - 1; i++) {
        q.push([p[i][0] * 0.75 + p[i + 1][0] * 0.25, p[i][1] * 0.75 + p[i + 1][1] * 0.25]);
        q.push([p[i][0] * 0.25 + p[i + 1][0] * 0.75, p[i][1] * 0.25 + p[i + 1][1] * 0.75]);
      }
      q.push(p[p.length - 1]); p = q;
    }
    return p;
  }
  window.MAPROUTE = { w: 1238, h: 983, pts: chaikin(RAW, 2) };
})();
