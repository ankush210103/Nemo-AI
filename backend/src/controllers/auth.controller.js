import bcrypt from 'bcryptjs';
import { Conversation } from '../models/Conversation.js';
import { Goal } from '../models/Goal.js';
import { Notification } from '../models/Notification.js';
import { Profile } from '../models/Profile.js';
import { Statement } from '../models/Statement.js';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { HttpError, badRequest, conflict, notFound } from '../utils/http.js';

export async function signup(req, res) {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw conflict('An account with this email already exists. Try signing in.');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  await Profile.create({ user: user._id });
  res.status(201).json({ token: signToken(user._id), user });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'That email and password don’t match. Please try again.');
  }
  res.json({ token: signToken(user._id), user });
}

export async function me(req, res) {
  const user = await User.findById(req.userId);
  if (!user) throw notFound('Account not found.');
  res.json({ user });
}

export async function updateMe(req, res) {
  const user = await User.findById(req.userId);
  if (!user) throw notFound('Account not found.');
  const { name, notificationPrefs, pushToken } = req.body;
  if (name !== undefined) user.name = name;
  if (pushToken !== undefined) user.pushToken = pushToken;
  if (notificationPrefs) Object.assign(user.notificationPrefs, notificationPrefs);
  await user.save();
  res.json({ user });
}

export async function changePassword(req, res) {
  const user = await User.findById(req.userId).select('+passwordHash');
  if (!(await bcrypt.compare(req.body.currentPassword, user.passwordHash))) {
    throw badRequest('Your current password is incorrect.');
  }
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
  await user.save();
  res.json({ ok: true });
}

export async function clearMemory(req, res) {
  await User.updateOne({ _id: req.userId }, { $set: { memory: [] } });
  res.json({ ok: true });
}

/** Permanently deletes the account and every record that belongs to it. */
export async function deleteAccount(req, res) {
  const user = req.userId;
  await Promise.all([
    Profile.deleteMany({ user }),
    Transaction.deleteMany({ user }),
    Goal.deleteMany({ user }),
    Conversation.deleteMany({ user }),
    Statement.deleteMany({ user }),
    Notification.deleteMany({ user }),
  ]);
  await User.deleteOne({ _id: user });
  res.status(204).end();
}
