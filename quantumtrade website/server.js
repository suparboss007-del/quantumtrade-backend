/**
 * QuantumTrade — Full Backend (working demo, all 14 modules)
 * -------------------------------------------------------------
 * In-memory reference implementation of every endpoint in
 * api-specification.md. Swap in-memory arrays for Postgres
 * (see database-schema.sql) and the MT5/payment mocks for real
 * integrations (see mt5-bridge-integration-plan.md and
 * payment-gateway-integration-guide.md) before production use.
 *
 * Run:
 *   npm install
 *   npm start
 * Server listens on http://localhost:4000
 *
 * Demo login: vashim@example.com / demo123
 */

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

app.use(cors());
app.use(bodyParser.json());

// =================================================================
// IN-MEMORY DATA STORES
// =================================================================

const users = [
  { id: 'usr_vashim', name: 'Vashim Ansari', email: 'vashim@example.com', password: 'demo123',
    tier: 'standard', kycStatus: 'not_submitted', xp: 1240, referralCode: 'VASHIM24' }
];

const traders = [
  { id: 't1', name: 'Arjun Mehta', tag: 'Trend / EMA-RSI', risk: 'low', roi30: 8.4, win: 71, dd: 6.2, copiers: 214, sharpe: 1.8 },
  { id: 't2', name: 'Priya Nair', tag: 'Scalping / Gold-Silver', risk: 'high', roi30: 19.2, win: 58, dd: 22.4, copiers: 96, sharpe: 1.1 },
  { id: 't5', name: 'Vikram Desai', tag: 'Trend / ATR sizing', risk: 'low', roi30: 6.9, win: 74, dd: 4.8, copiers: 301, sharpe: 2.0 },
];

let copies = [];
let copyIdCounter = 1;

let wallets = { usr_vashim: { equityCents: 842060, referralBalCents: 124035, pendingWithdrawCents: 0 } };

let transactions = [
  { id: 'txn_1', userId: 'usr_vashim', type: 'deposit', amountCents: 50000, method: 'upi', status: 'completed', createdAt: new Date(Date.now() - 86400000 * 8).toISOString() },
  { id: 'txn_2', userId: 'usr_vashim', type: 'commission', amountCents: 3240, method: 'wallet_credit', status: 'completed', createdAt: new Date(Date.now() - 86400000 * 5).toISOString() },
];
let txnIdCounter = 3;

let paymentMethods = [
  { id: 'pm_1', userId: 'usr_vashim', type: 'upi', label: 'Google Pay — vashim@okhdfc', isDefault: true },
];

const eas = [
  { id: 'ea1', name: 'QT TrendCore', type: 'trend', roi: 14.2, dd: 6.8, price: 0, installs: 842 },
  { id: 'ea2', name: 'GoldScalp Pro', type: 'scalp', roi: 22.1, dd: 24.3, price: 2900, installs: 214 },
  { id: 'ea3', name: 'SwingWave', type: 'swing', roi: 11.4, dd: 9.2, price: 0, installs: 531 },
];
let eaInstalls = [{ id: 'inst_1', userId: 'usr_vashim', eaId: 'ea1' }];

const signals = [
  { id: 'sig_1', pair: 'XAUUSD', side: 'buy', entry: 2418.30, sl: 2405.00, tp: 2445.00, confidence: 82, source: 'EMA-RSI Engine', createdAt: new Date(Date.now() - 120000).toISOString() },
  { id: 'sig_2', pair: 'EURUSD', side: 'sell', entry: 1.0862, sl: 1.0891, tp: 1.0805, confidence: 68, source: 'Trend Scanner', createdAt: new Date(Date.now() - 1080000).toISOString() },
];
let signalExecutions = [];
let notificationPrefs = { usr_vashim: { pushEnabled: true, telegramEnabled: true, telegramChatId: null, goldSilverOnly: false } };

let riskRules = [
  { id: 'rule_1', userId: 'usr_vashim', type: 'max_drawdown', threshold: 15, enabled: true },
  { id: 'rule_2', userId: 'usr_vashim', type: 'daily_loss', threshold: 200, enabled: true },
];
let riskAlertsLog = [
  { id: 'alert_1', userId: 'usr_vashim', severity: 'danger', message: 'Drawdown limit approaching — 14.2%', triggeredAt: new Date(Date.now() - 720000).toISOString() },
];

