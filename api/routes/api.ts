import { Router } from 'express';
import { NlpController } from '../controllers/nlpController.js';
import { HistoryController, TagController } from '../controllers/contentController.js';
import { processLimiter, generalLimiter } from '../middleware/common.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    code: 0,
    message: 'TextCraft API is running',
    data: {
      status: 'ok',
      timestamp: Date.now(),
      version: '1.0.0',
      port: process.env.PORT || 8675
    },
    requestId: crypto.randomUUID()
  });
});

import crypto from 'crypto';

const nlpRouter = Router();
nlpRouter.use(processLimiter);

nlpRouter.post('/polish', NlpController.polish);
nlpRouter.post('/rewrite', NlpController.rewrite);
nlpRouter.post('/restructure', NlpController.restructure);
nlpRouter.post('/style-transfer', NlpController.styleTransfer);
nlpRouter.post('/expand', NlpController.expand);
nlpRouter.post('/shrink', NlpController.shrink);
nlpRouter.post('/keywords-implant', NlpController.implantKeywords);
nlpRouter.post('/similarity', NlpController.checkSimilarity);
nlpRouter.post('/filter-check', NlpController.checkFilter);

router.use(nlpRouter);

const historyRouter = Router();
historyRouter.use(generalLimiter);

historyRouter.get('/', HistoryController.list);
historyRouter.get('/:id', HistoryController.get);
historyRouter.post('/', HistoryController.create);
historyRouter.put('/:id', HistoryController.update);
historyRouter.delete('/:id', HistoryController.delete);
historyRouter.post('/batch-delete', HistoryController.batchDelete);
historyRouter.post('/export', HistoryController.export);

router.use('/history', historyRouter);

const tagRouter = Router();
tagRouter.use(generalLimiter);

tagRouter.get('/', TagController.list);
tagRouter.post('/', TagController.create);
tagRouter.put('/:id', TagController.update);
tagRouter.delete('/:id', TagController.delete);

router.use('/tags', tagRouter);

export default router;
