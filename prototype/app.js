'use strict';

// ===== Feature Flags =====
// Could の機能。true にすると画面に表示される
const FEATURES = {
  login: false,   // ログイン / 新規登録 / ログアウト / プロフィール
  invite: false,  // メンバー招待・除外・担当者アサイン
};

// ===== Mock State =====
let state = {
  currentUser: null,
  currentBoardId: null,
  users: [
    { id: 'u1', name: '山田 太郎', email: 'yamada@example.com', avatarUrl: null },
    { id: 'u2', name: '田中 花子', email: 'tanaka@example.com', avatarUrl: null },
    { id: 'u3', name: '鈴木 一郎', email: 'suzuki@example.com', avatarUrl: null },
  ],
  boards: [
    { id: 'b1', title: 'プロジェクトA', background_color: '#0079BF', owner_id: 'u1' },
    { id: 'b2', title: 'マーケティング', background_color: '#519839', owner_id: 'u1' },
  ],
  boardMembers: [
    { board_id: 'b1', user_id: 'u1', role: 'owner' },
    { board_id: 'b1', user_id: 'u2', role: 'member' },
    { board_id: 'b2', user_id: 'u1', role: 'owner' },
    { board_id: 'b2', user_id: 'u3', role: 'member' },
  ],
  lists: [
    { id: 'l1', board_id: 'b1', title: 'To Do', position: 0 },
    { id: 'l2', board_id: 'b1', title: 'In Progress', position: 1 },
    { id: 'l3', board_id: 'b1', title: 'Done', position: 2 },
    { id: 'l4', board_id: 'b2', title: '企画', position: 0 },
    { id: 'l5', board_id: 'b2', title: '実施中', position: 1 },
  ],
  cards: [
    { id: 'c1', list_id: 'l1', title: 'ランディングページのデザイン', description: 'トップページのリニューアル案を作成する', due_date: '2026-12-20', priority: 'medium', assigned_user_id: 'u2', position: 0 },
    { id: 'c2', list_id: 'l1', title: 'APIの仕様書を書く', description: '', due_date: '', priority: 'high', assigned_user_id: null, position: 1 },
    { id: 'c3', list_id: 'l2', title: 'ユーザーテスト実施', description: '5名のユーザーにプロトタイプを試してもらう', due_date: '2026-12-15', priority: 'high', assigned_user_id: 'u1', position: 0 },
    { id: 'c4', list_id: 'l2', title: 'バグ修正 #42', description: '', due_date: '', priority: '', assigned_user_id: 'u2', position: 1 },
    { id: 'c5', list_id: 'l3', title: '要件定義書の作成', description: '完了済みのタスク', due_date: '2026-12-10', priority: 'low', assigned_user_id: 'u1', position: 0 },
    { id: 'c6', list_id: 'l4', title: 'SNS広告キャンペーン', description: '', due_date: '2026-12-25', priority: 'medium', assigned_user_id: 'u3', position: 0 },
  ],
  comments: [
    { id: 'cm1', card_id: 'c1', user_id: 'u2', body: 'モックアップを作りました！確認をお願いします。', created_at: '2026-12-13T10:00:00' },
    { id: 'cm2', card_id: 'c1', user_id: 'u1', body: '確認しました。修正点を共有します。', created_at: '2026-12-13T14:30:00' },
    { id: 'cm3', card_id: 'c3', user_id: 'u1', body: 'テストの日程を調整中です。', created_at: '2026-12-12T09:00:00' },
  ],
};

let idCounter = 100;
function genId() { return 'id' + (++idCounter); }

// ===== Priority =====
const PRIORITIES = {
  high:   { label: '高', color: '#B04632', rank: 0 },
  medium: { label: '中', color: '#D29034', rank: 1 },
  low:    { label: '低', color: '#519839', rank: 2 },
};

// ===== DnD state =====
let dragCard = null;
let dragList = null;

// ===== Utils =====
function $(sel, ctx = document) { return ctx.querySelector(sel); }
function $$(sel, ctx = document) { return [...ctx.querySelectorAll(sel)]; }

// 日本語変換中のキー操作か。Safari は確定の Enter で isComposing が false のため keyCode も見る
const isComposing = e => e.isComposing || e.keyCode === 229;

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  $('#' + id).classList.add('active');
}

function showToast(msg, duration = 3000) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.add('hidden'), duration);
}

