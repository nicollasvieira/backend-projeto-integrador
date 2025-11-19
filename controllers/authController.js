import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export async function register(req, res) {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });

  try {
    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = bcrypt.hashSync(password, 8);
    // Normalize email
    const emailNorm = String(email).trim().toLowerCase();
    // Create registrant as director by default
    const user = await User.create({ name: String(name).trim(), email: emailNorm, passwordHash, role: 'director' });
    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}

export async function updateRole(req, res) {
  const { role } = req.body;
  if (!['intern', 'director'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.role = role;
    await user.save();
    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update role' });
  }
}

export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' });

  try {
    const emailNorm = String(email).trim().toLowerCase();
    let user = await User.findOne({ where: { email: emailNorm } });
    if (!user) {
      // try with raw trimmed value as fallback
      user = await User.findOne({ where: { email: String(email).trim() } });
    }
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    // Try direct compare
    let ok = bcrypt.compareSync(password, user.passwordHash);
    // If direct compare fails, try normalizing common CPF input (remove non-digits)
    if (!ok) {
      try {
        const digits = String(password).replace(/\D/g, '');
        if (digits) ok = bcrypt.compareSync(digits, user.passwordHash);
      } catch (e) {
        // ignore
      }
    }
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
