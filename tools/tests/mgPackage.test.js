const test = require("node:test");
const assert = require("node:assert/strict");
const { __test } = require("../../ReceiveFromMasterGo/src/ui/mgPackage.js");

test("auxiliary registries with optional fields do not become canvas slices", () => {
  const header = Buffer.from("\x019:1\x00\x029:2\x00\x03a0\x00");
  const body = Buffer.from("\x05\x02\x07\x01\x089:3\x00\x09\x03\x0b\x02\x02\x03\x01\x00\x0d\x01\x13\x00\x00");
  const laterBytes = Buffer.from("\x00\x1c\x0a\x00");
  const { nodes } = __test.decodeNativeNodes(Buffer.concat([header, body, laterBytes]));
  assert.equal(nodes["9:1"], undefined);

  const realSlice = Buffer.from("\x04Slice\x00\x07\x01\x08\x01\x1bM\x00\x1c\x0a\x00");
  assert.equal(__test.decodeNativeNodes(Buffer.concat([header, realSlice])).nodes["9:1"].type, "SLICE");
});

test("long component descriptions preserve following padding and alignment", () => {
  const bytes = Buffer.concat([
    Buffer.from([0x05, 1, 0x07, 1]),
    Buffer.from("Component description. ".repeat(80)),
    Buffer.from("0000080209820000000a0183000040028300000003830000400483000000000d020e0200", "hex")
  ]);
  const meta = __test.parseContainerMeta(bytes, 0);
  assert.equal(meta.subtype, "COMPONENT");
  assert.equal(meta.layoutMode, "VERTICAL");
  assert.deepEqual(meta.paddings, { top: 20, right: 16, bottom: 20, left: 16 });
  assert.equal(meta.primaryAlign, "CENTER");
  assert.equal(meta.counterAlign, "CENTER");
  assert.equal(meta.endOffset, bytes.length);
});

test("instance visibility precedence preserves explicit scalar values", () => {
  assert.equal(__test.resolveInstanceVisibility(0, 0x04, 1, true), 0);
  assert.equal(__test.resolveInstanceVisibility(1, 0x00, 0, true), 1);
});

test("shallow visibility mask resolves omitted scalar to visible", () => {
  assert.equal(__test.resolveInstanceVisibility(undefined, 0x04, 0, true), 1);
});

test("full-editor stubs without a visibility scalar or mask inherit the slot", () => {
  assert.equal(__test.resolveInstanceVisibility(undefined, undefined, 0, true), 0);
  assert.equal(__test.resolveInstanceVisibility(undefined, undefined, 1, true), 1);
});

test("non-visibility masks and synthesized children inherit the slot", () => {
  assert.equal(__test.resolveInstanceVisibility(undefined, 0x80, 0, true), 0);
  assert.equal(__test.resolveInstanceVisibility(undefined, 0x80, 1, true), 1);
  assert.equal(__test.resolveInstanceVisibility(undefined, undefined, 0, false), 0);
});

test("an explicit empty stroke override clears the template stroke", () => {
  assert.equal(__test.shouldInheritStroke(null, 0x20000, true), false);
  assert.equal(__test.shouldInheritStroke(null, 0x34080, true), false);
  assert.equal(__test.shouldInheritStroke(null, 0x10000, true), true);
  assert.equal(__test.shouldInheritStroke(null, undefined, false), true);
  assert.equal(__test.shouldInheritStroke("stroke-ref", 0x20000, true), false);
});

test("styled text run parser preserves sparse starts and paint references", () => {
  const bytes = Uint8Array.from([
    0x09, 0x02,
    0x02, 0x02, 0x03, ...Buffer.from("2:0537"), 0x00, 0x00,
    0x01, 0x02, 0x02, 0x03, 0x03, ...Buffer.from("2:844"), 0x00, 0x00
  ]);
  assert.deepEqual(__test.parseTextRuns(bytes, 0, bytes.length, 3), [
    { start: 0, end: 2, paintRef: "2:0537" },
    { start: 2, end: 3, paintRef: "2:844" }
  ]);
});

test("Boolean leaf sizes distinguish natural, already-scaled, and slot-sourced values", () => {
  const scale = 0.8406118750572205;
  assert.equal(__test.resolveBooleanLeafSize(18, 18, scale, 0x4000), 18 * scale);
  assert.equal(__test.resolveBooleanLeafSize(18 * scale, 18, scale, 0x4000), 18 * scale);
  assert.equal(__test.resolveBooleanLeafSize(38.58, 18, scale, 0x14080), 18 * scale);
});

test("instance constraints resize from the uniformly scaled template parent", () => {
  assert.deepEqual(__test.scaleByConstraint(0, 20, 30, 100, 140), { pos: 20, size: 30 });
  assert.deepEqual(__test.scaleByConstraint(1, 60, 30, 100, 140), { pos: 100, size: 30 });
  assert.deepEqual(__test.scaleByConstraint(2, 20, 30, 100, 140), { pos: 20, size: 70 });
  assert.deepEqual(__test.scaleByConstraint(3, 20, 30, 100, 140), { pos: 40, size: 30 });
  assert.deepEqual(__test.scaleByConstraint(4, 20, 30, 100, 140), { pos: 28, size: 42 });
});

test("only an exact full-bleed GROUP inherits the resized parent box", () => {
  const parent = { w: 580, h: 1050 };
  assert.equal(__test.coversTemplateParent({
    x: 0,
    y: 0,
    w: 580,
    h: 1050,
    containerMeta: { subtype: "GROUP" }
  }, parent), true);
  assert.equal(__test.coversTemplateParent({
    x: 0,
    y: 0,
    w: 580,
    h: 1049,
    containerMeta: { subtype: "GROUP" }
  }, parent), false);
  assert.equal(__test.coversTemplateParent({
    x: 0,
    y: 0,
    w: 580,
    h: 1050,
    containerMeta: { subtype: "FRAME" }
  }, parent), false);
});

test("radial-gradient axis scalar IS the Figma minor-axis ratio", () => {
  // The scalar is the render-truth ratio, stored directly. Baseline ZIPs carry
  // min(scalar, 2|major|/scalar) instead — MasterGo's plugin API folds the
  // ratio when building the gradient transform SendToFigma reads (settled
  // 2026-07-11 against the Tesla vignette screenshots: scalar 3.5696 renders
  // as the wide flat ellipse, not the folded 0.4117). Do NOT re-fit these
  // expectations to a ZIP baseline.
  const cases = [
    // scalar > fold bound: ZIPs fold these to 0.4117249 / 0.559487 / 0.765407
    [{ x: 0.49358985, y: 0.43939397 }, { x: 0.49358985, y: 1.1742425 }, 3.5695839],
    [{ x: 0.49425292, y: 0.30769229 }, { x: 0.49425292, y: 0.76923078 }, 1.6498741],
    [{ x: 0.50000006, y: 0.54166669 }, { x: 0.5, y: 1 }, 1.19762015],
    // scalar below the fold bound: ZIP and render truth agree
    [{ x: 0.5, y: 0.5 }, { x: 1, y: 0.5 }, 0.3265306055545807],
    [{ x: 0.5, y: 0.5 }, { x: 1, y: 0.5 }, 0.5714285969734192]
  ];
  for (const [p0, p1, scalar] of cases) {
    assert.ok(Math.abs(__test.radialAxisRatio(p0, p1, scalar) - scalar) < 0.00002);
  }
  assert.equal(__test.radialAxisRatio({ x: 0, y: 0 }, { x: 0, y: 0 }, 0), 1);
});

test("slanted vertical radial matches native SVG ellipse in pixel space", () => {
  const p0 = { x: 0.5, y: 0.6975620985031128 };
  const p1 = { x: 0.4858245849609375, y: -1.285552978515625 };
  const paint = { type: "GRADIENT_RADIAL", __mgRadialMeta: { p0, p1, ratio: 0.2993423640727997, conversionChain: false } };
  __test.finalizeRadialPaints([paint], 1080, 56);
  assert.equal(paint.__mgRadialMeta, undefined);
  // Independent native SVG export: translate(540 39.0634775162)
  // rotate(82.1509427138) scale(112.1047225016 647.1840726775).
  // Opposite handle signs represent the same radial ellipse.
  const expected = [[-0.657817590609099, -0.24742646975926538, 1.0015041227750396],
    [0.8265668326822313, -0.005908344929941378, 0.09083802114689443]];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
    assert.ok(Math.abs(paint.gradientTransform[i][j] - expected[i][j]) < 1e-6);
  }
});

test("Boolean anchor rebasing preserves absolute child positions", () => {
  const node = {
    x: 10,
    y: 20,
    relativeTransform: [[0, -1, 10], [1, 0, 20]]
  };
  const children = [
    { x: 9, y: 6.5, relativeTransform: [[1, 0, 9], [0, 1, 6.5]] },
    { x: 0, y: -3.5, relativeTransform: [[1, 0, 0], [0, 1, -3.5]] }
  ];
  assert.equal(__test.rebaseContainerByAnchor(node, children, 9, 6.5), true);
  assert.deepEqual(node.relativeTransform, [[0, -1, 3.5], [1, 0, 29]]);
  assert.deepEqual([node.x, node.y], [3.5, 29]);
  assert.deepEqual(children.map(child => [child.x, child.y]), [[0, 0], [-9, -10]]);
  assert.deepEqual(children[1].relativeTransform, [[1, 0, -9], [0, 1, -10]]);
});