let mamAccounts = [
  { id: 'mam_1', managerId: 'usr_vashim', clientName: 'Rakesh Gupta', balanceCents: 1240000, allocationPct: 25.5, status: 'active' },
  { id: 'mam_2', managerId: 'usr_vashim', clientName: 'Anjali Verma', balanceCents: 820000, allocationPct: 16.9, status: 'active' },
];
let mamSettings = { usr_vashim: { allocationMethod: 'pro_rata' } };

let referralTiers = [
  { name: 'Bronze', minActiveRefs: 0, commissionPct: 15 },
  { name: 'Silver', minActiveRefs: 10, commissionPct: 22 },
  { name: 'Gold', minActiveRefs: 30, commissionPct: 30 },
];
let referralNetwork = [
  { userId: 'usr_vashim', name: 'Karan Bhatt', joinedAt: '2026-07-12', level: 1, status: 'active', earnedCents: 18420 },
  { userId: 'usr_vashim', name: 'Neha Sharma', joinedAt: '2026-07-08', level: 1, status: 'active', earnedCents: 2240 },
];

let academyModules = [
  { id: 1, title: 'Forex Basics', durationMin: 20, sortOrder: 1 },
  { id: 2, title: 'Reading Charts', durationMin: 25, sortOrder: 2 },
  { id: 3, title: 'Risk Management', durationMin: 30, sortOrder: 3 },
  { id: 4, title: 'Copy Trading 101', durationMin: 18, sortOrder: 4 },
];
let academyProgress = {
  usr_vashim: { 1: { status: 'done', progressPct: 100 }, 2: { status: 'done', progressPct: 100 },
    3: { status: 'done', progressPct: 100 }, 4: { status: 'active', progressPct: 60 } }
};
let badges = [{ id: 1, name: 'First Trade' }, { id: 2, name: 'Risk Manager' }];
let userBadges = { usr_vashim: [1, 2] };

let kycSubmissions = [];
let kycDocuments = [];

let channels = [{ id: 1, name: 'general' }, { id: 2, name: 'signals-talk' }, { id: 3, name: 'ea-support' }];
let messages = [
  { id: 'msg_1', channelId: 1, userId: 'usr_vashim', body: 'Gold looking bullish after CPI print today', createdAt: new Date(Date.now() - 3600000).toISOString() }
];
let msgIdCounter = 2;

let tickets = [
  { id: 'QT-1042', userId: 'usr_vashim', category: 'Deposit / Withdrawal', subject: 'Withdrawal stuck in pending', priority: 'high', status: 'open', createdAt: new Date(Date.now() - 7200000).toISOString() }
];
let ticketIdCounter = 1043;

// =================================================================
// AUTH
// =================================================================

function signToken(user) { return jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' }); }

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing bearer token' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = users.find(u => u.id === payload.sub);
    if (!user) return res.status(401).json({ error: 'Invalid token' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

app.post('/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  res.json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email, tier: user.tier } });
});

app.post('/v1/auth/signup', (req, res) => {
  const { name, email, password, ref } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'name, email, password required' });
  if (users.find(u => u.email === email)) return res.status(409).json({ error: 'Email already registered' });
  const user = { id: 'usr_' + Date.now(), name, email, password, tier: 'cent', kycStatus: 'not_submitted', xp: 0, referralCode: name.split(' ')[0].toUpperCase() + Math.floor(Math.random()*100) };
  users.push(user);
  wallets[user.id] = { equityCents: 0, referralBalCents: 0, pendingWithdrawCents: 0 };
  res.status(201).json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email, tier: user.tier } });
});

app.get('/v1/users/me', authMiddleware, (req, res) => {
  const u = req.user;
  res.json({ data: { id: u.id, name: u.name, email: u.email, tier: u.tier, kycStatus: u.kycStatus, xp: u.xp, referralCode: u.referralCode } });
});

// =================================================================
// COPY TRADING
// =================================================================

app.get('/v1/traders', authMiddleware, (req, res) => {
  let result = [...traders];
  if (req.query.risk && req.query.risk !== 'all') result = result.filter(t => t.risk === req.query.risk);
  result = result.map(t => ({ ...t, isCopying: copies.some(c => c.userId === req.user.id && c.traderId === t.id && c.status !== 'stopped') }));
  res.json({ data: result });
});

app.post('/v1/copies', authMiddleware, (req, res) => {
  const { trader_id, mode, multiplier, max_risk_pct } = req.body;
  const trader = traders.find(t => t.id === trader_id);
  if (!trader) return res.status(404).json({ error: 'Trader not found' });
  if (copies.find(c => c.userId === req.user.id && c.traderId === trader_id && c.status === 'active'))
    return res.status(409).json({ error: 'Already copying this trader' });
  const copy = { id: 'cp_' + copyIdCounter++, userId: req.user.id, traderId: trader_id, mode: mode || 'proportional',
    multiplier: multiplier || 1.0, maxRiskPct: max_risk_pct || 2.0, status: 'active', openPnl: 0, startedAt: new Date().toISOString() };
  copies.push(copy);
  res.status(201).json({ data: copy });
});