function initials(name) {
  return name ? name.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function isOverdue(dateStr) {
  if (!dateStr) return false;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return new Date(dateStr + 'T00:00:00') < today;
}

function formatDateTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function avatarColors() {
  return ['#0079BF','#519839','#D29034','#B04632','#89609E','#838C91'];
}
function avatarColor(id) {
  const colors = avatarColors();
  let n = 0; for (const c of id) n += c.charCodeAt(0);
  return colors[n % colors.length];
}

function makeAvatar(userId, cls = 'md') {
  const user = state.users.find(u => u.id === userId);
  if (!user) return '';
  const el = document.createElement('div');
  el.className = `user-avatar ${cls}`;
  el.style.background = avatarColor(userId);
  el.textContent = initials(user.name);
  el.title = user.name;
  return el.outerHTML;
}

function confirm(message, onOk) {
  $('#confirm-message').textContent = message;
  $('#modal-confirm').classList.remove('hidden');
  const ok = $('#btn-confirm-ok');
  const cancel = $('#btn-confirm-cancel');
  const cleanup = () => { $('#modal-confirm').classList.add('hidden'); };
  ok.onclick = () => { cleanup(); onOk(); };
  cancel.onclick = cleanup;
  $('#modal-confirm').onclick = e => { if (e.target === $('#modal-confirm')) cleanup(); };
}

// ===== Auth =====
function setupAuth() {
  const tabs = $$('.auth-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      $$('.auth-form').forEach(f => f.classList.remove('active'));
      tab.classList.add('active');
      $(`#form-${tab.dataset.tab}`).classList.add('active');
    });
  });

  $$('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = $(`#${btn.dataset.target}`);
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });
  });

  $('#form-login').addEventListener('submit', e => {
    e.preventDefault();
    const email = $('#login-email').value.trim();
    const pw = $('#login-password').value;
    let valid = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      $('#login-email-err').textContent = '有効なメールアドレスを入力してください';
      valid = false;
    } else { $('#login-email-err').textContent = ''; }
    if (!pw) {
      $('#login-password-err').textContent = 'パスワードを入力してください';
      valid = false;
    } else { $('#login-password-err').textContent = ''; }
    if (!valid) return;

    const user = state.users.find(u => u.email === email);
    if (!user) {
      $('#login-error-banner').classList.remove('hidden');
      return;
    }
    $('#login-error-banner').classList.add('hidden');
    state.currentUser = user;
    goBoards();
  });

  $('#form-register').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#reg-name').value.trim();
    const email = $('#reg-email').value.trim();
    const pw = $('#reg-password').value;
    const pw2 = $('#reg-password2').value;
    let valid = true;
    if (!name) { $('#reg-name-err').textContent = '表示名を入力してください'; valid = false; }
    else { $('#reg-name-err').textContent = ''; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $('#reg-email-err').textContent = '有効なメールアドレスを入力してください'; valid = false; }
    else if (state.users.find(u => u.email === email)) { $('#reg-email-err').textContent = 'このメールアドレスはすでに使用されています'; valid = false; }
    else { $('#reg-email-err').textContent = ''; }
    if (pw.length < 8) { $('#reg-password-err').textContent = 'パスワードは8文字以上で入力してください'; valid = false; }
    else { $('#reg-password-err').textContent = ''; }
    if (pw !== pw2) { $('#reg-password2-err').textContent = 'パスワードが一致しません'; valid = false; }
    else { $('#reg-password2-err').textContent = ''; }
    if (!valid) return;
    const newUser = { id: genId(), name, email, avatarUrl: null };
    state.users.push(newUser);
    state.currentUser = newUser;
    goBoards();
  });
}

// ===== Boards Screen =====
function goBoards() {
  renderBoardsHeader();
  renderBoardsGrid();
  showScreen('screen-boards');
}

function renderBoardsHeader() {
  const u = state.currentUser;
  const av = $('#header-avatar');
  av.style.background = avatarColor(u.id);
  av.textContent = initials(u.name);
  $('#header-username').textContent = u.name;
}

function renderBoardsGrid() {
  const grid = $('#boards-grid');
  const myBoards = state.boards.filter(b =>
    state.boardMembers.some(m => m.board_id === b.id && m.user_id === state.currentUser.id)
  );
  grid.innerHTML = '';
  if (myBoards.length === 0) {
    grid.innerHTML = `<div class="boards-empty"><p>最初のボードを作成しましょう</p><button class="btn btn-primary" id="btn-first-board">+ 新規作成</button></div>`;
    $('#btn-first-board').addEventListener('click', openNewBoardModal);
    return;
  }
  myBoards.forEach(board => {
    const card = document.createElement('div');
    card.className = 'board-card';
    card.style.background = board.background_color || '#0079BF';
    card.textContent = board.title;
    card.addEventListener('click', () => goBoard(board.id));
    grid.appendChild(card);
  });
  const newCard = document.createElement('div');
  newCard.className = 'board-card new-board-card';
  newCard.textContent = '+ 新規作成';
  newCard.addEventListener('click', openNewBoardModal);
  grid.appendChild(newCard);
}

function openNewBoardModal() {
  $('#new-board-name').value = '';
  $('#new-board-err').textContent = '';
  $('#modal-new-board').classList.remove('hidden');
  $('#new-board-name').focus();
}

function setupBoards() {
  $('#header-user-menu').addEventListener('click', e => {
    const dd = $('#user-dropdown');
    dd.classList.toggle('open');
    e.stopPropagation();
  });
  document.addEventListener('click', () => $('#user-dropdown').classList.remove('open'));

  $('#btn-logout').addEventListener('click', () => {
    state.currentUser = null;
    showScreen('screen-auth');
  });

  $('#btn-profile').addEventListener('click', openProfileModal);

  $('#new-board-close').addEventListener('click', () => $('#modal-new-board').classList.add('hidden'));
  $('#modal-new-board').addEventListener('click', e => {
    if (e.target === $('#modal-new-board')) $('#modal-new-board').classList.add('hidden');
  });
  $('#btn-create-board').addEventListener('click', createBoard);
  $('#new-board-name').addEventListener('keydown', e => { if (!isComposing(e) && e.key === 'Enter') createBoard(); });

  $('#logo-boards').addEventListener('click', goBoards);
}