test("derived GROUP resize centers only evidenced native structures", () => {
  const parent = { w: 580, h: 600 };
  assert.equal(__test.usesCenteredGroupResize({ w: 213, h: 170, y: 0 }, parent, [
    { rawType: "VECTOR", geomHash: "same" },
    { rawType: "VECTOR", geomHash: "same", relativeTransform: [[-1, 0, 213], [0, 1, 0]] }
  ]), true);
  assert.equal(__test.usesCenteredGroupResize({ w: 560, h: 149, y: 60 }, parent, [
    { rawType: "TEXT", x: 0, y: 0, w: 560 },
    { rawType: "RECTANGLE", x: 10, y: 145, w: 540 }
  ]), false);
});

// Twisted-float encoder (inverse of mgDecFloat): ieee bits rotated left by 1,
// bytes laid out as [S>>>24, S, S>>>8, S>>>16].
function twist(value) {
  const view = new DataView(new ArrayBuffer(4));
  view.setFloat32(0, value, false);
  const ieee = view.getUint32(0, false);
  const S = ((ieee << 1) | (ieee >>> 31)) >>> 0;
  return [(S >>> 24) & 0xff, S & 0xff, (S >>> 8) & 0xff, (S >>> 16) & 0xff];
}
const VARINT_NEG1 = [0xff, 0xff, 0xff, 0xff, 0x0f];

test("geometry blob point floats are zero-compressed", () => {
  // One straight segment [v0 → v1]; v0 = (0, 5) stores x as the single-byte
  // zero form. A fixed 4-byte read would swallow the `02` y-tag and derail.
  const blob = Uint8Array.from([
    0x02, 0x01, // 1 segment record
    0x01, 0x04, 0x00, ...VARINT_NEG1, ...VARINT_NEG1, 0x01, // refs [0,-1,-1,1]
    0x02, 0x00, // segment index 0
    0x00,
    0x05, 0x02, // 2 vertex records
    0x01, 0x00, 0x02, ...twist(5), 0x03, 0x00, 0x05, 0x00, 0x00, // v0 = (0, 5)
    0x01, ...twist(7), 0x02, 0x00, 0x03, 0x00, 0x05, 0x01, 0x00, // v1 = (7, 0)
    0x06, 0x01, 0x00 // trailer
  ]);
  const vn = __test.decodeGeometryBlob(blob, 0);
  assert.ok(vn, "blob with zero-compressed floats must decode");
  assert.deepEqual(vn.vertices.map(v => [v.x, v.y]), [[0, 5], [7, 0]]);
  assert.deepEqual(vn.segments, [{
    start: 0, end: 1,
    tangentStart: { x: 0, y: 0 }, tangentEnd: { x: 0, y: 0 }
  }]);
});

test("clean four-section empty geometry blob is an empty vector network", () => {
  // Share exports store one canonical empty blob (hash = MD5 of "") for
  // flattened Boolean-result leaves; the ZIP baseline carries {[],[],[]}.
  const empty = Uint8Array.from([0x02, 0x00, 0x03, 0x00, 0x04, 0x00, 0x05, 0x00, 0x06, 0x01, 0x00]);
  assert.deepEqual(__test.decodeGeometryBlob(empty, 0), { segments: [], vertices: [], regions: [] });
  // A derailed parse (garbage tag inside a section) still fails.
  const derailed = Uint8Array.from([0x02, 0x01, 0x77, 0x00]);
  assert.equal(__test.decodeGeometryBlob(derailed, 0), null);
});

test("radial gradient extended 06 sub-object encodes the exact axis ratio", () => {
  // Extended form: 06 carries floats 01/02/04/05 plus 06 = 2×|p1−p0|. The 03
  // scalar and field06 form the ratio branch pair {scalar, field06/scalar};
  // render truth is the LARGER branch (same-design fixtures store opposite
  // branches: 0710-2 scalar 0.4117 ÷→ 3.5696, 0711-1 scalar 3.5696 direct).
  const record = Uint8Array.from([
    0x05, 0x02, // kind RADIAL
    0x0a,
    0x01, 0x02,
    0x03, ...twist(0.5), ...twist(0.25),
    0x04, ...twist(0.5), ...twist(0.75),
    0x05, 0x02,
    0x01, 0x00, 0x02, ...twist(1), 0x00, 0x00, 0x00, 0x00,
    0x01, ...twist(1), 0x02, ...twist(1), 0x00, 0x00, 0x00, 0x00,
    0x06,
    0x01, ...twist(0.79), 0x02, ...twist(-0.29), 0x03, ...twist(0.4),
    0x04, 0x00, 0x05, ...twist(-0.6), 0x06, ...twist(1.0),
    0x00,
    0x00, 0x0c, 0x01, 0x00
  ]);
  const doc = Uint8Array.from([
    ...Array.from("\x011:9\x00\x022:8\x00\x03a0\x00", c => c.charCodeAt(0)),
    ...record
  ]);
  const paints = __test.scanPaints(doc, new TextDecoder("latin1").decode(doc));
  const paint = paints["2:8"] && paints["2:8"][0];
  assert.ok(paint && paint.type === "GRADIENT_RADIAL", "extended 06 record must still decode");
  // ratio = max(0.4, 1.0/0.4) = 2.5; u = (0, 0.5) → a10 = -1/(2·|u|·ratio) = -0.4
  assert.ok(Math.abs(paint.gradientTransform[1][0] - (-0.4)) < 1e-6);
  assert.ok(Math.abs(paint.gradientTransform[0][1] - 1) < 1e-6);
});

test("container meta padding spellings: explicit, empty object, absent object", () => {
  // Explicit values.
  const explicit = Uint8Array.from([
    0x08, 0x01,
    0x09, ...twist(4),
    0x0a, 0x01, ...twist(1), 0x02, ...twist(2), 0x03, ...twist(3), 0x04, ...twist(4), 0x00
  ]);
  const m1 = __test.parseContainerMeta(explicit, 0);
  assert.deepEqual(m1.paddings, { top: 1, right: 2, bottom: 3, left: 4 });
  assert.ok(!m1.paddingsMissing);
  // Empty 0a object → missing (editor default 10 / share default 0).
  const emptyObj = Uint8Array.from([0x0a, 0x00]);
  assert.equal(__test.parseContainerMeta(emptyObj, 0).paddingsMissing, true);
  // Wholly absent 0a → same omitted-field default rule (测试集 0710-2 GROUP/BOOLEAN).
  const absent = Uint8Array.from([0x01, 0x00, 0x02, 0x01, 0x00]);
  const m3 = __test.parseContainerMeta(absent, 0);
  assert.equal(m3.subtype, "BOOLEAN_OPERATION");
  assert.equal(m3.paddingsMissing, true);
});

test("container flag value distinguishes frames, groups and Boolean operations", () => {
  const cases = [
    { bytes: [0x01, 0x01, 0x03, 0x01, 0x00], subtype: "FRAME" },
    { bytes: [0x01, 0x00, 0x00], subtype: "GROUP" },
    { bytes: [0x01, 0x00, 0x02, 0x01, 0x00], subtype: "BOOLEAN_OPERATION" }
  ];
  for (const { bytes, subtype } of cases) {
    const meta = __test.parseContainerMeta(Uint8Array.from(bytes), 0);
    assert.equal(meta.subtype, subtype);
    assert.equal(meta.paddingsMissing, true);
    if (subtype === "FRAME") assert.equal(meta.clipsContent, true);
  }
});

// The plugin UI converts .mg with { slimInstanceDescendants: true } to survive
// large files, so instance-descendant records reach applyInstanceChildOverrides
// STRIPPED. The compare tool converts unslimmed and is blind to that — this is
// the only check that the keep-list still covers what the matcher reads.
// (Regression: auto-layout spacing was dropped, so the 0806 tab bar rendered
// the component's gap 38 / padding 40 instead of the instance's 20 / 24.)
test("instance-descendant slimming keeps every field the override matcher reads", () => {
  const slim = __test.slimInstanceDescendantProps({
    type: "FRAME", sourceType: "FRAME", restoreType: "FRAME", name: "组 370",
    characters: "生活", booleanOperation: null, shellPlaceholder: true,
    scence: { visible: false, locked: false },
    blend: { opacity: 0.4, isMask: false, blendMode: "NORMAL", effects: [] },
    geometry: { fills: [{ type: "SOLID" }], strokes: [{ type: "SOLID" }], strokeWeight: 3 },
    layout: {
      x: 1, y: 2, width: 3, height: 4, relativeTransform: [[1, 0, 1], [0, 1, 2]], rotation: 0,
      itemSpacing: 20, paddingLeft: 24, paddingRight: 24, paddingTop: 24, paddingBottom: 0,
      layoutMode: "HORIZONTAL"
    },
    vectorNetwork: { segments: [], vertices: [] }
  });

  assert.equal(slim.scence.visible, false);
  assert.equal(slim.blend.opacity, 0.4);
  assert.equal(slim.characters, "生活");
  assert.equal(slim.geometry.fills.length, 1);
  assert.equal(slim.geometry.strokes.length, 1);
  for (const [key, want] of Object.entries({
    itemSpacing: 20, paddingLeft: 24, paddingRight: 24, paddingTop: 24, paddingBottom: 0,
    x: 1, y: 2, width: 3, height: 4
  })) {
    assert.equal(slim.layout[key], want, `layout.${key} must survive slimming`);
  }
  // Still slim: the payload that OOMs large files must NOT come back.
  assert.equal(slim.vectorNetwork, undefined);
  assert.equal(slim.geometry.strokeWeight, undefined);
});

