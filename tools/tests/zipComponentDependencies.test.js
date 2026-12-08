const test = require("node:test");
const assert = require("node:assert/strict");
const esbuild = require("../../SendToFigma/node_modules/esbuild");
const { zipSync } = require("../../ReceiveFromMasterGo/node_modules/fflate");
const MasterGoMg = require("../../ReceiveFromMasterGo/src/ui/mgPackage.js");
const MasterGoPackageValidation = require("../../ReceiveFromMasterGo/src/ui/packageValidation.js");

function bundle(input, platform) {
    return esbuild.buildSync({
        ...input,
        bundle: true,
        platform,
        format: "cjs",
        write: false
    }).outputFiles[0].text;
}

const senderCode = bundle({ stdin: {
    contents: `
        import { initializeRules } from "../../SendToFigma/src/layerRules.ts";
        export * from "../../SendToFigma/src/transferStream.ts";
        initializeRules();
    `,
    resolveDir: __dirname
} }, "node");
const engineCode = bundle({ entryPoints: [require.resolve("../../ReceiveFromMasterGo/ui-src/engine.js")] }, "browser");

function node(id, type, children = []) {
    const value = {
        id, type, name: id, children, width: 100, height: 100,
        relativeTransform: [[1, 0, 0], [0, 1, 0]],
        absoluteTransform: [[1, 0, 0], [0, 1, 0]],
        fills: [], strokes: [], layoutGrids: []
    };
    if (type === "PAGE") value.selection = [];
    for (const child of children) child.parent = value;
    return value;
}

function instance(id, master, children = []) {
    return { ...node(id, "INSTANCE", children), mainComponent: master };
}

function mockSender(pages) {
    const filesByTransfer = new Map();
    const nodes = new Map();
    const collect = parent => {
        nodes.set(parent.id, parent);
        for (const child of parent.children) collect(child);
    };
    for (const page of pages) collect(page);
    const mg = {
        documentId: 123,
        document: { children: pages, currentPage: pages[0] },
        getNodeById: id => nodes.get(id) ?? null,
        ui: { postMessage(message) {
            const { transferId, index, type } = message;
            if (type === "export-file-start") {
                if (!filesByTransfer.has(transferId)) filesByTransfer.set(transferId, []);
                filesByTransfer.get(transferId)[index] = { path: message.path, chunks: [] };
            }
            if (type === "export-file-chunk") filesByTransfer.get(transferId)[index].chunks.push(message.bytes);
            if (type === "export-file-end") sender.resolveExportFileAck({ transferId, index, success: true });
            if (type === "export-transfer-complete") sender.resolveExportTransferAck({ transferId, success: true });
        } }
    };
    const module = { exports: {} };
    new Function("module", "exports", "mg", senderCode)(module, module.exports, mg);
    const sender = module.exports;
    return { sender, filesByTransfer };
}

function unpack(files) {
    const entries = Object.fromEntries(files.map(({ path, chunks }) => [path, Buffer.concat(chunks)]));
    const manifest = JSON.parse(entries["manifest.json"]);
    const pages = manifest.pages.map(page => JSON.parse(entries[page.pageFile]));
    const records = Object.fromEntries(pages.flatMap(page => page.layerChunks.flatMap(
        path => JSON.parse(entries[path]).records.map(record => [record.id, record])
    )));
    assert.deepEqual(MasterGoPackageValidation.validateV2Package(entries).errors, []);
    return { entries, pages, records };
}

async function prepareZipForFigma(entries, selectedIds) {
    const window = { MasterGoMg, MasterGoPackageValidation };
    const messages = [];
    const parent = { postMessage({ pluginMessage }) {
        messages.push(pluginMessage);
        if (!pluginMessage.requestId) return;
        window.onmessage({ data: { pluginMessage: {
            type: "import-ack", requestId: pluginMessage.requestId, success: true
        } } });
    } };
    const module = { exports: {} };
    new Function("module", "exports", "window", "parent", engineCode)(module, module.exports, window, parent);
    const engine = module.exports;
    engine.initEngine({});
    const zip = zipSync(entries);
    await engine.parseFiles([{ name: "components.zip", arrayBuffer: async () => zip.buffer }]);
    await engine.startImport(selectedIds);
    return messages;
}