function createBoard() {
  const name = $('#new-board-name').value.trim();
  if (!name) { $('#new-board-err').textContent = 'ボード名を入力してください'; return; }
  const board = { id: genId(), title: name, background_color: '#0079BF', owner_id: state.currentUser.id };
  state.boards.push(board);
  state.boardMembers.push({ board_id: board.id, user_id: state.currentUser.id, role: 'owner' });
  $('#modal-new-board').classList.add('hidden');
  goBoard(board.id);
}

// ===== Board Detail =====
function goBoard(boardId) {
  state.currentBoardId = boardId;
  renderDetailHeader();
  renderLists();
  showScreen('screen-detail');
}

function currentBoard() { return state.boards.find(b => b.id === state.currentBoardId); }

function renderDetailHeader() {
  const board = currentBoard();
  $('#detail-header').style.borderBottomColor = board.background_color;
  $('#board-title-display').textContent = board.title;
  $('#board-title-input').value = board.title;
  renderMemberAvatars();
}

function renderMemberAvatars() {
  const wrap = $('#board-member-avatars');
  const members = state.boardMembers.filter(m => m.board_id === state.currentBoardId);
  const show = members.slice(0, 5);
  wrap.innerHTML = show.map(m => makeAvatar(m.user_id, 'sm')).join('');
  if (members.length > 5) {
    wrap.innerHTML += `<div class="user-avatar sm" style="background:#838C91">+${members.length - 5}</div>`;
  }
}