test("page roots exclude sort-coded synced library copies but preserve canvas components", () => {
  const master = { type: "FRAME", parent: "page", code: "a1", containerMeta: { subtype: "COMPONENT_SET", libraryKey: "library+node", libraryCopy: true } };
  assert.equal(__test.isPageRootNode(master, {}), false);
  assert.equal(__test.isPageRootNode({ ...master, containerMeta: { subtype: "COMPONENT_SET" } }, {}), true);
  assert.equal(__test.isPageRootNode({ ...master, code: "", containerMeta: { subtype: "COMPONENT" } }, {}), false);
  assert.equal(__test.isPageRootNode({ ...master, parent: "frame" }, { frame: { type: "FRAME" } }), true);
  assert.equal(__test.isPageRootNode({ type: "FRAME", containerMeta: { subtype: "FRAME" } }, {}), true);
});

test("off-canvas component dependencies include nested masters without unrelated library content", () => {
  const node = (id, subtype, templateRef, parent) => ({ id, type: "FRAME", containerMeta: { subtype }, templateRef, parent });
  const nodes = {
    canvas: node("canvas", "FRAME"),
    instance: node("instance", "INSTANCE", "master"),
    master: node("master", "COMPONENT"),
    nested: node("nested", "INSTANCE", "icon", "master"),
    icon: node("icon", "COMPONENT"),
    unused: node("unused", "COMPONENT"),
    cycle: node("cycle", "INSTANCE", "master", "icon")
  };
  const children = { canvas: ["instance"], master: ["nested"], icon: ["cycle"] };
  const canvasIds = { canvas: true, instance: true };
  assert.deepEqual(__test.collectPageComponentDependencies(["canvas"], nodes, children, canvasIds), ["master", "icon"]);
  // The same dependencies must also be available when a second page is
  // selected on its own; discovery must not mutate the global canvas set.
  assert.deepEqual(__test.collectPageComponentDependencies(["canvas"], nodes, children, canvasIds), ["master", "icon"]);
  assert.deepEqual(canvasIds, { canvas: true, instance: true });
});

test("component dependencies retain only referenced variants and exclude canvas masters and unresolved refs", () => {
  const nodes = {
    a: { id: "a", type: "FRAME", templateRef: "variant" },
    b: { id: "b", type: "FRAME", templateRef: "local" },
    c: { id: "c", type: "FRAME", templateRef: "absent" },
    variant: { id: "variant", type: "FRAME", parent: "set", containerMeta: { subtype: "COMPONENT" } },
    set: { id: "set", type: "FRAME", containerMeta: { subtype: "COMPONENT_SET" } },
    local: { id: "local", type: "FRAME", containerMeta: { subtype: "COMPONENT" } }
  };
  // An unused sibling references another library: neither it nor that
  // transitive dependency should be visited when only `variant` is used.
  nodes.unused = { id: "unused", type: "FRAME", parent: "set", templateRef: "other", containerMeta: { subtype: "COMPONENT" } };
  nodes.other = { id: "other", type: "FRAME", containerMeta: { subtype: "COMPONENT" } };
  const children = { set: ["variant", "unused"] };
  assert.deepEqual(__test.collectPageComponentDependencies(["a", "b", "c"], nodes, children, { local: true }), ["variant"]);
  // Genuine canvas sets keep all children, and those children still discover
  // their own dependencies. Discovery must never prune the source tree.
  assert.deepEqual(__test.collectPageComponentDependencies(["set"], nodes, children, { set: true, variant: true, unused: true }), ["other"]);
  assert.deepEqual(children.set, ["variant", "unused"]);
});

test("materialized instanceRef records default visible without resurrecting ordinary hidden stubs", () => {
  assert.equal(__test.resolveInstanceVisibility(undefined, undefined, 0, true, true), 1);
  assert.equal(__test.resolveInstanceVisibility(undefined, 0x80, 0, true, true), 1);
  assert.equal(__test.resolveInstanceVisibility(0, 0x04, 1, true, true), 0);
  assert.equal(__test.resolveInstanceVisibility(undefined, undefined, 0, true, false), 0);
  assert.equal(__test.resolveInstanceVisibility(undefined, undefined, 0, false, true), 0);
});

test("shared masters get unique page-local ids and instance links for independently selected pages", () => {
  const master = { id: "master", parentId: null, index: 1, libraryMaster: true, childIds: ["leaf"], props: { id: "master", geometry: { fills: [{ type: "SOLID" }] } } };
  const leaf = { id: "leaf", parentId: "master", childIds: [], props: { id: "leaf", parentID: "master" } };
  const instance = id => ({ id, parentId: null, mainComponentId: "master", childIds: [], props: { id } });
  const used = new Set();
  const first = __test.scopePageDependencyRecords([instance("a"), master, leaf], ["a", "master"], used, 0);
  const second = __test.scopePageDependencyRecords([instance("b"), master, leaf], ["b", "master"], used, 1);
  assert.equal(new Set([...first.records, ...second.records].map(r => r.id)).size, 6);
  const byId = Object.fromEntries(second.records.map(r => [r.id, r]));
  const linked = byId[byId.b.mainComponentId];
  assert.equal(second.roots[1], linked.id);
  assert.equal(linked.libraryMaster, true);
  assert.equal(byId[linked.childIds[0]].parentId, linked.id);
  assert.equal(byId[linked.childIds[0]].props.parentID, linked.id);
  linked.props.geometry.fills[0].type = "IMAGE";
  assert.equal(master.props.geometry.fills[0].type, "SOLID");
});


test("full editor inactive image controls do not discard a solid paint", () => {
  // Color-only record from 杂记: no names, image bytes or document content.
  const bytes = Uint8Array.from(Buffer.from("013533353a3037383900023533353a3037383700036130000400050006010700087f0000007ceae9e97ceae9e97ceae9e9097f0000000a01000300000400000601000200037f000000047f0000000500060000000b0100027e00000003000401000200037f000000047f000000050006000005000600070008000900000c010d010002000300040005000600070008000000", "hex"));
  const paints = __test.scanPaints(bytes, new TextDecoder("latin1").decode(bytes));
  const paint = paints["535:0787"][0];
  assert.equal(paint.type, "SOLID");
  assert.equal(paint.visible, true);
  assert.ok(Math.abs(paint.color.r - 61 / 255) < 1e-7);
  assert.equal(paint.opacity, 1);
});

test("synced text styles accept an empty 04 field and an unprefixed display name", () => {
  const bytes = Buffer.concat([Buffer.from('\x011:1\0\x02Heading\0\x03a0\0\x04\0\x05\x03\x03PingFangSC-Semibold\0'),Buffer.from([4,0x85,0,0,0,0])]);
  const str = new TextDecoder('latin1').decode(bytes);
  const fonts = __test.scanFontStyles(bytes,str);
  assert.equal(fonts['1:1'].fontSize,64);
  const defs = __test.scanStyleDefs(bytes,str,fonts);
  assert.equal(defs['1:1'].name,'Heading');
  assert.equal(defs['1:1'].category,'TEXT');
  assert.deepEqual(__test.scanStyleDefs(bytes,str,{}),{});
});

test("font overrides with empty family recover the PostScript name", () => {
  const bytes = Buffer.concat([Buffer.from('\x011:2\0\x02\0\x03\0\x04\0\x05\x03\x03\0'),Buffer.from([4,0x84,0,0,0x20]),Buffer.from('\x0cPingFangSC-Semibold\0\0')]);
  const fonts = __test.scanFontStyles(bytes,new TextDecoder('latin1').decode(bytes));
  assert.equal(fonts['1:2'].psName,'PingFangSC-Semibold');
  assert.equal(fonts['1:2'].fontSize,36);
});

test("computed font entries can omit the family field entirely", () => {
  const head = Buffer.from("\x019:2\0\x05\x03");
  const metrics = Buffer.from([4, 0x83, 0, 0, 0x60, 5, 0x84, 0, 0, 0, 6, 1, 0x0b, 1]);
  const face = Buffer.from("\x0cPingFangSC-Regular\0");
  const hash = Buffer.from("\x0f0123456789ABCDEF0123456789ABCDEF\0\0");
  const bytes = Buffer.concat([head, metrics, face, hash]);
  const entry = __test.scanFontStyles(bytes, bytes.toString("latin1"))["9:2"];
  assert.equal(entry.fontSize, 22);
  assert.deepEqual(__test.lineHeightFromStyleEntry(entry, 1, true), { unit: "PIXELS", value: 32 });
  assert.deepEqual(__test.fontNameFromStyleEntry(entry), { family: "PingFangSC", style: "Regular" });
  const incomplete = Buffer.concat([head, metrics, face, Buffer.from([0])]);
  assert.equal(__test.scanFontStyles(incomplete, incomplete.toString("latin1"))["9:2"], undefined);
});

test("underscore font names retain size, tracking and trailing style fields", () => {
  // Minimal native font entry: the glyph run may omit its own font list,
  // so dropping this entry sends the label to the box-height size fallback.
  const bytes = Buffer.concat([
    Buffer.from('\x019:1\0\x05\x03\x03HarmonyOS_Sans_SC\0'),
    Buffer.from([4, 0x82, 0, 0, 0x40, 8, 0x7e, 0, 0, 0, 0x0b, 1]),
    Buffer.from('\x0cHarmonyOS_Sans_SC\0\x0e\0\x12Regular\0\0')
  ]);
  const entry = __test.scanFontStyles(bytes, bytes.toString('latin1'))['9:1'];
  assert.equal(entry.family, 'HarmonyOS_Sans_SC');
  assert.equal(entry.psName, 'HarmonyOS_Sans_SC');
  assert.equal(entry.fontSize, 10);
  assert.equal(entry.letterSpacing, 0.5);
  assert.equal(entry.letterSpacingPx, true);
  assert.equal(entry.styleName, 'Regular');
  const malformed = Buffer.from('\x019:2\0\x05\x03\x03Invalid/Family\0\0');
  assert.equal(__test.scanFontStyles(malformed, malformed.toString('latin1'))['9:2'], undefined);
});

