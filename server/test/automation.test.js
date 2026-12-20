const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const { initializeDatabase } = require('../db/database');
const { createEngine } = require('../automation/engine');
const { createApp } = require('../index');
async function fixture(run) {
  const db = new Database(':memory:'); db.pragma('foreign_keys = ON'); initializeDatabase(db);
  const add = db.prepare("INSERT INTO users (name,email,password_hash) VALUES (?,?,?)"); add.run('One','one@example.com','hash'); add.run('Two','two@example.com','hash');
  const cookie = uid => { const token = crypto.randomBytes(32).toString('hex'); db.prepare('INSERT INTO auth_sessions VALUES (?, ?, ?)').run(crypto.createHash('sha256').update(token).digest('hex'), uid, Date.now()+600000); return `home_session=${token}`; };
  const cookies = [null,cookie(1),cookie(2)]; const engine = createEngine(db);
  const server = createApp(db, engine).listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function api(uid, method, path, body) { const response = await fetch(base+'/api'+path,{method,headers:{Cookie:cookies[uid],...(method !== 'GET' ? {'Content-Type':'application/json'} : {})},...(body ? {body:JSON.stringify(body)} : {})}); return {status:response.status, body:await response.json()}; }
  try { await run({db,engine,api}); } finally { await new Promise(resolve=>server.close(resolve)); db.close(); }
}
const light = {name:'Bedroom Lamp',room:'Bedroom',type:'LIGHT',settings:{on:false}};
const sensor = {name:'Hall Sensor',room:'Hall',type:'MOTION_SENSOR',settings:{motionDetected:false}};
const timeRule = target => ({name:'Evening light',enabled:true,triggerType:'TIME',triggerConfig:{time:'17:10',timeZone:'Europe/Istanbul'},targetDeviceId:target,actionType:'TURN_ON',actionConfig:{}});
const eventRule = (target, source) => ({name:'Motion light',enabled:true,triggerType:'EVENT',triggerConfig:{event:'MOTION_DETECTED'},triggerDeviceId:source,targetDeviceId:target,actionType:'TURN_ON',actionConfig:{}});

test('daily scheduler executes once across ticks and restart with persistent notification', () => fixture(async ({db,engine,api}) => {
  const d=(await api(1,'POST','/devices',light)).body; const r=await api(1,'POST','/automations',timeRule(d.id)); assert.equal(r.status,201);
  const now=new Date('2026-12-20T14:10:05Z'); engine.tick(now); engine.tick(now); createEngine(db).tick(now);
  assert.equal((await api(1,'GET','/devices')).body[0].settings.on,true);
  const notes=(await api(1,'GET','/notifications')).body; assert.equal(notes.length,1); assert.match(notes[0].message,/Evening light.*Bedroom Lamp.*TURN_ON.*succeeded/);
  assert.equal(db.prepare('SELECT count(*) n FROM automation_executions').get().n,1);
  assert.equal(db.prepare('SELECT count(*) n FROM activity_logs').get().n,1);
  assert.equal((await api(1,'PATCH',`/notifications/${notes[0].id}`,{})).status,200);
  assert.equal((await api(1,'GET','/notifications')).body[0].isRead,1);
  assert.equal((await api(2,'GET','/notifications')).body.length,0);
}));

test('motion rising edges execute enabled event rules only', () => fixture(async ({db,api}) => {
  const d=(await api(1,'POST','/devices',light)).body; const s=(await api(1,'POST','/devices',sensor)).body;
  const rule=(await api(1,'POST','/automations',eventRule(d.id,s.id))).body;
  await api(1,'PUT',`/devices/${s.id}`,{...s,settings:{motionDetected:true}});
  await api(1,'PUT',`/devices/${s.id}`,{...s,settings:{motionDetected:true}});
  assert.equal((await api(1,'GET','/devices')).body.find(x=>x.id===d.id).settings.on,true);
  assert.equal(db.prepare('SELECT count(*) n FROM automation_executions').get().n,1);
  await api(1,'PUT',`/automations/${rule.id}`,{...rule,enabled:false});
  await api(1,'PUT',`/devices/${s.id}`,{...s,settings:{motionDetected:false}});
  await api(1,'PUT',`/devices/${s.id}`,{...s,settings:{motionDetected:true}});
  assert.equal(db.prepare('SELECT count(*) n FROM automation_executions').get().n,1);
}));

