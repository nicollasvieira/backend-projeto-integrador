import multer from 'multer';
import XLSX from 'xlsx';
import bcrypt from 'bcryptjs';
import { Intern, User, TaskAssignment, Delivery, Feedback, sequelize } from '../models/index.js';
import { Op } from 'sequelize';

const upload = multer({ dest: 'uploads/' });

export async function listInterns(req, res) {
  const interns = await Intern.findAll();
  res.json(interns);
}

export async function createIntern(req, res) {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'Forbidden' });
  const { name, email, startDate, department } = req.body;
  try {
    const intern = await Intern.create({ name, email, startDate, department });
    res.json(intern);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create' });
  }
}

export async function deleteIntern(req, res) {
  if (req.user.role !== 'director') return res.status(403).json({ error: 'Forbidden' });
  const id = req.params.id;
  try {
    const found = await Intern.findByPk(id);
    if (!found) return res.status(404).json({ error: 'Not found' });
    await found.destroy();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete' });
  }
}

export const importUpload = [
  upload.single('file'),
  async (req, res) => {
    if (req.user.role !== 'director') return res.status(403).json({ error: 'Forbidden' });
    if (!req.file) return res.status(400).json({ error: 'No file' });

    try {
      // If caller requested replace, remove all existing interns and intern users first
      const replaceFlag = String(req.query.replace || '').toLowerCase();
      if (replaceFlag === '1' || replaceFlag === 'true' || replaceFlag === 'yes') {
        // Use transaction to ensure consistent cleanup
        const t = await sequelize.transaction();
        try {
          // collect existing intern emails to ensure we remove related users even if their role is inconsistent
          const existingInterns = await Intern.findAll({ attributes: ['email'], transaction: t });
          const emailsToRemove = existingInterns.map((it) => String(it.email || '').trim().toLowerCase()).filter(Boolean);

          // remove dependent records first to avoid FK constraint errors
          await TaskAssignment.destroy({ where: {}, transaction: t });
          await Delivery.destroy({ where: {}, transaction: t });
          await Feedback.destroy({ where: {}, transaction: t });

          // remove interns
          await Intern.destroy({ where: {}, transaction: t });

          // remove user accounts that are interns OR whose emails matched removed interns
          const whereClause = { [Op.or]: [ { role: 'intern' } ] };
          if (emailsToRemove.length) {
            whereClause[Op.or].push({ email: emailsToRemove });
          }
          await User.destroy({ where: whereClause, transaction: t });

          await t.commit();
        } catch (er) {
          console.warn('Failed to clear interns/users before import', er && er.message);
          try { await t.rollback(); } catch (er2) {}
        }
      }
      const workbook = XLSX.readFile(req.file.path);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
          const created = [];
          let processed = 0;
          let skipped = 0;

          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

          function detectEmail(r) {
            // normalize keys to match headers like 'E-mail', ' Email', etc.
            for (const k of Object.keys(r)) {
              const v = String(r[k] || '').trim();
              if (!v) continue;
              if (emailRegex.test(v)) return v;
              const key = String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
              if (key.includes('email') || key.includes('e-mail') || key.includes('e_mail')) return v;
            }
            return '';
          }

          function detectCPF(r) {
            for (const k of Object.keys(r)) {
              const v = String(r[k] || '').trim();
              if (!v) continue;
              const digits = v.replace(/\D/g, '');
              if (digits.length >= 11) return digits; // return only digits
              const key = String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
              if (key.includes('cpf') || key.includes('cnpj')) return v.replace(/\D/g, '');
            }
            return '';
          }

          function detectName(r) {
            // prefer column with header name-like
            for (const k of Object.keys(r)) {
              const key = String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
              if (key.includes('nome') || key.includes('name') || key.includes('fullname') || key.includes('nomecompleto')) {
                const v = String(r[k] || '').trim();
                if (v) return v;
              }
            }
            // fallback: first non-email, non-cpf string
            for (const k of Object.keys(r)) {
              const v = String(r[k] || '').trim();
              if (!v) continue;
              if (emailRegex.test(v)) continue;
              if (/^\d[\d\.\-\/]+$/.test(v.replace(/\s+/g, ''))) continue;
              return v;
            }
            return '';
          }

          const rowErrors = [];
          const normalizedRows = [];
          for (const r of rows) {
            processed += 1;
            const rawName = detectName(r);
            const rawEmail = detectEmail(r);
            const cpf = detectCPF(r);
            const cpfDigits = String(cpf || '').replace(/\D/g, '');
            const startDate = r['Data de Início'] || r['Start Date'] || r['Data Inicio'] || '';
            const department = r['Departamento'] || '';

            const name = String(rawName || '').trim();
            const email = rawEmail ? String(rawEmail).trim().toLowerCase() : '';

            const thisRowErrors = [];
            if (!name) thisRowErrors.push('nome faltando');
            if (!email) thisRowErrors.push('email faltando');
            if (!cpfDigits) thisRowErrors.push('cpf faltando');
            if (cpfDigits && cpfDigits.length < 11) thisRowErrors.push('cpf curto');

            normalizedRows.push({ name, email, cpf: String(cpf || ''), cpfDigits, startDate, department, __rowNum__: processed, errors: thisRowErrors });

            if (thisRowErrors.length) {
              skipped += 1;
              rowErrors.push({ row: processed, errors: thisRowErrors });
              continue;
            }

            try {
              // create user account for intern (email + cpf as password)
              const existingUser = await User.findOne({ where: { email } });
              if (!existingUser) {
                const passwordHash = bcrypt.hashSync(String(cpfDigits), 8);
                await User.create({ name, email, passwordHash, role: 'intern' });
              }
              // create intern record if not exists
              const existingIntern = await Intern.findOne({ where: { email } });
              if (!existingIntern) {
                const intern = await Intern.create({ name, email, cpf: String(cpfDigits), startDate, department });
                created.push(intern);
              }
            } catch (e) {
              // skip duplicates/errors
              console.warn('Skipping row', e && e.message);
              skipped += 1;
              rowErrors.push({ row: processed, errors: [e && e.message ? String(e.message) : 'unknown error'] });
            }
          }
          // If debug=1 param present, include parsed preview and row-level errors to help debugging
          if (String(req.query.debug) === '1') {
            return res.json({ created: created.length, processed, skipped, preview: normalizedRows.slice(0, 20), rowErrors });
          }

          res.json({ created: created.length, processed, skipped });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to import' });
    }
  }
];