test("mixed font runs retain order and style refs across explicit run flags", () => {
  const bytes=Buffer.from('\x06\x02\x01a0\0\x02Body\0\x031:1\0\0\x01a1\0\x02Cost\0\x031:2\0\x04\x01\0\0');
  const parsed=__test.parseFontRuns(bytes,0,bytes.length);
  assert.deepEqual(parsed.runs.map(r=>[r.text,r.styleRef,r.start,r.end]),[['Body','1:1',0,4],['Cost','1:2',4,8]]);
});

test("symbol-prefixed native font entries retain their metrics", () => {
  const bytes = Buffer.concat([
    Buffer.from('\x019:1\0\x05\x03\x03★風雲\0', 'utf8'),
    Buffer.from([4, 0x85, 0, 0, 0x68]), // 90px, not the 22px box fallback
    Buffer.from('\x0cFengYun-Regular\0\x0e\0\x0fEMPTYHASHFFFFFFF\0\x12{"fontStyle":"Regular","opsz":"auto"}\0\0')
  ]);
  const entry = __test.scanFontStyles(bytes, bytes.toString('latin1'))['9:1'];
  assert.equal(entry.family, '★風雲');
  assert.equal(entry.fontSize, 90);
  assert.deepEqual(__test.fontNameFromStyleEntry(entry), {family:'★風雲',style:'Regular'});
  for (const name of ['Invalid/Family', 'Bad\\Family', 'Bad\x01Family', '\ufffdFont']) {
    const bad = Buffer.from('\x019:2\0\x05\x03\x03'+name+'\0\0', 'utf8');
    assert.equal(__test.scanFontStyles(bad,bad.toString('latin1'))['9:2'],undefined);
  }
});

test("explicit font styles preserve hyphenated faces and family-only PostScript names", () => {
  for (const style of ['Bold-Round','Medium-Round']) {
    assert.deepEqual(__test.fontNameFromStyleEntry({family:'Alimama FangYuanTi VF',psName:'AlimamaFangYuanTiVF-'+style,styleName:style,styleNameVerbatim:true}),{family:'Alimama FangYuanTi VF',style});
  }
  assert.deepEqual(__test.fontNameFromStyleEntry({family:'HelloFont ID XuanZhenSong',psName:'HelloFont-ID-XuanZhenSong',styleName:'Regular',styleNameVerbatim:true}),{family:'HelloFont ID XuanZhenSong',style:'Regular'});
  // A localized display alias must still defer to a genuine PS style.
  assert.deepEqual(__test.fontNameFromStyleEntry({family:'PingFang SC',psName:'PingFangSC-Medium',styleName:'中黑体',styleNameVerbatim:true}),{family:'PingFang SC',style:'Medium'});
});

test("a plain font style repeating the family uses the PostScript face", () => {
  const bytes = Buffer.from("\x019:1\0\x05\x03\x03PingFang SC\0\x0cPingFangSC-Regular\0\x12PingFang SC\0\0");
  const entry = __test.scanFontStyles(bytes, bytes.toString("latin1"))["9:1"];
  assert.equal(entry.styleName, "PingFang SC");
  assert.deepEqual(__test.fontNameFromStyleEntry(entry), { family: "PingFang SC", style: "Regular" });
});

test("instances override an explicit sizing axis and inherit the omitted axis", () => {
  const instance = {
    id: "9:2", type: "FRAME", name: "Header", w: 2910, h: 180,
    containerMeta: { subtype: "INSTANCE", layoutMode: "HORIZONTAL" },
    inheritedTrailer: { has21: false, has22: true },
  };
  for (const [data, expected] of [
    [[0x21, 0], ["FIXED", "FIXED"]],
    [[0x21, 0, 0x22, 1], ["FIXED", "AUTO"]],
    [[], ["AUTO", "FIXED"]],
  ]) {
    const bytes = Buffer.from([0x1d, 1, ...data, 0]);
    const trailer = __test.parseTrailer(bytes, bytes.toString("latin1"), 0, bytes.length, 0);
    const { layout } = __test.nativeProps({ ...instance, trailer }, {}, {}, {}, {}, {}, {});
    assert.deepEqual([layout.primaryAxisSizingMode, layout.counterAxisSizingMode], expected);
  }
});


test("solid alpha survives default paint opacity without multiplying duplicate spellings", () => {
  const head = Buffer.from("\x011:2\0\x021:1\0\x03a0\0", "binary");
  // Twisted floats: 0.5 = 7e000000, 1 = 7f000000. The `08` alpha IS the
  // opacity whenever a color is present; `09` is ignored (0920: variable
  // paints write `09 0.88` beside alpha 1 and render/API say 1).
  for (const [alpha, opacity, expected] of [
    [0x7e, 0x7f, 0.5], [0x7e, null, 0.5],
    [0x7f, 0x7e, 1], [0x7e, 0x7e, 0.5], [0x7f, 0, 1]
  ]) {
    const bytes = Buffer.concat([head, Buffer.from([
      8, alpha, 0, 0, 0, 0x7f, 0, 0, 0, 0x7f, 0, 0, 0, 0x7f, 0, 0, 0,
      ...(opacity === null ? [] : opacity === 0 ? [9, 0] : [9, opacity, 0, 0, 0]), 0
    ])]);
    const paint = __test.scanPaints(bytes, bytes.toString("latin1"))["1:1"][0];
    assert.equal(paint.opacity, expected);
    assert.deepEqual(paint.color, { r: 1, g: 1, b: 1 });
  }
});

test("editor text header 05 zero preserves emoji and numeric characters", () => {
  for (const text of ['✅', '12', '👨‍👩‍👧‍👦']) {
    const bytes = Buffer.concat([Buffer.from([1,2,2,0,3,2,5,0,6,1]),
      Buffer.from('\x01a0\0\x02'+text+'\0\x031:1\0\x04\x01\0')]);
    const parsed = __test.parseFontRuns(bytes, 0, bytes.length);
    assert.equal(parsed.runs[0].text, text);
    assert.equal(parsed.runs[0].end, text.length);
  }
});

test("explicit inactive Boolean kind does not hide a frame's clipping flag", () => {
  for (const clips of [0,1]) {
    const meta = __test.parseContainerMeta(Uint8Array.from([1,1,2,0,3,clips,4,4,0,0,0,0,5,0,6,0,8,0,0]),0);
    assert.equal(meta.subtype,'FRAME');
    assert.equal(meta.clipsContent,!!clips);
  }
});

test("explicit decoration zero remains undecorated", () => {
  const bytes = Buffer.from('\x011:1\0\x05\x03\x01\0\x03Inter\0\0');
  const fonts = __test.scanFontStyles(bytes,bytes.toString('latin1'));
  assert.equal(fonts['1:1'].decoration,'NONE');
});

test("native connector preserves local endpoints, manual elbow and arrow", () => {
  const bytes = Buffer.from('010002030301000202038500001c0400000401000200030004850000a8000501010103850000180006000700088200000009000000','hex');
  const connector = __test.parseConnector(bytes,0,bytes.length);
  const props = __test.connectorProps(connector);
  assert.deepEqual(props.connectorStartLocal,{x:71,y:0});
  assert.deepEqual(props.connectorEndLocal,{x:0,y:106});
  assert.deepEqual(props.vectorNetwork.vertices.map(v=>[v.x,v.y]),[[71,0],[71,70],[0,70],[0,106]]);
  assert.equal(props.vectorNetwork.vertices[3].strokeCap,'ARROW_LINES');
  assert.equal(props.vectorNetwork.vertices[1].cornerRadius,8);
});

test('UTF-8 font entries preserve localized names, point size and pixel line height', () => {
  const bytes = Uint8Array.from(Buffer.concat([
    Buffer.from('\x019:1\0\x05\x03\x03苹方-简\0', 'utf8'),
    Buffer.from([0x04,0x82,0,0,0xc0,0x05,0x83,0,0,0x60,0x06,1,0x0b,1]),
    Buffer.from('\x0cPingFangSC-常规体\0\x0e\0\x0fEMPTYHASHFFFFFFF\0\x12{"fontStyle":"常规体","opsz":"auto"}\0\0', 'utf8')
  ]));
  const entry = __test.scanFontStyles(bytes, Buffer.from(bytes).toString('latin1'))['9:1'];
  assert.equal(entry.family, '苹方-简');
  assert.equal(entry.styleName, '常规体');
  assert.equal(entry.fontSize, 14);
  assert.deepEqual(__test.lineHeightFromStyleEntry(entry, 1, false), {value:22,unit:'PIXELS'});
});

test('font entry percent flag overrides pixel flag and does not scale percentages', () => {
  const bytes = Uint8Array.from(Buffer.concat([
    Buffer.from('\x019:2\0\x05\x03\x03PingFang SC\0', 'utf8'),
    Buffer.from([0x05,0x85,0,0,0x90,0x06,1,0x07,1,0])
  ]));
  const entry = __test.scanFontStyles(bytes, Buffer.from(bytes).toString('latin1'))['9:2'];
  assert.deepEqual(__test.lineHeightFromStyleEntry(entry, 0.5, false), {value:100,unit:'PERCENT'});
  assert.deepEqual(__test.lineHeightFromStyleEntry({...entry,lineHeightPercent:false}, 0.5, false), {value:50,unit:'PIXELS'});
  assert.deepEqual(__test.lineHeightFromStyleEntry({lineHeight:22,lineHeightPx:false}, 1, true), {unit:'AUTO'});
  assert.deepEqual(__test.lineHeightFromStyleEntry({lineHeight:-1}, 1, false), {unit:'AUTO'});
});

