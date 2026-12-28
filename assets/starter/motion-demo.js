// Articulated motion preview. Open /?scene=motion-demo.js and scrub frames 1–260.
import { createEngine } from './lib/engine.js';
import { createKit } from './lib/kit.js';
import { createAvatarKit, EXPR } from './lib/avatar.js';
import { actor } from './lib/anim.js';
import { actionPose } from './lib/motion.js';
import * as CT from './lib/codetex.js';

const E = createEngine({ width: 1280, height: 720, sky: '#CFE8FF' });
const { mat, box } = createKit(E);
const AV = createAvatarKit(E);
box('floor', [12, 6, 0.12], [0, 0, -0.06], mat('floor', { map: CT.tiles({ base: '#D8CDBA', grout: '#B9AC97', n: 4 }), tile: 0.8 }), 0);
box('wall', [12, 0.12, 4], [0, 2.8, 2], mat('wall', { color: '#EAF3FB' }), 0);
const P = AV.buildAvatar('Motion', {
  rig: 'r15', outfit: { front: CT.hoodieFront(), back: CT.hoodieBack(), sleeve: CT.sleeve(), leg: CT.jeansSneakers() },
  faces: CT.faceSheet(),
});
const A = actor(P).expr(1, EXPR.smile).expr(175, EXPR.surprised).expr(210, EXPR.smile);
A.stride(1, 100, [-2.5, 0], [-0.5, 0]);
A.stride(105, 170, [-0.5, 0], [1.5, 0], { stride: 0.62, stance: 0.46, lift: 0.11 });
A.loc(178, [1.5, 0, -0.025]).loc(185, [1.5, 0, 0.18]).loc(193, [1.5, 0, 0.32])
  .loc(201, [1.5, 0, 0.12]).loc(205, [1.5, 0, -0.025]).loc(216, [1.5, 0, 0]);
A.pose(1).pose(170).pose(178, actionPose('anticipate')).pose(188, actionPose('air'))
  .pose(198, actionPose('air')).pose(205, actionPose('land')).pose(216)
  .pose(240).pose(260);
A.reach(220, 260, 'L', [0.35, -0.23, 0.30], { pole: [1, 1, 0], blend: 8 });
E.lights.hemi('#CFE8FF', '#F2EEE8', 0.8);
E.lights.sun({ target: [0, 0, 1], intensity: 2.4, size: 5 });
E.lights.area([0, -4, 2.5], [0, 0, 0.7], 2, 8, 5, [1, 0.98, 0.95]);
function setFrame(f) {
  A.apply(f, AV);
  const x = P.root.position.x;
  E.aim([x + 1.2, -2.5, 1.25], [x, 0, 0.65]);
}
E.start({ first: 1, last: 260, label: 'Articulated motion', setFrame,
  chapters: [{ f: 1, title: 'Walk' }, { f: 105, title: 'Run' }, { f: 171, title: 'Jump and land' }, { f: 220, title: 'Hand IK' }] });
