import { Router } from 'express';

// Temporary placeholder so the server can start.
// Replace with the real email logic (nodemailer / mailparser) when needed.
const emailRouter = Router();

emailRouter.all('*', (_req, res) => {
  res.status(501).json({ error: 'Email feature is not set up yet.' });
});

export default emailRouter;
