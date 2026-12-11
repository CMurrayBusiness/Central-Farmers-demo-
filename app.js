/* Central Farmers Supply — demo register
   Open index.html in a browser. There is no server and no build step.
   Sample shelves and sample sales live in this file.
   The browser keeps changes in localStorage until you press Reset demo.
*/

var TAX_RATE_PERCENT = 6;
var STORAGE_KEY = 'cfs-demo-v1';

var PAYMENTS = [
  { id: 'cash', label: 'Cash' },
  { id: 'card', label: 'Card' },
  { id: 'charge', label: 'Charge account' }
];

/* Tap-to-scan examples. The barcode comes from the product list below. */
var SCAN_DEMOS = [
  { id: 'layena-pellets', label: 'Layena pellets' },
  { id: 'shavings', label: 'Pine shavings' },
  { id: 'boots-10', label: 'Boots size 10' },
  { id: 'coffee', label: 'House coffee' }
];

var state;
var view = 'checkout';
var query = '';
var banner = null;
var cartNote = '';
var lastAddedId = '';
var shouldReveal = false;
var summaryOpen = false;

var scanQueue = [];
var scanPlaying = false;
var scanTimer = null;
var suppressInput = false;
var submitLock = false;

/* ---------- money ---------- */

function lineCents(price, qty) {
  return Math.round(price * 100) * qty;
}

function ticketTotals(lines) {
  var subtotalCents = 0;
  for (var i = 0; i < lines.length; i++) {
    subtotalCents += lineCents(lines[i].price, lines[i].qty);
  }
  var taxCents = Math.round(subtotalCents * TAX_RATE_PERCENT / 100);
  return {
    subtotal: subtotalCents / 100,
    tax: taxCents / 100,
    total: (subtotalCents + taxCents) / 100
  };
}

function money(n) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

/* ---------- catalog ----------
   One line per item. Copy a line to add something new.
   Fields: id, name, brand, category, keywords, price, barcode,
           stock, reorderPoint, reorderQty, supplier.
   Stock is what is on the shelf now. The sample sales below already happened.
*/

function item(id, name, brand, category, keywords, price, barcode, stock, reorderPoint, reorderQty, supplier) {
  return {
    id: id,
    name: name,
    brand: brand,
    category: category,
    keywords: keywords,
    price: price,
    barcode: barcode,
    stock: stock,
    reorderPoint: reorderPoint,
    reorderQty: reorderQty,
    supplier: supplier
  };
}