test('computed automatic line height may cache a percentage without explicit sizing', () => {
  const bytes = Buffer.concat([
    Buffer.from('\x019:4\0\x05\x03\x03Microsoft YaHei\0'),
    Buffer.from([4, 0x83, 0, 0, 0x40, 5, 0x86, 0, 0, 4, 7, 1]),
    Buffer.from('\x0cMicrosoftYaHei-Regular\0\x0fEMPTYHASHFFFFFFF\0\x12Regular\0\0')
  ]);
  const entry = __test.scanFontStyles(bytes, bytes.toString('latin1'))['9:4'];
  assert.equal(entry.lineHeight, 130);
  assert.equal(entry.hasFontFileHashField, true);
  assert.equal(entry.lineHeightPercent, true);
  assert.deepEqual(__test.lineHeightFromStyleEntry(entry, 0.5, true), {unit:'AUTO'});
  // An explicit percentage still wins over the pixel-unit spelling.
  assert.deepEqual(__test.lineHeightFromStyleEntry({...entry,lineHeightPx:true}, 0.5, true), {unit:'PERCENT',value:130});
});

test('painted masks accept the paired newer flags without enabling shape-only masks', () => {
  assert.equal(__test.maskRendersFill({t1e:1}), true);
  assert.equal(__test.maskRendersFill({t2f:1,t36:1}), true);
  for (const trailer of [null,{}, {t2f:1}, {t36:1}, {t2f:0,t36:1}]) {
    assert.equal(__test.maskRendersFill(trailer), false);
  }
});

test('new outline mask modes preserve coverage and painted-mask participation', () => {
  assert.equal(__test.maskType({t37:3}), 'VECTOR');
  assert.equal(__test.maskType({t37:3,t36:1}), 'VECTOR');
  assert.equal(__test.maskType({t37:3,t36:3}), 'VECTOR');
  assert.equal(__test.maskType({t37:3,t36:2}), 'ALPHA');
  assert.equal(__test.maskType({t37:3,t36:4}), undefined);
  assert.equal(__test.maskType({t37:1}), undefined);
  assert.equal(__test.maskRendersFill({t2f:1,t36:3,t37:3}),true);
  assert.equal(__test.maskRendersFill({t2f:1,t36:2,t37:3}),false);
  assert.equal(__test.maskRendersFill({t27:0,t2f:1,t36:3,t37:3}),false);
});

test('shadow records preserve explicit blend modes instead of dropping field 07', () => {
  for (const mode of [0,2,5]) {
    const bytes=Buffer.concat([Buffer.from('\x019:2\0\x029:1\0\x03a0\0\x05\x01'),Buffer.from([7,mode,0])]);
    assert.equal(__test.scanEffects(bytes,bytes.toString('latin1'))['9:1'][0].blendMode,['NORMAL','DARKEN','MULTIPLY','COLOR_BURN','LIGHTEN','SCREEN'][mode]);
  }
});

test('zero-height gradient strokes use the nondegenerate pixel-axis limit', () => {
  const p0={x:0.9536830186843872,y:-36.67091751098633},p1={x:0.5,y:1};
  const paint=()=>({type:'GRADIENT_LINEAR',gradientTransform:[[0,0,0],[-0.999927487,-0.012042449,1.012006193]],__mgLinearMeta:{p0,p1}});
  const horizontal=paint();__test.finalizeRadialPaints([horizontal],42,0);
  assert.ok(Math.abs(horizontal.gradientTransform[0][0]-(-2.203975297))<0.001);
  assert.equal(horizontal.gradientTransform[0][1],0);
  assert.ok(Math.abs(horizontal.gradientTransform[0][2]-2.101985158)<0.001);
  const vertical=paint();__test.finalizeRadialPaints([vertical],0,42);
  assert.deepEqual(vertical.gradientTransform[0],[0,1/(p1.y-p0.y),-p0.y/(p1.y-p0.y)]);
  const absent=paint();__test.finalizeRadialPaints([absent],0,0);
  assert.deepEqual(absent.gradientTransform,[[0,0,0],[-0.999927487,-0.012042449,1.012006193]]);
});


test("effect scalar 16 preserves background blur and later fields", () => {
  const bytes = Buffer.concat([Buffer.from("\x019:1\x00\x029:2\x00\x03a0\x00"),
    Buffer.from([5,3,9,0x81,0x56,0x55,0x55,0x16,0x86,0xac,0xaa,0x0a,0x18,6,0,0,0])]);
  const effects = __test.scanEffects(bytes, bytes.toString("latin1"))["9:2"];
  assert.equal(effects.length, 1);
  assert.equal(effects[0].type, "BACKGROUND_BLUR");
  assert.ok(Math.abs(effects[0].radius - 5.33333349) < 1e-6);
});

test("editor component metadata preserves external identity and following layout", () => {
  const bytes = Buffer.concat([
    Buffer.from([5,1,6,0,7,1]), Buffer.from('Description\0\x02\0\x031234+5:6\0'),
    Buffer.from([4,0x80,0x80,1,5,1,6,0,8,0,0,8,1,9,0x82,0,0,0x40,0x0a,1,0,2,0,3,0,4,0,0,0])
  ]);
  const meta = __test.parseContainerMeta(bytes, 0);
  assert.equal(meta.subtype, 'COMPONENT');
  assert.equal(meta.libraryKey, '1234+5:6');
  assert.equal(meta.layoutMode, 'HORIZONTAL');
  assert.equal(meta.itemSpacing, 10);
  assert.deepEqual(meta.paddings, {top:0,right:0,bottom:0,left:0});
  assert.equal(__test.isPageRootNode({type:'FRAME',code:'a0',parent:'page',containerMeta:meta}, {}), false);
});

test("explicit AUTO sizing enums do not swallow subsequent fields or inherit FIXED", () => {
  const bytes = Buffer.from([0x1d,1,0x20,0x7f,0,0,0,0x21,1,0x22,0,0x26,0x7f,0,0,0,0]);
  const trailer = __test.parseTrailer(bytes, bytes.toString('latin1'), 0, bytes.length, 0);
  assert.equal(trailer.has21, false);
  assert.equal(trailer.explicit21, true);
  assert.equal(trailer.has22, true);
  assert.equal(trailer.layoutGrow, 1);
  assert.equal(trailer.scaleFactor, 1);
});

test("sparse instance layout inherits omitted fields but keeps explicit zero", () => {
  const template = {itemSpacing:11,paddings:{top:10,right:10,bottom:10,left:0}};
  const sparse = __test.fillContainerMeta({subtype:'INSTANCE'}, template);
  assert.equal(sparse.itemSpacing, 11);
  assert.deepEqual(sparse.paddings, template.paddings);
  const explicit = __test.fillContainerMeta({itemSpacing:0,paddings:{top:0,right:0,bottom:0,left:0}}, template);
  assert.equal(explicit.itemSpacing, 0);
  assert.equal(explicit.paddings.right, 0);
});

test("inactive image scalar 0a retains solid paint and rejects unknown payload", () => {
  const head = Buffer.from('\x019:1\0\x029:2\0\x03a0\0');
  const body = Buffer.from([8,0x7f,0,0,0,0x7f,0,0,0,0,0,0x0b,0x0a,0,0,0]);
  const bytes = Buffer.concat([head,body]);
  assert.equal(__test.scanPaints(bytes,bytes.toString('latin1'))['9:2'][0].color.r, 1);
  body[body.length-4] = 0x7e;
  const unknown = Buffer.concat([head,body]);
  assert.equal(__test.scanPaints(unknown,unknown.toString('latin1'))['9:2'], undefined);
});

test("control point index survives an inactive vertex index minus one", () => {
  const minusOne = [255,255,255,255,15];
  const bytes = Buffer.from([
    2,1,1,4,0,0,1,1,2,0,0, // segment start 0, controls 0/1, end 1
    3,0,
    4,2, // controls deliberately stored in reverse index order
    1,0x80,0,0,0,3,1,5,...minusOne,0, // control 1 at (2,0)
    1,0x7f,0,0,0,3,0,5,...minusOne,0, // control 0 at (1,0)
    5,2,5,0,0,1,0x80,0,0,0x80,5,1,0,6,0 // vertices (0,0),(3,0)
  ]);
  const network = __test.decodeGeometryBlob(bytes,0);
  assert.deepEqual(network.segments[0], {start:0,end:1,tangentStart:{x:1,y:0},tangentEnd:{x:-1,y:0}});
});

test("editor effect flags retain shadow color, radius and offsets", () => {
  const bytes = Buffer.concat([Buffer.from('\x019:1\0\x029:2\0\x03a0\0'),
    Buffer.from([4,0,5,1,6,1,7,0,8,0x7e,0,0,0,0,0,0,9,0x82,0,0,0,0x0a,0,0x0b,0x81,0,0,0,0x0d,1,0x0e,1,0x0f,0,0x10,0,0])]);
  const effect = __test.scanEffects(bytes,bytes.toString('latin1'))['9:2'][0];
  assert.equal(effect.type,'DROP_SHADOW');
  assert.equal(effect.radius,8);
  assert.deepEqual(effect.offset,{x:0,y:4});
  assert.equal(effect.color.a,0.5);
});