function setupDetailHeader() {
  const disp = $('#board-title-display');
  const inp = $('#board-title-input');
  disp.addEventListener('click', () => {
    disp.classList.add('hidden'); inp.classList.remove('hidden');
    inp.focus(); inp.select();
  });
  const saveTitle = () => {
    const val = inp.value.trim();
    if (val) { currentBoard().title = val; disp.textContent = val; }
    else { inp.value = currentBoard().title; }
    inp.classList.add('hidden'); disp.classList.remove('hidden');
  };
  inp.addEventListener('blur', saveTitle);
  inp.addEventListener('keydown', e => { if (isComposing(e)) return; if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') { inp.value = currentBoard().title; saveTitle(); } });

  $('#logo-detail').addEventListener('click', goBoards);
  $('#btn-board-settings').addEventListener('click', openDrawer);
}

function renderLists() {
  const wrap = $('#lists-wrap');
  wrap.innerHTML = '';
  const lists = state.lists
    .filter(l => l.board_id === state.currentBoardId)
    .sort((a, b) => a.position - b.position);

  lists.forEach(list => {
    wrap.appendChild(makeListEl(list));
  });

  // Add list column
  const addCol = document.createElement('div');
  addCol.className = 'add-list-col';
  addCol.innerHTML = `
    <button class="add-list-btn" id="btn-add-list">+ リストを追加</button>
    <div class="add-list-form hidden" id="add-list-form">
      <input type="text" id="add-list-input" placeholder="リスト名を入力...">
      <div class="add-list-actions">
        <button class="btn btn-primary btn-sm" id="btn-add-list-ok">追加</button>
        <button class="btn btn-ghost btn-sm" id="btn-add-list-cancel">✕</button>
      </div>
    </div>`;
  wrap.appendChild(addCol);

  $('#btn-add-list').addEventListener('click', () => {
    $('#btn-add-list').classList.add('hidden');
    $('#add-list-form').classList.remove('hidden');
    $('#add-list-input').focus();
  });
  const closeAddList = () => {
    $('#btn-add-list').classList.remove('hidden');
    $('#add-list-form').classList.add('hidden');
    $('#add-list-input').value = '';
  };
  $('#btn-add-list-cancel').addEventListener('click', closeAddList);
  $('#btn-add-list-ok').addEventListener('click', addList);
  $('#add-list-input').addEventListener('keydown', e => {
    if (isComposing(e)) return;
    if (e.key === 'Enter') addList();
    if (e.key === 'Escape') closeAddList();
  });
}

function makeListEl(list) {
  const col = document.createElement('div');
  col.className = 'list-col';
  col.dataset.listId = list.id;
  col.setAttribute('draggable', 'true');

  const cards = state.cards.filter(c => c.list_id === list.id).sort((a, b) => a.position - b.position);

  col.innerHTML = `
    <div class="list-header">
      <span class="list-title-display">${escHtml(list.title)}</span>
      <input type="text" class="list-title-input hidden" value="${escHtml(list.title)}">
      <div style="position:relative">
        <button class="list-menu-btn">⋮</button>
        <div class="list-menu">
          <button class="list-menu-sort" data-sort="priority">優先度順に並べ替え</button>
          <button class="list-menu-sort" data-sort="due">期限順に並べ替え</button>
          <button class="list-menu-delete">このリストを削除</button>
        </div>
      </div>
    </div>
    <div class="cards-list" data-list-id="${list.id}">
      ${cards.map(c => makeCardHtml(c)).join('')}
    </div>
    <div class="add-card-form hidden">
      <textarea placeholder="カードのタイトルを入力..." rows="2"></textarea>
      <div class="add-card-actions">
        <button class="btn btn-primary btn-sm add-card-ok">追加</button>
        <button class="btn btn-ghost btn-sm add-card-cancel">✕</button>
      </div>
    </div>
    <button class="add-card-btn">+ カードを追加</button>`;

  // List title inline edit
  const titleDisp = col.querySelector('.list-title-display');
  const titleInp = col.querySelector('.list-title-input');
  titleDisp.addEventListener('click', e => {
    e.stopPropagation();
    titleDisp.classList.add('hidden'); titleInp.classList.remove('hidden');
    titleInp.focus(); titleInp.select();
  });
  const saveListTitle = () => {
    const val = titleInp.value.trim();
    if (val) { list.title = val; titleDisp.textContent = val; }
    else { titleInp.value = list.title; }
    titleInp.classList.add('hidden'); titleDisp.classList.remove('hidden');
  };
  titleInp.addEventListener('blur', saveListTitle);
  titleInp.addEventListener('keydown', e => {
    if (isComposing(e)) return;
    if (e.key === 'Enter') saveListTitle();
    if (e.key === 'Escape') { titleInp.value = list.title; saveListTitle(); }
  });

  // Kebab menu
  const menuBtn = col.querySelector('.list-menu-btn');
  const menu = col.querySelector('.list-menu');
  menuBtn.addEventListener('click', e => { e.stopPropagation(); menu.classList.toggle('open'); });
  document.addEventListener('click', () => menu.classList.remove('open'));
  col.querySelectorAll('.list-menu-sort').forEach(btn => {
    btn.addEventListener('click', () => sortList(list.id, btn.dataset.sort));
  });
  col.querySelector('.list-menu-delete').addEventListener('click', () => {
    confirm(`「${list.title}」を削除しますか？カードもすべて削除されます。`, () => {
      state.lists = state.lists.filter(l => l.id !== list.id);
      state.cards = state.cards.filter(c => c.list_id !== list.id);
      renderLists();
    });
  });

  // Add card
  const addCardBtn = col.querySelector('.add-card-btn');
  const addCardForm = col.querySelector('.add-card-form');
  const addCardTa = col.querySelector('.add-card-form textarea');
  addCardBtn.addEventListener('click', () => {
    addCardBtn.classList.add('hidden'); addCardForm.classList.remove('hidden');
    addCardTa.focus();
  });
  const closeAddCard = () => {
    addCardBtn.classList.remove('hidden'); addCardForm.classList.add('hidden');
    addCardTa.value = '';
  };
  col.querySelector('.add-card-cancel').addEventListener('click', closeAddCard);
  col.querySelector('.add-card-ok').addEventListener('click', () => addCard(list.id, addCardTa.value, closeAddCard));
  addCardTa.addEventListener('keydown', e => {
    if (isComposing(e)) return;
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addCard(list.id, addCardTa.value, closeAddCard); }
    if (e.key === 'Escape') closeAddCard();
  });

  // Card click & kebab
  col.querySelector('.cards-list').addEventListener('click', e => {
    const kebab = e.target.closest('.card-kebab');
    if (kebab) {
      e.stopPropagation();
      const cardId = kebab.closest('.card-item').dataset.cardId;
      const card = state.cards.find(c => c.id === cardId);
      confirm(`「${card.title}」を削除しますか？`, () => {
        state.cards = state.cards.filter(c => c.id !== cardId);
        renderLists();
      });
      return;
    }
    const item = e.target.closest('.card-item');
    if (item) openCardModal(item.dataset.cardId);
  });

  setupListDnD(col);
  return col;
}

function makeCardHtml(card) {
  const user = FEATURES.invite && card.assigned_user_id ? state.users.find(u => u.id === card.assigned_user_id) : null;
  const comments = state.comments.filter(c => c.card_id === card.id);
  const overdue = isOverdue(card.due_date);
  const priority = PRIORITIES[card.priority];
  return `<div class="card-item" data-card-id="${card.id}" draggable="true">
    <div class="card-title">${escHtml(card.title)}</div>
    <div class="card-meta">
      ${priority ? `<span class="priority-badge" style="background:${priority.color}">優先度 ${priority.label}</span>` : ''}
      ${card.due_date ? `<span class="card-meta-item ${overdue ? 'overdue' : ''}">📅 ${formatDate(card.due_date)}</span>` : ''}
      ${user ? `<span class="card-meta-item">${makeAvatar(user.id, 'sm')}</span>` : ''}
      ${comments.length > 0 ? `<span class="card-meta-item">💬 ${comments.length}</span>` : ''}
    </div>
    <button class="card-kebab" title="削除">✕</button>
  </div>`;
}

function addCard(listId, title, onDone) {
  title = title.trim();
  if (!title) return;
  const card = { id: genId(), list_id: listId, title, description: '', due_date: '', priority: '', assigned_user_id: null, position: nextPosition(listId) };
  state.cards.push(card);
  onDone();
  renderLists();
}

function nextPosition(listId) {
  return state.cards
    .filter(c => c.list_id === listId)
    .reduce((max, c) => Math.max(max, c.position + 1), 0);
}

// 一度だけ並べ替えて position を振り直す。その後はDnDで自由に入れ替えられる
function sortList(listId, key) {
  const rank = c => PRIORITIES[c.priority]?.rank ?? 3;
  const byPriority = (a, b) => rank(a) - rank(b);
  const byDue = (a, b) => (a.due_date || '9999-99-99').localeCompare(b.due_date || '9999-99-99');
  const [first, second] = key === 'priority' ? [byPriority, byDue] : [byDue, byPriority];
  state.cards
    .filter(c => c.list_id === listId)
    .sort((a, b) => a.position - b.position)
    .sort((a, b) => first(a, b) || second(a, b))
    .forEach((c, i) => c.position = i);
  renderLists();
  showToast(key === 'priority' ? '優先度順に並べ替えました' : '期限順に並べ替えました');
}

function addList() {
  const title = $('#add-list-input').value.trim();
  if (!title) return;
  const existing = state.lists.filter(l => l.board_id === state.currentBoardId);
  state.lists.push({ id: genId(), board_id: state.currentBoardId, title, position: existing.length });
  renderLists();
}

// ===== Card Modal =====
let currentCardId = null;

function openCardModal(cardId) {
  currentCardId = cardId;
  const card = state.cards.find(c => c.id === cardId);
  const board = currentBoard();
  const boardLists = state.lists.filter(l => l.board_id === board.id);

  // Title
  $('#card-modal-title-display').textContent = card.title;
  $('#card-modal-title-input').value = card.title;
  $('#card-modal-title-display').classList.remove('hidden');
  $('#card-modal-title-input').classList.add('hidden');

  // Description
  const descText = card.description || '';
  $('#card-modal-desc-text').textContent = descText || '説明を追加...';
  $('#card-modal-desc-text').className = descText ? '' : 'desc-placeholder';
  $('#card-modal-desc-textarea').value = descText;
  $('#card-modal-desc-display').classList.remove('hidden');
  $('#card-modal-desc-edit').classList.add('hidden');

  // Due date
  $('#card-due-date').value = card.due_date || '';
  if (card.due_date && isOverdue(card.due_date)) {
    $('#overdue-badge').classList.remove('hidden');
  } else {
    $('#overdue-badge').classList.add('hidden');
  }

  // Assignee
  const assignSel = $('#card-assignee');
  const boardMemberUsers = state.boardMembers
    .filter(m => m.board_id === board.id)
    .map(m => state.users.find(u => u.id === m.user_id))
    .filter(Boolean);
  assignSel.innerHTML = `<option value="">なし</option>` +
    boardMemberUsers.map(u => `<option value="${u.id}" ${card.assigned_user_id === u.id ? 'selected' : ''}>${u.name}</option>`).join('');

  // Priority
  $('#card-priority').innerHTML = `<option value="">なし</option>` +
    Object.entries(PRIORITIES).map(([value, p]) => `<option value="${value}" ${card.priority === value ? 'selected' : ''}>${p.label}</option>`).join('');

  // List move
  const listSel = $('#card-list-move');
  listSel.innerHTML = boardLists.map(l => `<option value="${l.id}" ${card.list_id === l.id ? 'selected' : ''}>${escHtml(l.title)}</option>`).join('');

  // Comments
  renderComments(cardId);

  $('#modal-card').classList.remove('hidden');
}

function renderComments(cardId) {
  const list = $('#comments-list');
  const comments = state.comments.filter(c => c.card_id === cardId).sort((a, b) => a.created_at > b.created_at ? 1 : -1);
  list.innerHTML = comments.map(c => {
    const user = state.users.find(u => u.id === c.user_id);
    return `<div class="comment-item">
      ${makeAvatar(c.user_id, 'sm')}
      <div class="comment-body">
        <span class="comment-author">${user ? escHtml(user.name) : '不明'}</span>
        <span class="comment-date">${formatDateTime(c.created_at)}</span>
        <div class="comment-text">${escHtml(c.body)}</div>
      </div>
    </div>`;
  }).join('');
}

function setupCardModal() {
  const closeModal = () => {
    $('#modal-card').classList.add('hidden');
    renderLists();
  };
  $('#card-modal-close').addEventListener('click', closeModal);
  $('#modal-card').addEventListener('click', e => { if (e.target === $('#modal-card')) closeModal(); });

  // Title edit
  const titleDisp = $('#card-modal-title-display');
  const titleInp = $('#card-modal-title-input');
  titleDisp.addEventListener('click', () => {
    titleDisp.classList.add('hidden'); titleInp.classList.remove('hidden');
    titleInp.focus(); titleInp.select();
  });
  const saveCardTitle = () => {
    const val = titleInp.value.trim();
    const card = state.cards.find(c => c.id === currentCardId);
    if (val && card) { card.title = val; titleDisp.textContent = val; }
    else if (card) { titleInp.value = card.title; }
    titleInp.classList.add('hidden'); titleDisp.classList.remove('hidden');
  };
  titleInp.addEventListener('blur', saveCardTitle);
  titleInp.addEventListener('keydown', e => { if (isComposing(e)) return; if (e.key === 'Enter') saveCardTitle(); });

  // Description
  $('#card-modal-desc-display').addEventListener('click', () => {
    $('#card-modal-desc-display').classList.add('hidden');
    $('#card-modal-desc-edit').classList.remove('hidden');
    $('#card-modal-desc-textarea').focus();
  });
  $('#card-modal-desc-save').addEventListener('click', () => {
    const card = state.cards.find(c => c.id === currentCardId);
    const val = $('#card-modal-desc-textarea').value;
    card.description = val;
    $('#card-modal-desc-text').textContent = val || '説明を追加...';
    $('#card-modal-desc-text').className = val ? '' : 'desc-placeholder';
    $('#card-modal-desc-display').classList.remove('hidden');
    $('#card-modal-desc-edit').classList.add('hidden');
    showToast('説明を保存しました');
  });
  $('#card-modal-desc-cancel').addEventListener('click', () => {
    const card = state.cards.find(c => c.id === currentCardId);
    $('#card-modal-desc-textarea').value = card.description || '';
    $('#card-modal-desc-display').classList.remove('hidden');
    $('#card-modal-desc-edit').classList.add('hidden');
  });

  // Due date
  $('#card-due-date').addEventListener('change', () => {
    const card = state.cards.find(c => c.id === currentCardId);
    card.due_date = $('#card-due-date').value;
    if (card.due_date && isOverdue(card.due_date)) {
      $('#overdue-badge').classList.remove('hidden');
    } else { $('#overdue-badge').classList.add('hidden'); }
  });

  // Assignee
  $('#card-assignee').addEventListener('change', () => {
    const card = state.cards.find(c => c.id === currentCardId);
    card.assigned_user_id = $('#card-assignee').value || null;
  });

  // Priority
  $('#card-priority').addEventListener('change', () => {
    const card = state.cards.find(c => c.id === currentCardId);
    card.priority = $('#card-priority').value;
  });

  // List move
  $('#card-list-move').addEventListener('change', () => {
    const card = state.cards.find(c => c.id === currentCardId);
    const newListId = $('#card-list-move').value;
    if (newListId !== card.list_id) {
      card.position = nextPosition(newListId);
      card.list_id = newListId;
      showToast('カードを移動しました');
    }
  });

  // Delete
  $('#btn-delete-card').addEventListener('click', () => {
    const card = state.cards.find(c => c.id === currentCardId);
    confirm(`「${card.title}」を削除しますか？`, () => {
      state.cards = state.cards.filter(c => c.id !== card.id);
      state.comments = state.comments.filter(c => c.card_id !== card.id);
      closeModal();
      showToast('カードを削除しました');
    });
  });

  // Comment
  $('#btn-comment-post').addEventListener('click', () => {
    const body = $('#comment-input').value.trim();
    if (!body) return;
    const comment = {
      id: genId(), card_id: currentCardId, user_id: state.currentUser.id,
      body, created_at: new Date().toISOString()
    };
    state.comments.push(comment);
    $('#comment-input').value = '';
    renderComments(currentCardId);
    showToast('コメントを投稿しました');
  });
}

// ===== Board Settings Drawer =====
function openDrawer() {
  const board = currentBoard();
  $('#drawer-board-name').value = board.title;
  renderDrawerMembers();
  // Mark selected color
  $$('.color-swatch').forEach(s => {
    s.classList.toggle('selected', s.dataset.color === board.background_color);
  });
  $('#drawer-overlay').classList.remove('hidden');
  $('#drawer-overlay').classList.add('open');
  $('#drawer-settings').classList.remove('hidden');
  setTimeout(() => $('#drawer-settings').classList.add('open'), 10);
}

function closeDrawer() {
  $('#drawer-settings').classList.remove('open');
  $('#drawer-overlay').classList.remove('open');
  setTimeout(() => {
    $('#drawer-settings').classList.add('hidden');
    $('#drawer-overlay').classList.add('hidden');
  }, 300);
}

function renderDrawerMembers() {
  const board = currentBoard();
  const members = state.boardMembers.filter(m => m.board_id === board.id);
  $('#drawer-members-list').innerHTML = members.map(m => {
    const user = state.users.find(u => u.id === m.user_id);
    if (!user) return '';
    const isOwner = m.role === 'owner';
    return `<div class="member-item">
      ${makeAvatar(user.id, 'sm')}
      <div class="member-info">
        <div class="member-name">${escHtml(user.name)} ${isOwner ? '<span class="owner-badge">オーナー</span>' : ''}</div>
        <div class="member-email">${escHtml(user.email)}</div>
      </div>
      ${!isOwner && board.owner_id === state.currentUser.id ? `<button class="btn btn-ghost btn-sm" data-remove-user="${user.id}">除外</button>` : ''}
    </div>`;
  }).join('');

  $$('[data-remove-user]', $('#drawer-members-list')).forEach(btn => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.removeUser;
      confirm('このメンバーを除外しますか？', () => {
        state.boardMembers = state.boardMembers.filter(m => !(m.board_id === state.currentBoardId && m.user_id === uid));
        renderDrawerMembers();
        renderMemberAvatars();
        showToast('メンバーを除外しました');
      });
    });
  });
}

