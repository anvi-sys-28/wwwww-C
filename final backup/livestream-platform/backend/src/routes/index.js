const express = require('express');
const router = express.Router();

const eventsRouter = require('./events');
const matchesRouter = require('./matches');
const sourcesRouter = require('./sources');
const configurationsRouter = require('./configurations');
const monitoringRouter = require('./monitoring');
const healthRouter = require('./health');
const seriesRouter = require('./series');
const newsRouter = require('./news');
const casinoRouter = require('./casino');

router.use('/events', eventsRouter);
router.use('/matches', matchesRouter);
router.use('/sources', sourcesRouter);
router.use('/configurations', configurationsRouter);
router.use('/monitoring', monitoringRouter);
router.use('/health', healthRouter);
router.use('/series', seriesRouter);
router.use('/news', newsRouter);
router.use('/casino', casinoRouter);
router.use('/users', casinoRouter);

module.exports = router;
