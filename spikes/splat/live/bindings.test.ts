import test from "node:test";
import assert from "node:assert/strict";
import { checkBindings } from "./bindings.ts";

test("crossed skeletons, duplicate actor identities and missing sockets fail before posing", () => {
  const actors = [
    {
      resource: "a",
      rig: {
        joints: [
          { name: "base", parent: -1 },
          { name: "pivot", parent: 0 },
        ],
      },
      sockets: ["pivot"],
    },
  ];
  const resources = [{ id: "a", jointCount: 2, layout: "skin4" }];
  checkBindings(actors, resources);
  assert.throws(
    () => checkBindings(actors, [{ ...resources[0]!, jointCount: 3 }]),
    /binding/,
  );
  assert.throws(
    () => checkBindings([...actors, ...actors], resources),
    /duplicate/,
  );
  assert.throws(
    () => checkBindings([{ ...actors[0]!, sockets: ["missing"] }], resources),
    /socket/,
  );
  assert.throws(
    () => checkBindings(actors, [{ ...resources[0]!, layout: "static" }]),
    /binding/,
  );
});
