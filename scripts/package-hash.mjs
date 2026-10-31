import { readFileSync } from "node:fs"
import { PackageHash } from "./lib/packageHash.mjs";

const file = readFileSync("data/encrypted-document", "utf8");
const obj = JSON.parse(file);
const hash = PackageHash(obj);
console.log(hash);