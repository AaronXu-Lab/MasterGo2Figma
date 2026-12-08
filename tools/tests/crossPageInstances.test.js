const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('../../ReceiveFromMasterGo/node_modules/esbuild');
const source = fs.readFileSync(require.resolve('../../ReceiveFromMasterGo/src/code.ts'),'utf8');
const start = source.indexOf('async function retryDeferredInstanceRelinks(');
const end = source.indexOf('function countRecordDescendants(',start);
const js = esbuild.transformSync(source.slice(start,end),{loader:'ts',target:'es2017'}).code;

test('later-page master relinks the earlier shell and retains only its override subtree',async()=>{
  const shell = {removed:false};
  const sibling = {};
  const parent = {children:[sibling,shell],insertChild(i,n){this.children.splice(i,0,n);n.parent=this;}};
  shell.parent=parent;
  const session = {deferredInstanceRelinks:[{id:'instance',node:shell}],restoredNodeById:{}};
  const calls=[];
  const retry = new Function('activeImportSession','applyInstanceRecordState','safeRemove',js+';return retryDeferredInstanceRelinks;')(session,async(n,r,l)=>calls.push({n,r,l}),n=>{n.removed=true;n.parent.children.splice(n.parent.children.indexOf(n),1);});
  const records={instance:{id:'instance',mainComponentId:'master',childIds:['text']},text:{id:'text',props:{characters:'override'},childIds:[]},unrelated:{id:'unrelated'}};
  await retry(records);
  assert.equal(session.deferredInstanceRelinks.length,1);
  assert.deepEqual(Object.keys(session.deferredInstanceRelinks[0].layers),['instance','text']);
  await retry({other:{id:'other'}});
  assert.equal(session.deferredInstanceRelinks.length,1);
  session.restoredNodeById.master={type:'COMPONENT',createInstance:()=>({type:'INSTANCE'})};
  await retry({master:{id:'master'}});
  assert.equal(session.deferredInstanceRelinks.length,0);
  assert.equal(shell.removed,true);
  assert.equal(parent.children[0],sibling);
  assert.equal(parent.children[1].type,'INSTANCE');
  assert.equal(calls[0].l.text.props.characters,'override');
  assert.equal(session.restoredNodeById.instance,parent.children[1]);
});

test('ZIP dependency masters remain editable off the imported canvas and roll back with it', async () => {
  const moveStart = source.indexOf('function collectLibraryMasterNodes(');
  const moveEnd = source.indexOf('// MasterGo PAINTS', moveStart);
  const rollbackStart = source.indexOf('async function rollbackImportSession(');
  const rollbackEnd = source.indexOf('function recordStreamedMissingImage(', rollbackStart);
  const js = esbuild.transformSync(
    source.slice(moveStart, moveEnd) + source.slice(rollbackStart, rollbackEnd),
    { loader: 'ts', target: 'es2017' }
  ).code;
  const designPage = {
    children: [],
    remove() { this.removed = true; }
  };
  const master = { type: 'COMPONENT', height: 48, parent: designPage };
  const nativeMaster = { type: 'COMPONENT', height: 70, parent: designPage };
  const design = { type: 'FRAME', parent: designPage };
  designPage.children.push(master, nativeMaster, design);
  const keptPage = {
    children: [],
    appendChild(node) {
      node.parent.children.splice(node.parent.children.indexOf(node), 1);
      this.children.push(node);
      node.parent = this;
    },
    remove() { this.removed = true; }
  };
  const figma = { createPage: () => keptPage };
  const { collect, move, remove, rollback } = new Function(
    'figma', 'countRecordDescendants', 'safeRemove',
    js + ';return { collect: collectLibraryMasterNodes, move: moveRetainedLibraryMasters, remove: removeLibraryMasterNodes, rollback: rollbackImportSession };'
  )(figma, () => 0, node => {
    node.parent.children.splice(node.parent.children.indexOf(node), 1);
    node.removed = true;
  });
  const session = {
    libraryMasterNodes: [],
    retainedLibraryMasterNodes: [],
    libraryMasterLayerCount: 0,
    restoredPages: [designPage],
    restoredNodeById: { master, nativeMaster, design }
  };
  collect(session, { master: { libraryMaster: true }, design: {} }, true);
  collect(session, { nativeMaster: { libraryMaster: true } }, false);
  remove(session);
  move(session);
  assert.deepEqual(designPage.children, [design]);
  assert.deepEqual(keptPage.children, [master]);
  assert.equal(session.libraryMasterLayerCount, 2);
  assert.equal(master.removed, undefined);
  assert.equal(nativeMaster.removed, true);
  await rollback(session);
  assert.equal(designPage.removed, true);
  assert.equal(keptPage.removed, true);
});
