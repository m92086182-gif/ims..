const express = require('express');
const session = require('express-session');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('./src/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'imssms-portal-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 }
}));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Seed defaults
(async () => {
  await db.init();
})();

// Admin credentials (as requested)
const ADMIN_USER = 'Mohamed77ngq';
const ADMIN_PASS = 'Mohamed77ngq';

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: 'غير مصرح' });
}

// Routes
app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// Auth
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.isAdmin = true;
    return res.json({ ok: true });
  }
  res.status(401).json({ error: 'بيانات غير صحيحة' });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

// Countries
app.get('/api/countries', async (req, res) => {
  const countries = await db.getCountries();
  res.json(countries);
});

app.post('/api/countries', requireAdmin, async (req, res) => {
  const { name, code, ranges } = req.body || {};
  if (!name || !code) return res.status(400).json({ error: 'الاسم والرمز مطلوبان' });
  const country = await db.addCountry({ id: uuidv4(), name, code, ranges: ranges || [] });
  res.json(country);
});

// Requests
app.get('/api/requests', requireAdmin, async (req, res) => {
  const requests = await db.getRequests();
  res.json(requests);
});

app.post('/api/requests', async (req, res) => {
  const { countryCode, range, count, username } = req.body || {};
  if (!countryCode || !range || !count || !username) {
    return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
  }
  const request = await db.addRequest({
    id: uuidv4(),
    countryCode,
    range,
    count: Number(count),
    username,
    status: 'pending',
    createdAt: Date.now()
  });
  res.json(request);
});

app.post('/api/requests/:id/execute', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const updated = await db.executeRequest(id);
  if (!updated) return res.status(404).json({ error: 'غير موجود' });
  // Create a notification
  await db.addNotification({
    id: uuidv4(),
    message: 'تم تنفيذ طلبك بنجاح',
    createdAt: Date.now()
  });
  res.json(updated);
});

// Accounts ("عمل حساب")
app.post('/api/accounts', async (req, res) => {
  const { fullName, whatsapp, hasExperience } = req.body || {};
  if (!fullName || !whatsapp || typeof hasExperience === 'undefined') {
    return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
  }
  const acc = await db.addAccount({ id: uuidv4(), fullName, whatsapp, hasExperience: !!hasExperience, createdAt: Date.now() });
  res.json(acc);
});

// Notifications
app.get('/api/notifications', async (req, res) => {
  const since = Number(req.query.since || 0);
  const items = await db.getNotificationsSince(since);
  res.json(items);
});

// Admin broadcast: send a custom message to all clients
app.post('/api/admin/broadcast', requireAdmin, async (req, res) => {
  const { message } = req.body || {};
  if (!message || String(message).trim().length === 0) {
    return res.status(400).json({ error: 'الرسالة مطلوبة' });
  }
  const item = await db.addNotification({
    id: uuidv4(),
    message: String(message).trim(),
    createdAt: Date.now(),
    type: 'broadcast'
  });
  res.json({ ok: true, item });
});

// Fallback to index
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`IMSSMS portal running on http://localhost:${PORT}`);
});
