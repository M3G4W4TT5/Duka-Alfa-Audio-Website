type Attribute = { needsUpdate: boolean };
type GrainMesh = {
  geometry: {
    getAttribute(name: string): { count: number };
    setAttribute(name: string, value: Attribute): void;
  };
  material: { vertexShader: string; uniforms: Record<string, unknown> };
};
type MeshPair = { surface: GrainMesh; shadow: GrainMesh };
type AttributeConstructor = new (data: Float32Array, size: number) => Attribute;
type GrainCanvas = HTMLCanvasElement & {
  dukaGrains?: (facets: MeshPair, spheres: MeshPair, centre: unknown, half: unknown, Attribute: AttributeConstructor) => void;
};

// Install before mounting the plate. A grain must occupy the same position
// in the camera and every shadow pass, for both available grain shapes.
export function bindGrainMotion(canvas: GrainCanvas, shader: string,
  configure: (count: number, centre: unknown, half: unknown, Attribute: AttributeConstructor) => {
    uniforms: Record<string, unknown>;
    attributes?: Record<string, Attribute>;
  }) {
  canvas.dukaGrains = (facets, spheres, centre, half, Attribute) => {
    const meshes = [facets.surface, facets.shadow, spheres.surface, spheres.shadow];
    const entry = "vec3 grainOrigin() {";
    if (!meshes.every(mesh => mesh.material.vertexShader.includes(entry))) return;
    const count = facets.surface.geometry.getAttribute("grainForm").count;
    const { uniforms, attributes } = configure(count, centre, half, Attribute);
    for (const { geometry, material } of meshes) {
      for (const [name, value] of Object.entries(attributes ?? {})) geometry.setAttribute(name, value);
      Object.assign(material.uniforms, uniforms);
      material.vertexShader = material.vertexShader.replace(entry, shader);
    }
  };
  return () => { delete canvas.dukaGrains; };
}
