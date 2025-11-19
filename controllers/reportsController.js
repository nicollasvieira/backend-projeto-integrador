import { Intern, Task, Delivery, Feedback } from '../models/index.js';
import { Op } from 'sequelize';

export async function getSummary(req, res) {
  try {
    if (req.user.role !== 'director') return res.status(403).json({ error: 'Forbidden' });
    const internsCount = await Intern.count();
    const tasksCount = await Task.count();
    const deliveriesCount = await Delivery.count();
    const feedbackCount = await Feedback.count();

    // overdue tasks: tasks with dueDate < today and not all deliveries present (simplified)
    const today = new Date().toISOString().slice(0, 10);
    const overdue = await Task.count({ where: { dueDate: { [Op.lt]: today } } });

    return res.json({ interns: internsCount, tasks: tasksCount, deliveries: deliveriesCount, feedbacks: feedbackCount, overdue });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to generate report' });
  }
}

export async function monthlyReport(req, res) {
  try {
    if (req.user.role !== 'director') return res.status(403).json({ error: 'Forbidden' });

    // Build last 6 months buckets
    const months = [];
    const labels = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      months.push({ key, label: labels[d.getMonth()], year: d.getFullYear(), month: d.getMonth()+1 });
    }

    const deliveries = await Delivery.findAll();

    // initialize buckets
    const perf = months.map(m => ({ month: m.label, key: m.key, avg: 0, countGrades: 0 }));
    const completed = months.map(m => ({ month: m.label, key: m.key, count: 0 }));

    deliveries.forEach((d) => {
      const dt = new Date(d.submittedAt || d.createdAt || null);
      if (isNaN(dt)) return;
      const key = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}`;
      const idx = perf.findIndex(p => p.key === key);
      if (idx === -1) return;

      // count as completed (submission) if exists
      completed[idx].count += 1;

      // aggregate grade if present and numeric
      const g = parseFloat(d.grade);
      if (!isNaN(g)) {
        // grades are expected 0-10
        perf[idx].avg = (perf[idx].avg * perf[idx].countGrades + g);
        perf[idx].countGrades += 1;
      }
    });

    // finalize averages
    perf.forEach((p) => {
      if (p.countGrades > 0) p.avg = +(p.avg / p.countGrades).toFixed(2);
      else p.avg = 0;
      delete p.countGrades;
      delete p.key;
    });
    completed.forEach(c => delete c.key);

    return res.json({ performance: perf, completed });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to build monthly report' });
  }
}