test("slim instance text retains typography and mixed runs without vector payload", () => {
  const props = {type:'TEXT',characters:'Value',fontSize:14,fontName:{family:'Inter',style:'Regular'},
    lineHeight:{unit:'PIXELS',value:20},styledTextSegments:[{start:0,end:5,fontSize:18}],vectorNetwork:{}};
  const slim = __test.slimInstanceDescendantProps(props);
  assert.equal(slim.fontSize,14);
  assert.deepEqual(slim.fontName,props.fontName);
  assert.deepEqual(slim.lineHeight,props.lineHeight);
  assert.deepEqual(slim.styledTextSegments,props.styledTextSegments);
  assert.equal(slim.vectorNetwork,undefined);
});

test('structurally edited chart instances retain their added plot subtree', () => {
  const rec = (id, type, childIds = [], mainComponentId) => ({id, props:{type}, childIds, mainComponentId});
  const records = [rec('base','COMPONENT',['axis']), rec('axis','FRAME'),
    rec('chart','FRAME',['chartAxis','plot'],'base'), rec('chartAxis','FRAME'), rec('plot','VECTOR'),
    rec('plain','FRAME',['plainAxis'],'base'), rec('plainAxis','FRAME')];
  assert.equal(__test.markStructuralInstanceFallbacks(records),1);
  assert.equal(records.find(r=>r.id==='chart').instanceStructureFallback,true);
  assert.equal(records.find(r=>r.id==='plain').instanceStructureFallback,undefined);
  assert.equal(records.find(r=>r.id==='plot').props.type,'VECTOR');
});

test('instance topology checks inspect deep descendants and equal-count type swaps', () => {
  const rec = (id, type, childIds = [], mainComponentId) => ({id, props:{type}, childIds, mainComponentId});
  const records = [rec('base','COMPONENT',['group']),rec('group','FRAME',['text']),rec('text','TEXT'),
    rec('edited','FRAME',['editedGroup'],'base'),rec('editedGroup','FRAME',['vector']),rec('vector','VECTOR')];
  assert.equal(__test.markStructuralInstanceFallbacks(records),1);
  assert.equal(records.find(r=>r.id==='edited').instanceStructureFallback,true);
});

test('plot overlays inherit slot absolute positioning through nested stubs', () => {
  const slot = {id:'plot',trailer:{absolute:true}};
  const nested = {id:'master/plot',templateNode:'plot',trailer:{}};
  const copy = {id:'chart/master/plot',templateNode:'master/plot',trailer:{}};
  const nodes = {plot:slot,'master/plot':nested};
  assert.equal(__test.stubTrailerField(copy,nodes,'absolute'),true);
  copy.trailer.absolute=false;
  assert.equal(__test.stubTrailerField(copy,nodes,'absolute'),false);
  assert.equal(__test.stubTrailerField({id:'bare',templateRef:'plot',trailer:{}},nodes,'absolute'),undefined);
  assert.equal(__test.slimInstanceDescendantProps({layout:{layoutPositioning:'ABSOLUTE'}}).layout.layoutPositioning,'ABSOLUTE');
});


test('missing font-file hash still identifies computed AUTO line height', () => {
  const bytes = Buffer.concat([
    Buffer.from('\x019:3\0\x05\x03\x03PingFang SC\0'),
    Buffer.from([4,0x82,0,0,0x80,5,0x82,0,0,0x40]),
    Buffer.from('\x0fEMPTYHASHFFFFFFF\0\0')
  ]);
  const entry = __test.scanFontStyles(bytes, bytes.toString('latin1'))['9:3'];
  assert.equal(entry.hasFontFileHashField, true);
  assert.equal(entry.fontFileHash, undefined);
  assert.deepEqual(__test.lineHeightFromStyleEntry(entry, 1, entry.hasFontFileHashField), {unit:'AUTO'});
});

test('minimum dimensions survive trailer decoding and slim instance transport', () => {
  const bytes = Buffer.from([0x1d, 1, 0x32, 0x85, 0, 0, 0x28, 0x34, 0x86, 0, 0, 0x40, 0]);
  const trailer = __test.parseTrailer(bytes, bytes.toString('latin1'), 0, bytes.length, 0);
  assert.equal(trailer.minWidth, 74);
  assert.equal(trailer.minHeight, 160);
  const layout = { minWidth: 74, minHeight: 160 };
  assert.deepEqual(__test.slimInstanceDescendantProps({ layout }).layout, layout);
});

test('image adjustments decode all eight sequential filter slots', () => {
  const bytes = Buffer.concat([
    Buffer.from('\x019:2\0\x029:1\0\x03a0\0\x05\x05\x0b\x03photo.png\0\0\x0d'),
    Buffer.from([1,0x7e,0,0,0,2,0,3,0x7e,0,0,0,4,0,5,0x7e,0,0,0,6,0,7,0x7e,0,0,0,8,0,0,0])
  ]);
  const paint = __test.scanPaints(bytes, bytes.toString('latin1'))['9:1'][0];
  assert.equal(paint.type, 'IMAGE');
  assert.deepEqual(paint.filters, {contrast:0.5, exposure:0, highlights:0.5, saturation:0, shadows:0.5, temperature:0, tint:0.5, hue:0});
});

test('variable aliases use declared first mode instead of binary row order', () => {
  const paint = (id, ref, r, g, b) => Buffer.concat([
    Buffer.from('\x01'+id+'\0\x02'+ref+'\0\x03a0\0\x08'),
    Buffer.from([0x7f,0,0,0,...(r?[0x7f,0,0,0]:[0]),...(g?[0x7f,0,0,0]:[0]),...(b?[0x7f,0,0,0]:[0]),0])
  ]);
  const bytes=Buffer.concat([
    paint('9:10','9:2',0,1,1),paint('9:11','9:3',0,0,1),
    Buffer.from('\x01M:2\0\x02a0\0\x03Local\0\x04\x01\0\x017:1\0\x02a1\0\x03Other\0\x04\x01\0'),
    Buffer.from('\x019:9/7:1\0\x029:3\0\x04\x01\x059:9/7:1:0:0\0\x06\x02\0'),
    Buffer.from('\x019:9/M:2\0\x029:2\0\x04\x01\x059:9/M:2:0:0\0\x06\x02\0')
  ]);
  const paints=__test.scanPaints(bytes,bytes.toString('latin1'));
  assert.deepEqual(paints['9:9'][0].color,{r:0,g:1,b:1});
});

test("raw instance transform keeps an omitted axis at zero instead of inheriting a centered slot", () => {
  const slot = { id: "label", x: -129, y: -5, constraintV: 3 };
  const raw = { id: "item/label", isRawRecord: true, hasExplicitTransform: true,
    hasExplicitX: true, hasExplicitY: false, x: -129, y: 0 };
  const absent = { id: "other/label", isRawRecord: true, x: 0, y: 0 };
  const synthesized = { id: "copy/label", isRawRecord: true, isSynthesizedInstanceChild: true,
    hasExplicitTransform: true, x: 0, y: 0 };
  __test.inheritFromTemplate({ label: slot, [raw.id]: raw, [absent.id]: absent, [synthesized.id]: synthesized });
  assert.equal(raw.y, 0);
  assert.equal(raw.x, -129);
  assert.equal(raw.constraintV, 3);
  assert.equal(absent.y, -5);
  assert.equal(absent.x, -129);
  assert.equal(synthesized.y, -5);
});


test('published canvas masters are distinct from synced library copies', () => {
  for (const flag of [null, 0, 1]) {
    const bytes = Buffer.concat([Buffer.from([7,3]), Buffer.from('file+9:1\0'),
      Buffer.from(flag === null ? [0,0] : [5,flag,0,0])]);
    const meta = __test.parseContainerMeta(bytes,0);
    assert.equal(meta.libraryKey,'file+9:1');
    assert.equal(__test.isPageRootNode({type:'FRAME',code:'a0',parent:'page',containerMeta:meta},{}),flag !== 1);
  }
});

test('ellipse start is degrees and end is start plus fractional sweep', () => {
  const bytes = Buffer.concat([Buffer.from('\x019:1\0\x03a0\0\x04Arc\0'),
    // sweep .625, inner radius .5, start -90 degrees.
    Buffer.from([0x1c,4,1,1,0x7e,0,0,0x40,2,0x7e,0,0,0,3,0x85,1,0,0x68,0,0,0x1d,1,0])]);
  const arc = __test.decodeNativeNodes(bytes).nodes['9:1'].arcData;
  assert.ok(Math.abs(arc.startingAngle + Math.PI/2) < 1e-8);
  assert.ok(Math.abs(arc.endingAngle - Math.PI*0.75) < 1e-8);
  assert.equal(arc.innerRadius,.5);
});


test('slim instance transport retains ellipse arc overrides', () => {
  const arcData={startingAngle:-Math.PI/2,endingAngle:Math.PI/2,innerRadius:.8};
  assert.deepEqual(__test.slimInstanceDescendantProps({type:'ELLIPSE',arcData}).arcData,arcData);
});

test('rotated stretch inside an instance retains editable full layout records', () => {
  const layout={layoutAlign:'STRETCH',relativeTransform:[[0,-1,25],[1,0,0]]};
  const records=[{id:'base',props:{type:'COMPONENT'},childIds:['a']},{id:'a',props:{type:'FRAME',layout},childIds:[]},
    {id:'instance',mainComponentId:'base',props:{type:'FRAME'},childIds:['b']},{id:'b',props:{type:'FRAME',layout},childIds:[]}];
  assert.equal(__test.markStructuralInstanceFallbacks(records),1);
  assert.equal(records[2].instanceStructureFallback,true);
});