function setupDrawer() {
  $('#drawer-close').addEventListener('click', closeDrawer);
  $('#drawer-overlay').addEventListener('click', closeDrawer);

  $('#btn-save-board-name').addEventListener('click', () => {
    const val = $('#drawer-board-name').value.trim();
    if (!val) { showToast('ボード名を入力してください'); return; }
    const board = currentBoard();
    board.title = val;
    $('#board-title-display').textContent = val;
    showToast('ボード名を保存しました');
  });

  $$('.color-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      const board = currentBoard();
      board.background_color = swatch.dataset.color;
      $('#detail-header').style.borderBottomColor = board.background_color;
      $$('.color-swatch').forEach(s => s.classList.remove('selected'));
      swatch.classList.add('selected');
    });
  });

  $('#btn-invite-member').addEventListener('click', () => {
    const email = $('#drawer-invite-email').value.trim();
    if (!email) return;
    const user = state.users.find(u => u.email === email);
    if (!user) { showToast('該当するユーザーが見つかりません'); return; }
    const already = state.boardMembers.some(m => m.board_id === state.currentBoardId && m.user_id === user.id);
    if (already) { showToast('すでにメンバーです'); return; }
    state.boardMembers.push({ board_id: state.currentBoardId, user_id: user.id, role: 'member' });
    $('#drawer-invite-email').value = '';
    renderDrawerMembers();
    renderMemberAvatars();
    showToast(`${user.name} を招待しました`);
  });

  $('#btn-delete-board').addEventListener('click', () => {
    const board = currentBoard();
    confirm(`「${board.title}」を削除しますか？この操作は取り消せません。`, () => {
      state.boards = state.boards.filter(b => b.id !== board.id);
      state.boardMembers = state.boardMembers.filter(m => m.board_id !== board.id);
      state.lists.filter(l => l.board_id === board.id).forEach(l => {
        state.cards = state.cards.filter(c => c.list_id !== l.id);
      });
      state.lists = state.lists.filter(l => l.board_id !== board.id);
      closeDrawer();
      showToast('ボードを削除しました');
      goBoards();
    });
  });
}

