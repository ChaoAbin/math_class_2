import {test} from 'node:test';
import assert from 'node:assert/strict';
import {challengeSaveKey,readChallengeSave,stageSizes} from '../src/challengeSave.js';
import bank from '../src/data/questions.json' with {type:'json'};
import answers from '../src/data/answers.json' with {type:'json'};

test('stage sizes use all configured questions with at most five stages',()=>{
 assert.deepEqual(stageSizes(1),[1]);
 assert.deepEqual(stageSizes(4),[1,1,1,1]);
 assert.deepEqual(stageSizes(6),[2,1,1,1,1]);
 assert.deepEqual(stageSizes(100),[20,20,20,20,20]);
});

test('challenge save rejects unreadable or inconsistent snapshots and restores the paper in order',()=>{
 const ids=[bank[1].id,bank[0].id];
 const saved={version:1,ids,stage:1,index:0,earned:0,claimed:0,opened:false,selected:{},submitted:false,active:true,enabled:[true,false,false,false,false],weights:[1,1,1,1,1]};
 const read=raw=>readChallengeSave({getItem:key=>key===challengeSaveKey?raw:null},bank,answers);
 assert.equal(read('{'),null);
 assert.equal(read(JSON.stringify({...saved,index:1})),null);
 assert.equal(read(JSON.stringify({...saved,ids:[ids[0],ids[0]]})),null);
 assert.equal(read(JSON.stringify({...saved,opened:true})),null);
 assert.deepEqual(read(JSON.stringify(saved)).paper.map(q=>q.id),ids);
});
