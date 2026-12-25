/*
 * 모음 페이지 12곳의 게임 목록을 HTML 안에 글로 넣는 스크립트
 * 사용법: node scripts/update-game-lists.js  (js/games-data.js를 고친 뒤 한 번 실행)
 *
 * 화면은 각 페이지의 스크립트가 그대로 그립니다. 이 스크립트는 그 결과를 HTML에도
 * 적어 두어, 자바스크립트를 실행하지 않는 검색엔진도 목록을 읽게 합니다.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const PAGES = [
  'indoor', 'outdoor', 'small-group', 'large-group', 'all-games',
  'ages-young', 'ages-older', 'adult',
  'mt-games', 'camp-games', 'family-holiday-games', 'icebreaking'
];
const START = '<!-- 게임 목록 시작 -->';
const END = '<!-- 게임 목록 끝 -->';
const dataJs = fs.readFileSync(path.join(ROOT, 'js/games-data.js'), 'utf8');

for (const page of PAGES) {
  const file = path.join(ROOT, page + '.html');
  let html = fs.readFileSync(file, 'utf8');

  // 페이지 스크립트를 가짜 document로 실행해, 어느 칸에 무엇을 넣는지 받아 온다
  const slots = {};
  const context = vm.createContext({
    console: { error: (...a) => { throw new Error(page + ': ' + a.join(' ')); } },
    document: {
      getElementById: id => (slots[id] = slots[id] || {}),
      querySelectorAll: () => []
    }
  });
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).pop();
  vm.runInContext(dataJs, context);
  vm.runInContext(inline, context);

  for (const [id, slot] of Object.entries(slots)) {
    if (slot.innerHTML !== undefined) {
      const filled = new RegExp(`(<div[^>]*id="${id}"[^>]*>)(?:${START}[\\s\\S]*?${END})?(</div>)`);
      if (!filled.test(html)) throw new Error(`${page}: ${id} 칸을 찾지 못했습니다`);
      html = html.replace(filled, (_, open, close) => open + START + slot.innerHTML + END + close);
    }
    if (slot.textContent !== undefined) {
      const text = new RegExp(`(id="${id}"[^>]*>)[^<]*(<)`);
      if (!text.test(html)) throw new Error(`${page}: ${id} 칸을 찾지 못했습니다`);
      html = html.replace(text, (_, open, close) => open + slot.textContent + close);
    }
  }
  fs.writeFileSync(file, html);
  console.log(page, (html.match(/class="game-card"/g) || []).length + '개');
}
