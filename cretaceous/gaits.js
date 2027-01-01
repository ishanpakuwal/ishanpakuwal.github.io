// How each animal is put together and how it moves. Lengths are metres, angles are radians.
const PI = Math.PI;
export const GAITS = {
  rex: { legs: [{ bones: ['thigh', 'shin', 'meta', 'toes'], off: 0, bend: 1, lift: .42, heel: .62, fold: .75 }], trunk: ['spine', 'chest'], neck: ['neck1', 'neck2', 'neck3', 'head'], tail: ['tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'], still: ['armL', 'armR'],
    stand: 2.9, pace: 1.9, period: 1.7, duty: .62, bob: .05, sink: .06, sway: .09, roll: .035, yaw: .05, wag: .055, nod: .018, breath: 1.5, bendy: 1.2, reach: 1.25, jawShut: 25.5 * PI / 180, slit: false, eyeYaw: .62 },
};
const quad = (o = {}) => ({ legs: [{ bones: ['thigh', 'shin', 'meta', 'toes'], off: 0, bend: 1, lift: .24, heel: .45, fold: .38 }, { bones: ['arm', 'fore', 'hand', 'fing'], off: .28, bend: -1, lift: .22, heel: .4, fold: .75, fore: true }], trunk: ['spine', 'chest'],
  duty: .68, bob: .025, sink: .03, sway: .05, roll: .025, yaw: .03, nod: .014, breath: 1.3, bendy: 1, reach: .8, eyeYaw: 1.2, ...o });
GAITS.trike = quad({ neck: ['neck1', 'head'], tail: ['tail1', 'tail2', 'tail3', 'tail4'], stand: 2, pace: 1.15, period: 1.5, wag: .07, reach: .75, graze: [-.28, -.12] });
GAITS.edmo = quad({ neck: ['neck1', 'neck2', 'neck3', 'head'], tail: ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'], stand: 2.3, pace: 1.3, period: 1.55, wag: .045, reach: 1.1, graze: [-.75, -.55, -.1, .25] });
GAITS.alamo = quad({ neck: ['neck1', 'neck2', 'neck3', 'neck4', 'neck5', 'head'], tail: ['tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'], stand: 4.6, pace: 1.5, period: 3.1, duty: .72, wag: .05, bob: .05, sink: .04, sway: .1, roll: .015, nod: .006, breath: .8, reach: .9 }); GAITS.alamo.legs.forEach(l => { l.lift = .5; l.fold = .35; l.heel = .3; });
GAITS.quetz = { legs: [], trunk: [], neck: ['neck1', 'neck2', 'head'], tail: [], stand: 1, pace: 9, period: 1, duty: .5, bob: 0, sink: 0, sway: 0, roll: 0, yaw: 0, wag: 0, nod: 0, breath: 1, bendy: 0, reach: .5, eyeYaw: 1.3 };
