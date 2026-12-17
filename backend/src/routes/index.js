import express, { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as auth from '../controllers/auth.controller.js';
import * as goals from '../controllers/goals.controller.js';
import * as nemo from '../controllers/nemo.controller.js';
import * as notifications from '../controllers/notifications.controller.js';
import * as profile from '../controllers/profile.controller.js';
import * as statements from '../controllers/statements.controller.js';
import * as transactions from '../controllers/transactions.controller.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as s from '../validators/schemas.js';
import { asyncHandler as h } from '../utils/http.js';

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false });
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.userId,
  message: { error: { message: 'Nemo needs a short breather. Try again in a minute.' } },
});
/** Larger body limit only for routes that receive base64 audio or PDFs. */
const bigJson = express.json({ limit: '15mb' });

export const router = Router();

// Reports configuration (never secrets) so deploys are easy to verify.
router.get('/health', (_req, res) =>
  res.json({
    ok: true,
    service: 'nemo-api',
    ai: { keyConfigured: Boolean(env.geminiApiKey), model: env.geminiModel, fallbackModel: env.geminiFallbackModel || null },
  }),
);

// Auth & account
router.post('/auth/signup', authLimiter, validate(s.signupSchema), h(auth.signup));
router.post('/auth/login', authLimiter, validate(s.loginSchema), h(auth.login));

router.use(requireAuth);

router.get('/me', h(auth.me));
router.patch('/me', validate(s.updateMeSchema), h(auth.updateMe));
router.post('/me/password', validate(s.changePasswordSchema), h(auth.changePassword));
router.delete('/me/memory', h(auth.clearMemory));
router.delete('/me', h(auth.deleteAccount));

// Financial profile, budget, dashboard
router.get('/profile', h(profile.getProfile));
router.patch('/profile', validate(s.profilePatchSchema), h(profile.patchProfile));
router.post('/profile/complete', h(profile.completeOnboarding));
router.patch('/budget', validate(s.budgetSchema), h(profile.patchBudget));
router.get('/snapshot', h(profile.getSnapshot));
router.post('/afford', validate(s.affordSchema), h(profile.afford));

// Transactions
router.get('/transactions', validate(s.transactionQuerySchema, 'query'), h(transactions.list));
router.get('/transactions/breakdown', validate(s.transactionQuerySchema, 'query'), h(transactions.breakdown));
router.post('/transactions', validate(s.transactionSchema), h(transactions.create));
router.patch('/transactions/:id', validate(s.transactionPatchSchema), h(transactions.update));
router.delete('/transactions/:id', h(transactions.remove));

// Goals
router.get('/goals', h(goals.list));
router.post('/goals', validate(s.goalSchema), h(goals.create));
router.patch('/goals/:id', validate(s.goalPatchSchema), h(goals.update));
router.post('/goals/:id/contribute', validate(s.contributeSchema), h(goals.contribute));
router.delete('/goals/:id', h(goals.remove));

// Bank statements
router.get('/statements', h(statements.list));
router.post('/statements', bigJson, validate(s.statementUploadSchema), h(statements.upload));
router.get('/statements/:id', h(statements.get));
router.post('/statements/:id/import', bigJson, validate(s.statementImportSchema), h(statements.importReviewed));
router.delete('/statements/:id', h(statements.remove));

// Nemo (AI)
router.post('/nemo/chat', aiLimiter, validate(s.chatSchema), h(nemo.chat));
router.get('/nemo/conversations', h(nemo.listConversations));
router.delete('/nemo/conversations', h(nemo.deleteAllConversations));
router.get('/nemo/conversations/:id', h(nemo.getConversation));
router.delete('/nemo/conversations/:id', h(nemo.deleteConversation));
router.post('/nemo/voice-onboarding', aiLimiter, bigJson, validate(s.voiceOnboardingSchema), h(nemo.voiceOnboarding));
router.post('/nemo/transcribe', aiLimiter, bigJson, validate(s.transcribeSchema), h(nemo.transcribeAudio));

// Notifications
router.get('/notifications', h(notifications.list));
router.post('/notifications/read', h(notifications.markRead));
router.post('/notifications/:id/read', h(notifications.markRead));
router.post('/notifications/test', h(notifications.test));
router.post('/notifications/run-jobs', h(notifications.runJobs));