test("direct ZIP links in-scope masters and keeps shared dependencies local to each selected import page", async () => {
    const remoteLeaf = node("remote-leaf", "COMPONENT");
    const remote = node("remote", "COMPONENT", [instance("remote-nested", remoteLeaf)]);
    const local = node("local", "COMPONENT");
    const first = node("p1", "PAGE", [
        instance("local-use", local), local,
        instance("remote-use", remote, [instance("nested-override", remoteLeaf)]),
        instance("edited-use", remote, [node("inserted-child", "RECTANGLE")]),
        instance("missing-use", null, [node("fallback-child", "RECTANGLE")])
    ]);
    const second = node("p2", "PAGE", [instance("second-remote-use", remote)]);
    const { sender, filesByTransfer } = mockSender([first, second]);
    await sender.streamJsonExportPackage({ scope: "all-pages", pageIds: [], transferMode: "direct-zip" });
    const { entries, pages, records } = unpack([...filesByTransfer.values()][0]);
    assert.equal(records["local-use"].mainComponentId, "local");
    assert.equal(records.local.libraryMaster, undefined);
    assert.equal(records["missing-use"].mainComponentId, undefined);
    assert.deepEqual(records["missing-use"].childIds, ["fallback-child"]);
    const remoteId = records["remote-use"].mainComponentId;
    assert.equal(records["edited-use"].mainComponentId, remoteId);
    assert.equal(records[remoteId].libraryMaster, true);
    assert.equal(records[remoteId].parentId, null);
    assert.equal(records[records[remoteId].childIds[0]].parentId, remoteId);
    assert.equal(records[records["nested-override"].mainComponentId].libraryMaster, true);
    assert.notEqual(records["second-remote-use"].mainComponentId, remoteId);
    assert.deepEqual(pages.map(page => page.keepLibraryMasters), [true, true]);
    assert.equal(pages[0].rootNodeIds.length, 7);
    assert.equal(pages[1].rootNodeIds.length, 3);

    const messages = await prepareZipForFigma(entries, ["zip_0_p1"]);
    const importedPage = messages.find(message => message.type === "import-page-start").page;
    const imported = Object.fromEntries(messages.filter(message => message.type === "import-page-chunk")
        .flatMap(message => message.records.map(record => [record.id, record])));
    assert.equal(importedPage.keepLibraryMasters, true);
    assert.equal(imported["zip_0_remote-use"].mainComponentId, "zip_0_" + remoteId);
    assert.equal(imported["zip_0_remote-use"].instanceStructureFallback, undefined);
    assert.equal(imported["zip_0_edited-use"].instanceStructureFallback, true);
    assert.equal(imported["zip_0_second-remote-use"], undefined);
});

test("a selection export includes the referenced master as a dependency without exporting unrelated roots", async () => {
    const master = node("master", "COMPONENT");
    const use = instance("selected", master);
    const page = node("p", "PAGE", [use, node("unrelated", "FRAME"), master]);
    page.selection = [use];
    const { sender, filesByTransfer } = mockSender([page]);
    await sender.streamJsonExportPackage({ scope: "selected", pageIds: [], transferMode: "direct-zip" });
    const { pages, records } = unpack([...filesByTransfer.values()][0]);
    assert.equal(records.unrelated, undefined);
    assert.equal(records.master, undefined);
    const exportedMasterId = records.selected.mainComponentId;
    assert.deepEqual(pages[0].rootNodeIds, ["selected", exportedMasterId]);
    assert.equal(records[exportedMasterId].libraryMaster, true);
});

test("each streamed segment can resolve its instances independently", async () => {
    const master = node("master", "COMPONENT");
    const use = instance("use", master);
    const page = node("p", "PAGE", [use, master]);
    const { sender, filesByTransfer } = mockSender([page]);
    const options = { scope: "all-pages", pageIds: [], transferMode: "local-json-stream" };
    const manifest = sender.createBaseExportManifest(options, 1);
    const transfer = sender.createExportTransfer(manifest, "segment.zip", options);
    const result = await sender.streamPageRootSegmentToTransfer({ page }, 0, 1, 0, 1, manifest, transfer);
    await sender.streamExportFileToUI(transfer, { path: "manifest.json", content: JSON.stringify(manifest) });
    await sender.drainPendingExportFileAck(transfer);
    const { records } = unpack([...filesByTransfer.values()][0]);
    assert.equal(result.nextRootIndex, 1);
    assert.equal(records.master, undefined);
    assert.equal(records[records.use.mainComponentId].libraryMaster, true);
});

test("ZIP instance image overrides preserve the editable fallback tree", () => {
    const rect = (id, imageRef) => ({
        id, childIds: [],
        props: { type: "RECTANGLE", geometry: { fills: [{ type: "IMAGE", imageRef }] } }
    });
    const records = [
        { id: "master", childIds: ["source"], props: { type: "COMPONENT" } },
        { id: "same-instance", mainComponentId: "master", childIds: ["same"], props: { type: "FRAME" } },
        { id: "changed-instance", mainComponentId: "master", childIds: ["changed"], props: { type: "FRAME" } },
        rect("source", "original"), rect("same", "original"), rect("changed", "replacement")
    ];
    assert.equal(MasterGoMg.markStructuralInstanceFallbacks(records, true), 1);
    assert.equal(records[1].instanceStructureFallback, undefined);
    assert.equal(records[2].instanceStructureFallback, true);
});
