const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const root = __dirname;
const out = path.join(root, "dist");
fs.mkdirSync(out, { recursive: true });

for (const page of ["index", "admin", "information", "tracking"]) {
  const packed = fs.readFileSync(path.join(root, page + ".html.gz"));
  fs.writeFileSync(path.join(out, page + ".html"), zlib.gunzipSync(packed));
}

async function download(url, filename) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Asset download failed: " + filename + " (" + response.status + ")");
  fs.writeFileSync(path.join(out, filename), Buffer.from(await response.arrayBuffer()));
}

async function main() {
  await download(
    "https://pikaso.cdnpk.net/private/production/6485968508/4062928897.png?token=exp=1798588800~hmac=83d9a904df8a8086eb4821b37e486129c448db9d1e6fd0ff283a716569e4f6e8",
    "logo-lineshot.png"
  );
  await download(
    "https://lineshot-shop-v2-8feg3et22-monoziyadi-3092s-projects.vercel.app/watch-drop-002.webp",
    "watch-drop-002.webp"
  );
  console.log("LINE$HOT build ready:", fs.readdirSync(out).join(", "));
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
