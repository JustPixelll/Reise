// Run with Node 24+. No network, fixtures from real devices, or credentials.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import assert from 'node:assert/strict';
import worker from './worker.mjs';

const seed = () => randomBytes(32).toString('base64url');
const hash = text => createHash('sha256').update(text).digest('base64url');
const access = seed(), alt = seed();
const origin = 'https://appassets.androidplatform.net';
const url = 'https://duo.example/v1/';
let clock = Date.UTC(2027, 0, 1);
const realClock = Date.now;
Date.now = () => clock;
if (!crypto.subtle.timingSafeEqual) crypto.subtle.timingSafeEqual = timingSafeEqual;

class SQL {
  db = new DatabaseSync(':memory:');
  constructor() {
    this.db.exec('PRAGMA foreign_keys = ON');
    const migration = readFileSync(new URL('./drizzle/0000_lotus.sql',import.meta.url),'utf8');
    for (const sql of migration.split('--> statement-breakpoint')) {
      assert.equal(sql.trim().split(';').length,2);
      this.db.exec(sql);
    }
  }
  prepare(sql) {
    assert(!sql.includes(';'));
    const db = this.db;
    const statement = db.prepare(sql);
    return {bind(...args) {
      function execute() {
        const results = statement.all(...args);
        return {success:true,results,meta:{changes:db.prepare('SELECT changes() n').get().n}};
      }
      return {first:()=>statement.get(...args) ?? null, run:execute, all:execute};
    }};
  }
  async batch(statements) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = statements.map(s=>s.run());
      this.db.exec('COMMIT');
      return result;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }
}
class Bucket {
  objects = new Map();
  async put(key, bytes) {
    assert(!this.objects.has(key));
    assert(bytes instanceof Uint8Array);
    this.objects.set(key, bytes.slice());
    if (this.onWrite) await this.onWrite();
    return {key};
  }
  async get(key) {
    const bytes = this.objects.get(key);
    return bytes ? {arrayBuffer:()=>bytes.slice().buffer} : null;
  }
  async delete(keys) {
    if (this.unavailable) throw new Error('test');
    for (const key of keys) this.objects.delete(key);
  }
}
const env = {ACCESS_HASH:hash(access), TEST_HASH:hash(alt), DB:new SQL(), BUCKET:new Bucket()};
async function newDevice(role, grant = access) {
  const keys = await crypto.subtle.generateKey({name:'ECDH', namedCurve:'P-256'},true,['deriveKey']);
  const pub = Buffer.from(await crypto.subtle.exportKey('raw',keys.publicKey)).toString('base64url');
  return {role,token:seed(),access:grant,pub};
}
const A = await newDevice(0), B = await newDevice(1), C = await newDevice(0);
const X = await newDevice(1,alt), Y = await newDevice(0,alt);
const makeRequest = (op,body,overrides = {})=>new Request(url+op,{
  method:'POST',headers:{'Content-Type':'application/json',Origin:origin},
  body:JSON.stringify(body), ...overrides
});
async function call(op, device, props = {}, status = 200, code) {
  const creds = op === 'join' ? device : {access:device.access,token:device.token};
  const r = await worker.fetch(makeRequest(op,{...creds,...props}),env);
  assert.equal(r.headers.get('Cache-Control'),'no-store');
  assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
  const answer = await r.json();
  assert.equal(r.status,status,op+' '+(answer.error || 'ok'));
  if (code) assert.deepEqual(answer,{error:code});
  if (answer.now) assert.equal(answer.now,clock);
  return answer;
}
const req = (op, d, p={})=>call(op,d,p);
const no = (op, d, p, status, code)=>call(op,d,p,status,code);
const unpaired = (op,d,p={})=>no(op,d,p,401,'unpaired');
const invalid = (op,d,p)=>no(op,d,p,400,'invalid');
const put = (device,room,key,version,data)=>req('put',device,{room,key,version,data});
const get = (device,room,key)=>req('get',device,{room,key});
async function pair(a,b) {
  const {room} = await req('join',a);
  assert.equal((await req('join',b)).room,room);
  const both = await Promise.all([
    req('confirm',a,{room,peer:b.pub}),
    req('confirm',b,{room,peer:a.pub})
  ]);
  assert.equal(both.filter(item=>item.paired).length,1);
  return room;
}
try {
  assert.match(await (await worker.fetch(new Request(new URL('/',url)),env)).text(), /Zu zweit/);
  const preflight = await worker.fetch(new Request(url+'status',{method:'OPTIONS',headers:{Origin:origin}}),env);
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Methods'),'POST');
  const evil = await worker.fetch(makeRequest('join',A,{headers:{Origin:'https://example.net','Content-Type':'application/json'}}),env);
  assert.equal(evil.status,403);
  assert(!evil.headers.has('Access-Control-Allow-Origin'));
  assert.equal((await worker.fetch(new Request(url+'get'),env)).status,405);
  assert.equal((await worker.fetch(makeRequest('get',A,{body:'{'}),env)).status,400);
  assert.equal((await worker.fetch(makeRequest('get',A,{headers:{'Content-Type':'text/plain'}}),env)).status,400);
  assert.equal((await worker.fetch(makeRequest('status',A,{body:'x'.repeat(5000)}),env)).status,400);
  assert.equal((await worker.fetch(makeRequest('status',A),{})).status,403);
  await no('join',A,{access:seed()},403,'forbidden');
  await invalid('join',A,{pub:'A'.repeat(87)});
  await invalid('join',A,{pub:'B'.repeat(87)});
  await invalid('join',A,{role:2});
  await unpaired('status',A);
  const first = await req('join',A);
  const room = first.room;
  assert.deepEqual(first,{room,role:0,peer:null,confirmed:false,paired:false,
    expires:clock+900000,now:clock,seen:0});
  assert.deepEqual(await req('join',A),first);
  await no('join',C,{},409,'occupied');
  const other = await req('join',B);
  assert.equal(other.room,room);
  assert.equal(other.peer,A.pub);
  assert.equal(other.seen,clock);
  await no('join',C,{},409,'full');
  await unpaired('get',A,{room,key:'game'});
  await invalid('confirm',A,{room,peer:C.pub});
  await unpaired('confirm',C,{room,peer:B.pub});
  assert.equal((await req('status',A)).confirmed,false);
  const waiting = await req('confirm',A,{room,peer:B.pub});
  assert(waiting.confirmed && !waiting.paired);
  await unpaired('put',B,{room,key:'game',version:0,data:'abcd'});
  clock+=900000;
  await unpaired('status',A);
  await unpaired('confirm',B,{room,peer:A.pub});
  const r = await pair(A,B);
  assert.notEqual(r,room);
  await unpaired('leave',A,{room});
  const p = await req('status',A);
  assert(p.paired && p.confirmed && p.expires === 0);
  assert.equal(p.peer,B.pub);
  clock += 1000;
  assert.equal((await req('status',B)).seen,clock-1000);
  clock += 86400000;
  assert((await req('status',A)).paired);
  assert.equal((await req('status',B)).seen,clock);
  const r2 = await pair(X,Y);
  assert.notEqual(r,r2);
  await unpaired('list',X,{room:r,prefix:''});
  await unpaired('status',{...B,access:alt});
  await unpaired('leave',C,{room:r});
  assert.deepEqual(await get(B,r,'game'),{version:0,data:null,now:clock});
  await invalid('get',A,{room:r,key:'../other'});
  await invalid('list',A,{room:r,prefix:'x%',after:0});
  await invalid('list',A,{room:r,prefix:'',after:-1});
  await invalid('put',A,{room:r,key:'game',version:-1,data:'eg'});
  await invalid('put',A,{room:r,key:'game',version:0,data:'!@#'});
  await invalid('put',A,{room:r,key:'game',version:0,data:'A'.repeat(9*1024*1024+4)});
  const both = await Promise.all([A,B].map(d=>worker.fetch(makeRequest('put',
    {access,token:d.token,room:r,key:'game',version:0,data:'YQ'}),env)));
  assert.deepEqual(both.map(res=>res.status).sort(),[200,409]);
  const game = await get(A,r,'game');
  assert.equal(game.data,'YQ');
  assert.equal((await get(X,r2,'game')).version,0);
  assert.equal(env.BUCKET.objects.size,0);
  const next = await put(B,r,'game',game.version,'Yg');
  assert(next.version>game.version);
  await no('put',B,{room:r,key:'game',version:game.version,data:'YQ'},409,'conflict');
  const big = randomBytes(150007).toString('base64url');
  const pic = await put(A,r,'pic.1',0,big);
  assert.equal(env.BUCKET.objects.size,1);
  assert.deepEqual(await get(B,r,'pic.1'),{...pic,data:big});
  const another = await put(B,r,'pic.1',pic.version,big);
  assert.equal(env.BUCKET.objects.size,1);
  await put(A,r,'pic.1',another.version,'eg');
  assert.equal(env.BUCKET.objects.size,0);
  const photos= await put(B,r,'pic.2',0,big);
  await put(X,r2,'pic.2',0,big);
  assert.equal(env.BUCKET.objects.size,2);
  for (let i=0;i<201;i++) await put(B,r,'x_'+i,0,'Yg');
  await put(A,r,'X_1',0,'eg');
  await put(A,r,'xa1',0,'eg');
  const page = await req('list',A,{room:r,prefix:'x_',after:photos.version});
  assert(page.more);
  assert.equal(page.items.length,200);
  assert(page.items.every(({key,version},i)=>key==='x_'+i && (!i||version>page.items[i-1].version)));
  const tail = await req('list',A,{room:r,prefix:'x_',after:page.items.at(-1).version});
  assert(!tail.more);
  assert.deepEqual(tail.items.map(t=>t.key),['x_200']);
  const raw = JSON.stringify(env.DB.db.prepare('select * from devices').all());
  assert(!raw.includes(A.token) && !raw.includes(access) && raw.includes(hash(A.token)));

  // Pause one upload between R2 and D1. A newer writer wins the revision.
  let start, release;
  const started = new Promise(done=>{start=done;});
  const wait = new Promise(done=>{release=done;});
  env.BUCKET.onWrite = () => {start();return wait;};
  const loser = no('put',A,{room:r,key:'pic.2',version:photos.version,data:big},409,'conflict');
  await started;
  await put(B,r,'pic.2',photos.version,'eg');
  release();
  await loser;
  env.BUCKET.onWrite = null;
  assert.equal(env.BUCKET.objects.size,1);
  assert.equal((await get(A,r,'pic.2')).data,'eg');

  env.DB.db.prepare('update records set bytes=? where room=? and name=?').run(1024**3,r,'game');
  await no('put',B,{room:r,key:'pic.3',version:0,data:big},413,'quota');
  assert.equal(env.BUCKET.objects.size,1);
  env.DB.db.prepare('update records set bytes=1 where room=? and name=?').run(r,'game');
  await put(B,r,'pic.3',0,big);
  assert.equal(env.BUCKET.objects.size,2);
  let replacement;
  env.BUCKET.onWrite = async () => {
    env.BUCKET.onWrite = null;
    assert.deepEqual(await req('leave',A,{room:r}),{ok:true});
    await unpaired('status',B);
    replacement = await pair(A,B);
    await put(A,replacement,'pic.3',0,big);
  };
  await unpaired('put',B,{room:r,key:'pic.4',version:0,data:big});
  assert.equal(env.BUCKET.objects.size,2);
  await unpaired('leave',B,{room:r});
  assert.equal((await get(B,replacement,'pic.3')).data,big);
  env.BUCKET.unavailable=true;
  await req('leave',B,{room:replacement});
  assert.equal(env.DB.db.prepare('select count(*) n from cleanup').get().n,1);
  env.BUCKET.unavailable=false;
  await req('join',C);
  assert.equal(env.BUCKET.objects.size,1);
  assert.equal((await get(Y,r2,'pic.2')).data,big);
  await req('leave',X,{room:r2});
  assert.equal(env.BUCKET.objects.size,0);
  assert.equal(env.DB.db.prepare('select count(*) n from records').get().n,0);
  console.log('OK: auth, CORS, two-person pairing, expiry, consent, CAS, cursor, limits, R2, revocation and concurrent cleanup');
} finally {
  env.DB.db.close();
  Date.now=realClock;
}