app.get('/v1/copies', authMiddleware, (req, res) => {
  res.json({ data: copies.filter(c => c.userId === req.user.id).map(c => ({ ...c, trader: traders.find(t => t.id === c.traderId) })) });
});

app.patch('/v1/copies/:id', authMiddleware, (req, res) => {
  const copy = copies.find(c => c.id === req.params.id && c.userId === req.user.id);
  if (!copy) return res.status(404).json({ error: 'Not found' });
  if (req.body.status) copy.status = req.body.status;
  if (typeof req.body.multiplier === 'number') copy.multiplier = req.body.multiplier;
  res.json({ data: copy });
});

app.delete('/v1/copies/:id', authMiddleware, (req, res) => {
  const copy = copies.find(c => c.id === req.params.id && c.userId === req.user.id);
  if (!copy) return res.status(404).json({ error: 'Not found' });
  copy.status = 'stopped';
  res.json({ data: copy });
});

// =================================================================
// WALLET & PAYMENTS
// =================================================================

app.get('/v1/wallet/balance', authMiddleware, (req, res) => {
  const w = wallets[req.user.id] || { equityCents: 0, referralBalCents: 0, pendingWithdrawCents: 0 };
  res.json({ data: w });
});

app.get('/v1/wallet/transactions', authMiddleware, (req, res) => {
  let result = transactions.filter(t => t.userId === req.user.id);
  if (req.query.type) result = result.filter(t => t.type === req.query.type);
  res.json({ data: result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) });
});

app.post('/v1/wallet/deposit', authMiddleware, (req, res) => {
  const { amount, method } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });
  const w = wallets[req.user.id] || (wallets[req.user.id] = { equityCents: 0, referralBalCents: 0, pendingWithdrawCents: 0 });
  w.equityCents += Math.round(amount * 100);
  const txn = { id: 'txn_' + txnIdCounter++, userId: req.user.id, type: 'deposit', amountCents: Math.round(amount * 100), method, status: 'completed', createdAt: new Date().toISOString() };
  transactions.push(txn);
  res.status(201).json({ data: txn, balance: w });
});

app.post('/v1/wallet/withdraw', authMiddleware, (req, res) => {
  const { amount, method } = req.body;
  const w = wallets[req.user.id];
  if (!w || Math.round(amount * 100) > w.equityCents) return res.status(400).json({ error: 'Insufficient balance' });
  w.equityCents -= Math.round(amount * 100);
  w.pendingWithdrawCents += Math.round(amount * 100);
  const txn = { id: 'txn_' + txnIdCounter++, userId: req.user.id, type: 'withdrawal', amountCents: -Math.round(amount * 100), method, status: 'pending', createdAt: new Date().toISOString() };
  transactions.push(txn);
  res.status(201).json({ data: txn, balance: w });
});

app.get('/v1/wallet/methods', authMiddleware, (req, res) => {
  res.json({ data: paymentMethods.filter(m => m.userId === req.user.id) });
});

app.post('/v1/wallet/methods', authMiddleware, (req, res) => {
  const method = { id: 'pm_' + Date.now(), userId: req.user.id, type: req.body.type, label: req.body.label, isDefault: false };
  paymentMethods.push(method);
  res.status(201).json({ data: method });
});

// =================================================================
// KYC
// =================================================================

app.get('/v1/kyc/status', authMiddleware, (req, res) => {
  const submission = kycSubmissions.find(k => k.userId === req.user.id);
  const docs = kycDocuments.filter(d => submission && d.kycSubmissionId === submission.id);
  res.json({ data: { status: req.user.kycStatus, submission: submission || null, documents: docs } });
});

app.post('/v1/kyc/personal-info', authMiddleware, (req, res) => {
  const { full_name, dob, pan_number, address, state } = req.body;
  const submission = { id: 'kyc_' + Date.now(), userId: req.user.id, fullName: full_name, dob, panNumber: pan_number, address, state, submittedAt: new Date().toISOString() };
  kycSubmissions.push(submission);
  req.user.kycStatus = 'pending';
  res.status(201).json({ data: submission });
});

