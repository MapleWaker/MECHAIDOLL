// All landing surfaces share their footprints with the flight controller.
export const buildings = [
  // Launch apron and acceleration lane.
  [-25,127,19,16,7], [24,116,17,22,9],
  [-31,63,18,25,19], [28,62,24,31,12], [46,56,12,19,34],
  [-43,13,31,28,9], [25,8,16,26,4],
  // West circuit. The low platforms can be crossed on the way down.
  [-123,93,16,29,14], [-109,114,12,14,6], [-54,141,25,19,15],
  [-119,6,19,22,11], [-68,-43,19,25,7], [-54,-39,9,17,17],
  [-121,-118,12,27,32], [-109,-123,12,17,13], [-60,-158,34,22,8],
  // Eastern practice area with a series of staggered landing pads.
  [77,137,49,24,4], [99,94,29,29,10], [89,41,24,24,17],
  [68,-6,24,24,24], [105,-43,28,28,31], [113,-85,24,14,14],
  [29,-72,27,25,8], [34,-125,40,32,15], [7,-127,14,16,27],
  [-15,-151,25,16,5], [87,-145,25,25,5],
].map(([x,z,w,d,h])=>({x,z,w,d,h}))
