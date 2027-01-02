import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
const source = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const scope = 'https://example.test/campus/';
const name = 'campus-schedule:' + scope + ':v2';
const goodData = {salt:'abc',iv:'def',ct:'ghi'};
function fixture() {
  const events = {}, removed = [], stores = new Map();
  let fetcher = async () => { throw Error('offline'); };
  function cache(key) {
    if (!stores.has(key)) stores.set(key,new Map());
    const map = stores.get(key);
    return {
      addAll: async () => {},
      match: async url => map.get(String(url))?.clone(),
      put: async (url, response) => { map.set(String(url),response.clone()); }
    };
  }
  const self = { registration:{scope}, addEventListener:(k,v)=>events[k]=v,
    skipWaiting:async()=>{},clients:{claim:async()=>{}} };
  runInNewContext(source, {self, URL, Response, caches:{open:async k=>cache(k),
    keys:async()=>[...stores.keys()],delete:async k=>{removed.push(k);return stores.delete(k);}},
    fetch: request=>fetcher(request)});
  return {events, removed, stores, cache, setFetch:fn=>fetcher=fn,
    request(url,method='GET'){let response;events.fetch({request:{url,method},
      respondWith:p=>response=p});return response;}};
}
test('activation preserves other apps and legacy caches',async()=>{
  const f=fixture();
  for(const key of ['unrelated','campus-schedule-v1',name,'campus-schedule:'+scope+':v1','campus-schedule:https://example.test/other/:v1']) f.cache(key);
  let p;f.events.activate({waitUntil:q=>p=q});await p;
  assert.deepEqual(f.removed,['campus-schedule:'+scope+':v1']);
});
test('offline data never falls back to HTML, and unknown requests remain untouched',async()=>{
  const f=fixture();
  await f.cache(name).put(scope+'index.html',new Response('<html>'));
  assert.equal((await f.request(scope+'data.enc.json')).status,503);
  assert.equal(await (await f.request(scope)).text(),'<html>');
  for(const url of ['https://outside.test/campus/data.enc.json','https://example.test/other/data.enc.json',scope+'unexpected.json']) assert.equal(f.request(url),undefined);
  assert.equal(f.request(scope+'data.enc.json','POST'),undefined);
});
test('404 and malformed successful responses preserve last known encrypted data',async()=>{
  const f=fixture(), url=scope+'data.enc.json';
  await f.cache(name).put(url,Response.json(goodData));
  for(const bad of [new Response('not found',{status:404}),new Response('<html>'),Response.json({error:'not data'})]){
    f.setFetch(async()=>bad.clone());
    assert.deepEqual(await (await f.request(url+'?t=2')).json(),goodData);
    assert.deepEqual(await (await f.cache(name).match(url)).json(),goodData);
  }
  const next={...goodData,ct:'new'};
  f.setFetch(async()=>Response.json(next));
  assert.deepEqual(await (await f.request(url+'?x=3')).json(),next);
  assert.deepEqual(await (await f.cache(name).match(url)).json(),next);
});