test('edited, disabled and deleted daily rules obey their current schedule', () => fixture(async ({db,engine,api}) => {
  const d=(await api(1,'POST','/devices',light)).body; const r=(await api(1,'POST','/automations',timeRule(d.id))).body;
  await api(1,'PUT',`/automations/${r.id}`,{...r,triggerConfig:{time:'17:11',timeZone:'Europe/Istanbul'}});
  engine.tick(new Date('2026-12-20T14:10:10Z')); assert.equal(db.prepare('SELECT count(*) n FROM automation_executions').get().n,0);
  engine.tick(new Date('2026-12-20T14:11:10Z')); assert.equal(db.prepare('SELECT count(*) n FROM automation_executions').get().n,1);
  await api(1,'PUT',`/automations/${r.id}`,{...r,enabled:false}); engine.tick(new Date('2026-12-21T14:10:10Z'));
  assert.equal(db.prepare('SELECT count(*) n FROM automation_executions').get().n,1);
  assert.equal((await api(1,'DELETE',`/automations/${r.id}`)).status,200); engine.tick(new Date('2026-12-22T14:10:10Z'));
  assert.equal(db.prepare('SELECT count(*) n FROM automation_executions').get().n,1);
}));

test('cross-user device targets and incompatible actions are rejected', () => fixture(async ({api}) => {
  const d=(await api(1,'POST','/devices',light)).body;
  assert.equal((await api(2,'POST','/automations',timeRule(d.id))).status,400);
  assert.equal((await api(1,'POST','/automations',{...timeRule(d.id),actionType:'LOCK'})).status,400);
  assert.equal((await api(2,'PUT',`/devices/${d.id}`,light)).status,404);
  assert.equal((await api(1,'POST','/devices',{...light,type:'THERMOSTAT',settings:{temperatureC:31}})).status,400);
}));

test('failed actions create failure notifications without claiming success', () => fixture(async ({db,engine,api}) => {
  const d=(await api(1,'POST','/devices',light)).body; const r=(await api(1,'POST','/automations',timeRule(d.id))).body;
  db.prepare('UPDATE automations SET action_json = ? WHERE id = ?').run(JSON.stringify({type:'LOCK'}),r.id);
  engine.tick(new Date('2026-12-20T14:10:00Z'));
  const notes=(await api(1,'GET','/notifications')).body;
  assert.equal(notes.length,1); assert.match(notes[0].message,/failed/); assert.doesNotMatch(notes[0].message,/succeeded/);
  assert.equal((await api(1,'GET','/devices')).body[0].settings.on,false);
  assert.equal(db.prepare('SELECT result FROM automation_executions').get().result,'FAILURE');
}));

test('daily execution is not repeated after closing and reopening SQLite', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'automation-restart-')); const file = path.join(dir, 'test.sqlite');
  let db;
  try {
    db = new Database(file); db.pragma('foreign_keys = ON'); initializeDatabase(db);
    db.prepare("INSERT INTO users (name,email,password_hash) VALUES ('User','u@example.com','hash')").run();
    db.prepare("INSERT INTO devices (user_id,device_type_id,name,state_json) VALUES (1,(SELECT id FROM device_types WHERE code='LIGHT'),'Light',?)").run(JSON.stringify({room:'Room',settings:{on:false}}));
    db.prepare("INSERT INTO automations (user_id,device_id,name,enabled,trigger_type,trigger_json,action_json) VALUES (1,1,'Schedule',1,'TIME',?,?)").run(JSON.stringify({time:'17:10',timeZone:'Europe/Istanbul'}),JSON.stringify({type:'TURN_ON',config:{}}));
    const now = new Date('2026-12-20T14:10:20Z'); createEngine(db).tick(now); db.close();
    db = new Database(file); db.pragma('foreign_keys = ON'); initializeDatabase(db); createEngine(db).tick(now);
    assert.equal(db.prepare('SELECT count(*) n FROM automation_executions').get().n,1);
    assert.equal(db.prepare('SELECT count(*) n FROM notifications').get().n,1);
  } finally { if (db && db.open) db.close(); fs.rmSync(dir,{recursive:true,force:true}); }
});

test('legacy direct device state remains usable by scheduler', () => fixture(async ({db,engine,api}) => {
  const d=(await api(1,'POST','/devices',light)).body;
  db.prepare('UPDATE devices SET state_json = ? WHERE id = ?').run(JSON.stringify({on:false}),d.id);
  const r=await api(1,'POST','/automations',timeRule(d.id)); assert.equal(r.status,201);
  engine.tick(new Date('2026-12-20T14:10:10Z'));
  const updated=(await api(1,'GET','/devices')).body[0];
  assert.equal(updated.settings.on,true); assert.equal(updated.room,'Unassigned');
}));

test('device editing and deletion persist while referenced devices are protected', () => fixture(async ({api}) => {
  const created=(await api(1,'POST','/devices',light)).body;
  const edited=await api(1,'PUT',`/devices/${created.id}`,{...created,name:'Edited Lamp'});
  assert.equal(edited.status,200); assert.equal((await api(1,'GET','/devices')).body[0].name,'Edited Lamp');
  const rule=(await api(1,'POST','/automations',timeRule(created.id))).body;
  assert.equal((await api(1,'DELETE',`/devices/${created.id}`)).status,409);
  assert.equal((await api(1,'DELETE',`/automations/${rule.id}`)).status,200);
  assert.equal((await api(1,'DELETE',`/devices/${created.id}`)).status,200);
  assert.equal((await api(1,'GET','/devices')).body.length,0);
}));
