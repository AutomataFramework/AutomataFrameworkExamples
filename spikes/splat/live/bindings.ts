type ActorBinding = {
  resource: string;
  rig: { joints: { name: string; parent: number }[] };
  sockets: string[];
};
type Geometry = { id: string; jointCount: number; layout: string };
export function checkBindings(actors: ActorBinding[], resources: Geometry[]) {
  const used = new Set<string>();
  for (const actor of actors) {
    if (used.has(actor.resource))
      throw Error("duplicate actor resource " + actor.resource);
    used.add(actor.resource);
    const source = resources.find((r) => r.id === actor.resource);
    if (
      !source ||
      source.layout !== "skin4" ||
      source.jointCount !== actor.rig.joints.length
    )
      throw Error("Incompatible binding " + actor.resource);
    const names = new Set<string>();
    for (const [index, j] of actor.rig.joints.entries()) {
      if (
        !j.name ||
        names.has(j.name) ||
        !Number.isInteger(j.parent) ||
        j.parent >= index ||
        j.parent < (index ? 0 : -1)
      )
        throw Error("Invalid skeleton");
      names.add(j.name);
    }
    if (
      !actor.sockets?.length ||
      actor.sockets.some((name) => !names.has(name))
    )
      throw Error("Missing socket " + actor.resource);
  }
}
