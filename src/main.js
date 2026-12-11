// 入口。地址参数：?debug=1 打开调试面板；?seed=XXXX 指定种子。
// 托管成网页后地址参数传不进来，所以也认地址末尾的 #debug。
import { initI18n } from './i18n.js';
import { randomSeedString } from './rng.js';
import { mountUI } from './ui/app.js';

const params = new URLSearchParams(location.search);
const debug = params.get('debug') === '1' || location.hash === '#debug';
const seed = params.get('seed') || randomSeedString();

try {
  await initI18n();
  mountUI(document.getElementById('app'), { seed, debug });
} catch (err) {
  console.error(err);
  document.getElementById('app').textContent =
    'Failed to start. If you opened index.html directly, run a local server instead. / 启动失败。如果你是直接双击 index.html 打开的，请改用本地服务器。';
}