// ===== Profile Modal =====
function openProfileModal() {
  const u = state.currentUser;
  $('#profile-name').value = u.name;
  $('#profile-name-err').textContent = '';
  const av = $('#profile-avatar-display');
  av.style.background = avatarColor(u.id);
  av.textContent = initials(u.name);
  $('#pw-current').value = '';
  $('#pw-new').value = '';
  $('#pw-confirm').value = '';
  ['pw-current-err','pw-new-err','pw-confirm-err'].forEach(id => $(`#${id}`).textContent = '');
  $('#modal-profile').classList.remove('hidden');
}

function setupProfile() {
  const close = () => $('#modal-profile').classList.add('hidden');
  $('#profile-modal-close').addEventListener('click', close);
  $('#modal-profile').addEventListener('click', e => { if (e.target === $('#modal-profile')) close(); });

  $('#btn-save-profile').addEventListener('click', () => {
    const name = $('#profile-name').value.trim();
    if (!name) { $('#profile-name-err').textContent = '表示名を入力してください'; return; }
    state.currentUser.name = name;
    state.users.find(u => u.id === state.currentUser.id).name = name;
    renderBoardsHeader();
    close();
    showToast('プロフィールを保存しました');
  });

  $('#btn-change-pw').addEventListener('click', () => {
    const cur = $('#pw-current').value;
    const nw = $('#pw-new').value;
    const conf = $('#pw-confirm').value;
    let valid = true;
    if (!cur) { $('#pw-current-err').textContent = '現在のパスワードを入力してください'; valid = false; } else { $('#pw-current-err').textContent = ''; }
    if (nw.length < 8) { $('#pw-new-err').textContent = 'パスワードは8文字以上で入力してください'; valid = false; } else { $('#pw-new-err').textContent = ''; }
    if (nw !== conf) { $('#pw-confirm-err').textContent = 'パスワードが一致しません'; valid = false; } else { $('#pw-confirm-err').textContent = ''; }
    if (!valid) return;
    close();
    showToast('パスワードを変更しました');
  });

  $('#btn-delete-account').addEventListener('click', () => {
    confirm('アカウントを削除しますか？この操作は取り消せません。', () => {
      state.currentUser = null;
      close();
      showScreen('screen-auth');
    });
  });
}