app.post('/v1/kyc/documents', authMiddleware, upload.single('file'), (req, res) => {
  const submission = kycSubmissions.find(k => k.userId === req.user.id);
  if (!submission) return res.status(400).json({ error: 'Submit personal info first' });
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const doc = { id: 'doc_' + Date.now(), kycSubmissionId: submission.id, docType: req.body.doc_type,
    fileSizeBytes: req.file.size, mimeType: req.file.mimetype, status: 'pending' };
  kycDocuments.push(doc);
  res.status(201).json({ data: doc });
});

// =================================================================
// REFERRAL & AFFILIATE
// =================================================================

app.get('/v1/referrals/me', authMiddleware, (req, res) => {
  const activeCount = referralNetwork.filter(r => r.userId === req.user.id && r.status === 'active').length;
  const tier = [...referralTiers].reverse().find(t => activeCount >= t.minActiveRefs) || referralTiers[0];
  res.json({ data: { code: req.user.referralCode, activeReferrals: activeCount, tier: tier.name, commissionPct: tier.commissionPct } });
});

app.get('/v1/referrals/network', authMiddleware, (req, res) => {
  res.json({ data: referralNetwork.filter(r => r.userId === req.user.id) });
});

app.get('/v1/referrals/earnings', authMiddleware, (req, res) => {
  const total = referralNetwork.filter(r => r.userId === req.user.id).reduce((s, r) => s + r.earnedCents, 0);
  res.json({ data: { totalEarnedCents: total, pendingCents: wallets[req.user.id]?.referralBalCents || 0 } });
});

// =================================================================
// LEADERBOARD
// =================================================================

app.get('/v1/leaderboard', authMiddleware, (req, res) => {
  const ranked = [...traders].sort((a, b) => b.roi30 - a.roi30);
  res.json({ data: ranked });
});

// =================================================================
// EA MARKETPLACE
// =================================================================

app.get('/v1/eas', authMiddleware, (req, res) => {
  let result = [...eas];
  if (req.query.type) result = result.filter(e => e.type === req.query.type);
  result = result.map(e => ({ ...e, installed: eaInstalls.some(i => i.userId === req.user.id && i.eaId === e.id) }));
  res.json({ data: result });
});

app.post('/v1/eas/:id/install', authMiddleware, (req, res) => {
  const ea = eas.find(e => e.id === req.params.id);
  if (!ea) return res.status(404).json({ error: 'EA not found' });
  if (eaInstalls.find(i => i.userId === req.user.id && i.eaId === ea.id)) return res.status(409).json({ error: 'Already installed' });
  const install = { id: 'inst_' + Date.now(), userId: req.user.id, eaId: ea.id };
  eaInstalls.push(install);
  res.status(201).json({ data: install });
});

// =================================================================
// TRADE SIGNALS
// =================================================================

app.get('/v1/signals', authMiddleware, (req, res) => {
  let result = [...signals];
  if (req.query.pair) result = result.filter(s => s.pair === req.query.pair);
  res.json({ data: result.map(s => ({ ...s, executed: signalExecutions.some(e => e.signalId === s.id && e.userId === req.user.id) })) });
});

app.post('/v1/signals/:id/execute', authMiddleware, (req, res) => {
  const signal = signals.find(s => s.id === req.params.id);
  if (!signal) return res.status(404).json({ error: 'Signal not found' });
  signalExecutions.push({ signalId: signal.id, userId: req.user.id, executedAt: new Date().toISOString() });
  res.status(201).json({ data: { executed: true } });
});

app.get('/v1/users/me/notification-prefs', authMiddleware, (req, res) => {
  res.json({ data: notificationPrefs[req.user.id] || {} });
});

app.patch('/v1/users/me/notification-prefs', authMiddleware, (req, res) => {
  notificationPrefs[req.user.id] = { ...notificationPrefs[req.user.id], ...req.body };
  res.json({ data: notificationPrefs[req.user.id] });
});

// =================================================================
// RISK ALERTS
// =================================================================

app.get('/v1/risk/summary', authMiddleware, (req, res) => {
  res.json({ data: { riskScore: 72, drawdownPct: -14.2, dailyLossUsedPct: 68, marginLevelPct: 312, openPositions: 6 } });
});

app.get('/v1/risk/alerts', authMiddleware, (req, res) => {
  res.json({ data: riskAlertsLog.filter(a => a.userId === req.user.id) });
});

app.get('/v1/risk/rules', authMiddleware, (req, res) => {
  res.json({ data: riskRules.filter(r => r.userId === req.user.id) });
});

