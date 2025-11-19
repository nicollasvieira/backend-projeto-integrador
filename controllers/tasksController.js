import multer from 'multer';
import path from 'path';
import { Task, Intern, TaskAssignment, Delivery, Feedback, User } from '../models/index.js';

const upload = multer({ dest: path.join(process.cwd(), 'backend', 'uploads') });

export async function createTask(req, res) {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'Forbidden' });
  const { title, description, dueDate, priority, internIds } = req.body;
  try {
    const t = await Task.create({ title, description, dueDate, priority, createdBy: req.user.id });
    if (Array.isArray(internIds) && internIds.length) {
      const assigns = internIds.map((iid) => ({ TaskId: t.id, InternId: iid }));
      await TaskAssignment.bulkCreate(assigns);
    }
    return res.json(t);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create task' });
  }
}

export async function listTasks(req, res) {
  try {
    if (req.user.role === 'director') {
      const tasks = await Task.findAll({ include: [{ model: User, as: 'creator' }] });
      return res.json(tasks);
    }
    // intern: return tasks assigned to this intern
    const intern = await Intern.findOne({ where: { email: req.user.email } });
    if (!intern) return res.status(404).json({ error: 'Intern not found' });
    const assignments = await TaskAssignment.findAll({ where: { InternId: intern.id } });
    const taskIds = assignments.map(a => a.TaskId);
    const tasks = await Task.findAll({ where: { id: taskIds } });
    return res.json(tasks);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to list tasks' });
  }
}

export const uploadDelivery = [
  upload.single('file'),
  async (req, res) => {
    try {
      // ensure intern exists
      const intern = await Intern.findOne({ where: { email: req.user.email } });
      if (!intern) return res.status(404).json({ error: 'Intern not found' });
      const taskId = req.params.taskId;
      const filePath = req.file ? req.file.path : null;
      const d = await Delivery.create({ TaskId: taskId, InternId: intern.id, filePath });
      return res.json(d);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to submit delivery' });
    }
  }
];

export async function addFeedback(req, res) {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'Forbidden' });
  const { taskId, deliveryId, message } = req.body;
  try {
    const fb = await Feedback.create({ TaskId: taskId || null, DeliveryId: deliveryId || null, authorId: req.user.id, message });
    return res.json(fb);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to add feedback' });
  }
}

export async function getTaskDetails(req, res) {
  const id = req.params.id;
  try {
    const task = await Task.findByPk(id);
    if (!task) return res.status(404).json({ error: 'Not found' });
    const assignments = await TaskAssignment.findAll({ where: { TaskId: id } });
    const internIds = assignments.map(a => a.InternId);
    const interns = await Intern.findAll({ where: { id: internIds } });
    const deliveries = await Delivery.findAll({ where: { TaskId: id } });
    const feedbacks = await Feedback.findAll({ where: { TaskId: id } });
    return res.json({ task, interns, deliveries, feedbacks });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch details' });
  }
}

export async function overviewTasks(req, res) {
  try {
    if (req.user.role !== 'director') return res.status(403).json({ error: 'Forbidden' });

    // fetch assignments with related task and intern
    const assignments = await TaskAssignment.findAll({ include: [{ model: Intern }, { model: Task }] });

    // fetch deliveries once and map by TaskId_InternId
    const deliveries = await Delivery.findAll();
    const deliveryMap = {};
    deliveries.forEach((d) => {
      deliveryMap[`${d.TaskId}_${d.InternId}`] = d;
    });

    const today = new Date().toISOString().slice(0, 10);

    const rows = assignments.map((a) => {
      const t = a.Task || {};
      const i = a.Intern || {};
      const key = `${a.TaskId}_${a.InternId}`;
      const d = deliveryMap[key];
      let status = 'PENDENTE';
      if (d) {
        status = d.status === 'graded' ? 'CONCLUIDA' : 'CONCLUIDA';
      } else if (t.dueDate && t.dueDate < today) {
        status = 'ATRASADA';
      }
      return {
        id: a.id,
        internName: i.name || '—',
        taskTitle: t.title || '—',
        status,
        note: d && d.grade ? d.grade : (d ? '—' : 'N/A'),
      };
    });

    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to build overview' });
  }
}
