import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { blendPoses, sampleStride, solveLeg, actionPose, smootherstep } from '../assets/starter/lib/motion.js';
import { solveArm } from '../assets/starter/lib/ik.js';
import { createAvatarKit, S } from '../assets/starter/lib/avatar.js';
import { actor } from '../assets/starter/lib/anim.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const down = new THREE.Vector3(0, 0, -1);
function avatar(rig = 'r15') {
  const E = { SET: new THREE.Group(), L: { glow: 1 }, texture: () => new THREE.Texture() };
  return createAvatarKit(E).buildAvatar('Test', { rig, outfit: { front: 'f', back: 'b', sleeve: 's', leg: 'l' }, faces: 'face' });
}
test('stance offsets cancel forward root displacement', () => {
  const a = sampleStride(0.02, 'L'), b = sampleStride(0.07, 'L');
  close(a.forward - b.forward, 0.05);
  close(a.lift, 0);
  assert.ok(sampleStride(0.4, 'L').lift > 0);
});
test('leg IK reaches targets and keeps foot level', () => {
  for (const forward of [-0.12, 0, 0.12]) {
    const downDist = 0.38, { hip, knee, ankle } = solveLeg(forward, downDist, S, 0.7 * S);
    close(-(S * Math.sin(hip) + 0.7 * S * Math.sin(hip + knee)), forward);
    close(S * Math.cos(hip) + 0.7 * S * Math.cos(hip + knee), downDist);
    close(hip + knee + ankle, 0);
  }
});
test('arm IK reaches a target and clamps unreachable targets', () => {
  const target = [0.1, -0.2, -0.15], q = solveArm([0, 0, 0], target, [1, 1, 0], 0.15, 0.15);
  const upper = down.clone().applyQuaternion(q.upper).multiplyScalar(0.15);
  const lower = down.clone().applyQuaternion(q.upper.clone().multiply(q.lower)).multiplyScalar(0.15);
  close(upper.add(lower).distanceTo(new THREE.Vector3(...target)), 0);
  assert.equal(q.clamped, false);
  assert.equal(solveArm([0, 0, 0], [5, 0, 0], [1, 0, 0], 0.15, 0.15).clamped, true);
});
test('pose blending uses shortest angular path', () => {
  const p = blendPoses([{ pose: { neck: [0, 0, 3.1] }, weight: 1 }, { pose: { neck: [0, 0, -3.1] }, weight: 1 }]);
  close(p.neck[2], Math.PI);
  assert.ok(actionPose('land').kneeL);
});
test('rig compatibility and random frame evaluation', () => {
  const P = avatar(), A = actor(P).stride(1, 100, [0, 0], [3, 0]).reach(110, 150, 'L', [0.35, -0.2, 0.3]);
  A.apply(40, {}); P.root.updateMatrixWorld(true);
  const before = P.ankle_L.matrixWorld.clone();
  A.apply(120, {}); A.apply(40, {}); P.root.updateMatrixWorld(true);
  assert.deepEqual(P.ankle_L.matrixWorld.elements, before.elements);
  const legacy = avatar('r6');
  assert.equal(legacy.knee_L, undefined);
  assert.throws(() => actor(legacy).stride(1, 20, [0, 0], [1, 0]));
  actor(legacy).pose(1, { armL: [-1, 0, 0] }).apply(1, {});
  close(legacy.arm_L.rotation.x, -1);
});
test('planted ankle stays fixed in world space during mid-stride', () => {
  const P = avatar(), A = actor(P).stride(1, 100, [0, 0], [3, 0]);
  let previous = null, count = 0;
  for (let f = 35; f < 65; f += 0.25) {
    A.apply(f, {});
    P.root.updateMatrixWorld(true);
    const pos = P.ankle_L.getWorldPosition(new THREE.Vector3());
    const phase = sampleStride(3 * smootherstep((f - 1) / 99), 'L').phase;
    if (phase > 0.03 && phase < 0.57) {
      close(pos.z, 0.3 * S);
      if (previous) { close(pos.distanceTo(previous), 0); count++; }
      previous = pos;
    } else previous = null;
  }
  assert.ok(count > 10);
});