test('nested instance slots resolve through multiple template hops', () => {
  const node=(id, subtype, templateRef, parent)=>({id,parent,type:'FRAME',rawType:'FRAME',containerMeta:{subtype},templateRef,w:24,h:24,x:0,y:0,code:'a0'});
  const nodes={base:node('base','COMPONENT'), leaf:{id:'leaf',parent:'base',type:'RECTANGLE',w:24,h:24,x:0,y:0},
    slot:node('slot','INSTANCE','base'), mirror:node('mirror','INSTANCE','slot'), copy:node('copy','INSTANCE','mirror')};
  __test.expandTemplateInstances(nodes,{base:['leaf']});
  assert.equal(nodes['copy/leaf'].parent,'copy');
  assert.equal(nodes['copy/leaf'].type,'RECTANGLE');
});

test('swapped masked instance requires an editable containing frame', () => {
  const records=[
    {id:'base',props:{type:'COMPONENT'},childIds:['slot']},
    {id:'slot',mainComponentId:'icon-a',props:{type:'FRAME',blend:{isMask:true}},childIds:[]},
    {id:'instance',mainComponentId:'base',props:{type:'FRAME'},childIds:['replacement']},
    {id:'replacement',mainComponentId:'icon-b',props:{type:'FRAME',blend:{isMask:true}},childIds:[]}
  ];
  assert.equal(__test.markStructuralInstanceFallbacks(records),1);
  assert.equal(records[2].instanceStructureFallback,true);
  records[3].mainComponentId='icon-a';
  delete records[2].instanceStructureFallback;
  assert.equal(__test.markStructuralInstanceFallbacks(records),0);
});

test('concrete rectangles default omitted dimensions to one but preserve explicit zero', () => {
  for (const size of [[],[0x0f,0]]) {
    const bytes=Buffer.concat([Buffer.from('\x019:1\0\x03a0\0\x04Tick\0'),Buffer.from(size),Buffer.from([0x1c,3,0,0,0x1d,1,0])]);
    const node=__test.decodeNativeNodes(bytes).nodes['9:1'];
    assert.equal(node.h,size.length ? 0 : 1);
    assert.equal(node.w,1);
  }
});

test('ellipse outer field two is its arc corner radius', () => {
  const bytes=Buffer.concat([Buffer.from('\x019:1\0\x03a0\0\x04Arc\0'),Buffer.from([0x1c,4,1,0,2,0x81,0,0,0,0,0,0x1d,1,0])]);
  assert.equal(__test.decodeNativeNodes(bytes).nodes['9:1'].arcCornerRadius,4);
});

function nativeBoxRecord(id, scalar, container) {
  return Buffer.concat([
    Buffer.from(`\x01${id}\0\x03a0\0\x04Box\0`), Buffer.from(scalar),
    Buffer.from([0x1c, 7, ...container, 0, 0, 0x1d, 1, 0])
  ]);
}

test('alphanumeric document namespaces preserve native roots, children and paint references', () => {
  const { convertMgPackageToV2Entries } = require('../../ReceiveFromMasterGo/src/ui/mgPackage.js');
  const document = Buffer.concat([
    Buffer.from('\x010:2\0\x021\0\x03a0\0'),
    nativeBoxRecord('po33:71244', Buffer.from('\x1b0:2\0'), [3, 0]),
    Buffer.from('\x01po33:71245\0\x02po33:71244\0\x03a0\0\x04Child\0\x1b0:2\0\x1c\x07\x03\0\0\0')
  ]);
  const entries = convertMgPackageToV2Entries({ document }, 'namespace.mg');
  const records = Object.entries(entries)
    .filter(([name]) => name.includes('/layers/'))
    .flatMap(([, data]) => JSON.parse(Buffer.from(data).toString()).records);
  assert.equal(records.length, 2);
  assert.equal(records[0].id, 'po33:71244');
  assert.equal(records[1].parentId, 'po33:71244');
  assert.deepEqual(records[0].childIds, ['po33:71245']);
  const runBytes = Buffer.from('\x09\x01\x02\x03\x03ct32:20617\0\0');
  assert.deepEqual(__test.parseTextRuns(runBytes, 0, runBytes.length, 3), [
    { start: 0, end: 3, paintRef: 'ct32:20617' }
  ]);
  const nestedId = 'po33:1/ct32:2/Ab9:3';
  assert.ok(__test.decodeNativeNodes(nativeBoxRecord(nestedId, [], [3, 0])).nodes[nestedId]);
});

test('native text mode 11 preserves automatic-height truncation', () => {
  const bytes = Buffer.from('\x01po33:71521\0\x03a0\0\x04Long text\0\x1c\x08\x02\x01\x03\x0b\0');
  const { nodes } = __test.decodeNativeNodes(bytes);
  assert.equal(nodes['po33:71521'].textAutoResize, 'TRUNCATE_AND_AUTO_HEIGHT');
  assert.equal(__test.nativeProps(nodes['po33:71521'], nodes, {}, {}, {}, {}, {}).textAutoResize,
    'TRUNCATE_AND_AUTO_HEIGHT');
});

test('native container corner bytes use clockwise order, including explicit zero', () => {
  // 1012 native Button field 04: [6,0,0,6], confirmed by native PNG and ZIP.
  const cases = [
    [[0x81, 0, 0, 0x80, 0, 0, 0x81, 0, 0, 0x80], [6, 0, 6, 0]],
    [[0, 0x81, 0, 0, 0x80, 0x81, 0, 0, 0x80, 0], [0, 6, 0, 6]],
    [[1, 2, 3, 4].flatMap(twist), [1, 2, 4, 3]],
    [[0, 0, 0, 0], [0, 0, 0, 0]]
  ];
  for (const [raw, expected] of cases) {
    const { nodes } = __test.decodeNativeNodes(nativeBoxRecord('9:1', [], [3, 0, 4, 4, ...raw]));
    const node = nodes['9:1'];
    const props = __test.nativeProps(node, nodes, {}, {}, {}, {}, {});
    const c = props.corner;
    assert.deepEqual([c.topLeftRadius, c.topRightRadius, c.bottomLeftRadius, c.bottomRightRadius], expected);
    assert.equal(c.cornerRadius, expected.every(v => v === expected[0]) ? expected[0] : -1);
  }
});

test('native rectangle corner arrays also use clockwise lower-corner order', () => {
  for (const radii of [[43,0,0,43],[28,0,28,0],[1,2,3,4]]) {
    const bytes=Buffer.concat([Buffer.from('\x019:1\0\x03a0\0\x04Rect\0\x1c\x03\x01\x04'),Buffer.from(radii.flatMap(value=>value===0?[0]:twist(value))),Buffer.from([0,0])]);
    const {nodes}=__test.decodeNativeNodes(bytes);
    const c=__test.nativeProps(nodes['9:1'],nodes,{},{},{},{},{}).corner;
    assert.deepEqual([c.topLeftRadius,c.topRightRadius,c.bottomLeftRadius,c.bottomRightRadius],[radii[0],radii[1],radii[3],radii[2]]);
  }
});

test('inherited container corners scale once and missing corners remain zero', () => {
  const { nodes } = __test.decodeNativeNodes(Buffer.concat([
    nativeBoxRecord('9:1', [], [3, 0, 4, 4, ...[2, 4, 6, 8].flatMap(twist)]),
    nativeBoxRecord('9:2', [], [3, 0]),
    nativeBoxRecord('9:3', [], [3, 0])
  ]));
  nodes['9:2'].templateRef = '9:1';
  __test.inheritFromTemplate(nodes);
  nodes['9:2'].effScale = 0.5;
  const c = __test.nativeProps(nodes['9:2'], nodes, {}, {}, {}, {}, {}).corner;
  assert.deepEqual([c.topLeftRadius, c.topRightRadius, c.bottomLeftRadius, c.bottomRightRadius], [1, 2, 4, 3]);
  const absent = __test.nativeProps(nodes['9:3'], nodes, {}, {}, {}, {}, {}).corner;
  assert.deepEqual([absent.topLeftRadius, absent.topRightRadius, absent.bottomLeftRadius, absent.bottomRightRadius], [0, 0, 0, 0]);
});

test('concrete native containers default each omitted axis to one and preserve explicit zero', () => {
  for (const container of [[3, 0], [5, 1], [3, 0, 7, 4, 1, 0], [6, 1, 0x17, 2]]) {
    for (const scalar of [[], [0x0e, 0], [0x0f, 0], [0x0e, 0, 0x0f, 0]]) {
      const node = __test.decodeNativeNodes(nativeBoxRecord('9:1', scalar, container)).nodes['9:1'];
      assert.equal(node.w, scalar.includes(0x0e) ? 0 : 1);
      assert.equal(node.h, scalar.includes(0x0f) ? 0 : 1);
    }
  }
});

test('native 354 by 1 component and concrete instance decode their own omitted height', () => {
  const width = [0x0e, 0x87, 0, 0, 0x62];
  const reference = [...Buffer.from('\x1a9:1\0')];
  const bytes = Buffer.concat([
    nativeBoxRecord('9:1', width, [5, 1]),
    nativeBoxRecord('9:2', [...width, ...reference], [6, 1, 0x17, 2])
  ]);
  const { nodes } = __test.decodeNativeNodes(bytes);
  __test.inheritFromTemplate(nodes);
  __test.expandTemplateInstances(nodes, {});
  for (const id of ['9:1', '9:2']) {
    assert.equal(nodes[id].w, 354);
    assert.equal(nodes[id].h, 1);
    assert.equal(nodes[id].hasExplicitH, false);
  }
});