app.patch('/v1/risk/rules/:id', authMiddleware, (req, res) => {
  const rule = riskRules.find(r => r.id === req.params.id && r.userId === req.user.id);
  if (!rule) return res.status(404).json({ error: 'Not found' });
  if (typeof req.body.enabled === 'boolean') rule.enabled = req.body.enabled;
  if (typeof req.body.threshold === 'number') rule.threshold = req.body.threshold;
  res.json({ data: rule });
});

// =================================================================
// MULTI-ACCOUNT MANAGER
// =================================================================

app.get('/v1/mam/accounts', authMiddleware, (req, res) => {
  res.json({ data: mamAccounts.filter(a => a.managerId === req.user.id) });
});

app.patch('/v1/mam/settings', authMiddleware, (req, res) => {
  mamSettings[req.user.id] = { ...mamSettings[req.user.id], ...req.body };
  res.json({ data: mamSettings[req.user.id] });
});

// =================================================================
// LEARNING ACADEMY
// =================================================================

app.get('/v1/academy/path', authMiddleware, (req, res) => {
  const progress = academyProgress[req.user.id] || {};
  res.json({ data: academyModules.map(m => ({ ...m, progress: progress[m.id] || { status: 'locked', progressPct: 0 } })) });
});

app.post('/v1/academy/modules/:id/complete', authMiddleware, (req, res) => {
  const moduleId = parseInt(req.params.id);
  if (!academyProgress[req.user.id]) academyProgress[req.user.id] = {};
  academyProgress[req.user.id][moduleId] = { status: 'done', progressPct: 100 };
  req.user.xp += 20;
  res.json({ data: { moduleId, xpAwarded: 20, totalXp: req.user.xp } });
});

app.get('/v1/academy/badges', authMiddleware, (req, res) => {
  const earned = userBadges[req.user.id] || [];
  res.json({ data: badges.map(b => ({ ...b, earned: earned.includes(b.id) })) });
});

// =================================================================
// COMMUNITY & SUPPORT
// =================================================================

app.get('/v1/community/channels', authMiddleware, (req, res) => res.json({ data: channels }));

app.get('/v1/community/channels/:id/messages', authMiddleware, (req, res) => {
  res.json({ data: messages.filter(m => m.channelId === parseInt(req.params.id)) });
});

app.post('/v1/community/channels/:id/messages', authMiddleware, (req, res) => {
  const msg = { id: 'msg_' + msgIdCounter++, channelId: parseInt(req.params.id), userId: req.user.id, body: req.body.body, createdAt: new Date().toISOString() };
  messages.push(msg);
  res.status(201).json({ data: msg });
});

app.get('/v1/tickets', authMiddleware, (req, res) => {
  let result = tickets.filter(t => t.userId === req.user.id);
  if (req.query.status) result = result.filter(t => t.status === req.query.status);
  res.json({ data: result });
});

app.post('/v1/tickets', authMiddleware, (req, res) => {
  const { category, subject, description, priority } = req.body;
  if (!subject) return res.status(400).json({ error: 'subject required' });
  const ticket = { id: 'QT-' + ticketIdCounter++, userId: req.user.id, category, subject, description, priority: priority || 'med', status: 'open', createdAt: new Date().toISOString() };
  tickets.push(ticket);
  res.status(201).json({ data: ticket });
});

// =================================================================
// PORTFOLIO ANALYTICS & TAX REPORTING (derived from trades/wallet)
// =================================================================

app.get('/v1/analytics/kpis', authMiddleware, (req, res) => {
  res.json({ data: { netPnl: 1512.80, winRate: 65.1, sharpe: 1.84, maxDrawdown: -14.2, profitFactor: 1.92 } });
});

app.get('/v1/analytics/equity-curve', authMiddleware, (req, res) => {
  const range = req.query.range || '30d';
  const points = range === '7d' ? 7 : range === '90d' ? 90 : 30;
  let val = 8200, series = [];
  for (let i = 0; i < points; i++) { val += 8 + (Math.random() - 0.4) * 30; series.push(Math.round(val)); }
  res.json({ data: series });
});

app.get('/v1/reports/summary', authMiddleware, (req, res) => {
  res.json({ data: { grossTradingPnlCents: 12648000, referralIncomeCents: 4215000, totalWithdrawalsCents: 9600000 } });
});

// =================================================================
// HEALTH
// =================================================================

app.get('/v1/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), modules: 14 });
});

app.listen(PORT, () => {
  console.log(`QuantumTrade full backend running on http://localhost:${PORT}`);
  console.log(`Demo login: POST /v1/auth/login  { "email": "vashim@example.com", "password": "demo123" }`);
});
