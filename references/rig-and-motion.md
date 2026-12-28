# Articulated rigs and motion

The avatar defaults to `rig: 'r15'`, an original blocky articulated rig inspired by the joint layout of Roblox characters. It is a Three.js rig, not a Roblox Studio export. Use `rig: 'r6'` for the original single-piece limbs. Existing pose and walk calls still work. Crowd extras default to r6 for lower draw cost. Set `rig: 'r15'` in `createCrowd` when close-up articulation matters.

## Pose and blend

```js
import { actionPose, blendPoses } from './lib/motion.js';
const A = actor(P);
A.pose(1)
 .pose(12, actionPose('anticipate'))
 .pose(20, actionPose('air'))
 .pose(30, actionPose('land'))
 .pose(40);
A.blend(50, [
  { pose: actionPose('idle', 0.25), weight: 0.7 },
  { pose: { armL: [-1.2, 0, 0] }, weight: 0.3 },
]);
```

Pose channels include `kneeL/R`, `ankleL/R`, and `elbowL/R`, plus `chest`, alongside the existing channels. Values are local Euler angles in radians. Blends normalize positive weights and interpolate the shortest angle per axis. Unspecified channels are neutral. Action poses are joint rotations only. Key the root height separately for crouches, takeoff and landing so the feet meet the floor.

## Locomotion and contact

```js
A.stride(1, 90, [-2, 0], [2, 0]); // world-space XY, floor z defaults to 0
A.stride(100, 160, [2, 0], [5, 0], { stride: 0.62, stance: 0.46, lift: 0.11 });
A.reach(170, 210, 'L', [0.35, -0.23, 0.30], { pole: [1, 1, 0], blend: 8 });
```

`stride` uses distance-driven foot targets, two-link leg IK and a small pelvis drop. Stride and lift are avatar-local metres. The root accelerates and decelerates at the ends. Use a straight path and avoid rotating the hips during planted strides. Short paths and transitions may need manual pose adjustments. `reach` targets the hand in hips-local coordinates, with a pole direction in the same space. Unreachable targets are clamped to the arm's length. The target is blended in and out over the specified number of frames.

The existing `walk` API remains available for r6 and simple shots. Use `stride` for articulated characters in close-up. Run `python serve.py 8800` from the copied starter folder and open `http://localhost:8800/?scene=motion-demo.js` to inspect the demonstration. Scrub in either direction to check contacts.

## Verification

From the repository root, run `node --test --import ./tests/register.mjs ./tests/motion.test.mjs` with Node 20 or newer. Tests cover foot planting, leg and arm IK, pose blending, legacy rigs and random frame evaluation.
