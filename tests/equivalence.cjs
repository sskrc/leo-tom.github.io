const fs = require('node:fs');
const assert = require('node:assert/strict');
const dir = __dirname + '/../';
const read = f => fs.readFileSync(f, 'utf8');
const original = require('node:child_process').execFileSync('git', ['show', '91cab739c6d84bb0c010a956816ec3867c61c558:Reversi/script.js'], {cwd: dir, encoding: 'utf8'}).split('function getCellSize')[0];
const accelerated = read(dir+'board.js') + read(dir+'search.js');
const kernel = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(dir+'board.wasm'))).exports;
const rows = new Uint16Array(kernel.memory.buffer, kernel.buffer.value, 8);
const estimates = new Float64Array(kernel.memory.buffer, kernel.buffer.value+16, 64);
function rng(seed) {
  return () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;
}
function engine(src, fast, color) {
  const math = Object.create(Math);
  math.random = rng(12345);
  const patch = fast ? "Board.prototype.isPuttable = function(p){ rows.set(this.cells); return !!kernel.canMove(p==='o'); };" : "";
  return new Function('kernel','rows','estimates','Math','console',src + patch + "let AI_CHAR = '" + color + "', PLAYER_CHAR = AI_CHAR==='o'?'*':'o', DEEPEST_DEPTH=0; return {Board, Node};")(kernel,rows,estimates,math,{log(){}});
}
const choose = rng(987);
const ref = engine(original,false,'o'), fast = engine(accelerated,true,'o');
let count=0,passes=0,terminals=0;
const samples=[];
const endgames=[];
for(let game=0;game<32;game++){
  const b=new ref.Board();
  let p='*';
  for(;;) {
    const candidates=[];
    for(const side of ['o','*']){
      const fb = new fast.Board(); fb.cells=b.cells.slice();
      const a=new ref.Node(b,side), c=new fast.Node(fb,side);
      assert.deepEqual(c.list,a.list);
      assert.deepEqual(c.estimated_score,a.estimated_score);
      assert.equal(c.gameFinished,a.gameFinished);
      assert.equal(fb.isPuttable(side),b.isPuttable(side));
      if(side===p && a.list) candidates.push(...a.list);
    }
    count++;
    if(b.isGameOver()){terminals++; break;}
    if(!candidates.length){passes++;p=p==='o'?'*':'o';continue;}
    if (game < 8 && b.countPieces('*') + b.countPieces('o') === 60) {
      endgames.push([b.cells.slice(), p]);
    }
    if(game<2 && candidates.length>2 && count%5===0)samples.push([b.cells.slice(),p]);
    const [r,c]=candidates[Math.floor(choose()*candidates.length)];
    b.put(r,c,p); p=p==='o'?'*':'o';
  }
}
function snapshot(n){
  return [n.board.cells,n.player,n.depth,n.score,n.self_score,n.estimated_score,n.n_descendant,n.winGuaranteed,n.searched,n.list?.map(([r,c,k])=>[r,c,k && snapshot(k)])];
}
let referenceMs=0,fastMs=0, searches=0;
for (const ai of ['o','*']){
  const a=engine(original,false,ai),f=engine(accelerated,true,ai);
  for(const [cells,p] of samples){
    function run(e){
      const b=new e.Board();b.cells=cells.slice();
      const t=performance.now();
      const n=new e.Node(b,p); n._think(4,1);
      n._think(32,3); n._think(48,0);
      return [performance.now()-t,snapshot(n)];
    }
    const [ta,sa]=run(a),[tf,sf]=run(f);
    assert.deepEqual(sf,sa);
    searches++;referenceMs+=ta;fastMs+=tf;
  }
}
console.log({count,passes,terminals,searches,referenceMs,fastMs,speedup:referenceMs/fastMs});

// Populate a four-empty endgame one level at a time. Checking a parent
// repeatedly also exercises the original one-call delay in searched updates.
for (const ai of ['o', '*']) {
  const reference = engine(original, false, ai);
  const cached = engine(accelerated, true, ai);
  for (const [cells, side] of endgames) {
    function makeRoot(implementation) {
      const board = new implementation.Board();
      board.cells = cells.slice();
      return new implementation.Node(board, side);
    }
    const a = makeRoot(reference), b = makeRoot(cached);
    let frontier = [[a, b]];
    while (frontier.length) {
      const next = [];
      for (const [left, right] of frontier) {
        for (let i = 0; i < (left.list?.length ?? 0); i++) {
          next.push([left.get_a_child(true), right.get_a_child(true)]);
        }
      }
      for (let pass = 0; pass < 3; pass++) {
        assert.equal(b.iswinGuaranteed(), a.iswinGuaranteed());
        assert.deepEqual(snapshot(b), snapshot(a));
      }
      frontier = next;
    }
  }
}
console.log('Endgame cache comparisons passed:', endgames.length * 2);
