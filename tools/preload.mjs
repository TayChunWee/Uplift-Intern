// index.html 里的预加载清单：把游戏用到的每个模块和三份界面文字都列出来，浏览器一打开页面就能同时下载。
// 不列的话，浏览器要等上一层模块到了才知道下一层要什么，一共要来回五六趟，网络越远越慢。
//
//   node tools/preload.mjs      加了、删了、改名了模块之后跑一下，重写 index.html 里那一段
//
// tools/test.mjs 会检查清单有没有过期。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const START = '    <!-- 预加载清单：由 node tools/preload.mjs 生成，不要手改 -->\n';
const END = '    <!-- 预加载清单到此为止 -->\n';

/** 从 entry 出发，沿着 import / export … from 能走到的所有模块（相对项目根目录的路径，入口自己不算） */
export function modulesFrom(entry) {
  const found = new Set([entry]);
  for (const file of found) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const m of text.matchAll(/^\s*(?:import|export)\s[^;]*?from\s+'(\.[^']+)'/gm)) {
      found.add(path.posix.join(path.posix.dirname(file), m[1]));
    }
  }
  found.delete(entry);
  return [...found].sort();
}

/** index.html 里应该有的那一段 */
export function preloadBlock() {
  const modules = modulesFrom('src/main.js').map((f) => `    <link rel="modulepreload" href="${f}" />\n`);
  const texts = ['en', 'ja', 'zh'].map((l) => `    <link rel="preload" href="locales/${l}.json" as="fetch" crossorigin />\n`);
  return START + modules.join('') + texts.join('') + END;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = path.join(ROOT, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  const [a, b] = [html.indexOf(START), html.indexOf(END)];
  const next = a < 0 ? html.replace('  </head>\n', `${preloadBlock()}  </head>\n`) : html.slice(0, a) + preloadBlock() + html.slice(b + END.length);
  fs.writeFileSync(file, next);
  console.log(next === html ? 'index.html is up to date' : 'index.html rewritten');
}
