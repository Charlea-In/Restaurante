/* ============================================================
   Casa Lucía · prototipo navegable
   Sin dependencias. Estado en localStorage, sincronizado entre
   pestañas con BroadcastChannel.
   ============================================================ */

(() => {
  'use strict';

  const KEY = 'casa-lucia-proto-v1';
  const VERSION = 1;

  /* ---------------- Menú ---------------- */
  const MENU = [
    { id: 'm1',  cat: 'Entradas', name: 'Yuca con chicharrón', desc: 'Yuca crujiente, chicharrón, curtido y salsa de la casa.', price: 650,  tone: 'a' },
    { id: 'm2',  cat: 'Entradas', name: 'Pupusas de queso (3)', desc: 'Maíz nixtamalizado, queso fresco y curtido.', price: 375,  tone: 'b' },
    { id: 'm3',  cat: 'Entradas', name: 'Nachos de la casa', desc: 'Frijol, queso fundido, jalapeño y crema.', price: 700,  tone: 'c' },
    { id: 'm4',  cat: 'Entradas', name: 'Sopa de tortilla', desc: 'Caldo de tomate, aguacate y tiras de tortilla.', price: 550,  tone: 'd' },

    { id: 'm5',  cat: 'Platos fuertes', name: 'Churrasco', desc: 'Corte de res a la parrilla, chimichurri y guarnición.', price: 1800, tone: 'a',
      mods: [{ name: 'Término', required: true, options: [{ name: 'Rojo', delta: 0 }, { name: 'Medio', delta: 0 }, { name: 'Bien cocido', delta: 0 }] },
             { name: 'Extras', required: false, options: [{ name: 'Chimichurri extra', delta: 75 }, { name: 'Aguacate', delta: 125 }] }] },
    { id: 'm6',  cat: 'Platos fuertes', name: 'Pollo a la plancha', desc: 'Pechuga marinada con limón y hierbas.', price: 1250, tone: 'b',
      mods: [{ name: 'Acompañamiento', required: true, options: [{ name: 'Papas fritas', delta: 0 }, { name: 'Ensalada', delta: 0 }, { name: 'Puré', delta: 0 }] }] },
    { id: 'm7',  cat: 'Platos fuertes', name: 'Carne asada', desc: 'Con chorizo, frijoles y tortillas recién hechas.', price: 1500, tone: 'c',
      mods: [{ name: 'Término', required: true, options: [{ name: 'Rojo', delta: 0 }, { name: 'Medio', delta: 0 }, { name: 'Bien cocido', delta: 0 }] }] },
    { id: 'm8',  cat: 'Platos fuertes', name: 'Pasta alfredo', desc: 'Fettuccine en crema de parmesano.', price: 1100, tone: 'd',
      mods: [{ name: 'Proteína', required: true, options: [{ name: 'Pollo', delta: 0 }, { name: 'Camarones', delta: 300 }, { name: 'Vegetariana', delta: 0 }] }] },
    { id: 'm9',  cat: 'Platos fuertes', name: 'Hamburguesa clásica', desc: 'Carne 180 g, queso cheddar, lechuga y papas.', price: 950,  tone: 'a',
      mods: [{ name: 'Término', required: true, options: [{ name: 'Medio', delta: 0 }, { name: 'Bien cocido', delta: 0 }] },
             { name: 'Extras', required: false, options: [{ name: 'Tocino', delta: 150 }, { name: 'Huevo', delta: 100 }, { name: 'Aguacate', delta: 125 }] }] },
    { id: 'm10', cat: 'Platos fuertes', name: 'Salmón al limón', desc: 'Salmón sellado, vegetales al vapor y mantequilla.', price: 1650, tone: 'b' },

    { id: 'm11', cat: 'Bebidas', name: 'Horchata', desc: 'De morro, canela y un toque de vainilla.', price: 250, tone: 'c',
      mods: [{ name: 'Tamaño', required: true, options: [{ name: 'Normal', delta: 0 }, { name: 'Grande', delta: 75 }] }] },
    { id: 'm12', cat: 'Bebidas', name: 'Limonada de coco', desc: 'Limón fresco, crema de coco y hielo.', price: 275, tone: 'd',
      mods: [{ name: 'Tamaño', required: true, options: [{ name: 'Normal', delta: 0 }, { name: 'Grande', delta: 75 }] }] },
    { id: 'm13', cat: 'Bebidas', name: 'Café de olla', desc: 'Con canela y piloncillo.', price: 175, tone: 'a' },
    { id: 'm14', cat: 'Bebidas', name: 'Cerveza artesanal', desc: 'Rubia local, 355 ml.', price: 350, tone: 'b' },

    { id: 'm15', cat: 'Postres', name: 'Tres leches', desc: 'Bizcocho húmedo con canela.', price: 450, tone: 'd' },
    { id: 'm16', cat: 'Postres', name: 'Flan de café', desc: 'Caramelo suave y crema batida.', price: 375, tone: 'c' }
  ];

  const CATS = ['Todos', 'Entradas', 'Platos fuertes', 'Bebidas', 'Postres'];

  const STATUS = {
    draft:           { label: 'Borrador',   tone: 'muted' },
    submitted:       { label: 'Por confirmar', tone: 'pending' },
    confirmed:       { label: 'En cocina',   tone: 'info' },
    in_kitchen:      { label: 'Preparando', tone: 'info' },
    partially_ready: { label: 'Parcial',     tone: 'pending' },
    ready:           { label: 'Listo',       tone: 'ready' },
    served:          { label: 'Servido',     tone: 'done' },
    paid:            { label: 'Pagado',      tone: 'done' },
    closed:          { label: 'Cerrado',     tone: 'done' },
    rejected:        { label: 'Rechazado',   tone: 'danger' },
    cancelled:       { label: 'Cancelado',   tone: 'danger' }
  };

  /* ---------------- Helpers ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const money = (c) => '$' + (c / 100).toFixed(2);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const uid = () => Math.random().toString(36).slice(2, 10);
  const now = () => Date.now();
  const initials = (name) => name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const time = (ts) => new Date(ts).toLocaleTimeString('es-SV', { hour: '2-digit', minute: '2-digit' });

  function elapsed(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(s / 60);
    if (m < 60) return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    const h = Math.floor(m / 60);
    return h + ':' + String(m % 60).padStart(2, '0') + ' h';
  }
  function ageLevel(ms) {
    const m = ms / 60000;
    if (m >= 20) return 'late';
    if (m >= 10) return 'warn';
    return '';
  }

  /* ---------------- Estado ---------------- */
  function seedState() {
    const t = now();
    const menu = MENU.map(m => ({ ...m, available: true }));
    const tables = Array.from({ length: 12 }, (_, i) => ({
      number: i + 1,
      seats: [2, 4, 4, 6, 2, 4][i % 6]
    }));

    const sessions = [2, 4, 6, 9].map((n, i) => ({
      id: 's' + (i + 1), table: n, guests: [2, 3, 4, 2, 6][i],
      waiter: 'Ana', openedAt: t - (120 - i * 15) * 60000, closedAt: null
    }));

    let num = 101;
    const orders = [];
    const mk = (table, status, minsAgo, spec, source = 'waiter', guestCount = 2) => {
      const created = t - minsAgo * 60000;
      const items = spec.map(([itemId, qty, mods, note], idx) => {
        const dish = menu.find(m => m.id === itemId);
        return {
          key: 'i' + idx, itemId, name: dish.name, price: dish.price, qty,
          mods: mods || [], note: note || '', station: 'kitchen',
          status: status === 'paid' ? 'served' : status === 'served' ? 'served'
            : status === 'ready' ? 'ready' : status === 'in_kitchen' ? 'preparing' : 'pending',
          startedAt: ['in_kitchen', 'ready', 'served', 'paid'].includes(status) ? created + 60000 : null,
          readyAt: ['ready', 'served', 'paid'].includes(status) ? created + 8 * 60000 : null
        };
      });
      const o = {
        id: 'o' + num, number: num++, table, guests: guestCount, status, source,
        sessionId: (sessions.find(s => s.table === table) || {}).id || null,
        createdAt: created, confirmedAt: created + 30000,
        readyAt: ['ready', 'served', 'paid'].includes(status) ? created + 9 * 60000 : null,
        servedAt: ['served', 'paid'].includes(status) ? created + 11 * 60000 : null,
        note: '', items
      };
      orders.push(o);
    };

    mk(3, 'paid', 420, [['m5', 1, [{ name: 'Medio', delta: 0 }]], ['m11', 2, [{ name: 'Normal', delta: 0 }]]], 'waiter', 2);
    mk(5, 'paid', 360, [['m9', 2, [{ name: 'Bien cocido', delta: 0 }, { name: 'Tocino', delta: 150 }]], ['m14', 2, []]], 'waiter', 4);
    mk(8, 'paid', 300, [['m2', 3, []], ['m13', 2, []]], 'waiter', 3);
    mk(1, 'paid', 240, [['m6', 2, [{ name: 'Ensalada', delta: 0 }]], ['m12', 2, [{ name: 'Grande', delta: 75 }]]], 'waiter', 4);
    mk(10, 'paid', 180, [['m7', 1, [{ name: 'Rojo', delta: 0 }]], ['m15', 2, []]], 'waiter', 2);
    mk(7, 'paid', 110, [['m10', 2, []], ['m14', 3, []]], 'customer', 5);
    mk(11, 'paid', 55, [['m3', 1, []], ['m11', 2, [{ name: 'Grande', delta: 75 }]]], 'waiter', 6);

    mk(4, 'submitted', 4, [['m1', 1, []], ['m5', 1, [{ name: 'Medio', delta: 0 }], 'Sin chimichurri']], 'customer', 2);
    mk(2, 'in_kitchen', 9, [['m2', 4, []], ['m11', 2, [{ name: 'Normal', delta: 0 }]]], 'waiter', 3);
    mk(9, 'ready', 14, [['m9', 1, [{ name: 'Medio', delta: 0 }]], ['m12', 1, [{ name: 'Normal', delta: 0 }]]], 'waiter', 2);
    mk(6, 'confirmed', 1, [['m8', 1, [{ name: 'Camarones', delta: 300 }]], ['m4', 2, []]], 'waiter', 4);

    // Ajuste del pedido en cocina: un plato ya salió
    const prep = orders.find(o => o.status === 'in_kitchen');
    if (prep) prep.items[0].status = 'ready';

    return {
      version: VERSION,
      theme: 'light',
      menu,
      tables,
      sessions,
      orders,
      reservations: [
        { id: uid(), name: 'Familia Rivas', phone: '7000-1122', party: 4, at: t + 45 * 60000, status: 'confirmed' },
        { id: uid(), name: 'Carlos M.', phone: '7111-2233', party: 2, at: t + 90 * 60000, status: 'requested' },
        { id: uid(), name: 'Mesa de trabajo', phone: '7222-3344', party: 6, at: t + 150 * 60000, status: 'requested' }
      ],
      staff: [
        { code: 'M-014', name: 'Ana', role: 'Mesera' },
        { code: 'M-021', name: 'Luis', role: 'Mesero' },
        { code: 'C-01', name: 'Cocina', role: 'Cocina' }
      ],
      counter: num
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return s && s.version === VERSION ? s : null;
    } catch { return null; }
  }

  let state = loadState() || seedState();

  const ui = {
    route: 'public',
    category: 'Todos',
    cart: [],
    waiterCart: [],
    waiterTable: null,
    sheet: null,
    pin: '',
    authed: sessionStorage.getItem('cl-waiter') === '1',
    tab: 'all'
  };

  /* ---------------- Sincronización ---------------- */
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('casa-lucia-demo') : null;

  function persist() {
    localStorage.setItem(KEY, JSON.stringify(state));
    if (channel) channel.postMessage('sync');
  }

  function reset() {
    state = seedState();
    ui.cart = [];
    ui.waiterCart = [];
    ui.sheet = null;
    persist();
    render();
    toast('Demo reiniciada');
  }

  if (channel) channel.onmessage = () => {
    const fresh = loadState();
    if (fresh) { state = fresh; render(); }
  };
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return;
    const fresh = loadState();
    if (fresh) { state = fresh; render(); }
  });

  /* ---------------- Dominio ---------------- */
  const dishById = (id) => state.menu.find(m => m.id === id);
  const orderSubtotal = (o) => o.items.reduce((sum, it) => {
    const extras = (it.mods || []).reduce((s, m) => s + (m.delta || 0), 0);
    return sum + (it.price + extras) * it.qty;
  }, 0);

  function openSession(table, guests = 2) {
    let s = state.sessions.find(x => x.table === table && !x.closedAt);
    if (!s) {
      s = { id: 's' + uid(), table, guests, waiter: 'Ana', openedAt: now(), closedAt: null };
      state.sessions.push(s);
    }
    return s;
  }

  function activeSession(table) {
    return state.sessions.find(x => x.table === table && !x.closedAt) || null;
  }

  function tableOrders(table) {
    return state.orders.filter(o => o.table === table && !['paid', 'closed', 'rejected', 'cancelled'].includes(o.status));
  }

  function tableState(table) {
    const orders = tableOrders(table);
    if (orders.some(o => o.status === 'submitted')) return 'pending';
    if (orders.some(o => ['ready', 'partially_ready'].includes(o.status))) return 'ready';
    if (activeSession(table) || orders.length) return 'open';
    return 'free';
  }

  function createOrder({ table, items, source, status, guests, note }) {
    const session = openSession(table, guests || 2);
    const confirmedAt = status === 'confirmed' ? now() : null;
    const order = {
      id: 'o' + uid(),
      number: state.counter++,
      table,
      guests: session.guests || guests || 2,
      status,
      source,
      sessionId: session.id,
      createdAt: now(),
      confirmedAt,
      readyAt: null,
      servedAt: null,
      note: note || '',
      items: items.map((it, i) => ({
        key: 'i' + i + uid(),
        itemId: it.itemId,
        name: it.name,
        price: it.price,
        qty: it.qty,
        mods: it.mods || [],
        note: it.note || '',
        station: it.station || 'kitchen',
        status: 'pending',
        startedAt: null,
        readyAt: null
      }))
    };
    state.orders.unshift(order);
    return order;
  }

  function recomputeOrder(order) {
    const active = order.items.filter(i => i.status !== 'void');
    if (!active.length) return;
    if (active.every(i => i.status === 'served')) {
      order.status = 'served';
      order.servedAt = order.servedAt || now();
    } else if (active.every(i => i.status === 'ready' || i.status === 'served')) {
      order.status = 'ready';
      order.readyAt = order.readyAt || now();
    } else if (active.some(i => i.status === 'ready')) {
      order.status = 'partially_ready';
    } else if (active.some(i => i.status === 'preparing')) {
      order.status = 'in_kitchen';
    }
  }

  /* ---------------- Vistas ---------------- */
  function badge(status) {
    const s = STATUS[status] || { label: status, tone: 'muted' };
    return `<span class="badge" data-tone="${s.tone}">${s.label}</span>`;
  }

  function dishCard(item, withAdd = true) {
    return `
      <article class="dish-card">
        <div class="dish-photo" data-tone="${item.tone}">${esc(initials(item.name))}</div>
        <div class="dish-body">
          <div class="row-between">
            <h3>${esc(item.name)}</h3>
            <span class="price">${money(item.price)}</span>
          </div>
          <p>${esc(item.desc)}</p>
          ${withAdd ? `<button class="btn btn-subtle btn-sm" data-action="open-item" data-id="${item.id}">Agregar</button>` : ''}
        </div>
      </article>`;
  }

  /* ---------- Público ---------- */
  function viewPublic() {
    const featured = state.menu.filter(m => ['m5', 'm2', 'm9', 'm15'].includes(m.id));
    const today = new Date().getDay();
    const hours = [
      ['Lunes', '12:00 – 22:00'], ['Martes', '12:00 – 22:00'], ['Miércoles', '12:00 – 22:00'],
      ['Jueves', '12:00 – 23:00'], ['Viernes', '12:00 – 23:30'], ['Sábado', '11:30 – 23:30'], ['Domingo', '11:30 – 21:00']
    ];

    return `
    <div class="public">
      <section class="hero">
        <div class="wrap hero-inner">
          <span class="eyebrow">Cocina de casa · San Salvador</span>
          <h1>Comida honesta,<br><em>sin prisa.</em></h1>
          <p class="lede">Un menú corto que cambia con la temporada. Producto local, fuego lento y una mesa siempre lista para ti.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-action="scroll" data-target="menu">Ver el menú</button>
            <button class="btn btn-ghost" data-action="scroll" data-target="reservar">Reservar mesa</button>
          </div>
          <div class="hero-facts">
            <div class="fact"><strong>Abierto hoy</strong><span>12:00 – 22:00</span></div>
            <div class="fact"><strong>12 mesas</strong><span>Terraza y salón</span></div>
            <div class="fact"><strong>Pedidos desde la mesa</strong><span>Escanea y pide</span></div>
          </div>
        </div>
        <div class="hero-mark" aria-hidden="true">CL</div>
      </section>

      <section class="wrap section" id="menu" style="scroll-margin-top:80px">
        <div class="section-head">
          <div>
            <span class="eyebrow">La carta</span>
            <h2>Lo que hoy sale del fuego</h2>
          </div>
          <p class="muted small">Precios con IVA incluido</p>
        </div>
        <div class="dish-grid">
          ${featured.map(m => dishCard(m, false)).join('')}
        </div>
      </section>

      <section class="wrap section split" id="reservar" style="scroll-margin-top:80px">
        <div class="card card-pad">
          <span class="eyebrow">Horarios</span>
          <h2 style="font-family:var(--font-display);font-weight:400;font-size:2rem;margin-top:6px">Siempre hay una mesa</h2>
          <ul class="hours-list">
            ${hours.map(([d, h], i) => `<li class="${i === (today === 0 ? 6 : today - 1) ? 'today' : ''}"><span>${d}</span><span>${h}</span></li>`).join('')}
          </ul>
          <p class="muted small" style="margin-top:16px">Calle Los Nogales 14, San Salvador · +503 2200 0000</p>
        </div>

        <form class="card card-pad" data-form="reserve">
          <span class="eyebrow">Reservas</span>
          <h2 style="font-family:var(--font-display);font-weight:400;font-size:2rem;margin-top:6px">Aparta tu mesa</h2>
          <p class="muted small" style="margin-bottom:20px">Te confirmamos por teléfono el mismo día.</p>
          <label class="field"><span>Nombre</span><input class="input" name="name" required placeholder="Tu nombre" /></label>
          <div class="field-row">
            <label class="field"><span>Personas</span>
              <select class="select" name="party">
                <option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option><option>6</option><option>8</option>
              </select>
            </label>
            <label class="field"><span>Hora</span>
              <select class="select" name="time">
                <option>12:30</option><option>13:30</option><option>18:30</option><option selected>19:30</option><option>20:30</option>
              </select>
            </label>
          </div>
          <label class="field"><span>Teléfono</span><input class="input" name="phone" placeholder="7000-0000" /></label>
          <button class="btn btn-primary btn-block" type="submit">Solicitar reserva</button>
        </form>
      </section>

      <footer class="wrap" style="padding-block:32px;border-top:1px solid var(--border);color:var(--muted);font-size:.8rem">
        <div class="row-between">
          <span>Casa Lucía · prototipo de sistema de restaurante</span>
          <a href="#/admin" class="small">Panel del negocio →</a>
        </div>
      </footer>
    </div>`;
  }

  /* ---------- Cliente ---------- */
  function cartTotal(cart) {
    return cart.reduce((s, l) => {
      const extras = (l.mods || []).reduce((a, m) => a + (m.delta || 0), 0);
      return s + (l.price + extras) * l.qty;
    }, 0);
  }

  function cartLineHtml(line, i, target) {
    const extras = (line.mods || []).reduce((a, m) => a + (m.delta || 0), 0);
    return `
      <li class="cart-line">
        <div>
          <h4>${esc(line.name)}</h4>
          ${line.mods && line.mods.length ? `<div class="mods">${line.mods.map(m => esc(m.name)).join(' · ')}</div>` : ''}
          ${line.note ? `<div class="mods">Nota: ${esc(line.note)}</div>` : ''}
          <div class="mods">${money(line.price + extras)} c/u</div>
        </div>
        <div class="qty">
          <button data-action="${target}-qty" data-index="${i}" data-dir="-1" aria-label="Quitar uno">−</button>
          <span>${line.qty}</span>
          <button data-action="${target}-qty" data-index="${i}" data-dir="1" aria-label="Agregar uno">+</button>
        </div>
      </li>`;
  }

  function cartBody(cart, target) {
    if (!cart.length) {
      return `<div class="empty"><strong>Tu pedido está vacío</strong>Agrega algo del menú para empezar.</div>`;
    }
    return `
      <ul class="cart-lines">${cart.map((l, i) => cartLineHtml(l, i, target)).join('')}</ul>
      <div class="cart-total"><span class="muted small">Total · IVA incluido</span><strong>${money(cartTotal(cart))}</strong></div>`;
  }

  function tracker(order) {
    const idx = { submitted: 0, confirmed: 1, in_kitchen: 2, partially_ready: 2, ready: 3, served: 4, paid: 4, closed: 4 }[order.status] ?? 0;
    const steps = [
      ['Pedido enviado', 'Esperando que un mesero lo confirme'],
      ['Confirmado', 'El mesero revisó tu pedido'],
      ['En preparación', 'La cocina ya está en ello'],
      ['Listo', 'Tu mesero lo lleva a la mesa'],
      ['Servido', 'Buen provecho']
    ];
    return `
      <div class="tracker">
        ${steps.map(([t, d], i) => `
          <div class="track-step" data-state="${i < idx ? 'done' : i === idx ? 'current' : 'pending'}">
            <span class="track-dot">${i < idx ? '✓' : i + 1}</span>
            <div><h4>${t}</h4><p>${d}</p></div>
          </div>`).join('')}
      </div>`;
  }

  function viewCustomer(table) {
    const available = state.menu.filter(m => m.available);
    const cats = CATS.filter(c => c === 'Todos' || available.some(m => m.cat === c));
    if (!cats.includes(ui.category)) ui.category = 'Todos';
    const list = ui.category === 'Todos' ? available : available.filter(m => m.cat === ui.category);
    const active = state.orders
      .filter(o => o.table === table && !['paid', 'closed', 'rejected', 'cancelled'].includes(o.status))
      .sort((a, b) => b.createdAt - a.createdAt);
    const latest = active[0];
    const session = activeSession(table);

    return `
    <div class="app-page ${ui.cart.length ? 'has-cart' : ''}">
      <div class="wrap">
        <div class="page-head">
          <div>
            <span class="eyebrow">Mesa ${table} · ${session ? session.guests + ' comensales' : 'bienvenido'}</span>
            <h1>El menú de hoy</h1>
            <p class="sub">Pide desde tu celular. Un mesero confirmará tu orden antes de enviarla a cocina.</p>
          </div>
          ${session ? `<span class="badge" data-tone="accent">Sesión abierta ${time(session.openedAt)}</span>` : ''}
        </div>

        ${latest ? `
          <div class="card card-pad" style="margin-bottom:24px">
            <div class="row-between" style="margin-bottom:18px">
              <div>
                <span class="eyebrow">Pedido #${latest.number}</span>
                <h2 style="font-size:1.1rem;margin-top:2px">${money(orderSubtotal(latest))} · ${latest.items.length} platos</h2>
              </div>
              ${badge(latest.status)}
            </div>
            ${tracker(latest)}
            ${latest.note ? `<p class="small" style="color:var(--warning);margin-top:12px">Tu nota: ${esc(latest.note)}</p>` : ''}
            <div class="row" style="margin-top:18px">
              <button class="btn btn-subtle btn-sm" data-action="toast" data-msg="Un mesero va en camino">Llamar al mesero</button>
              ${latest.status === 'served'
                ? `<button class="btn btn-ghost btn-sm" data-action="pay-customer" data-table="${table}">Pedir la cuenta</button>`
                : `<span class="small muted">Tu mesero puede editar este pedido antes de confirmarlo.</span>`}
            </div>
          </div>` : ''}

        <div class="customer-grid">
          <div>
            <div class="cat-tabs" role="group" aria-label="Categorías">
              ${cats.map(c => `<button data-action="category" data-cat="${c}" aria-pressed="${c === ui.category}">${c}</button>`).join('')}
            </div>
            <div class="menu-list">
              ${list.length ? list.map(m => `
                <button class="menu-row" data-action="open-item" data-id="${m.id}">
                  <span class="menu-thumb" data-tone="${m.tone}">${initials(m.name)}</span>
                  <span class="menu-copy">
                    <span class="menu-name">${esc(m.name)}</span>
                    <span class="menu-desc">${esc(m.desc)}</span>
                  </span>
                  <span class="row" style="gap:12px">
                    <span class="price">${money(m.price)}</span>
                    <span class="add" aria-hidden="true">+</span>
                  </span>
                </button>`).join('')
                : `<div class="empty"><strong>Sin platos disponibles</strong>Prueba otra categoría.</div>`}
            </div>
          </div>

          <aside class="card card-pad cart-pane">
            <div class="row-between" style="margin-bottom:12px">
              <h2 style="font-size:1rem">Tu pedido</h2>
              ${ui.cart.length ? `<button class="btn btn-ghost btn-sm" data-action="cart-clear">Vaciar</button>` : ''}
            </div>
            ${cartBody(ui.cart, 'cart')}
            <button class="btn btn-primary btn-block" style="margin-top:16px" data-action="send-customer" data-table="${table}"
              ${ui.cart.length ? '' : 'disabled'}>Enviar pedido</button>
            <p class="small muted" style="margin-top:10px;text-align:center">Aún no se envía a cocina hasta que un mesero confirme.</p>
          </aside>
        </div>
      </div>
    </div>

    <div class="cart-bar">
      <div style="flex:1"><div class="small muted">${ui.cart.reduce((s, l) => s + l.qty, 0)} artículos</div><strong>${money(cartTotal(ui.cart))}</strong></div>
      <button class="btn btn-primary" data-action="open-cart">Ver pedido</button>
    </div>`;
  }

  /* ---------- Mesero ---------- */
  function pinScreen() {
    return `
    <div class="auth-page">
      <div class="card auth-card">
        <span class="eyebrow">Meseros</span>
        <h1>Hola de nuevo</h1>
        <p class="muted small">Ingresa tu PIN de turno para tomar pedidos.</p>
        <div class="pin-display" aria-label="PIN ingresado">
          ${[0, 1, 2, 3].map(i => `<span class="pin-dot" data-on="${i < ui.pin.length}"></span>`).join('')}
        </div>
        <div class="pin-pad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-action="pin" data-key="${n}">${n}</button>`).join('')}
          <button data-action="pin" data-key="del" style="font-size:.85rem">Borrar</button>
          <button data-action="pin" data-key="0">0</button>
          <button data-action="pin" data-key="ok" style="font-size:.85rem">OK</button>
        </div>
        <p class="small muted" style="margin-top:16px">Demo: código <strong>M-014</strong>, PIN <strong>1234</strong></p>
      </div>
    </div>`;
  }

  function pendingCard(o) {
    return `
      <article class="card pending-card">
        <div class="pending-head">
          <div class="row" style="gap:10px">
            <span class="table-pill">Mesa ${o.table}</span>
            <span class="source-flag">${o.source === 'customer' ? 'pedido del cliente' : 'tomado por mesero'}</span>
          </div>
          <div class="row" style="gap:10px">
            <span class="small muted">#${o.number} · ${time(o.createdAt)}</span>
            <span class="badge" data-tone="pending" data-since="${o.createdAt}">${elapsed(now() - o.createdAt)}</span>
          </div>
        </div>
        <ul class="order-lines">
          ${o.items.map((it, i) => `
            <li>
              <div>
                <span class="n">${it.qty}×</span>${esc(it.name)}
                ${it.mods && it.mods.length ? `<span class="note">${it.mods.map(m => esc(m.name)).join(' · ')}</span>` : ''}
                ${it.note ? `<span class="note">Nota: ${esc(it.note)}</span>` : ''}
              </div>
              <div class="qty">
                <button data-action="edit-qty" data-order="${o.id}" data-index="${i}" data-dir="-1" aria-label="Quitar">−</button>
                <span>${it.qty}</span>
                <button data-action="edit-qty" data-order="${o.id}" data-index="${i}" data-dir="1" aria-label="Agregar">+</button>
              </div>
            </li>`).join('')}
        </ul>
        <input class="input" style="margin-top:12px" placeholder="Nota para cocina (opcional)" data-note-order="${o.id}" value="${esc(o.note)}" />
        <div class="pending-foot">
          <button class="btn btn-primary btn-sm" data-action="confirm-order" data-id="${o.id}">Confirmar y enviar a cocina</button>
          <button class="btn btn-danger btn-sm" data-action="reject-order" data-id="${o.id}">Rechazar</button>
          <span class="small muted" style="margin-left:auto;align-self:center">${money(orderSubtotal(o))}</span>
        </div>
      </article>`;
  }

  function readyCard(o) {
    const ready = o.items.filter(i => i.status === 'ready');
    return `
      <article class="card pending-card">
        <div class="pending-head">
          <div class="row" style="gap:10px">
            <span class="table-pill">Mesa ${o.table}</span>
            <span class="source-flag">#${o.number}</span>
          </div>
          ${badge(o.status)}
        </div>
        <ul class="order-lines">
          ${ready.map(it => `<li><div><span class="n">${it.qty}×</span>${esc(it.name)}</div><span class="badge" data-tone="ready">Listo</span></li>`).join('')}
          ${o.items.filter(i => i.status !== 'ready').map(it => `<li><div class="muted"><span class="n">${it.qty}×</span>${esc(it.name)}</div><span class="small muted">en cocina</span></li>`).join('')}
        </ul>
        ${o.note ? `<p class="small" style="color:var(--warning);margin-top:8px">Nota: ${esc(o.note)}</p>` : ''}
        <div class="pending-foot">
          <button class="btn btn-primary btn-sm" data-action="serve-order" data-id="${o.id}">Servir en mesa</button>
        </div>
      </article>`;
  }

  function viewWaiter() {
    if (!ui.authed) return pinScreen();

    const pending = state.orders.filter(o => o.status === 'submitted').sort((a, b) => a.createdAt - b.createdAt);
    const ready = state.orders.filter(o => ['ready', 'partially_ready'].includes(o.status));
    const shiftTotal = state.orders
      .filter(o => ['paid', 'served'].includes(o.status))
      .reduce((s, o) => s + orderSubtotal(o), 0);

    return `
    <div class="app-page">
      <div class="wrap">
        <div class="page-head">
          <div>
            <span class="eyebrow">Turno de comida · Ana M-014</span>
            <h1>Mesero</h1>
            <p class="sub">Confirma lo que llega del cliente y revisa lo que cocina ya terminó.</p>
          </div>
          <div class="row">
            <div class="card card-pad" style="padding:10px 16px">
              <div class="small muted">Ventas del turno</div>
              <strong style="font-size:1.1rem">${money(shiftTotal)}</strong>
            </div>
            <button class="btn btn-ghost btn-sm" data-action="logout">Salir</button>
          </div>
        </div>

        <div class="waiter-grid">
          <section>
            <div class="section-label">
              <h2>Por confirmar</h2>
              ${pending.length ? `<span class="count-chip">${pending.length}</span>` : ''}
              <span class="small muted">Pedidos enviados por los clientes</span>
            </div>
            ${pending.length ? pending.map(pendingCard).join('')
              : `<div class="card empty"><strong>Todo al día</strong>No hay pedidos esperando confirmación.</div>`}

            <div class="section-label" style="margin-top:32px">
              <h2>Listos para recoger</h2>
              ${ready.length ? `<span class="count-chip" style="background:var(--success)">${ready.length}</span>` : ''}
            </div>
            ${ready.length ? ready.map(readyCard).join('')
              : `<div class="card empty"><strong>Nada pendiente</strong>Cocina avisará aquí cuando un plato esté listo.</div>`}
          </section>

          <aside>
            <div class="card card-pad">
              <div class="row-between" style="margin-bottom:6px">
                <h2 style="font-size:1rem">Salón</h2>
                <span class="small muted">${state.tables.length} mesas</span>
              </div>
              <div class="table-grid">
                ${state.tables.map(t => {
                  const st = tableState(t.number);
                  const orders = tableOrders(t.number);
                  const total = orders.reduce((s, o) => s + orderSubtotal(o), 0);
                  const ses = activeSession(t.number);
                  return `
                    <button class="table-card" data-state="${st}" data-action="table-open" data-table="${t.number}">
                      <div class="row-between">
                        <span class="tnum">${t.number}</span>
                        <span class="tmeta">${ses ? ses.guests + 'p' : t.seats + 'p'}</span>
                      </div>
                      <div class="tmeta">${st === 'free' ? 'Libre' : st === 'pending' ? 'Por confirmar' : st === 'ready' ? 'Listo para servir' : 'Ocupada'}</div>
                      <div class="tamount">${orders.length ? money(total) : '—'}</div>
                    </button>`;
                }).join('')}
              </div>
            </div>
            <p class="small muted" style="margin-top:12px">Toca una mesa libre para tomar el pedido sin que el cliente use su celular.</p>
          </aside>
        </div>
      </div>
    </div>`;
  }

  /* ---------- Cocina ---------- */
  function ticket(o, col) {
    const ref = o.confirmedAt || o.createdAt;
    return `
      <article class="ticket" data-level="">
        <header class="ticket-head">
          <div><span class="ticket-num">#${o.number}</span><span class="ticket-table">Mesa ${o.table}</span></div>
          <span class="ticket-time" data-since="${ref}" data-level="">00:00</span>
        </header>
        ${o.note ? `<div class="ticket-note">Nota del pedido: ${esc(o.note)}</div>` : ''}
        <ul class="ticket-items">
          ${o.items.map((it, i) => `
            <li class="${it.status === 'ready' ? 'done' : ''}">
              <span class="qty-n">${it.qty}×</span>
              <div>
                <strong>${esc(it.name)}</strong>
                ${it.mods && it.mods.length ? `<small>${it.mods.map(m => esc(m.name)).join(' · ')}</small>` : ''}
                ${it.note ? `<small class="item-note">${esc(it.note)}</small>` : ''}
              </div>
              ${it.status === 'ready'
                ? `<span class="small" style="color:var(--success)">✓</span>`
                : `<button class="tick" data-action="item-ready" data-order="${o.id}" data-index="${i}">Listo</button>`}
            </li>`).join('')}
        </ul>
        <footer class="ticket-foot">
          ${col === 'new'
            ? `<button class="btn btn-primary btn-sm" data-action="start-order" data-id="${o.id}">Empezar</button>`
            : col === 'prep'
              ? `<button class="btn btn-ghost btn-sm" data-action="all-ready" data-id="${o.id}">Todo listo</button>`
              : `<span class="small muted" style="align-self:center">Esperando al mesero…</span>`}
        </footer>
      </article>`;
  }

  function viewKitchen() {
    const news = state.orders.filter(o => o.status === 'confirmed').sort((a, b) => a.confirmedAt - b.confirmedAt);
    const prep = state.orders.filter(o => ['in_kitchen', 'partially_ready'].includes(o.status)).sort((a, b) => a.confirmedAt - b.confirmedAt);
    const ready = state.orders.filter(o => o.status === 'ready');
    const clock = new Date().toLocaleTimeString('es-SV', { hour: '2-digit', minute: '2-digit', hour12: false });

    return `
    <div class="kds">
      <div class="kds-head">
        <div>
          <span class="eyebrow">Estación caliente · tema cocina</span>
          <h1>Comandas</h1>
        </div>
        <div class="kds-stats">
          <div class="kds-stat"><strong>${news.length}</strong><span>Nuevas</span></div>
          <div class="kds-stat"><strong>${prep.length}</strong><span>En preparación</span></div>
          <div class="kds-stat"><strong>${ready.length}</strong><span>Listas</span></div>
          <div class="kds-clock" data-clock>${clock}</div>
        </div>
      </div>

      <div class="kds-board">
        <section class="kds-col">
          <div class="kds-col-head"><h2>Nuevas</h2><span class="small muted">${news.length}</span></div>
          <div class="kds-list">${news.length ? news.map(o => ticket(o, 'new')).join('') : `<p class="small muted" style="padding:8px">Sin comandas nuevas.</p>`}</div>
        </section>
        <section class="kds-col">
          <div class="kds-col-head"><h2>En preparación</h2><span class="small muted">${prep.length}</span></div>
          <div class="kds-list">${prep.length ? prep.map(o => ticket(o, 'prep')).join('') : `<p class="small muted" style="padding:8px">Nada en fuego.</p>`}</div>
        </section>
        <section class="kds-col">
          <div class="kds-col-head"><h2>Listas</h2><span class="small muted">${ready.length}</span></div>
          <div class="kds-list">${ready.length ? ready.map(o => ticket(o, 'ready')).join('') : `<p class="small muted" style="padding:8px">Todo entregado.</p>`}</div>
        </section>
      </div>
    </div>`;
  }

  /* ---------- Admin ---------- */
  function viewAdmin() {
    const today = state.orders.filter(o => !['rejected', 'cancelled'].includes(o.status));
    const sales = today.filter(o => ['paid', 'served'].includes(o.status)).reduce((s, o) => s + orderSubtotal(o), 0);
    const avg = today.length ? Math.round(sales / Math.max(1, today.filter(o => ['paid', 'served'].includes(o.status)).length)) : 0;
    const withTimes = today.filter(o => o.confirmedAt && o.readyAt);
    const avgPrep = withTimes.length
      ? Math.round(withTimes.reduce((s, o) => s + (o.readyAt - o.confirmedAt), 0) / withTimes.length / 60000)
      : 0;
    const live = state.orders.filter(o => !['paid', 'closed', 'rejected', 'cancelled'].includes(o.status));

    const hours = Array.from({ length: 9 }, (_, i) => {
      const d = new Date(now() - (8 - i) * 3600000);
      return { label: d.getHours() + 'h', count: today.filter(o => new Date(o.createdAt).getHours() === d.getHours()).length };
    });
    const max = Math.max(1, ...hours.map(h => h.count));

    const top = {};
    today.forEach(o => o.items.forEach(it => { top[it.name] = (top[it.name] || 0) + it.qty; }));
    const topList = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return `
    <div class="app-page">
      <div class="wrap">
        <div class="page-head">
          <div>
            <span class="eyebrow">Casa Lucía · San Salvador</span>
            <h1>Administración</h1>
            <p class="sub">Vista del dueño · datos en vivo del turno</p>
          </div>
          <div class="row">
            <span class="badge" data-tone="ready">Operando</span>
            <a class="btn btn-ghost btn-sm" href="#/mesero">Ver como mesero</a>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="card kpi"><span>Ventas del día</span><strong>${money(sales)}</strong><small>${today.filter(o => ['paid', 'served'].includes(o.status)).length} pedidos cobrados</small></div>
          <div class="card kpi"><span>Ticket promedio</span><strong>${money(avg)}</strong><small>+ IVA incluido</small></div>
          <div class="card kpi"><span>Pedidos activos</span><strong>${live.length}</strong><small>${state.orders.filter(o => o.status === 'submitted').length} por confirmar</small></div>
          <div class="card kpi"><span>Preparación</span><strong>${avgPrep} min</strong><small>promedio confirmado → listo</small></div>
        </div>

        <div class="admin-grid">
          <section class="card">
            <div class="card-head"><h2>Ventas por hora</h2><span class="small muted">Hoy</span></div>
            <div class="card-body">
              <div class="chart">
                ${hours.map((h, i) => `
                  <div class="chart-bar" data-now="${i === hours.length - 1}">
                    <div class="bar" style="height:${Math.max(6, (h.count / max) * 100)}%"></div>
                    <span>${h.label}</span>
                  </div>`).join('')}
              </div>
            </div>
          </section>

          <section class="card">
            <div class="card-head"><h2>En vivo</h2><span class="badge" data-tone="accent">${live.length} activos</span></div>
            <div class="card-body">
              <ul class="live-list">
                ${live.length ? live.slice(0, 6).map(o => `
                  <li class="live-row">
                    <div><strong>Mesa ${o.table}</strong> <span class="muted small">#${o.number} · ${o.items.length} platos</span></div>
                    ${badge(o.status)}
                  </li>`).join('') : `<li class="small muted">Sin pedidos activos.</li>`}
              </ul>
            </div>
          </section>
        </div>

        <section class="card" style="margin-bottom:24px">
          <div class="card-head">
            <h2>Menú y disponibilidad</h2>
            <span class="small muted">Desactiva un plato y desaparece del menú del cliente al instante</span>
          </div>
          <div class="card-body" style="overflow-x:auto">
            <table class="simple-table">
              <thead><tr><th>Plato</th><th>Categoría</th><th class="num">Precio</th><th class="sw-col">Disponible</th></tr></thead>
              <tbody>
                ${state.menu.map(m => `
                  <tr>
                    <td>${esc(m.name)}</td>
                    <td class="muted">${m.cat}</td>
                    <td class="num">${money(m.price)}</td>
                    <td class="sw-col"><button class="switch" data-action="toggle-86" data-id="${m.id}" aria-pressed="${m.available}" aria-label="Disponibilidad de ${esc(m.name)}"></button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <div class="admin-grid">
          <section class="card">
            <div class="card-head"><h2>Mesas</h2><a class="small" href="#/mesero">Abrir salón</a></div>
            <div class="card-body">
              <div class="table-grid">
                ${state.tables.map(t => {
                  const st = tableState(t.number);
                  const ses = activeSession(t.number);
                  return `<div class="table-card" data-state="${st}">
                    <div class="row-between"><span class="tnum">${t.number}</span><span class="tmeta">${ses ? ses.guests + 'p' : t.seats + 'p'}</span></div>
                    <div class="tmeta">${st === 'free' ? 'Libre' : st === 'pending' ? 'Por confirmar' : st === 'ready' ? 'Listo' : 'Ocupada'}</div>
                    <div class="tamount">${st === 'free' ? '—' : st === 'open' ? 'En servicio' : 'Atención'}</div>
                  </div>`;
                }).join('')}
              </div>
            </div>
          </section>

          <section class="card">
            <div class="card-head"><h2>Equipo del turno</h2><span class="small muted">${state.staff.length} personas</span></div>
            <div class="card-body">
              <ul class="live-list">
                ${state.staff.map(s => `<li class="live-row"><div><strong>${esc(s.name)}</strong> <span class="muted small">${esc(s.code)}</span></div><span class="badge" data-tone="done">${s.role}</span></li>`).join('')}
              </ul>
              <div style="margin-top:16px">
                <h3 class="small muted" style="text-transform:uppercase;letter-spacing:.1em;font-size:.66rem;margin-bottom:10px">Más vendidos hoy</h3>
                ${topList.length ? topList.map(([n, q]) => `<div class="row-between" style="padding-block:6px;font-size:.84rem"><span>${esc(n)}</span><strong>${q}</strong></div>`).join('') : '<p class="small muted">Sin datos.</p>'}
              </div>
            </div>
          </section>
        </div>

        <section class="card" style="margin-top:24px">
          <div class="card-head"><h2>Reservas de hoy</h2><span class="badge" data-tone="accent">${state.reservations.length}</span></div>
          <div class="card-body">
            <ul class="live-list">
              ${state.reservations.map(r => `
                <li class="live-row">
                  <div><strong>${esc(r.name)}</strong> <span class="muted small">${r.party} personas · ${time(r.at)} · ${esc(r.phone)}</span></div>
                  <span class="badge" data-tone="${r.status === 'confirmed' ? 'ready' : 'pending'}">${r.status === 'confirmed' ? 'Confirmada' : 'Solicitada'}</span>
                </li>`).join('')}
            </ul>
          </div>
        </section>
      </div>
    </div>`;
  }

  /* ---------------- Sheet ---------------- */
  function itemSheet() {
    const s = ui.sheet;
    const dish = dishById(s.itemId);
    if (!dish) return '';
    const groups = dish.mods || [];
    const sel = s.sel || {};
    let unit = dish.price;
    groups.forEach((g, gi) => {
      const chosen = sel[gi];
      (Array.isArray(chosen) ? chosen : chosen != null ? [chosen] : []).forEach(oi => {
        unit += g.options[oi].delta || 0;
      });
    });
    const total = unit * s.qty;

    return `
      <div class="sheet-head">
        <div>
          <span class="eyebrow">${dish.cat}</span>
          <h2>${esc(dish.name)}</h2>
        </div>
        <button class="close-x" data-action="sheet-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="sheet-body">
        <p class="muted small" style="margin-bottom:16px">${esc(dish.desc)}</p>
        ${groups.map((g, gi) => `
          <div style="margin-bottom:18px">
            <div class="row-between" style="margin-bottom:4px">
              <strong style="font-size:.86rem">${esc(g.name)}</strong>
              <span class="small muted">${g.required ? 'Obligatorio' : 'Opcional'}</span>
            </div>
            ${g.options.map((o, oi) => `
              <div class="opt-row">
                <label>
                  <input type="${g.required ? 'radio' : 'checkbox'}" name="g${gi}"
                    data-action="opt" data-group="${gi}" data-opt="${oi}"
                    ${g.required ? (sel[gi] === oi ? 'checked' : '') : (Array.isArray(sel[gi]) && sel[gi].includes(oi) ? 'checked' : '')} />
                  <span>${esc(o.name)}</span>
                </label>
                <span class="delta">${o.delta ? '+' + money(o.delta) : '—'}</span>
              </div>`).join('')}
          </div>`).join('')}
        <label class="field">
          <span>Nota para la cocina</span>
          <input class="input" data-sheet-note placeholder="Ej. sin cebolla, bien caliente…" value="${esc(s.note || '')}" />
        </label>
        <div class="row-between" style="margin-top:8px">
          <div class="qty">
            <button data-action="sheet-qty" data-dir="-1" aria-label="Menos">−</button>
            <span>${s.qty}</span>
            <button data-action="sheet-qty" data-dir="1" aria-label="Más">+</button>
          </div>
          <strong style="font-size:1.2rem">${money(total)}</strong>
        </div>
      </div>
      <div class="sheet-foot">
        <button class="btn btn-primary btn-block" data-action="sheet-add">Agregar al pedido · ${money(total)}</button>
      </div>`;
  }

  function cartSheet() {
    const table = currentRoute().param || 7;
    return `
      <div class="sheet-head">
        <div><span class="eyebrow">Mesa ${table}</span><h2>Tu pedido</h2></div>
        <button class="close-x" data-action="sheet-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="sheet-body">${cartBody(ui.cart, 'cart')}</div>
      <div class="sheet-foot">
        <button class="btn btn-primary btn-block" data-action="send-customer" data-table="${table}" ${ui.cart.length ? '' : 'disabled'}>
          Enviar pedido
        </button>
      </div>`;
  }

  function waiterMenuSheet() {
    const table = ui.sheet.table;
    const list = state.menu.filter(m => m.available);
    return `
      <div class="sheet-head">
        <div><span class="eyebrow">Mesa ${table}</span><h2>Nuevo pedido</h2></div>
        <button class="close-x" data-action="sheet-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="sheet-body">
        ${ui.waiterCart.length ? `<ul class="cart-lines" style="margin-bottom:14px">${ui.waiterCart.map((l, i) => cartLineHtml(l, i, 'waiter')).join('')}</ul>` : ''}
        <div class="menu-list">
          ${list.map(m => `
            <button class="menu-row" data-action="waiter-item" data-id="${m.id}" style="grid-template-columns:1fr auto;padding:12px 14px">
              <span class="menu-copy"><span class="menu-name">${esc(m.name)}</span><span class="menu-desc">${money(m.price)}</span></span>
              <span class="add" aria-hidden="true">+</span>
            </button>`).join('')}
        </div>
      </div>
      <div class="sheet-foot">
        <div class="row-between" style="margin-bottom:10px"><span class="muted small">Total</span><strong>${money(cartTotal(ui.waiterCart))}</strong></div>
        <button class="btn btn-primary btn-block" data-action="send-waiter" data-table="${table}" ${ui.waiterCart.length ? '' : 'disabled'}>
          Enviar a cocina
        </button>
      </div>`;
  }

  function tableSheet() {
    const table = ui.sheet.table;
    const orders = tableOrders(table);
    const ses = activeSession(table);
    const total = orders.reduce((s, o) => s + orderSubtotal(o), 0);
    return `
      <div class="sheet-head">
        <div><span class="eyebrow">Salón</span><h2>Mesa ${table}</h2></div>
        <button class="close-x" data-action="sheet-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="sheet-body">
        <div class="row-between" style="margin-bottom:16px">
          <span class="small muted">${ses ? ses.guests + ' comensales · abierta ' + time(ses.openedAt) : 'Mesa libre'}</span>
          <strong>${money(total)}</strong>
        </div>
        ${orders.length ? orders.map(o => `
          <div class="card" style="padding:14px;margin-bottom:12px">
            <div class="row-between" style="margin-bottom:8px">
              <strong>#${o.number}</strong>${badge(o.status)}
            </div>
            <ul class="order-lines">
              ${o.items.map(it => `<li><div><span class="n">${it.qty}×</span>${esc(it.name)}${it.note ? `<span class="note">Nota: ${esc(it.note)}</span>` : ''}</div><span class="small muted">${money((it.price + (it.mods || []).reduce((a, m) => a + m.delta, 0)) * it.qty)}</span></li>`).join('')}
            </ul>
            ${o.note ? `<p class="small" style="color:var(--warning);margin-top:8px">Nota del pedido: ${esc(o.note)}</p>` : ''}
          </div>`).join('') : `<p class="small muted">Sin pedidos activos.</p>`}
      </div>
      <div class="sheet-foot">
        <div class="row">
          <button class="btn btn-primary btn-sm" data-action="waiter-menu" data-table="${table}" style="flex:1">Agregar pedido</button>
          <button class="btn btn-ghost btn-sm" data-action="close-table" data-table="${table}" ${orders.length ? '' : 'disabled'}>Cobrar y cerrar</button>
        </div>
      </div>`;
  }

  function renderSheet() {
    if (!ui.sheet) { sheetRoot.innerHTML = ''; document.body.style.overflow = ''; return; }
    const map = { item: itemSheet, cart: cartSheet, 'waiter-menu': waiterMenuSheet, table: tableSheet };
    const body = (map[ui.sheet.type] || (() => '' ))();
    sheetRoot.innerHTML = `<div class="sheet-backdrop" data-action="sheet-backdrop"><div class="sheet" role="dialog" aria-modal="true">${body}</div></div>`;
    document.body.style.overflow = 'hidden';
  }

  /* ---------------- Render ---------------- */
  const app = document.getElementById('app');
  const sheetRoot = document.getElementById('sheet-root');

  function currentRoute() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [seg, param] = raw.split('/');
    if (seg === 'mesa') return { name: 'customer', param: Number(param) || 7 };
    if (['mesero', 'cocina', 'admin'].includes(seg)) return { name: seg, param };
    return { name: 'public', param };
  }

  function navKey(name) {
    return name === 'customer' ? 'customer' : name;
  }

  function render() {
    const route = currentRoute();
    ui.route = route.name;

    const effectiveTheme = route.name === 'cocina' ? 'kitchen' : state.theme;
    document.documentElement.dataset.theme = effectiveTheme;
    app.dataset.theme = effectiveTheme;
    app.style.background = 'var(--bg)';
    app.style.color = 'var(--text)';

    $$('.demo-nav a').forEach(a => {
      a.setAttribute('aria-current', a.dataset.nav === navKey(route.name) ? 'page' : 'false');
    });
    $$('.theme-switch button').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.theme === state.theme));
    });

    if (route.name === 'public') app.innerHTML = viewPublic();
    else if (route.name === 'customer') app.innerHTML = viewCustomer(route.param);
    else if (route.name === 'mesero') app.innerHTML = viewWaiter();
    else if (route.name === 'cocina') app.innerHTML = viewKitchen();
    else if (route.name === 'admin') app.innerHTML = viewAdmin();

    renderSheet();
    tick();
  }

  /* ---------------- Timers ---------------- */
  function tick() {
    $$('[data-since]').forEach(el => {
      const since = Number(el.dataset.since);
      const ms = now() - since;
      el.textContent = elapsed(ms);
      const level = ageLevel(ms);
      el.dataset.level = level;
      const card = el.closest('.ticket');
      if (card) card.dataset.level = level;
    });
    $$('[data-clock]').forEach(el => {
      el.textContent = new Date().toLocaleTimeString('es-SV', { hour: '2-digit', minute: '2-digit', hour12: false });
    });
  }
  setInterval(tick, 1000);

  /* ---------------- Toast ---------------- */
  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.dataset.show = 'true';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.dataset.show = 'false'; }, 2600);
  }

  /* ---------------- Carrito ---------------- */
  function addToCart(cart, item, opts, note, qty) {
    const mods = [];
    (item.mods || []).forEach((g, gi) => {
      const chosen = opts[gi];
      const list = Array.isArray(chosen) ? chosen : chosen != null ? [chosen] : [];
      list.forEach(oi => mods.push(g.options[oi]));
    });
    const key = item.id + '|' + mods.map(m => m.name).sort().join(',') + '|' + (note || '');
    const existing = cart.find(l => l.key === key);
    if (existing) existing.qty += qty;
    else cart.push({ key, itemId: item.id, name: item.name, price: item.price, qty, mods, note: note || '', station: 'kitchen' });
  }

  function openItem(id, target = 'cart', table = null) {
    const dish = dishById(id);
    const sel = {};
    (dish.mods || []).forEach((g, gi) => { if (g.required) sel[gi] = 0; else sel[gi] = []; });
    ui.sheet = {
      type: 'item', itemId: id, target, table, qty: 1, sel, note: '',
      returnTo: target === 'waiter' ? { type: 'waiter-menu', table } : null
    };
    renderSheet();
  }

  function sendCustomer(table) {
    if (!ui.cart.length) return;
    const order = createOrder({
      table, items: ui.cart, source: 'customer', status: 'submitted', guests: 2
    });
    ui.cart = [];
    ui.sheet = null;
    persist(); render();
    toast(`Pedido #${order.number} enviado · espera la confirmación del mesero`);
  }

  /* ---------------- Eventos ---------------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;

    switch (action) {
      case 'theme':
        state.theme = el.dataset.theme;
        persist(); render();
        break;

      case 'reset':
        if (confirm('¿Reiniciar la demo con datos nuevos?')) reset();
        break;

      case 'toast':
        toast(el.dataset.msg || 'Listo');
        break;

      case 'scroll': {
        const target = document.getElementById(el.dataset.target);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }

      case 'category':
        ui.category = el.dataset.cat;
        render();
        break;

      case 'open-item':
        openItem(el.dataset.id, 'cart');
        break;

      case 'open-cart':
        ui.sheet = { type: 'cart' };
        renderSheet();
        break;

      case 'sheet-close':
      case 'sheet-backdrop': {
        if (action === 'sheet-backdrop' && e.target !== el) break;
        const back = ui.sheet && ui.sheet.returnTo;
        if (back) ui.sheet = back;
        else { ui.sheet = null; ui.waiterCart = []; }
        renderSheet();
        break;
      }

      case 'sheet-qty': {
        const d = Number(el.dataset.dir);
        ui.sheet.qty = Math.max(1, Math.min(20, ui.sheet.qty + d));
        renderSheet();
        break;
      }

      case 'sheet-add': {
        const s = ui.sheet;
        const dish = dishById(s.itemId);
        const targetCart = s.target === 'waiter' ? ui.waiterCart : ui.cart;
        addToCart(targetCart, dish, s.sel, s.note, s.qty);
        ui.sheet = s.target === 'waiter'
          ? { type: 'waiter-menu', table: s.table }
          : null;
        render(); renderSheet();
        toast(`${dish.name} agregado`);
        break;
      }

      case 'cart-qty':
      case 'waiter-qty': {
        const cart = action === 'cart-qty' ? ui.cart : ui.waiterCart;
        const i = Number(el.dataset.index);
        const d = Number(el.dataset.dir);
        if (!cart[i]) break;
        cart[i].qty += d;
        if (cart[i].qty <= 0) cart.splice(i, 1);
        render(); renderSheet();
        break;
      }

      case 'cart-clear':
        ui.cart = [];
        render();
        break;

      case 'send-customer': {
        if (!ui.authed) { /* el cliente no necesita sesión */ }
        sendCustomer(Number(el.dataset.table));
        break;
      }

      case 'pay-customer': {
        const table = Number(el.dataset.table);
        state.orders
          .filter(o => o.table === table && o.status === 'served')
          .forEach(o => { o.status = 'paid'; });
        if (!tableOrders(table).length) {
          const ses = activeSession(table);
          if (ses) ses.closedAt = now();
        }
        persist(); render();
        toast('Cuenta solicitada al mesero');
        break;
      }

      /* --- mesero --- */
      case 'pin': {
        const k = el.dataset.key;
        if (k === 'del') ui.pin = ui.pin.slice(0, -1);
        else if (k === 'ok') { /* validar abajo */ }
        else if (ui.pin.length < 4) ui.pin += k;
        if (ui.pin.length === 4 || k === 'ok') {
          if (ui.pin === '1234') {
            ui.authed = true;
            sessionStorage.setItem('cl-waiter', '1');
            ui.pin = '';
            render();
            toast('Bienvenida, Ana');
            return;
          }
          if (ui.pin.length === 4) { ui.pin = ''; toast('PIN incorrecto · demo: 1234'); }
        }
        render();
        break;
      }

      case 'logout':
        ui.authed = false;
        sessionStorage.removeItem('cl-waiter');
        render();
        break;

      case 'confirm-order': {
        const o = state.orders.find(x => x.id === el.dataset.id);
        if (!o) break;
        o.status = 'confirmed';
        o.confirmedAt = now();
        o.confirmedBy = 'Ana';
        persist(); render();
        toast(`Pedido #${o.number} enviado a cocina`);
        break;
      }

      case 'reject-order': {
        const o = state.orders.find(x => x.id === el.dataset.id);
        if (!o) break;
        if (!confirm('¿Rechazar este pedido? El cliente tendrá que volver a pedir.')) break;
        o.status = 'rejected';
        persist(); render();
        toast('Pedido rechazado');
        break;
      }

      case 'edit-qty': {
        const o = state.orders.find(x => x.id === el.dataset.order);
        if (!o) break;
        const i = Number(el.dataset.index);
        o.items[i].qty += Number(el.dataset.dir);
        if (o.items[i].qty <= 0) o.items.splice(i, 1);
        if (!o.items.length) o.status = 'rejected';
        persist(); render();
        break;
      }

      case 'start-order': {
        const o = state.orders.find(x => x.id === el.dataset.id);
        if (!o) break;
        o.status = 'in_kitchen';
        o.items.forEach(it => { if (it.status === 'pending') { it.status = 'preparing'; it.startedAt = now(); } });
        persist(); render();
        break;
      }

      case 'item-ready': {
        const o = state.orders.find(x => x.id === el.dataset.order);
        if (!o) break;
        const it = o.items[Number(el.dataset.index)];
        if (!it) break;
        it.status = 'ready';
        it.readyAt = now();
        recomputeOrder(o);
        persist(); render();
        toast(`#${o.number} · ${it.name} listo`);
        break;
      }

      case 'all-ready': {
        const o = state.orders.find(x => x.id === el.dataset.id);
        if (!o) break;
        o.items.forEach(it => { if (it.status !== 'served') { it.status = 'ready'; it.readyAt = now(); } });
        recomputeOrder(o);
        persist(); render();
        toast(`#${o.number} listo para servir`);
        break;
      }

      case 'serve-order': {
        const o = state.orders.find(x => x.id === el.dataset.id);
        if (!o) break;
        o.items.forEach(it => { if (it.status === 'ready') it.status = 'served'; });
        recomputeOrder(o);
        persist(); render();
        toast(`Pedido #${o.number} servido`);
        break;
      }

      /* --- mesas --- */
      case 'table-open': {
        const table = Number(el.dataset.table);
        const st = tableState(table);
        if (st === 'free') {
          ui.waiterTable = table;
          ui.waiterCart = [];
          ui.sheet = { type: 'waiter-menu', table };
        } else {
          ui.sheet = { type: 'table', table };
        }
        renderSheet();
        break;
      }

      case 'waiter-menu':
        ui.waiterCart = [];
        ui.sheet = { type: 'waiter-menu', table: Number(el.dataset.table) };
        renderSheet();
        break;

      case 'waiter-item':
        openItem(el.dataset.id, 'waiter', ui.sheet.table);
        break;

      case 'send-waiter': {
        const table = Number(el.dataset.table);
        if (!ui.waiterCart.length) break;
        const order = createOrder({
          table, items: ui.waiterCart, source: 'waiter', status: 'confirmed', guests: 2
        });
        ui.waiterCart = [];
        ui.sheet = null;
        persist(); render();
        toast(`Pedido #${order.number} enviado a cocina`);
        break;
      }

      case 'close-table': {
        const table = Number(el.dataset.table);
        const orders = tableOrders(table);
        if (!orders.length) break;
        orders.forEach(o => {
          o.items.forEach(it => { if (it.status === 'ready') it.status = 'served'; });
          o.status = 'paid';
          o.servedAt = o.servedAt || now();
        });
        const ses = activeSession(table);
        if (ses) { ses.closedAt = now(); }
        ui.sheet = null;
        persist(); render();
        toast(`Mesa ${table} cerrada · ${money(orders.reduce((s, o) => s + orderSubtotal(o), 0))}`);
        break;
      }

      /* --- admin --- */
      case 'toggle-86': {
        const item = state.menu.find(m => m.id === el.dataset.id);
        if (!item) break;
        item.available = !item.available;
        persist();
        render();
        toast(item.available ? `${item.name} disponible` : `${item.name} agotado (86)`);
        break;
      }

      default:
        break;
    }
  });

  document.addEventListener('input', (e) => {
    const note = e.target.closest('[data-note-order]');
    if (note) {
      const o = state.orders.find(x => x.id === note.dataset.noteOrder);
      if (o) { o.note = note.value; persist(); }
      return;
    }
    if (e.target.matches('[data-sheet-note]')) {
      ui.sheet.note = e.target.value;
    }
  });

  document.addEventListener('change', (e) => {
    const opt = e.target.closest('[data-action="opt"]');
    if (!opt) return;
    const gi = Number(opt.dataset.group);
    const oi = Number(opt.dataset.opt);
    const group = dishById(ui.sheet.itemId).mods[gi];
    if (group.required) {
      ui.sheet.sel[gi] = oi;
    } else {
      const arr = Array.isArray(ui.sheet.sel[gi]) ? ui.sheet.sel[gi] : [];
      ui.sheet.sel[gi] = opt.checked ? [...arr, oi] : arr.filter(x => x !== oi);
    }
    renderSheet();
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-form="reserve"]');
    if (!form) return;
    e.preventDefault();
    const data = new FormData(form);
    const party = Number(data.get('party')) || 2;
    const [h, m] = String(data.get('time')).split(':').map(Number);
    const at = new Date();
    at.setHours(h, m, 0, 0);
    state.reservations.push({
      id: uid(),
      name: String(data.get('name') || 'Sin nombre'),
      phone: String(data.get('phone') || ''),
      party,
      at: at.getTime(),
      status: 'requested'
    });
    persist();
    form.reset();
    toast('Reserva solicitada · te confirmamos por teléfono');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.sheet) { ui.sheet = null; ui.waiterCart = []; renderSheet(); }
  });

  /* ---------------- Arranque ---------------- */
  window.addEventListener('hashchange', () => { ui.sheet = null; render(); window.scrollTo({ top: 0 }); });
  if (!location.hash) location.hash = '#/';
  render();
})();
