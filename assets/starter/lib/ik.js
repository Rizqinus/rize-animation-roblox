// Two-bone IK in the shoulder parent's coordinates. No scene update is required.
import * as THREE from 'three';

export function solveArm(shoulder, target, pole, upperLength, lowerLength) {
  if (!(upperLength > 0 && lowerLength > 0)) throw new RangeError('Invalid arm lengths');
  const origin = new THREE.Vector3(...shoulder);
  const direction = new THREE.Vector3(...target).sub(origin);
  const raw = direction.length();
  if (raw < 1e-8) direction.set(0, 0, -1);
  else direction.multiplyScalar(1 / raw);
  const distance = Math.max(Math.abs(upperLength - lowerLength) + 1e-6,
    Math.min(upperLength + lowerLength - 1e-6, raw));
  const bend = new THREE.Vector3(...pole);
  bend.addScaledVector(direction, -bend.dot(direction));
  if (bend.lengthSq() < 1e-10) {
    bend.set(Math.abs(direction.x) < 0.8 ? 1 : 0, Math.abs(direction.x) < 0.8 ? 0 : 1, 0);
    bend.addScaledVector(direction, -bend.dot(direction));
  }
  bend.normalize();
  const along = (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance);
  const height = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
  const upper = direction.clone().multiplyScalar(along).addScaledVector(bend, height).normalize();
  const lower = direction.clone().multiplyScalar(distance).addScaledVector(upper, -upperLength).normalize();
  const down = new THREE.Vector3(0, 0, -1);
  const qUpper = new THREE.Quaternion().setFromUnitVectors(down, upper);
  const qLowerWorld = new THREE.Quaternion().setFromUnitVectors(down, lower);
  const qLower = qUpper.clone().invert().multiply(qLowerWorld);
  return { upper: qUpper, lower: qLower, clamped: Math.abs(distance - raw) > 1e-5 };
}
