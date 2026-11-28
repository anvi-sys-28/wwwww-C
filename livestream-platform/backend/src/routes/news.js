const express = require('express');
const router = express.Router();

const NEWS_ARTICLES = [
  {
    id: 'news-001',
    headline: 'Kohli and Suryakumar anchor dominant partnership in World Championship encounter',
    summary: 'A sensational display of stroke play and controlled aggression propelled the top order to a formidable total under lights at the MCG.',
    image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=800&q=80',
    date: '2 hours ago',
    source: 'XY Cricket Desk',
    category: 'Match Report'
  },
  {
    id: 'news-002',
    headline: 'Captain Mitchell Marsh praises death bowling discipline despite challenging pitch conditions',
    summary: 'Australian skipper reflected on tactical field placements and fast bowling rotations ahead of the decisive Super Four fixtures.',
    image: 'https://images.unsplash.com/photo-1531415074868-036b1c57e3b0?auto=format&fit=crop&w=800&q=80',
    date: '4 hours ago',
    source: 'Press Trust Media',
    category: 'Interviews'
  },
  {
    id: 'news-003',
    headline: 'Pitch Report: Fast, true bounce expected under lights with early swing assistance',
    summary: 'Curator confirms 6mm grass covering designed to reward seam movement before flattening out into a high-scoring batting paradise.',
    image: 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80',
    date: '6 hours ago',
    source: 'Cricket Insight',
    category: 'Analysis'
  },
  {
    id: 'news-004',
    headline: 'Tournament Semi-Final scenarios: Who needs what to qualify for the summit clash',
    summary: 'With net run rate margins razor thin across Group A, bonus points and boundary count could decide the ultimate knockout berths.',
    image: 'https://images.unsplash.com/photo-1512719994953-9abfc598967f?auto=format&fit=crop&w=800&q=80',
    date: '10 hours ago',
    source: 'Tournament Wire',
    category: 'Standings'
  }
];

router.get('/', (req, res) => {
  res.json({ success: true, data: NEWS_ARTICLES });
});

router.get('/:id', (req, res) => {
  const article = NEWS_ARTICLES.find(a => a.id === req.params.id) || NEWS_ARTICLES[0];
  res.json({ success: true, data: article });
});

module.exports = router;