var SAMPLE_PRODUCTS = [
  item('layena-pellets', 'Purina Layena Pellets, 50 lb', 'Purina', 'Feed', 'layer chicken pellets egg laying hens', 22.49, '086000100001', 24, 10, 20, 'Bluegrass Feed Co.'),
  item('layena-crumbles', 'Purina Layena Crumbles, 50 lb', 'Purina', 'Feed', 'layer crumbles chicken egg mash', 23.99, '086000100002', 16, 8, 16, 'Bluegrass Feed Co.'),
  item('naturewise', 'Nutrena NatureWise Layer, 40 lb', 'Nutrena', 'Feed', 'layer pellets hens eggs', 26.75, '086000100003', 14, 6, 12, 'Bluegrass Feed Co.'),
  item('start-grow', 'Purina Start & Grow, 25 lb', 'Purina', 'Feed', 'chick starter grower crumbles baby chicks', 18.49, '086000100004', 11, 6, 12, 'Bluegrass Feed Co.'),
  item('flock-raiser', 'Purina Flock Raiser, 50 lb', 'Purina', 'Feed', 'mixed flock chicken duck', 24.99, '086000100005', 9, 6, 12, 'Bluegrass Feed Co.'),
  item('scratch', 'Scratch Grains, 50 lb', 'Central Mill', 'Feed', 'chicken scratch grains hens', 15.25, '086000100006', 20, 8, 16, 'Bluegrass Feed Co.'),
  item('cracked-corn', 'Cracked Corn, 50 lb', 'Central Mill', 'Feed', 'chicken corn scratch', 13.49, '086000100007', 3, 8, 20, 'Bluegrass Feed Co.'),
  item('sweet-feed', 'Sweet Feed, 50 lb', 'Central Mill', 'Feed', 'horse cattle sweet feed molasses', 17.95, '086000100008', 18, 8, 16, 'Bluegrass Feed Co.'),
  item('goat-chow', 'Purina Goat Chow, 50 lb', 'Purina', 'Feed', 'goat feed', 23.50, '086000100009', 10, 4, 8, 'Bluegrass Feed Co.'),
  item('cattle-mineral', 'Cattle Mineral, 50 lb', 'Central Mill', 'Feed', 'cattle mineral cows', 19.75, '086000100010', 4, 4, 8, 'Bluegrass Feed Co.'),
  item('safechoice', 'Nutrena SafeChoice Senior, 50 lb', 'Nutrena', 'Feed', 'horse senior feed', 31.50, '086000100011', 6, 3, 6, 'Bluegrass Feed Co.'),

  item('feeder', 'Galvanized Hanging Feeder, 15 lb', 'Little Giant', 'Chicken supplies', 'poultry chicken feeder hanging', 28.99, '086000100012', 6, 2, 4, 'Kentuckiana Poultry'),
  item('waterer', 'Double Wall Waterer, 5 gal', 'Little Giant', 'Chicken supplies', 'poultry chicken waterer water', 34.50, '086000100013', 5, 2, 4, 'Kentuckiana Poultry'),
  item('shavings', 'Pine Shavings Bale', 'Central Mill', 'Chicken supplies', 'bedding shavings coop chicken pine', 8.75, '086000100014', 22, 10, 20, 'Kentuckiana Poultry'),
  item('cartons', 'Egg Cartons, bundle of 25', 'Kentuckiana', 'Chicken supplies', 'egg carton dozen', 9.50, '086000100015', 15, 6, 12, 'Kentuckiana Poultry'),
  item('netting', 'Poultry Netting, 48 in x 50 ft', 'Kentuckiana', 'Chicken supplies', 'fence netting chicken poultry', 46.00, '086000100016', 4, 2, 2, 'Kentuckiana Poultry'),
  item('lamp', 'Chick Brooder Lamp', 'Little Giant', 'Chicken supplies', 'heat lamp brooder chicks baby', 18.25, '086000100017', 7, 2, 4, 'Kentuckiana Poultry'),
  item('oyster', 'Oyster Shell, 5 lb', 'Central Mill', 'Chicken supplies', 'layer calcium oyster shell eggshell', 7.49, '086000100018', 12, 4, 8, 'Kentuckiana Poultry'),

  item('dog-chow', 'Purina Dog Chow, 40 lb', 'Purina', 'Pet supplies', 'dog food kibble', 32.99, '086000100019', 9, 4, 8, 'River Valley Pet'),
  item('cat-chow', 'Purina Cat Chow, 16 lb', 'Purina', 'Pet supplies', 'cat food kibble', 18.75, '086000100020', 8, 3, 6, 'River Valley Pet'),
  item('collar', 'Leather Dog Collar, Large', 'River Valley', 'Pet supplies', 'dog collar leather', 14.50, '086000100021', 6, 2, 4, 'River Valley Pet'),
  item('rawhide', 'Rawhide Bones, 5 pack', 'River Valley', 'Pet supplies', 'dog treats rawhide bones', 6.99, '086000100022', 14, 4, 8, 'River Valley Pet'),
  item('litter', 'Clay Cat Litter, 20 lb', 'River Valley', 'Pet supplies', 'cat litter clay', 11.25, '086000100023', 10, 4, 8, 'River Valley Pet'),

  item('boots-9', 'Carolina Work Boots, Size 9', 'Carolina', 'Work boots', 'boots work men size 9', 129.00, '086000100024', 3, 1, 2, 'Cumberland Workwear'),
  item('boots-10', 'Carolina Work Boots, Size 10', 'Carolina', 'Work boots', 'boots work men size 10', 129.00, '086000100025', 1, 2, 2, 'Cumberland Workwear'),
  item('boots-11', 'Carolina Work Boots, Size 11', 'Carolina', 'Work boots', 'boots work men size 11', 129.00, '086000100026', 3, 1, 2, 'Cumberland Workwear'),
  item('muck-10', 'Muck Chore Boots, Size 10', 'Muck', 'Work boots', 'muck boots chore waterproof size 10', 89.95, '086000100027', 4, 1, 2, 'Cumberland Workwear'),

  item('hoodie', 'Carhartt Hoodie, Large', 'Carhartt', 'Clothing', 'hoodie sweatshirt jacket clothing', 54.99, '086000100028', 5, 2, 3, 'Cumberland Workwear'),
  item('gloves', 'Leather Work Gloves', 'Cumberland', 'Clothing', 'gloves leather work', 9.75, '086000100029', 18, 6, 12, 'Cumberland Workwear'),
  item('bibs', 'Denim Bib Overalls, Large', 'Key', 'Clothing', 'overalls bibs denim clothing', 49.00, '086000100030', 4, 2, 2, 'Cumberland Workwear'),

  item('tomatoes', 'Tomato Plants, 4-pack', 'Green River', 'Greenhouse', 'tomato vegetable plants garden', 4.50, '086000100031', 20, 8, 16, 'Green River Greenhouse'),
  item('geranium', 'Geranium, 4 inch pot', 'Green River', 'Greenhouse', 'geranium flower red plant', 5.25, '086000100032', 4, 8, 18, 'Green River Greenhouse'),
  item('basket', 'Mixed Hanging Basket', 'Green River', 'Greenhouse', 'hanging basket flowers porch plant', 18.00, '086000100033', 7, 3, 6, 'Green River Greenhouse'),
  item('soil', 'Potting Soil, 1 cu ft', 'Green River', 'Greenhouse', 'soil potting mix plants', 7.99, '086000100034', 15, 6, 12, 'Green River Greenhouse'),

  item('coffee', 'House Blend Coffee, 12 oz', 'Pennyrile', 'Coffee', 'coffee beans house blend', 11.50, '086000100035', 11, 4, 8, 'Pennyrile Home Goods'),

  item('milkcan', 'Galvanized Milk Can', 'Pennyrile', 'Home decor', 'milk can galvanized decor farmhouse', 28.00, '086000100036', 4, 1, 2, 'Pennyrile Home Goods'),
  item('candle', 'Barnwood Soy Candle', 'Pennyrile', 'Home decor', 'candle soy barnwood decor', 14.00, '086000100037', 8, 3, 6, 'Pennyrile Home Goods')
];

/* ---------- search ----------
   Every typed word must appear in the name, brand, category, or keywords.
   "chick" matches chicks and chicken. "boots 10" needs both words.
*/

