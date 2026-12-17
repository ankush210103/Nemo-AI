import * as statements from '../services/statements/statements.js';
import { badRequest } from '../utils/http.js';

const MAX_BYTES = 10 * 1024 * 1024;

export async function upload(req, res) {
  const buffer = Buffer.from(req.body.data, 'base64');
  if (!buffer.length) throw badRequest('The file is empty.');
  if (buffer.length > MAX_BYTES) throw badRequest('That file is too large. Please keep it under 10 MB.');
  const statement = await statements.startStatementProcessing(req.userId, { fileName: req.body.fileName, buffer });
  res.status(202).json({ statement });
}

export async function get(req, res) {
  res.json({ statement: await statements.getStatement(req.userId, req.params.id) });
}

export async function list(req, res) {
  res.json({ statements: await statements.listStatements(req.userId) });
}

export async function importReviewed(req, res) {
  res.json(await statements.importStatement(req.userId, req.params.id, req.body));
}

export async function remove(req, res) {
  await statements.deleteStatement(req.userId, req.params.id);
  res.status(204).end();
}
