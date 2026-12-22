import {test} from 'node:test';
import assert from 'node:assert/strict';

test('BpmfVS selects contextual readings without rewriting the question text',async()=>{
 const {withBpmfVariants}=await import('../src/zhuyin.js');
 const second='\u{E01E1}';
 assert.equal(withBpmfVariants('重做、重新、步調、8 和 12 分'),`重${second}做、重${second}新、步調${second}、8 和${second} 12 分`);
 assert.equal(withBpmfVariants('重量、調整、猩猩🐒？'), '重量、調整、猩猩🐒？');
 assert.equal(withBpmfVariants(`和${second}`),`和${second}`);
});
