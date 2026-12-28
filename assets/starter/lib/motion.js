// Deterministic, frame-independent motion helpers. Coordinates use z up and -y forward.
export const clamp01 = x => Math.max(0, Math.min(1, x));
export function smoothstep(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
export function smootherstep(x) { x = clamp01(x); return x ** 3 * (x * (x * 6 - 15) + 10); }
const mix = (a, b, t) => a + (b - a) * t;
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Weighted Euler poses. Unspecified channels are neutral; weights are normalized.
export function blendPoses(layers) {
  const active = layers.filter(l => Number.isFinite(l.weight) && l.weight > 0);
  const sum = active.reduce((s, l) => s + l.weight, 0);
  const names = new Set(active.flatMap(l => Object.keys(l.pose)));
  const out = {};
  for (const name of names) {
    const ref = active[0].pose[name] ?? [0, 0, 0];
    out[name] = [0, 1, 2].map(i => ref[i] + active.reduce((s, l) =>
      s + angleDelta(ref[i], (l.pose[name] ?? [0, 0, 0])[i]) * l.weight / sum, 0));
  }
  return out;
}

// Two-link sagittal IK. Positive knee bends the shin toward the back.
// target is forward displacement (-y) and downward distance from the hip.
export function solveLeg(forward, down, upper, lower) {
  if (!(upper > 0 && lower > 0)) throw new RangeError('Leg lengths must be positive');
  const y = -forward;
  const c = Math.max(-1, Math.min(1, (y * y + down * down - upper * upper - lower * lower) / (2 * upper * lower)));
  const knee = Math.acos(c);
  const hip = Math.atan2(y, down) - Math.atan2(lower * Math.sin(knee), upper + lower * Math.cos(knee));
  return { hip, knee, ankle: -(hip + knee) };
}

// A distance-driven walk/run cycle. Stance feet move backward by the same distance
// the root advances. Swing feet follow a smooth arc. All lengths are avatar-local metres.
export function sampleStride(distance, side, { stride = 0.5, stance = 0.6, lift = 0.065 } = {}) {
  if (!(stride > 0 && stance > 0 && stance < 1)) throw new RangeError('Invalid stride or stance');
  const phase = ((distance / stride + (side === 'R' ? 0.5 : 0)) % 1 + 1) % 1;
  if (phase < stance) return { phase, forward: stride * (stance / 2 - phase), lift: 0, pitch: 0 };
  const t = (phase - stance) / (1 - stance);
  const arc = Math.sin(Math.PI * t) ** 2;
  return { phase, forward: mix(-stride * stance / 2, stride * stance / 2, smootherstep(t)),
    lift: Math.max(0, lift) * arc, pitch: -0.25 * arc };
}

// Static action poses for use with actor.pose() or blendPoses().
export function actionPose(name, t = 0) {
  const u = clamp01(t), wave = Math.sin(Math.PI * 2 * u);
  switch (name) {
    case 'idle': return { neck: [0.035 * wave, 0, 0.05 * wave], armL: [0.04 * wave, 0, 0.025], armR: [-0.04 * wave, 0, -0.025] };
    case 'anticipate': return { legL: [-0.35, 0, 0], legR: [-0.35, 0, 0], kneeL: [0.7, 0, 0], kneeR: [0.7, 0, 0],
      ankleL: [-0.35, 0, 0], ankleR: [-0.35, 0, 0], hips: [0.16, 0, 0], armL: [0.45, 0, 0], armR: [0.45, 0, 0] };
    case 'air': return { legL: [-0.25, 0, 0], legR: [0.2, 0, 0], kneeL: [0.45, 0, 0], kneeR: [0.35, 0, 0],
      armL: [-1.1, 0, -0.18], armR: [-1.1, 0, 0.18], neck: [-0.12, 0, 0] };
    case 'land': return { ...actionPose('anticipate'), hips: [0.22, 0, 0], armL: [-0.7, 0, -0.12], armR: [-0.7, 0, 0.12] };
    default: throw new RangeError('Unknown action pose: ' + name);
  }
}
