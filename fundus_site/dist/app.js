(function () {
  'use strict';
  const url = 'https://ercwkzcowsenntmzlcqk.supabase.co';
  const apikey = 'sb_publishable_xEp8BK3EPNfCHvQw0K8qWQ_vNYKhUAb';
  const api = url + '/functions/v1/make-server-3f69e9c8';
  let user = null;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function toast(msg, err) {
    const d = document.createElement('div');
    if (err) d.className = 'err';
    d.textContent = msg; $('#toast').appendChild(d);
    setTimeout(() => d.remove(), 4000);
  }

  // Background orbs
  $('#bg').innerHTML = [[10, 20, 600], [70, 60, 500], [40, 80, 400], [85, 10, 350]]
    .map(([x, y, s], i) => `<div class="orb" style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;animation-delay:${i * 1.5}s;animation-duration:${14 + i * 3}s"></div>`).join('');

  // Ticker (static sample data, same as original)
  const quotes = [['EUR/USD', '1.0842', '+0.12%', 1], ['GBP/USD', '1.2731', '+0.08%', 1], ['USD/JPY', '149.62', '-0.21%', 0], ['XAU/USD', '2,384.50', '+0.64%', 1], ['BTC/USD', '67,214', '+2.35%', 1], ['ETH/USD', '3,412', '+1.18%', 1], ['US30', '38,912', '-0.14%', 0], ['NAS100', '17,845', '+0.47%', 1], ['WTI/USD', '78.34', '-0.32%', 0], ['AUD/USD', '0.6512', '+0.05%', 1]];
  const row = quotes.map(([s, p, c, u]) => `<div class="ti"><b style="color:#d1d5db">${s}</b><b>${p}</b><span class="${u ? 'up' : 'dn'}">${u ? '▲' : '▼'} ${c}</span></div>`).join('');
  $('#ticker').innerHTML = row + row;

  // Pricing
  const plans = [['$10K', 155, '$10,000', '80%'], ['$25K', 275, '$25,000', '80%'], ['$50K', 425, '$50,000', '80%', 1], ['$100K', 575, '$100,000', '80%'], ['$200K', '1,275', '$200,000', '90%']];
  $('#plans').innerHTML = plans.map(([n, f, b, s, pop], index) => `
    <div class="plan glass${pop ? ' pop' : ''}">
      ${pop ? '<div class="tag">Most Popular</div>' : ''}
      <h3>${n}</h3><small>${b} Account</small>
      <div class="fee"><p>One-time fee</p><b>$${f}</b><span class="red" style="font-size:.75rem">Refunded at first payout</span></div>
      <p>Account Balance</p><b>${b}</b><p>Your Profit Share</p><b class="red">${s}</b>
      <button data-plan="${index}">Start Now</button>
    </div>`).join('');
  const mq = plans.map(([n, f, , , pop]) => `<span class="${pop ? 'hot' : ''}">${pop ? '🔥 ' : ''}${n} ACCOUNT — $${f} <i style="opacity:.2;margin-left:1rem">•</i></span>`)
    .concat(['UP TO 90% PROFIT SPLIT', 'REFUNDABLE FEE AT FIRST PAYOUT'].map(t => `<span>${t} <i style="opacity:.2;margin-left:1rem">•</i></span>`)).join('');
  $('#marq').innerHTML = mq + mq;

  // Auth UI
  function renderAuth() {
    const name = user && String(user.user_metadata?.full_name || user.user_metadata?.name || user.email.split('@')[0]);
    const ini = user ? (name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() || '?') : '';
    $('#auth').innerHTML = user
      ? `<button class="btn ghost" id="ubtn"><span class="avatar">${esc(ini)}</span> ${esc(name)} ▾</button>
         <div id="umenu"><div style="padding:.75rem 1rem;border-bottom:1px solid rgba(255,255,255,.07);font-size:.75rem;color:#6b7280">${esc(user.email)}</div><button data-logout>Sign out</button></div>`
      : `<button class="btn ghost" data-open="m-login">Login</button><button class="btn" data-open="m-register">Get Started</button>`;
    $('#mobile').innerHTML = $('.links').innerHTML + (user
      ? `<button class="btn ghost" data-logout>Sign out (${esc(user.email)})</button>`
      : `<button class="btn ghost" data-open="m-login">Login</button><button class="btn" data-open="m-register">Get Started</button>`);
    const ub = $('#ubtn');
    if (!ub) return;
    ub.onclick = () => $('#umenu').classList.toggle('open');
    const avatar = user.user_metadata?.avatar_url;
    if (typeof avatar === 'string' && avatar.startsWith('https://')) {
      const image = new Image();
      image.className = 'avatar';
      image.alt = ini;
      image.referrerPolicy = 'no-referrer';
      image.onload = () => ub.querySelector('.avatar').replaceWith(image);
      image.src = avatar;
    }
  }


  let auth, token, view, pendingSale, challenge;
  let roleVersion = 0;
  let inboxTimer, inboxVersion = 0, sessions = [], pending = new Set();
  let thread, chatTimer;

  function closeDialogs() {
    $$('.modal.open').forEach(modal => {
      modal.classList.remove('open');
      modal.querySelector('form').reset();
    });
    $('#reg-form').hidden = false;
    $('#reg-ok').hidden = true;
  }

  function openDialog(id) {
    closeDialogs();
    const modal = document.getElementById(id);
    modal.classList.add('open');
    modal.querySelector('input,select').focus();
  }

  function showPlan(index) {
    const [, fee, balance, split] = plans[index];
    challenge = balance + ' Account ($' + fee + ')';
    $('#plan-title').textContent = balance + ' Account';
    $('#plan-info').textContent = `One-time fee: $${fee}. Reach 10% in Phase 1 and 5% in Phase 2 to trade your ${balance} funded account and keep ${split} of your profits. No time limits. Weekend holding allowed.`;
    $('#other').hidden = true;
    $('#other').required = false;
    openDialog('details');
  }

  $('#payment-method').onchange = event => {
    const custom = event.target.value === 'Other';
    $('#other').hidden = !custom;
    $('#other').required = custom;
  };

  $('#payment').onsubmit = event => {
    event.preventDefault();
    const method = $('#payment-method').value;
    const paymentMethod = method === 'Other' ? $('#other').value.trim() : method;
    if (!paymentMethod) return toast('Enter a payment method.', true);
    const context = { channel: 'sales', challenge, paymentMethod };
    closeDialogs();
    if (user) return openChat(user.email, context);
    pendingSale = context;
    openDialog('m-register');
  };

  document.addEventListener('click', event => {
    const target = event.target;
    if (target.closest('#burger')) return $('#mobile').classList.toggle('open');
    $('#mobile').classList.remove('open');
    if (!target.closest('#ubtn')) $('#umenu')?.classList.remove('open');
    if (target.closest('[data-logout]')) return logout();
    if (target.closest('[data-close]') || target.matches('.modal')) return closeDialogs();
    const button = target.closest('button');
    if (!button || view !== 'customer') return;
    const data = button.dataset;
    if (data.open || data.switch) openDialog(data.open || data.switch);
    if (data.plan !== undefined) showPlan(data.plan);
    if (button.hasAttribute('data-start')) {
      if (user) openChat(user.email, { channel: 'support' });
      else openDialog('m-register');
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDialogs();
  });

  for (const form of $$('#f-login, #f-register')) {
    form.onsubmit = async event => {
      event.preventDefault();
      const signup = form.id === 'f-register';
      const { email, password, confirm } = Object.fromEntries(new FormData(form));
      if (signup && password !== confirm) return toast('Passwords do not match', true);
      if (signup && password.length < 6) return toast('Password must be at least 6 characters', true);
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        const { data, error } = signup
          ? await auth.signUp({ email, password })
          : await auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (signup && !data.session) {
          $('#reg-email').textContent = email;
          $('#reg-form').hidden = true;
          $('#reg-ok').hidden = false;
          form.reset();
        } else {
          closeDialogs();
          if (!signup) toast('Welcome back!');
        }
      } catch (error) {
        toast(error.message, true);
      } finally {
        button.disabled = false;
      }
    };
  }

  async function logout() {
    try {
      const { error } = await auth.signOut();
      if (error) throw error;
    } catch (error) {
      toast(error.message, true);
    }
  }

  // Only /admin/access may interpret a 403 as a normal customer session.
  async function request(path, body) {
    const jwt = token;
    if (!jwt) throw new Error('Please sign in again.');
    const response = await fetch(api + path, {
      headers: { apikey, Authorization: 'Bearer ' + jwt, 'Content-Type': 'application/json' },
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined
    });
    if (path === '/admin/access' && response.status === 403) return { allowed: false };
    if (!response.ok) {
      if (view === 'admin' && token === jwt && [401, 403].includes(response.status)) {
        showView('blocked');
        void logout();
      }
      throw new Error('Service unavailable (HTTP ' + response.status + '). Please retry.');
    }
    return response.json();
  }

  function showView(next) {
    if (view === next) return;
    closeDialogs();
    closeChat();
    clearInterval(inboxTimer);
    inboxVersion++;
    sessions = [];
    pending.clear();
    $('#list').replaceChildren();
    $('#search').value = '';
    $('#inbox-error').textContent = '';
    for (const metric of $$('.metrics b')) metric.textContent = '–';
    view = next;
    for (const page of $$('#customer, #admin, #blocked')) page.hidden = page.id !== next;
    if (view === 'admin') {
      pendingSale = null;
      refreshInbox();
      inboxTimer = setInterval(refreshInbox, 8000);
    }
  }

  async function updateSession(session) {
    const version = ++roleVersion;
    const account = session?.user ?? null;
    // A token refresh must not discard an open conversation or draft.
    if (user?.id !== account?.id || user?.email !== account?.email) {
      if (user) pendingSale = null;
      showView('loading');
    }
    user = account;
    token = session?.access_token;
    try {
      if (user) {
        const { allowed } = await request('/admin/access');
        if (version !== roleVersion) return;
        if (allowed === true) return showView('admin');
        if (allowed !== false) throw new Error('Invalid role response');
      }
      showView('customer');
      renderAuth();
      $('#support').hidden = !user;
      if (user && pendingSale) {
        openChat(user.email, pendingSale);
        pendingSale = null;
      }
    } catch {
      if (version === roleVersion) showView('blocked');
    }
  }

  function drawInbox() {
    const filter = $('#search').value.trim().toLowerCase();
    const rows = sessions.filter(email => email.toLowerCase().includes(filter)).map(email => {
      const button = document.createElement('button');
      button.className = 'sess';
      button.classList.toggle('new', pending.has(email));
      button.classList.toggle('on', thread?.email === email);
      button.textContent = (pending.has(email) ? '● Needs reply · ' : '') + email;
      button.onclick = async () => {
        openChat(email);
        const selected = thread;
        drawInbox();
        try {
          await request('/chat/read', { userEmail: email });
          if (thread === selected) refreshInbox();
        } catch (error) {
          if (thread === selected) toast(error.message, true);
        }
      };
      return button;
    });
    $('#list').replaceChildren(...rows);
    if (!rows.length) $('#list').textContent = filter ? 'No matches' : 'No customer chats yet';
  }

  async function refreshInbox() {
    const version = ++inboxVersion;
    try {
      const [list, stats] = await Promise.all([request('/chat/sessions'), request('/admin/stats')]);
      if (version !== inboxVersion) return;
      sessions = list.sessions;
      pending = new Set(list.pending);
      $('#count').textContent = sessions.length;
      $('#pending').textContent = pending.size;
      $('#total').textContent = stats.totalMessages;
      $('#inbox-error').textContent = '';
      drawInbox();
    } catch (error) {
      if (version === inboxVersion) $('#inbox-error').textContent = error.message;
    }
  }
  $('#refresh').onclick = refreshInbox;
  $('#search').oninput = drawInbox;

  function closeChat() {
    clearInterval(chatTimer);
    thread = null;
    $('#chat').classList.remove('open');
    $('#messages').replaceChildren();
    $('#who').textContent = $('#context').textContent = $('#chat-error').textContent = '';
    $('#draft').value = '';
    $('#empty').hidden = false;
  }
  $('#close-chat').onclick = closeChat;

  function displayContext(context) {
    const box = $('#context');
    box.hidden = context?.channel !== 'sales';
    box.textContent = box.hidden ? '' : 'Sales request · ' + context.challenge + ' · ' + context.paymentMethod;
  }

  function openChat(email, context) {
    closeChat();
    thread = { email, context, version: 0, admin: view === 'admin' };
    const sales = context?.channel === 'sales';
    const chat = $('#chat');
    (thread.admin ? $('#workspace') : document.body).append(chat);
    $('#empty').hidden = true;
    $('#who').textContent = thread.admin ? email : sales ? 'Chat with Sales' : 'FundusEC Support';
    $('#draft').placeholder = thread.admin ? 'Reply to ' + email + '…' : 'Type your message...';
    $('#draft').disabled = $('#chat-form button').disabled = false;
    displayContext(context);
    chat.classList.add('open');
    $('#draft').focus();
    loadMessages();
    chatTimer = setInterval(loadMessages, 4000);
  }

  async function loadMessages() {
    const current = thread;
    if (current.sending) return;
    const version = ++current.version;
    try {
      const { messages } = await request('/chat/messages/' + encodeURIComponent(current.email));
      if (thread !== current || version !== current.version) return;
      $('#chat-error').textContent = '';
      const snapshot = JSON.stringify(messages);
      if (snapshot === current.snapshot) return;
      current.snapshot = snapshot;
      if (current.admin) displayContext(messages.slice().reverse().find(m => m.context)?.context);
      const box = $('#messages');
      box.replaceChildren();
      if (!messages.length) {
        box.textContent = current.admin ? 'No messages yet.' : current.context.channel === 'sales'
          ? 'Send a message to share your challenge and payment preference with our sales team.'
          : 'Hi! Welcome to FundusEC. How can we help you today?';
      }
      for (const message of messages) {
        const bubble = document.createElement('div');
        const agent = message.sender === 'agent';
        bubble.className = 'm' + (agent === current.admin ? ' me' : '');
        bubble.textContent = message.text;
        const label = document.createElement('small');
        const time = new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        label.textContent = (agent ? 'Sales team' : current.admin ? 'Customer' : 'You') + ' — ' + time;
        bubble.append(label);
        box.append(bubble);
      }
      box.scrollTop = box.scrollHeight;
    } catch (error) {
      if (thread === current && version === current.version) $('#chat-error').textContent = error.message;
    }
  }

  $('#chat-form').onsubmit = async event => {
    event.preventDefault();
    const input = $('#draft');
    const text = input.value.trim();
    const current = thread;
    if (!current || !text || input.disabled) return;
    input.disabled = $('#chat-form button').disabled = true;
    current.sending = true;
    current.version++;
    const preview = document.createElement('div');
    preview.className = 'm me';
    preview.textContent = text;
    const box = $('#messages');
    box.append(preview);
    box.scrollTop = box.scrollHeight;
    input.value = '';
    try {
      if (current.admin) await request('/chat/reply', { userEmail: current.email, text });
      else await request('/chat/send', { text, context: current.context });
      if (thread !== current) return;
      current.snapshot = null;
      if (current.admin) refreshInbox();
    } catch (error) {
      preview.remove();
      if (thread === current) {
        input.value = text;
        toast(error.message, true);
      }
    } finally {
      if (thread === current) {
        current.sending = false;
        loadMessages();
        input.disabled = $('#chat-form button').disabled = false;
        input.focus();
      }
    }
  };

  async function initialize() {
    const callback = new URL(location.href);
    const code = callback.searchParams.get('code');
    // Handle explicit code callbacks once; allow the SDK to detect implicit links.
    auth = window.supabase.createClient(url, apikey, {
      auth: { detectSessionInUrl: !code, persistSession: true, autoRefreshToken: true }
    }).auth;
    if (code) {
      const { error } = await auth.exchangeCodeForSession(code);
      callback.searchParams.delete('code');
      history.replaceState(null, '', callback);
      if (error) toast(error.message, true);
    }
    // INITIAL_SESSION restores persisted logins; later events include token refreshes.
    auth.onAuthStateChange((_event, session) => { void updateSession(session); });
  }
  initialize().catch(() => showView('blocked'));
})();
