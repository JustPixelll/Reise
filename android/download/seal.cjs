// AES-GCM for private distribution. Keep the key and plaintext APK outside both projects.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const [apk,bin,key]=process.argv.slice(2).map(p=>path.resolve(p));
if (!apk || !bin || !key || !bin.endsWith('/android/lotus.bin')) throw Error('node seal.cjs Lotus.apk dist/android/lotus.bin android.key');
const site=path.dirname(path.dirname(bin));
const repo=path.resolve(__dirname,'../..');
for (const name of [apk,key]) for(const dir of [site,repo]) {
  if(name.startsWith(dir+path.sep))throw Error('Private Materialien außerhalb von Git und Website ablegen.');
}
const raw=fs.readFileSync(apk);
if(!raw.subarray(0,4).equals(Buffer.from('504b0304','hex')))throw Error('Kein APK-Archiv');
if (!fs.existsSync(key))fs.writeFileSync(key,crypto.randomBytes(32).toString('base64url'),{flag:'wx',mode:0o600});
const iv=crypto.randomBytes(12);
const cipher=crypto.createCipheriv('aes-256-gcm',Buffer.from(fs.readFileSync(key,'utf8').trim(),'base64url'),iv);
const packet=Buffer.concat([iv,cipher.update(raw),cipher.final(),cipher.getAuthTag()]);
fs.writeFileSync(bin,packet);
