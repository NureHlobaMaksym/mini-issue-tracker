// Read-only review of the seven committed trees. Never prints matched contents.
const {execFileSync} = require("node:child_process");
const path = require("node:path");
const assert = require("node:assert/strict");
const git = (...args) => execFileSync("git",args,{cwd:path.resolve(__dirname,"../.."),maxBuffer:32*1024*1024});
const refs = {
  R0:"b72512dc4ce1beafacfa08e7c57a44940c396a8f",
  T1:"6f6007a460f350b74d2c0c37f854fd462266d36a",
  M1:"f454d6af025aafd8ec1be0c0c1dcff5af4975b63",
  M2:"ad2262a293bb752875956540d0b3ccbdbefc2329",
  M3:"bd4c77cf0c49df489782819b48cd8d5a549cad93",
  "M1-fixed":"4ac66ec0d9dae52235943e9c55fbfc88403a617a",
  "M3-fixed":"2bc711dd2d3a1106815dbe5d661101f69d97dbe9"
};
const rules = {
  privateKey:/-----BEGIN (?:[\w ]+ )?PRIVATE KEY(?: BLOCK)?-----/i,
  passwordOrKey:/\b(?:password|passwd|pwd|api[_-]?key|client[_-]?secret|secret|access[_-]?token|auth[_-]?token|token|private[_-]?key|authorization)\b/i,
  authHeader:/\b(?:Bearer|Basic)\s+[a-z0-9+/_.=-]{8,}/i,
  urlWithCredentials:/[a-z][\w+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/i,
  providerToken:/\b(?:gh[pousr]_[a-z0-9]{20,}|github_pat_[a-z0-9_]{20,}|sk-[a-z0-9_-]{20,}|(?:AKIA|ASIA)[A-Z0-9]{16}|xox[baprs]-[a-z0-9-]{10,}|AIza[a-zA-Z0-9_-]{30,})/i,
  jwt:/\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/,
  phone:/(?:^|[^\d])(?:\+?380|0)(?:[ ()-]?\d){9}(?!\d)/,
  email:/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i,
  userProfile:/(?:[A-Za-z]:[\\/]+(?:Users|Documents and Settings)[\\/]+|\/(?:home|Users)\/)[^"\\/\s]+/,
  possibleName:/(?:^|[^\p{L}])[А-ЯІЇЄҐ][а-яіїєґ’'-]{2,} +[А-ЯІЇЄҐ][а-яіїєґ’'-]{2,}(?!\p{L})/u
};
const cache = new Map();
for (const [label,hash] of Object.entries(refs)) {
  const tree = git("ls-tree","-r","-z",hash).toString().split("\0").filter(Boolean);
  const hits = {}, fileFlags = {};
  let unreadable=0;
  for (const entry of tree) {
    const [meta,file] = entry.split("\t");
    const [,type,key] = meta.split(" ");
    assert.equal(type,"blob");
    if (/(?:^|\/)\.env(?:$|\.)/i.test(file)) fileFlags[file]="env";
    if (/(?:\.(?:pem|p12|pfx|key|sqlite3?|db|kdbx)|(?:^|\/)(?:id_rsa|id_ed25519|\.npmrc|\.netrc))$/i.test(file))
      fileFlags[file]="sensitiveFilename";
    if (!cache.has(key)) {
      const buf = git("cat-file","blob",key);
      if (buf.includes(0)) cache.set(key,null);
      else {
        const matches = {};
        new TextDecoder("utf-8",{fatal:true}).decode(buf).split(/\r?\n/).forEach((line,i)=>{
          for (const [kind,re] of Object.entries(rules))
            if (re.test(line)) (matches[kind] ??= []).push(i+1);
        });
        cache.set(key,matches);
      }
    }
    const matches=cache.get(key);
    if (!matches) { unreadable++; continue; }
    for (const [kind,lines] of Object.entries(matches)) (hits[kind] ??= {})[file]=lines;
  }
  console.log(JSON.stringify({label,hash,files:tree.length,unreadable,fileFlags,hits}));
}
console.log("Unique blobs inspected",cache.size,"categories",Object.keys(rules).join(", "));
