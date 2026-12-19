
// Run outside the served directory. Never commit the plaintext or key.
const fs=require('node:fs'), crypto=require('node:crypto'), path=require('node:path');
const [file,out,keyPath]=process.argv.slice(2);
if(!file||!out||!keyPath)throw Error('node seal.cjs trip.private.json dist/gift.js path-outside-dist/key.private');
const input=fs.readFileSync(file);
if (!JSON.parse(input).days?.length) throw Error('Missing days');
if ([file,keyPath].some(f=>path.resolve(f).startsWith(path.dirname(path.resolve(out))+path.sep)))throw Error('Keep private material outside the served directory');
const key=fs.existsSync(keyPath)?Buffer.from(fs.readFileSync(keyPath,'utf8').trim(),'base64url'):crypto.randomBytes(32);
if(!fs.existsSync(keyPath))fs.writeFileSync(keyPath,key.toString('base64url'),{flag:'wx',mode:0o600});
const iv=crypto.randomBytes(12);
const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
const packet=Buffer.concat([iv,cipher.update(input),cipher.final(),cipher.getAuthTag()]);
fs.writeFileSync(out,`window.LOTUS_GIFT = "${packet.toString('base64')}";\n`);

