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
  // 双击打开文件和下载失败是两回事，不要混着说
  document.getElementById('app').textContent =
    location.protocol === 'file:'
      ? 'Failed to start. Run a local server instead of opening index.html directly. / 启动失败。不要直接双击 index.html，请用本地服务器打开。'
      : 'Failed to start. Please reload the page. / 启动失败，请刷新页面重试。 / 起動に失敗しました。再読み込みしてください。';
}
