const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const dbFile = path.join(dataDir, 'db.json');

async function ensureFile() {
  await fs.promises.mkdir(dataDir, { recursive: true });
  try {
    await fs.promises.access(dbFile, fs.constants.F_OK);
  } catch (_) {
    const seed = {
      countries: [
        { id: 'id', name: 'إندونيسيا', code: 'ID', ranges: ['+62 8XX XXX XXXX'] },
        { id: 'sn', name: 'السنغال', code: 'SN', ranges: ['+221 7X XXX XXXX'] },
        { id: 'eg', name: 'مصر', code: 'EG', ranges: ['+20 1XX XXX XXXX'] }
      ],
      requests: [],
      notifications: [],
      accounts: []
    };
    await fs.promises.writeFile(dbFile, JSON.stringify(seed, null, 2), 'utf8');
  }
}

async function read() {
  const raw = await fs.promises.readFile(dbFile, 'utf8');
  return JSON.parse(raw);
}

async function write(data) {
  await fs.promises.writeFile(dbFile, JSON.stringify(data, null, 2), 'utf8');
}

module.exports = {
  async init() {
    await ensureFile();
  },
  async getCountries() {
    await ensureFile();
    const d = await read();
    return d.countries;
  },
  async addCountry(country) {
    await ensureFile();
    const d = await read();
    d.countries.push(country);
    await write(d);
    return country;
  },
  async getRequests() {
    await ensureFile();
    const d = await read();
    return d.requests.sort((a,b)=>b.createdAt - a.createdAt);
  },
  async addRequest(reqItem) {
    await ensureFile();
    const d = await read();
    d.requests.push(reqItem);
    await write(d);
    return reqItem;
  },
  async executeRequest(id) {
    await ensureFile();
    const d = await read();
    const idx = d.requests.findIndex(r => r.id === id);
    if (idx === -1) return null;
    d.requests[idx].status = 'executed';
    d.requests[idx].executedAt = Date.now();
    await write(d);
    return d.requests[idx];
  },
  async addNotification(item) {
    await ensureFile();
    const d = await read();
    d.notifications.push(item);
    await write(d);
    return item;
  },
  async getNotificationsSince(sinceTs) {
    await ensureFile();
    const d = await read();
    return d.notifications.filter(n => n.createdAt > sinceTs).sort((a,b)=>a.createdAt - b.createdAt);
  },
  async addAccount(acc) {
    await ensureFile();
    const d = await read();
    d.accounts.push(acc);
    await write(d);
    return acc;
  }
};
