const cases = [
  ['Silent Patient', '電子カルテ不正閲覧', 'Easy', 100, '▤', '深夜に大量のカルテ閲覧が発生しました。操作ログを調査してください。', 'time,user,action,records\n09:12,STAFF001,READ,1\n02:14,STAFF003,READ,128\n15:02,STAFF004,UPDATE,1', [['不審な職員ID', 'STAFF003'], ['閲覧件数', '128']], '深夜の閲覧件数に注目。', '担当患者との関係や緊急診療の有無も確認し、閲覧権限と監査ログを見直す。'],
  ['Locked Ward', 'ランサムウェア被害調査', 'Medium', 250, '▣', '共有フォルダの異常を調査してください。', '10:01 backup OK\n10:12 process P-42 files_changed=420\n10:13 extension=.locked\n10:15 backup FAILED', [['異常なプロセスID', 'P-42'], ['変更後の拡張子', '.locked']], '短時間の大量変更を確認。', '疑わしい端末を隔離し、証拠を保全して検証済みバックアップから復旧する。'],
  ['False Record', '診療記録の整合性調査', 'Medium', 250, '≠', '信頼済みの照合結果と監査ログを比較してください。', 'record R101 integrity=OK\nrecord R102 integrity=FAIL audit=NONE\nrecord R103 integrity=OK', [['整合性異常の記録ID', 'R102'], ['監査履歴の状態', 'NONE']], 'FAIL の行を確認。', '署名付き監査記録と独立した整合性情報を保護し、正規更新か確認する。'],
  ['Ghost Staff', 'アカウント乗っ取り調査', 'Hard', 400, '◎', '認証イベントを調査してください。', '08:00 U12 device=PC01 SUCCESS\n08:05 U12 device=PC01 LOGOUT\n03:10 U12 device=NEW07 FAIL x20\n03:12 U12 device=NEW07 SUCCESS', [['疑わしいアカウント', 'U12'], ['新規端末ID', 'NEW07']], '認証失敗の直後に注目。', '本人確認、セッション失効、多要素認証を実施する。'],
  ['Broken Image', '医療画像情報の漏えい調査', 'Medium', 250, '▧', '架空の画像エクスポート記録を調査してください。', 'IMG01 anonymized=true destination=INTERNAL\nIMG02 anonymized=false destination=EXTERNAL\nIMG03 anonymized=true destination=INTERNAL', [['調査対象画像ID', 'IMG02'], ['送信先区分', 'EXTERNAL']], '匿名化と送信先を比較。', '画像メタデータの匿名化と送信承認を確認する。'],
  ['Code Blue', '診療システム復旧演習', 'Hard', 500, '✚', '復旧候補から検証済みのバックアップを特定してください。', 'B01 09:00 integrity=PASS isolated=YES\nB02 10:00 integrity=FAIL isolated=NO\nB03 11:00 integrity=UNKNOWN isolated=NO', [['復旧候補ID', 'B01'], ['整合性検証結果', 'PASS']], '新しさだけで選ばない。', '隔離環境で復元を検証し、診療継続計画に従って復旧する。']
];

let done = [];

try {
  done = JSON.parse(localStorage.getItem('medsecDone') || '[]');
} catch {}

if (!Array.isArray(done)) {
  done = [];
}

const main = document.getElementById('main');

function stats() {
  return `<div class="stats">
    <div class="tile"><small>COMPLETED</small><strong>${done.length} / ${cases.length}</strong></div>
    <div class="tile"><small>TOTAL XP</small><strong>${cases.reduce((sum, item, index) => sum + (done.includes(index) ? item[3] : 0), 0)}</strong></div>
    <div class="tile"><small>RANK</small><strong>${done.length >= 4 ? 'Analyst' : 'Recruit'}</strong></div>
  </div>`;
}

function home(only = false) {
  main.innerHTML = `<header>
      <h1>${only ? 'Challenges' : 'Dashboard'}</h1>
      <small class="ok">● LOCAL LAB</small>
    </header>
    <div class="hero">
      <small>INCIDENT RESPONSE TRAINING</small>
      <h1>Protect the hospital.</h1>
      <p>医療インシデントを調査し、セキュリティ対策を学ぶ。</p>
    </div>
    ${stats()}
    <h2>Medical Challenges</h2>
    <select id="filter" onchange="renderCards()">
      <option>All</option>
      <option>Easy</option>
      <option>Medium</option>
      <option>Hard</option>
    </select>
    <div class="cards" id="cards"></div>`;
  renderCards();
}

function renderCards() {
  const filter = document.getElementById('filter').value;
  document.getElementById('cards').innerHTML = cases.map((item, index) =>
    filter === 'All' || filter === item[2]
      ? `<div class="tile">
          <div class="glyph">${item[4]}</div>
          <h3>${item[0]}</h3>
          <p>${item[1]}</p>
          <p class="${item[2].toLowerCase()}">${item[2]} · ${item[3]} XP ${done.includes(index) ? ' · ✓ SOLVED' : ''}</p>
          <button class="primary" onclick="openCase(${index})">Start challenge</button>
        </div>`
      : ''
  ).join('');
}

let current;
let correct = [];

function openCase(index) {
  current = index;
  correct = [];
  const item = cases[index];

  main.innerHTML = `<button onclick="home(true)">← Challenges</button>
    <h1>${item[0]}</h1>
    <p>${item[1]} · ${item[2]} · ${item[3]} XP</p>
    <article>
      <h3>Scenario</h3>
      <p>${item[5]}</p>
      <h3>Evidence</h3>
      <pre>${item[6]}</pre>
      <button onclick="evidence()">Download evidence</button>
    </article>
    <article>
      <h3>Tasks</h3>
      ${item[7].map((task, taskIndex) => `<div class="task">
        <label for="a${taskIndex}">${taskIndex + 1}. ${task[0]}</label><br>
        <input id="a${taskIndex}" autocomplete="off">
        <button onclick="check(${taskIndex})">Submit</button>
        <span id="r${taskIndex}"></span>
      </div>`).join('')}
      <button onclick="document.getElementById('hint').hidden=false">Show hint</button>
      <p id="hint" hidden>${item[8]}</p>
      <div id="result"></div>
    </article>`;
}

function check(taskIndex) {
  const item = cases[current];
  const answer = document.getElementById('a' + taskIndex).value.trim().toUpperCase();
  const expected = item[7][taskIndex][1].toUpperCase();
  const ok = answer === expected;
  const result = document.getElementById('r' + taskIndex);

  result.className = ok ? 'ok' : 'bad';
  result.textContent = ok ? '✓ Correct' : 'Try again';
  correct[taskIndex] = ok;

  if (item[7].every((_, index) => correct[index])) {
    if (!done.includes(current)) {
      done.push(current);
      try {
        localStorage.setItem('medsecDone', JSON.stringify(done));
      } catch {}
    }

    document.getElementById('result').innerHTML = `<h2>Challenge completed!</h2>
      <p>${item[9]}</p>
      <button onclick="home()">Dashboard</button>`;
  }
}

function evidence() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([cases[current][6]], { type: 'text/plain' }));
  link.download = 'evidence.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function progress() {
  main.innerHTML = '<h1>Progress</h1>' + stats() +
    '<article>' +
    cases.map((item, index) => `<p>${done.includes(index) ? '✓' : '○'} ${item[0]}</p>`).join('') +
    '</article>';
}

home();