// ===== Drag & Drop =====
function setupListDnD(col) {
  // Card DnD（移動先の判定は setupListsWrapDnD でボード全体を対象に行う）
  col.querySelectorAll('.card-item').forEach(card => {
    card.addEventListener('dragstart', e => {
      dragCard = { cardId: card.dataset.cardId };
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', card.dataset.cardId);
    });
    card.addEventListener('dragend', () => {
      // ここに来るのはドロップされなかった場合（画面外で離す、Esc）。元の並びに戻す
      if (!dragCard) return;
      dragCard = null;
      renderLists();
    });
  });

  // List DnD
  const header = col.querySelector('.list-header');
  col.addEventListener('dragstart', e => {
    if (e.target === col) {
      dragList = col.dataset.listId;
      col.classList.add('dragging-list');
      e.dataTransfer.effectAllowed = 'move';
    }
  });
  header.addEventListener('mousedown', () => { col.setAttribute('draggable', 'true'); });
  col.addEventListener('dragend', () => {
    col.classList.remove('dragging-list');
    dragList = null;
  });
}

function getDragAfterElement(container, y) {
  return [...container.querySelectorAll('.card-item:not(.dragging)')].find(el => {
    const box = el.getBoundingClientRect();
    return y < box.top + box.height / 2;
  }) || null;
}

