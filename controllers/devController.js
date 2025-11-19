import { sequelize, User, Intern } from '../models/index.js';

export async function resetDatabase(req, res) {
  const secret = req.headers['x-dev-secret'] || req.query.secret;
  const allowed = process.env.DEV_RESET_SECRET || '';
  if (!allowed || secret !== allowed) return res.status(403).json({ error: 'Forbidden' });

  try {
    // Drop and recreate all tables
    await sequelize.drop();
    await sequelize.sync({ force: true });
    return res.json({ ok: true, message: 'Database reset and synced' });
  } catch (err) {
    console.error('Failed reset', err);
    return res.status(500).json({ error: 'Failed to reset database' });
  }
}

export async function normalizeEmails(req, res) {
  const secret = req.headers['x-dev-secret'] || req.query.secret;
  const allowed = process.env.DEV_RESET_SECRET || '';
  if (!allowed || secret !== allowed) return res.status(403).json({ error: 'Forbidden' });

  try {
    const users = await User.findAll();
    let ucount = 0;
    for (const u of users) {
      const e = String(u.email || '').trim().toLowerCase();
      if (e !== u.email) {
        u.email = e;
        await u.save();
        ucount += 1;
      }
    }

    const interns = await Intern.findAll();
    let icount = 0;
    for (const it of interns) {
      const e = String(it.email || '').trim().toLowerCase();
      if (e !== it.email) {
        it.email = e;
        await it.save();
        icount += 1;
      }
    }

    return res.json({ ok: true, usersUpdated: ucount, internsUpdated: icount });
  } catch (err) {
    console.error('normalizeEmails failed', err);
    return res.status(500).json({ error: 'Failed to normalize emails' });
  }
}