function wordsOf(text) {
  return String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function wordScore(word, token) {
  if (word === token) return 6;
  if (word.indexOf(token) === 0) {
    var extra = word.length - token.length;
    if (extra <= 2) return 5;
    return 2;
  }
  if (word.indexOf(token) !== -1) return 1;
  return 0;
}

function searchProducts(products, raw) {
  var text = String(raw || '').trim().toLowerCase();
  if (!text) return [];

  var compact = text.replace(/\s+/g, '');
  if (/^\d{8,14}$/.test(compact)) {
    var hits = [];
    for (var i = 0; i < products.length; i++) {
      if (products[i].barcode.indexOf(compact) === 0) hits.push(products[i]);
    }
    if (hits.length) {
      hits.sort(function (a, b) { return a.barcode.localeCompare(b.barcode); });
      return hits;
    }
  }

  var tokens = text.split(/\s+/).filter(Boolean);
  var scored = [];
  for (var p = 0; p < products.length; p++) {
    var product = products[p];
    var words = wordsOf([product.name, product.brand, product.category, product.keywords].join(' '));
    var score = 0;
    var ok = true;
    for (var t = 0; t < tokens.length; t++) {
      var best = 0;
      for (var w = 0; w < words.length; w++) {
        var s = wordScore(words[w], tokens[t]);
        if (s > best) best = s;
      }
      if (best === 0) {
        ok = false;
        break;
      }
      score += best;
    }
    if (ok) scored.push({ product: product, score: score });
  }
  scored.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return a.product.name.localeCompare(b.product.name);
  });
  var out = [];
  for (var n = 0; n < scored.length; n++) out.push(scored[n].product);
  return out;
}

/* ---------- dates, seed sales, owner math ---------- */

function todayKey(value) {
  var d = value ? new Date(value) : new Date();
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

function prettyDate(d) {
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

function shortDate(d) {
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function prettyTime(value) {
  return new Date(value).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  });
}

/* Sample tickets land between 7:30am and now, so the day looks open. */
function earlierToday(now, index, count) {
  var open = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 30, 0, 0);
  var earliest = open.getTime();
  var latest = now.getTime() - 60 * 1000;
  if (latest <= earliest) {
    var midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    earliest = Math.max(now.getTime() - count * 3 * 60 * 1000, midnight + 1000);
    latest = now.getTime() - 1000;
  }
  if (latest <= earliest) return new Date(now.getTime() - 1000).toISOString();
  var frac = count === 1 ? 1 : index / (count - 1);
  return new Date(earliest + (latest - earliest) * frac).toISOString();
}

function buildSeedSales(products, now) {
  var specs = [
    ['S-1001', 'cash', [['layena-pellets', 2], ['shavings', 1], ['coffee', 1]]],
    ['S-1002', 'card', [['naturewise', 1], ['cartons', 2]]],
    ['S-1003', 'card', [['dog-chow', 1], ['gloves', 1], ['rawhide', 1]]],
    ['S-1004', 'charge', [['start-grow', 2], ['lamp', 1], ['waterer', 1]]],
    ['S-1005', 'card', [['sweet-feed', 2], ['cattle-mineral', 1]]],
    ['S-1006', 'cash', [['tomatoes', 3], ['soil', 1], ['candle', 1]]],
    ['S-1007', 'card', [['boots-11', 1]]]
  ];
  var sales = [];
  for (var i = 0; i < specs.length; i++) {
    var lines = [];
    var pairs = specs[i][2];
    for (var j = 0; j < pairs.length; j++) {
      var product = null;
      for (var k = 0; k < products.length; k++) {
        if (products[k].id === pairs[j][0]) product = products[k];
      }
      lines.push({
        id: product.id,
        name: product.name,
        qty: pairs[j][1],
        price: product.price
      });
    }
    var totals = ticketTotals(lines);
    sales.push({
      id: specs[i][0],
      at: earlierToday(now, i, specs.length),
      payment: specs[i][1],
      lines: lines,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total
    });
  }
  return sales;
}

function salesToday() {
  var key = todayKey(new Date());
  var list = [];
  for (var i = 0; i < state.sales.length; i++) {
    if (todayKey(state.sales[i].at) === key) list.push(state.sales[i]);
  }
  return list;
}

function sumTotals(sales) {
  var cents = 0;
  for (var i = 0; i < sales.length; i++) cents += Math.round(sales[i].total * 100);
  return cents / 100;
}

function paymentLabel(id) {
  for (var i = 0; i < PAYMENTS.length; i++) {
    if (PAYMENTS[i].id === id) return PAYMENTS[i].label;
  }
  return id;
}

function paymentBreakdown(sales) {
  var rows = [];
  for (var i = 0; i < PAYMENTS.length; i++) {
    rows.push({ id: PAYMENTS[i].id, label: PAYMENTS[i].label, count: 0, cents: 0 });
  }
  for (var s = 0; s < sales.length; s++) {
    for (var r = 0; r < rows.length; r++) {
      if (rows[r].id === sales[s].payment) {
        rows[r].count += 1;
        rows[r].cents += Math.round(sales[s].total * 100);
      }
    }
  }
  var out = [];
  for (var n = 0; n < rows.length; n++) {
    out.push({
      id: rows[n].id,
      label: rows[n].label,
      count: rows[n].count,
      total: rows[n].cents / 100
    });
  }
  return out;
}

