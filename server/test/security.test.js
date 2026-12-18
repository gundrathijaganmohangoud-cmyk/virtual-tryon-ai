const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const app=require('../index');const server=app.listen(0);after(()=>server.close());
const base=()=> 'http://127.0.0.1:'+server.address().port;
test('security boundaries',async()=>{
 for(const path of ['/api/orders/507f1f77bcf86cd799439011','/api/faltryon/check-token','/api/faltryon/health']) assert.equal((await fetch(base()+path)).status,401);
 let r=await fetch(base()+'/',{headers:{Origin:'https://evil.example'}}); assert.equal(r.headers.get('access-control-allow-origin'),null);assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.equal(r.headers.get('x-powered-by'),null);
 assert.equal((await fetch(base()+'/.env')).status,404);
 r=await fetch(base()+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:{$ne:null},password:'password'})});assert.equal(r.status,400);
 r=await fetch(base()+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Test',email:'a@b.com',password:'short'})});assert.equal(r.status,400);
});
