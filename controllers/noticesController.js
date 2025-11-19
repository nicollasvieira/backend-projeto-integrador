import { Notice, NoticeRead, Intern } from '../models/index.js';

export async function listNotices(req, res) {
  try {
    const notices = await Notice.findAll({ order: [['createdAt', 'DESC']] });
    // For each notice, determine if current user (intern) has read it
    let intern = null;
    if (req.user.role === 'intern') {
      intern = await Intern.findOne({ where: { email: req.user.email } });
    }
    const result = await Promise.all(notices.map(async (n) => {
      let read = false;
      if (intern) {
        const r = await NoticeRead.findOne({ where: { NoticeId: n.id, InternId: intern.id } });
        read = !!r;
      }
      return {
        id: n.id,
        title: n.title,
        message: n.message,
        priority: n.priority,
        createdAt: n.createdAt,
        read,
      };
    }));
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to list notices' });
  }
}

export async function createNotice(req, res) {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'Forbidden' });
  const { internIds, title, message, priority } = req.body;
  try {
    const n = await Notice.create({ title, message, priority: priority || 'normal' });
    // If internIds provided, create NoticeRead entries for those interns as "delivered"? We'll leave unread until they mark read.
    // In a full app you'd also send notifications.
    return res.json({ ok: true, notice: n });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create notice' });
  }
}

export async function markRead(req, res) {
  try {
    const id = req.params.id;
    if (req.user.role !== 'intern') return res.status(403).json({ error: 'Only interns can mark read' });
    const intern = await Intern.findOne({ where: { email: req.user.email } });
    if (!intern) return res.status(404).json({ error: 'Intern not found' });
    const notice = await Notice.findByPk(id);
    if (!notice) return res.status(404).json({ error: 'Notice not found' });
    // create NoticeRead if not exists
    const existing = await NoticeRead.findOne({ where: { NoticeId: id, InternId: intern.id } });
    if (!existing) {
      await NoticeRead.create({ NoticeId: id, InternId: intern.id });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to mark read' });
  }
}
