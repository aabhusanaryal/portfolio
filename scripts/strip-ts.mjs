// prototype build: strip TS types from src/lib/commit-graph.ts and wrap it as a classic script exposing window.CommitGraph
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const [src, out] = process.argv.slice(2);
let js = stripTypeScriptTypes(readFileSync(src, 'utf8'), { mode: 'strip' });
js = js.replace(/^export (function|const|interface|type)/gm, '$1');
writeFileSync(out, '(function () {\n' + js + '\nwindow.CommitGraph = { mount: mountCommitGraph };\n})();\n');
console.log('ok', out);