// 横位置がいちばん近いリスト。列の上下の余白や、列と列の隙間でも移動先が決まる
function getNearestList(container, x) {
  const distance = el => {
    const box = el.getBoundingClientRect();
    return Math.max(box.left - x, 0, x - box.right);
  };
  return [...container.querySelectorAll('.list-col')]
    .reduce((best, el) => (!best || distance(el) < distance(best) ? el : best), null);
}

// ドラッグ中のカードそのものを移動先へ差し込む。見えている並びがそのまま結果になる
function previewCardMove(wrap, x, y) {
  const col = getNearestList(wrap, x);
  const card = wrap.querySelector('.card-item.dragging');
  if (!col || !card) return;
  const cardsList = col.querySelector('.cards-list');
  const afterEl = getDragAfterElement(cardsList, y);
  if (card.parentElement !== cardsList || card.nextElementSibling !== afterEl) {
    cardsList.insertBefore(card, afterEl);
  }
  $$('.list-col', wrap).forEach(c => c.classList.toggle('drag-over', c === col));
}

// 画面上の並びを state に反映する
function commitCardMove(wrap) {
  const card = wrap.querySelector('.card-item.dragging');
  if (card) {
    const cardsList = card.closest('.cards-list');
    $$('.card-item', cardsList).forEach((el, i) => {
      const c = state.cards.find(c => c.id === el.dataset.cardId);
      c.list_id = cardsList.dataset.listId;
      c.position = i;
    });
  }
  dragCard = null;
  renderLists();
}

function setupListsWrapDnD() {
  const wrap = $('#lists-wrap');
  wrap.addEventListener('dragover', e => {
    e.preventDefault();
    if (dragCard) { previewCardMove(wrap, e.clientX, e.clientY); return; }
    if (!dragList) return;
    const afterEl = getDragAfterList(wrap, e.clientX);
    const draggingEl = wrap.querySelector(`.list-col[data-list-id="${dragList}"]`);
    if (afterEl) wrap.insertBefore(draggingEl, afterEl);
    else {
      const addCol = wrap.querySelector('.add-list-col');
      wrap.insertBefore(draggingEl, addCol);
    }
  });
  wrap.addEventListener('drop', e => {
    e.preventDefault();
    if (dragCard) { commitCardMove(wrap); return; }
    if (!dragList) return;
    const cols = [...wrap.querySelectorAll('.list-col')];
    cols.forEach((col, i) => {
      const list = state.lists.find(l => l.id === col.dataset.listId);
      if (list) list.position = i;
    });
    dragList = null;
  });
}

function getDragAfterList(container, x) {
  const els = [...container.querySelectorAll('.list-col:not(.dragging-list)')];
  return els.reduce((closest, el) => {
    const box = el.getBoundingClientRect();
    const offset = x - box.left - box.width / 2;
    if (offset < 0 && offset > closest.offset) return { offset, element: el };
    return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// ===== HTML Escape =====
function escHtml(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ===== Feature Flags の反映 =====
function applyFeatures() {
  $('#header-user-menu').classList.toggle('hidden', !FEATURES.login);
  $('#board-member-avatars').classList.toggle('hidden', !FEATURES.invite);
  $('#drawer-members-section').classList.toggle('hidden', !FEATURES.invite);
  $('#card-assignee-field').classList.toggle('hidden', !FEATURES.invite);

  // 招待がなければ他アカウントは登場しない
  if (!FEATURES.invite) {
    state.boardMembers = state.boardMembers.filter(m => m.role === 'owner');
    state.comments = state.comments.filter(c => c.user_id === 'u1');
    state.cards.forEach(c => c.assigned_user_id = null);
  }

  // ログインがなければ固定の1ユーザーとして、ボード一覧から始める
  if (!FEATURES.login) {
    state.currentUser = state.users[0];
    goBoards();
  } else {
    showScreen('screen-auth');
  }
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  setupAuth();
  setupBoards();
  setupDetailHeader();
  setupCardModal();
  setupDrawer();
  setupProfile();
  setupListsWrapDnD();
  applyFeatures();

  // Keyboard close for modals
  document.addEventListener('keydown', e => {
      if (isComposing(e)) return;
    if (e.key === 'Escape') {
      if (!$('#modal-card').classList.contains('hidden')) {
        $('#modal-card').classList.add('hidden');
        renderLists();
      }
      if (!$('#modal-new-board').classList.contains('hidden')) $('#modal-new-board').classList.add('hidden');
      if (!$('#modal-profile').classList.contains('hidden')) $('#modal-profile').classList.add('hidden');
      if ($('#drawer-settings').classList.contains('open')) closeDrawer();
    }
  });
});