function topSellers(sales, limit) {
  var map = {};
  for (var i = 0; i < sales.length; i++) {
    var lines = sales[i].lines;
    for (var j = 0; j < lines.length; j++) {
      var line = lines[j];
      if (!map[line.id]) map[line.id] = { name: line.name, qty: 0, cents: 0 };
      map[line.id].qty += line.qty;
      map[line.id].cents += lineCents(line.price, line.qty);
    }
  }
  var rows = [];
  for (var id in map) {
    if (!Object.prototype.hasOwnProperty.call(map, id)) continue;
    rows.push({ name: map[id].name, qty: map[id].qty, revenue: map[id].cents / 100 });
  }
  rows.sort(function (a, b) {
    if (b.qty !== a.qty) return b.qty - a.qty;
    if (b.revenue !== a.revenue) return b.revenue - a.revenue;
    return a.name.localeCompare(b.name);
  });
  return rows.slice(0, limit);
}

function lowStockList(products) {
  var list = (products || state.products).filter(function (p) {
    return p.stock <= p.reorderPoint;
  });
  list.sort(function (a, b) {
    if (a.stock !== b.stock) return a.stock - b.stock;
    return a.name.localeCompare(b.name);
  });
  return list;
}

function reorderGroups(products) {
  var low = lowStockList(products);
  var map = {};
  var order = [];
  for (var i = 0; i < low.length; i++) {
    var supplier = low[i].supplier;
    if (!map[supplier]) {
      map[supplier] = [];
      order.push(supplier);
    }
    map[supplier].push(low[i]);
  }
  order.sort(function (a, b) { return a.localeCompare(b); });
  var groups = [];
  for (var g = 0; g < order.length; g++) {
    var items = map[order[g]].slice().sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
    groups.push({ supplier: order[g], items: items });
  }
  return groups;
}

function buildSummary() {
  var sales = salesToday();
  var pays = paymentBreakdown(sales);
  var tops = topSellers(sales, 5);
  var low = lowStockList();
  var groups = reorderGroups();
  var lines = [];
  lines.push('CENTRAL FARMERS SUPPLY');
  lines.push('Greensburg, Kentucky');
  lines.push('End-of-day summary');
  lines.push(prettyDate(new Date()));
  lines.push('Demo — example data');
  lines.push('');
  lines.push('SALES TODAY');
  lines.push(sales.length + (sales.length === 1 ? ' sale' : ' sales'));
  lines.push('Total ' + money(sumTotals(sales)));
  lines.push('');
  lines.push('PAYMENTS');
  for (var p = 0; p < pays.length; p++) {
    lines.push(pays[p].label + ': ' + money(pays[p].total) + ' (' + pays[p].count + ')');
  }
  lines.push('');
  lines.push('TOP SELLERS');
  if (!tops.length) lines.push('No sales yet today.');
  for (var t = 0; t < tops.length; t++) {
    lines.push((t + 1) + '. ' + tops[t].name + ' — ' + tops[t].qty + ' sold (' + money(tops[t].revenue) + ')');
  }
  lines.push('');
  lines.push('LOW STOCK');
  if (!low.length) lines.push('Nothing is at its reorder point.');
  for (var i = 0; i < low.length; i++) {
    lines.push('- ' + low[i].name + ' — ' + low[i].stock + ' on hand (reorder at ' + low[i].reorderPoint + ') — ' + low[i].supplier);
  }
  lines.push('');
  lines.push('REORDER');
  if (!groups.length) lines.push('No orders to send.');
  for (var g = 0; g < groups.length; g++) {
    lines.push(groups[g].supplier);
    for (var n = 0; n < groups[g].items.length; n++) {
      var itemRow = groups[g].items[n];
      lines.push('  ' + itemRow.name + ' — order ' + itemRow.reorderQty);
    }
  }
  lines.push('');
  return lines.join('\n');
}

/* ---------- save / load ---------- */

function freshState() {
  var now = new Date();
  var products = SAMPLE_PRODUCTS.map(function (p) { return Object.assign({}, p); });
  return {
    demoDay: todayKey(now),
    products: products,
    sales: buildSeedSales(products, now),
    cart: [],
    payment: 'cash'
  };
}

function loadState() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    var data = JSON.parse(raw);
    if (!data || !Array.isArray(data.products) || !Array.isArray(data.sales)) return null;
    if (data.demoDay !== todayKey()) return null;
    return {
      demoDay: data.demoDay,
      products: data.products,
      sales: data.sales,
      cart: Array.isArray(data.cart) ? data.cart : [],
      payment: data.payment || 'cash'
    };
  } catch (err) {
    return null;
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      demoDay: state.demoDay,
      products: state.products,
      sales: state.sales,
      cart: state.cart,
      payment: state.payment
    }));
  } catch (err) {
    /* Private browsing can block storage. The screen still works until refresh. */
  }
}

function findProduct(id) {
  for (var i = 0; i < state.products.length; i++) {
    if (state.products[i].id === id) return state.products[i];
  }
  return null;
}

function findByBarcode(code) {
  for (var i = 0; i < state.products.length; i++) {
    if (state.products[i].barcode === code) return state.products[i];
  }
  return null;
}

