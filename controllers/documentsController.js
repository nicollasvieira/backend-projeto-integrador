import multer from 'multer';
import path from 'path';
import { Document, User } from '../models/index.js';

const upload = multer({ dest: path.join(process.cwd(), 'backend', 'uploads') });

export const uploadDoc = [
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'No file' });
      const doc = await Document.create({
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: req.file.path,
        uploaderId: req.user?.id || null,
        mimeType: req.file.mimetype,
      });
      return res.json(doc);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to upload' });
    }
  }
];

export async function listDocs(req, res) {
  try {
    const docs = await Document.findAll({ include: [{ model: User }] });
    return res.json(docs);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to list documents' });
  }
}