test('sparse container stubs and geometry-derived containers do not acquire a one-pixel box', () => {
  const reference = [...Buffer.from('\x1a9:1\0')];
  for (const [id, scalar, container] of [
    ['9:2/9:1', [], [3, 0]],
    ['9:2', reference, [3, 0]],
    ['9:2', [], [0x0f, 0]],
    ['9:2', [], [1, 0]],
    ['9:2', [], [1, 0, 2, 1]]
  ]) {
    const node = __test.decodeNativeNodes(nativeBoxRecord(id, scalar, container)).nodes[id];
    assert.equal(node.w, 0);
    assert.equal(node.h, 0);
  }
});

test('synthesized instance children retain template box dimensions', () => {
  const { nodes } = __test.decodeNativeNodes(Buffer.concat([
    nativeBoxRecord('9:1', [], [5, 1]),
    nativeBoxRecord('9:2', [...Buffer.from('\x1a9:1\0')], [6, 1, 0x17, 2]),
    nativeBoxRecord('9:3', [], [3, 0])
  ]));
  nodes['9:3'].parent = '9:1';
  nodes['9:3'].w = 24;
  nodes['9:3'].h = 8;
  __test.expandTemplateInstances(nodes, { '9:1': ['9:3'] });
  assert.equal(nodes['9:2/9:3'].w, 24);
  assert.equal(nodes['9:2/9:3'].h, 8);
});

test("typed records supersede earlier reference objects with a codeless-root header", () => {
  const bytes = Buffer.concat([
    Buffer.from('\x0119:9918\0\x04\x83\0\0\0\0', 'latin1'),
    Buffer.from('\x0119:9918\0\x0219:7876\0\x03a;\0\x04Real instance\0\x1bM\0\x1c\x07\x06\x01\x17\x02\0\0\x1d\x01\0', 'latin1')
  ]);
  const node = __test.decodeNativeNodes(bytes).nodes['19:9918'];
  assert.equal(node.type, 'FRAME');
  assert.equal(node.parent, '19:7876');
  assert.equal(node.name, 'Real instance');
});

test("native grid registry decodes the verified 24-column stretch grid", () => {
  const bytes = Buffer.from('0131393a32303239000231393a3230323800036130000402057b1e85eb7f0000007ceae9e90009830000800a830000400c0100', 'hex');
  const grid = __test.scanLayoutGrids(bytes, bytes.toString('latin1'))['19:2028'][0];
  assert.equal(grid.pattern, 'COLUMNS');
  assert.equal(grid.count, 24);
  assert.equal(grid.gutterSize, 20);
  assert.equal(grid.offset, 0);
  assert.ok(Math.abs(grid.color.a - 0.12) < 1e-6);
  assert.ok(Math.abs(grid.color.g - 61 / 255) < 1e-6);
  const trailer = Buffer.from('\x1d\x01\x2819:2028\0\0', 'latin1');
  assert.equal(__test.parseTrailer(trailer, trailer.toString('latin1'), 0, trailer.length).gridRef, '19:2028');
});

test("explicit mask visibility overrides legacy paint participation", () => {
  assert.equal(__test.maskRendersFill({t1e:1,t27:0,t37:1}),false);
  assert.equal(__test.maskRendersFill({t1e:1,t27:1}),true);
  assert.equal(__test.maskRendersFill({t1e:1}),true);
});

test("connector endpoint y fields do not split the enclosing native record", () => {
  const bytes = Buffer.from('0131393a37383739000231393a373837360003613a00040f84000040108000000013011631303a30323333001801850000c00286000010001b4d001c0b0204030131393a3939333800020200040131393a3939313800048400004000088300000000001d0100','hex');
  // No layer name is needed; retain the observed connector payload verbatim.
  const header = Buffer.from('\x0119:7879\0\x0219:7876\0\x03a:\0','latin1');
  const body = bytes.subarray(bytes.indexOf(Buffer.from([0x0f,0x84])));
  const n = __test.decodeNativeNodes(Buffer.concat([header,body])).nodes['19:7879'];
  assert.deepEqual(n.connector.end,{x:0,y:40,nodeId:'19:9918'});
});

test("multiple connector guides preserve zero-coordinate final turns", () => {
  const props = __test.connectorProps({start:{x:1046,y:0,magnet:1},end:{x:30,y:112,magnet:3},startCap:0,endCap:4,radius:16,lineType:0,guides:[{x:1076},{axis:1,y:79},{}]});
  assert.deepEqual(props.vectorNetwork.vertices.map(({x,y})=>({x,y})),[
    {x:1046,y:0},{x:1076,y:0},{x:1076,y:79},{x:0,y:79},{x:0,y:112},{x:30,y:112}
  ]);
  assert.equal(props.vectorNetwork.vertices.at(-1).strokeCap,'ARROW_EQUILATERAL');
});

test("fallback-font glyph indices preserve complete ordered mixed text", () => {
  const run = (sort, text, style, indices) => Buffer.concat([
    Buffer.from('\x01' + sort + '\0\x02' + text + '\0\x03' + style + '\0'),
    Buffer.from([6, 2]), Buffer.from('Segoe UI/Regular/Version 5.62\0fallback48/Regular/Version 2\0'),
    Buffer.from([7, indices.length, ...indices.flatMap(index => [index, 0x81, 9]), 0])
  ]);
  const bytes = Buffer.concat([Buffer.from([6, 2]), run('a1', '中文', '1:2', [1, 1]), run('a0', 'Go ', '1:1', [0, 0, 0]), Buffer.from([0])]);
  const parsed = __test.parseFontRuns(bytes, 0, bytes.length);
  assert.deepEqual(parsed.runs.map(r => [r.text, r.start, r.end]), [['Go ', 0, 3], ['中文', 3, 5]]);
  assert.equal(parsed.runs[0].fontString, 'Segoe UI/Regular/Version 5.62');
  const invalid = Buffer.from(bytes);
  const at = invalid.indexOf(Buffer.from([7, 2, 1, 0x81]));
  invalid[at + 2] = 2;
  assert.equal(__test.parseFontRuns(invalid, 0, invalid.length), null);
});

test("native color runs map astral code-point boundaries to UTF-16", () => {
  const bytes = Buffer.from('\x09\x02\x02\x02\x031:1\0\0\x02\x03\x031:2\0\0');
  assert.deepEqual(__test.parseTextRuns(bytes, 0, bytes.length, 4, 'A📖B'), [
    { start: 0, end: 3, paintRef: '1:1' }, { start: 3, end: 4, paintRef: '1:2' }
  ]);
});

test('selected-mode aliases override stale paints through chains and retain cyclic fallbacks', () => {
  const paint=(id,ref,white)=>Buffer.concat([
    Buffer.from('\x01'+id+'\0\x02'+ref+'\0\x03a0\0\x08'),
    Buffer.from([0x7f,0,0,0,...(white?[0x7f,0,0,0,0x7f,0,0,0,0x7f,0,0,0]:[0,0,0]),0])
  ]);
  const alias=(a,b)=>Buffer.from('\x01'+a+'/M:2\0\x02'+b+'\0\x04\x01\x05'+a+'/M:2:0:0\0\x06\x02\0');
  const bytes=Buffer.concat([paint('9:11','9:1',true),paint('9:12','9:2',true),paint('9:13','9:3',false),
    paint('9:14','9:4',true),paint('9:15','9:5',false),
    alias('9:1','9:2'),alias('9:2','9:3'),alias('9:4','9:5'),alias('9:5','9:4')]);
  const paints=__test.scanPaints(bytes,bytes.toString('latin1'));
  assert.deepEqual(paints['9:1'][0].color,{r:0,g:0,b:0});
  assert.deepEqual(paints['9:2'][0].color,{r:0,g:0,b:0});
  assert.deepEqual(paints['9:4'][0].color,{r:1,g:1,b:1});
  assert.deepEqual(paints['9:5'][0].color,{r:0,g:0,b:0});
});

test('empty typed instance text clears content while an absent payload remains inheritable', () => {
  const bytes=Buffer.from('0301078282110a393a31000000','hex');
  const empty=__test.parseEmptyText(bytes,0,bytes.length);
  assert.equal(empty.characters,'');
  assert.equal(empty.firstStyleRef,'9:1');
  const slot={id:'label',rawType:'TEXT',characters:'Input'};
  const override={id:'instance/label',rawType:'TEXT',templateRef:'label',characters:empty.characters};
  __test.inheritFromTemplate({label:slot,[override.id]:override});
  assert.equal(override.characters,'');
  for(const hex of ['030100','03010600','030107828211','0301078282110a393a31']) {
    const b=Buffer.from(hex,'hex');assert.equal(__test.parseEmptyText(b,0,b.length),null);
  }
});

test('native stretch maps to identity image transform while tile remains tile',()=>{
  for(const mode of [2,4]) {
    const b=Buffer.concat([Buffer.from('\x019:2\0\x029:1\0\x03a0\0\x05\x05\x0b\x01'),Buffer.from([mode]),Buffer.from('\x03image.png\0\0\x0c\x01\0')]);
    const p=__test.scanPaints(b,b.toString('latin1'))['9:1'][0];
    assert.equal(p.scaleMode,mode===2?'CROP':'TILE');
    assert.deepEqual(p.imageTransform,mode===2?[[1,0,0],[0,1,0]]:undefined);
  }
});