function normalizeState() {
  var known = false;
  for (var i = 0; i < PAYMENTS.length; i++) {
    if (PAYMENTS[i].id === state.payment) known = true;
  }
  if (!known) state.payment = 'cash';
  var next = [];
  var cart = state.cart || [];
  for (var c = 0; c < cart.length; c++) {
    var product = findProduct(cart[c].id);
    if (!product) continue;
    var qty = Math.max(0, Math.min(cart[c].qty, product.stock));
    if (qty > 0) next.push({ id: product.id, qty: qty });
  }
  state.cart = next;
}

function cartQty(id) {
  for (var i = 0; i < state.cart.length; i++) {
    if (state.cart[i].id === id) return state.cart[i].qty;
  }
  return 0;
}

function cartDetails() {
  var out = [];
  for (var i = 0; i < state.cart.length; i++) {
    var product = findProduct(state.cart[i].id);
    if (!product) continue;
    out.push({
      id: product.id,
      name: product.name,
      price: product.price,
      qty: state.cart[i].qty,
      stock: product.stock
    });
  }
  return out;
}

function nextSaleId(sales) {
  var max = 1000;
  for (var i = 0; i < sales.length; i++) {
    var n = parseInt(String(sales[i].id).replace(/\D/g, ''), 10);
    if (n > max) max = n;
  }
  return 'S-' + (max + 1);
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function label(name) {
  return esc(name)
    .replace(/(\d+)\s+(lb|oz|gal|inch|pack)\b/gi, '$1&nbsp;$2')
    .replace(/\bcu\s+ft\b/gi, 'cu&nbsp;ft');
}

/* ---------- draw ---------- */

function render() {
  renderBanner();
  renderResults();
  renderCart();
  renderOwner();
  syncTabs();
  if (shouldReveal) {
    shouldReveal = false;
    var fresh = document.querySelector('.line.is-new');
    if (fresh && fresh.scrollIntoView) fresh.scrollIntoView({ block: 'nearest' });
  }
}

function renderBanner() {
  var el = document.getElementById('banner');
  if (!banner) {
    el.hidden = true;
    el.className = 'banner';
    el.innerHTML = '';
    return;
  }
  el.hidden = false;
  el.className = 'banner ' + banner.kind;
  if (banner.kind === 'confirm-reset') {
    el.innerHTML =
      '<p>' + esc(banner.text) + '</p>' +
      '<div class="banner-actions">' +
        '<button type="button" data-action="reset-yes">Reset now</button>' +
        '<button type="button" class="ghost" data-action="reset-no">Cancel</button>' +
      '</div>';
    return;
  }
  el.innerHTML =
    '<p>' + esc(banner.text) + '</p>' +
    '<button type="button" class="ghost" data-action="dismiss">Close</button>';
}

function renderResults() {
  var box = document.getElementById('results');
  var heading = document.getElementById('results-heading');
  var q = query.trim();
  if (!q) {
    heading.hidden = true;
    box.innerHTML = '';
    return;
  }
  var matches = searchProducts(state.products, q);
  heading.hidden = false;
  heading.textContent = matches.length === 1 ? '1 match' : matches.length + ' matches';
  if (!matches.length) {
    box.innerHTML = '<p class="empty">No matches</p>';
    return;
  }
  var html = [];
  for (var i = 0; i < matches.length; i++) html.push(resultButton(matches[i]));
  box.innerHTML = html.join('');
}

function resultButton(product) {
  var qty = cartQty(product.id);
  var left = product.stock - qty;
  var stockText;
  if (product.stock <= 0) stockText = 'Out of stock';
  else if (product.stock <= product.reorderPoint) stockText = 'Low · ' + product.stock + ' in stock';
  else stockText = product.stock + ' in stock';
  var pill = qty > 0 ? ' <span class="pill">' + qty + ' in cart</span>' : '';
  var stockClass = product.stock <= product.reorderPoint ? ' low' : '';
  var disabled = left <= 0 ? ' disabled' : '';
  return (
    '<button type="button" class="result" data-action="add" data-id="' + esc(product.id) + '"' + disabled + '>' +
      '<span class="info">' +
        '<span class="name">' + label(product.name) + pill + '</span>' +
        '<span class="meta">' + esc(product.brand) + ' · ' + esc(product.category) +
          ' · <span class="stock' + stockClass + '">' + stockText + '</span></span>' +
      '</span>' +
      '<span class="price">' + money(product.price) + '</span>' +
    '</button>'
  );
}

function renderCart() {
  var details = cartDetails();
  var totals = ticketTotals(details);
  var lines = '';
  if (!details.length) {
    lines = '<p class="empty">No items</p>';
  } else {
    for (var i = 0; i < details.length; i++) lines += cartLine(details[i]);
  }
  var check = '<svg class="check" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.2 8.4 L6.4 11.6 L12.8 4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  var pays = '';
  for (var p = 0; p < PAYMENTS.length; p++) {
    var pressed = state.payment === PAYMENTS[p].id;
    pays += '<button type="button" data-action="pay" data-pay="' + PAYMENTS[p].id + '" aria-pressed="' + (pressed ? 'true' : 'false') + '">' +
      (pressed ? check : '') + esc(PAYMENTS[p].label) + '</button>';
  }
  var disabled = details.length ? '' : ' disabled';
  document.getElementById('cart').innerHTML =
    '<h2 class="h-label">Current sale</h2>' +
    '<div class="cart-lines">' + lines + '</div>' +
    '<div class="cart-foot">' +
      '<div class="totals">' +
        '<div><span>Subtotal</span><span>' + money(totals.subtotal) + '</span></div>' +
        '<div><span>KY sales tax 6%</span><span>' + money(totals.tax) + '</span></div>' +
        '<div class="grand"><span>Total</span><span>' + money(totals.total) + '</span></div>' +
      '</div>' +
      '<div class="pay" role="group" aria-label="Payment type">' + pays + '</div>' +
      '<button type="button" class="primary" id="complete-sale" data-action="complete"' + disabled + '>Complete sale · ' + money(totals.total) + '</button>' +
    '</div>';
}

function cartLine(line) {
  var fresh = line.id === lastAddedId;
  var amount = lineCents(line.price, line.qty) / 100;
  return (
    '<div class="line' + (fresh ? ' is-new' : '') + '">' +
      '<div class="line-top">' +
        '<div class="line-name">' + label(line.name) + '</div>' +
        '<div class="line-amt">' + money(amount) + '</div>' +
      '</div>' +
      '<div class="line-bot">' +
        '<div class="line-meta">' + money(line.price) + ' each · ' + line.stock + ' on shelf</div>' +
        '<div class="qty">' +
          '<button type="button" data-action="dec" data-id="' + esc(line.id) + '" aria-label="Remove one ' + esc(line.name) + '">−</button>' +
          '<span class="n">' + line.qty + '</span>' +
          '<button type="button" data-action="inc" data-id="' + esc(line.id) + '" aria-label="Add one ' + esc(line.name) + '">+</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function renderOwner() {
  var sales = salesToday().slice().sort(function (a, b) {
    return new Date(b.at) - new Date(a.at);
  });
  var pays = paymentBreakdown(sales);
  var tops = topSellers(sales, 5);
  var low = lowStockList();
  var groups = reorderGroups();
  var payHtml = '';
  for (var p = 0; p < pays.length; p++) {
    payHtml += '<div class="split"><span>' + esc(pays[p].label) + '</span><span class="right">' +
      money(pays[p].total) + ' <span class="meta">(' + pays[p].count + ')</span></span></div>';
  }
  var topHtml = '';
  if (!tops.length) topHtml = '<p class="empty">No sales yet</p>';
  for (var t = 0; t < tops.length; t++) {
    topHtml += '<div class="split"><span class="grow">' + (t + 1) + '. ' + label(tops[t].name) +
      '</span><span class="right">' + tops[t].qty + ' · ' + money(tops[t].revenue) + '</span></div>';
  }
  var lowHtml = '';
  if (!low.length) lowHtml = '<p class="empty">None</p>';
  for (var i = 0; i < low.length; i++) {
    lowHtml += '<div class="split"><span class="grow"><strong>' + label(low[i].name) + '</strong><span class="meta">' +
      esc(low[i].supplier) + '</span><span class="meta">Reorder at ' + low[i].reorderPoint + '</span></span><span class="right low">' +
      low[i].stock + ' on hand</span></div>';
  }
  var reorderHtml = '';
  if (!groups.length) reorderHtml = '<p class="empty">None</p>';
  for (var g = 0; g < groups.length; g++) {
    reorderHtml += '<h3>' + esc(groups[g].supplier) + '</h3>';
    for (var n = 0; n < groups[g].items.length; n++) {
      var row = groups[g].items[n];
      reorderHtml += '<div class="split"><span class="grow"><strong>' + label(row.name) + '</strong><span class="meta">' +
        row.stock + ' on hand</span></span><span class="right">Order ' + row.reorderQty + '</span></div>';
    }
  }
  var recentHtml = '';
  if (!sales.length) recentHtml = '<p class="empty">No sales yet</p>';
  var shown = sales.slice(0, 10);
  for (var s = 0; s < shown.length; s++) {
    var sale = shown[s];
    var blurb = [];
    for (var L = 0; L < sale.lines.length; L++) {
      blurb.push(label(sale.lines[L].name) + ' × ' + sale.lines[L].qty);
    }
    recentHtml += '<div class="sale"><div class="split"><span class="grow"><span>' + esc(prettyTime(sale.at)) +
      '</span><span class="meta">' + esc(paymentLabel(sale.payment)) + ' · ' + esc(sale.id) +
      '</span></span><span class="right">' + money(sale.total) + '</span></div><p class="meta sale-items">' +
      blurb.join(', ') + '</p></div>';
  }
  var summaryLabel = summaryOpen ? 'Hide end-of-day summary' : 'End-of-day summary';
  var copyBtn = summaryOpen ? '<button type="button" class="ghost" id="copy-summary" data-action="copy">Copy</button>' : '';
  var pre = summaryOpen ? '<pre id="summary-text" class="summary"></pre>' : '';

  document.getElementById('owner-body').innerHTML =
    '<div class="owner-stack">' +
      '<div class="stats">' +
        '<section class="card stat"><h2 class="h-label">Today’s sales</h2><p class="num">' + money(sumTotals(sales)) +
          '</p><p class="meta">' + esc(shortDate(new Date())) + '</p></section>' +
        '<section class="card stat"><h2 class="h-label">Sales</h2><p class="num">' + sales.length +
          '</p><p class="meta">tickets</p></section>' +
      '</div>' +
      '<div class="pair">' +
        '<section class="card"><h2 class="h-label">Low stock</h2>' + lowHtml + '</section>' +
        '<section class="card"><h2 class="h-label">Reorder</h2>' + reorderHtml + '</section>' +
      '</div>' +
      '<section class="card"><div class="summary-actions">' +
        '<button type="button" class="primary" data-action="summary">' + summaryLabel + '</button>' + copyBtn +
        '</div>' + pre + '</section>' +
      '<div class="pair">' +
        '<section class="card"><h2 class="h-label">Payments</h2>' + payHtml + '</section>' +
        '<section class="card"><h2 class="h-label">Top sellers</h2>' + topHtml + '</section>' +
      '</div>' +
      '<section class="card"><h2 class="h-label">Recent sales</h2>' + recentHtml + '</section>' +
    '</div>';

  var summaryEl = document.getElementById('summary-text');
  if (summaryEl) summaryEl.textContent = buildSummary();
}

function renderMobileBar() {
  var bar = document.getElementById('mobile-bar');
  var details = cartDetails();
  if (view !== 'checkout' || !details.length) {
    bar.hidden = true;
    document.body.classList.remove('has-cart');
    return;
  }
  var totals = ticketTotals(details);
  var count = 0;
  for (var i = 0; i < details.length; i++) count += details[i].qty;
  document.getElementById('mobile-total').textContent =
    count + (count === 1 ? ' item' : ' items') + ' · ' + money(totals.total);
  bar.hidden = false;
  document.body.classList.add('has-cart');
}

function syncTabs() {
  var checkout = view === 'checkout';
  document.getElementById('checkout').hidden = !checkout;
  document.getElementById('owner').hidden = checkout;
  document.getElementById('tab-checkout').setAttribute('aria-selected', checkout ? 'true' : 'false');
  document.getElementById('tab-owner').setAttribute('aria-selected', checkout ? 'false' : 'true');
  renderMobileBar();
}

function renderScanStrip() {
  var html = [];
  for (var i = 0; i < SCAN_DEMOS.length; i++) {
    var demo = SCAN_DEMOS[i];
    var product = null;
    for (var j = 0; j < SAMPLE_PRODUCTS.length; j++) {
      if (SAMPLE_PRODUCTS[j].id === demo.id) product = SAMPLE_PRODUCTS[j];
    }
    if (!product) continue;
    html.push(
      '<button type="button" data-action="scan" data-code="' + product.barcode + '">' +
        '<span>' + esc(demo.label) + '</span>' +
        '<span class="code">' + product.barcode + '</span>' +
      '</button>'
    );
  }
  document.getElementById('scan-buttons').innerHTML = html.join('');
}

/* ---------- actions ---------- */

function setSearchValue(value) {
  var input = document.getElementById('search');
  suppressInput = true;
  input.value = value;
  query = value;
  suppressInput = false;
}

function showView(name) {
  view = name;
  syncTabs();
  if (name === 'checkout') document.getElementById('search').focus();
}

function addProduct(id, fromScan) {
  var product = findProduct(id);
  if (!product) return;
  var line = null;
  for (var i = 0; i < state.cart.length; i++) {
    if (state.cart[i].id === id) line = state.cart[i];
  }
  var current = line ? line.qty : 0;
  if (product.stock <= 0 || current + 1 > product.stock) {
    banner = {
      kind: 'warn',
      text: product.stock <= 0
        ? product.name + ' is out of stock.'
        : 'Only ' + product.stock + ' of ' + product.name + ' on the shelf.'
    };
    if (fromScan) setSearchValue('');
    render();
    if (fromScan) document.getElementById('search').focus();
    return;
  }
  if (line) line.qty += 1;
  else state.cart.push({ id: id, qty: 1 });
  var qtyNow = line ? line.qty : 1;
  cartNote = product.name + ' · ' + qtyNow + ' in this sale';
  lastAddedId = id;
  shouldReveal = true;
  banner = null;
  if (fromScan) setSearchValue('');
  save();
  render();
  if (fromScan) document.getElementById('search').focus();
}

function addProductByBarcode(code) {
  var product = findByBarcode(code);
  if (!product) {
    banner = { kind: 'warn', text: 'No item uses barcode ' + code + '.' };
    setSearchValue('');
    render();
    document.getElementById('search').focus();
    return;
  }
  addProduct(product.id, true);
}

function changeQty(id, delta) {
  var product = findProduct(id);
  var line = null;
  for (var i = 0; i < state.cart.length; i++) {
    if (state.cart[i].id === id) line = state.cart[i];
  }
  if (!product || !line) return;
  var next = line.qty + delta;
  if (next <= 0) {
    var kept = [];
    for (var c = 0; c < state.cart.length; c++) {
      if (state.cart[c].id !== id) kept.push(state.cart[c]);
    }
    state.cart = kept;
    if (lastAddedId === id) lastAddedId = '';
    cartNote = 'Removed ' + product.name;
  } else if (next > product.stock) {
    banner = { kind: 'warn', text: 'Only ' + product.stock + ' of ' + product.name + ' on the shelf.' };
    renderBanner();
    return;
  } else {
    line.qty = next;
    lastAddedId = id;
    shouldReveal = true;
    cartNote = product.name + ' · ' + next + ' in this sale';
    banner = null;
  }
  save();
  render();
}

function setPayment(id) {
  state.payment = id;
  save();
  renderCart();
}

function completeSale() {
  var details = cartDetails();
  if (!details.length) return;
  for (var i = 0; i < details.length; i++) {
    if (details[i].qty > details[i].stock) {
      banner = { kind: 'warn', text: 'Not enough ' + details[i].name + ' on the shelf.' };
      renderBanner();
      return;
    }
  }
  var lines = [];
  for (var n = 0; n < details.length; n++) {
    lines.push({
      id: details[n].id,
      name: details[n].name,
      qty: details[n].qty,
      price: details[n].price
    });
  }
  var totals = ticketTotals(lines);
  var sale = {
    id: nextSaleId(state.sales),
    at: new Date().toISOString(),
    payment: state.payment,
    lines: lines,
    subtotal: totals.subtotal,
    tax: totals.tax,
    total: totals.total
  };
  for (var L = 0; L < lines.length; L++) {
    findProduct(lines[L].id).stock -= lines[L].qty;
  }
  state.sales.push(sale);
  state.cart = [];
  cartNote = '';
  lastAddedId = '';
  save();
  banner = {
    kind: 'success',
    text: 'Sale ' + sale.id + ' saved · ' + paymentLabel(sale.payment) + ' · ' + money(sale.total) + '. Stock on the shelf is updated.'
  };
  render();
  document.getElementById('search').focus();
}

function submitSearch() {
  if (submitLock) return;
  submitLock = true;
  setTimeout(function () { submitLock = false; }, 30);
  var input = document.getElementById('search');
  var compact = input.value.trim().replace(/\s+/g, '');
  if (/^\d{8,14}$/.test(compact)) {
    addProductByBarcode(compact);
    return;
  }
  query = input.value;
  renderResults();
}

function stopScanAnimation() {
  scanQueue = [];
  scanPlaying = false;
  if (scanTimer) {
    clearTimeout(scanTimer);
    scanTimer = null;
  }
}

/* Types a barcode into the box, then hits Enter, like a USB scanner. */
function simulateScan(code) {
  scanQueue.push(code);
  playScanQueue();
}

function playScanQueue() {
  if (scanPlaying) return;
  var code = scanQueue.shift();
  if (!code) return;
  scanPlaying = true;
  var input = document.getElementById('search');
  input.focus();
  var i = 0;
  var tick = function () {
    i += 1;
    setSearchValue(code.slice(0, i));
    if (i < code.length) {
      scanTimer = setTimeout(tick, 16);
    } else {
      scanTimer = setTimeout(function () {
        scanTimer = null;
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        scanPlaying = false;
        playScanQueue();
      }, 40);
    }
  };
  tick();
}

function askReset() {
  banner = {
    kind: 'confirm-reset',
    text: 'Reset the demo back to the sample stock and sample sales?'
  };
  renderBanner();
}

function doReset() {
  stopScanAnimation();
  state = freshState();
  cartNote = '';
  lastAddedId = '';
  summaryOpen = false;
  setSearchValue('');
  save();
  banner = { kind: 'success', text: 'Demo reset. Sample stock and sample sales are back.' };
  render();
  if (view === 'checkout') document.getElementById('search').focus();
}

function copySummary(btn) {
  var pre = document.getElementById('summary-text');
  if (!pre) return;
  var text = pre.textContent;
  var show = function (ok) {
    btn.textContent = ok ? 'Copied' : 'Highlighted — press Ctrl+C or Cmd+C';
  };
  /* execCommand stays inside the click, so Copy works from a plain index.html file. */
  var area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.focus();
  area.select();
  var copied = false;
  try { copied = document.execCommand('copy'); } catch (err) { copied = false; }
  document.body.removeChild(area);
  if (copied) {
    show(true);
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { show(true); }, function () {
      var range = document.createRange();
      range.selectNodeContents(pre);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      show(false);
    });
    return;
  }
  var range = document.createRange();
  range.selectNodeContents(pre);
  var sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  show(false);
}

function onClick(e) {
  var el = e.target.closest('[data-action]');
  if (!el) return;
  var action = el.getAttribute('data-action');
  var id = el.getAttribute('data-id');
  if (action === 'add') addProduct(id, false);
  else if (action === 'inc') changeQty(id, 1);
  else if (action === 'dec') changeQty(id, -1);
  else if (action === 'scan') simulateScan(el.getAttribute('data-code'));
  else if (action === 'tab') showView(el.getAttribute('data-view'));
  else if (action === 'pay') setPayment(el.getAttribute('data-pay'));
  else if (action === 'complete') completeSale();
  else if (action === 'reset') askReset();
  else if (action === 'reset-yes') doReset();
  else if (action === 'reset-no') { banner = null; renderBanner(); }
  else if (action === 'dismiss') { banner = null; renderBanner(); }
  else if (action === 'summary') { summaryOpen = !summaryOpen; renderOwner(); }
  else if (action === 'copy') copySummary(el);
  else if (action === 'jump') {
    document.getElementById('cart').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function bindEvents() {
  document.body.addEventListener('click', onClick);
  var input = document.getElementById('search');
  input.addEventListener('input', function () {
    if (suppressInput) return;
    if (scanPlaying || scanQueue.length) stopScanAnimation();
    query = input.value;
    renderResults();
  });
  input.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    submitSearch();
  });
  document.getElementById('search-form').addEventListener('submit', function (e) {
    e.preventDefault();
    submitSearch();
  });
}

function init() {
  var saved = loadState();
  if (saved) {
    state = saved;
    normalizeState();
  } else {
    state = freshState();
    save();
  }
  renderScanStrip();
  render();
  showView('checkout');
  bindEvents();
}

if (typeof document !== 'undefined') {
  init();
}
