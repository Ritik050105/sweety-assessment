import test from 'node:test';
import assert from 'node:assert/strict';
import { runtimeConfig } from '../server/runtime.js';
const base={DATABASE_URL:'postgres://unused'};
test('local config stays loopback; production uses exact HTTPS Render origin',()=>{
  assert.equal(runtimeConfig(base).host,'127.0.0.1');
  const c=runtimeConfig({...base,NODE_ENV:'production',RENDER_EXTERNAL_URL:'https://sweety.example',PORT:'10000',TRUST_PROXY_HOPS:'1'});
  assert.equal(c.host,'0.0.0.0'); assert.equal(c.origin,'https://sweety.example'); assert.equal(c.trustProxyHops,1);
});
test('production rejects insecure/ambiguous origins and invalid runtime settings',()=>{
  for(const origin of ['http://example.com','https://example.com/','https://example.com/path','null'])
    assert.throws(()=>runtimeConfig({...base,NODE_ENV:'production',APP_ORIGIN:origin}));
  assert.throws(()=>runtimeConfig({...base,PORT:'0'}));
  assert.throws(()=>runtimeConfig({...base,TRUST_PROXY_HOPS:'true'}));
  assert.throws(()=>runtimeConfig({}));
});
