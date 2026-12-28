const base = new URL('../assets/starter/lib/three/', import.meta.url);
export function resolve(specifier, context, nextResolve) {
  if (specifier === 'three') return { url: new URL('three.module.js', base).href, shortCircuit: true };
  if (specifier.startsWith('three/addons/'))
    return { url: new URL('addons/' + specifier.slice('three/addons/'.length), base).href, shortCircuit: true };
  return nextResolve(specifier, context);
}
