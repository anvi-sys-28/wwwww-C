import React, { useState, useEffect } from 'react';
import { Newspaper, Clock, ExternalLink, ChevronRight, Search, Filter } from 'lucide-react';
import { api } from '../services/api';

export default function NewsPage() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedArticle, setSelectedArticle] = useState(null);

  useEffect(() => {
    api.getNews()
      .then(res => {
        if (res?.data) setArticles(res.data);
      })
      .catch(console.warn)
      .finally(() => setLoading(false));
  }, []);

  const categories = ['ALL', 'Match Report', 'Interviews', 'Analysis', 'Standings'];

  const filtered = articles.filter(a => {
    if (activeCategory !== 'ALL' && a.category !== activeCategory) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return a.headline.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q);
    }
    return true;
  });

  const featured = filtered[0];
  const regular = filtered.slice(1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <h1 className="text-xl font-black text-navy-950 uppercase tracking-wide flex items-center gap-2">
          <Newspaper className="w-5 h-5 text-cyan-600" />
          XY Cricket Newsroom & Editorial
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Exclusive match coverage, technical pitch reports, player interviews, and tactical breakdowns.
        </p>

        {/* Categories & Search */}
        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  activeCategory === cat
                    ? 'bg-navy-900 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search news..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
        </div>
      </div>

      {/* Featured Big Card */}
      {featured && (
        <div
          onClick={() => setSelectedArticle(featured)}
          className="group cursor-pointer bg-navy-950 rounded-2xl overflow-hidden shadow-lg border border-navy-800 grid grid-cols-1 md:grid-cols-12 transition-all hover:border-cyan-500/50"
        >
          <div className="md:col-span-7 h-64 md:h-96 relative overflow-hidden">
            <img
              src={featured.image}
              alt={featured.headline}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent md:hidden"></div>
          </div>
          <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between text-white">
            <div>
              <div className="flex items-center gap-2 text-xs mb-3">
                <span className="bg-cyan-500 text-navy-950 font-bold px-2.5 py-0.5 rounded text-[10px] uppercase">
                  {featured.category}
                </span>
                <span className="text-navy-300 font-medium">• {featured.date}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white group-hover:text-cyan-400 transition-colors leading-snug">
                {featured.headline}
              </h2>
              <p className="text-xs sm:text-sm text-navy-200 mt-3 leading-relaxed">
                {featured.summary}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-navy-800 flex items-center justify-between text-xs font-semibold text-cyan-400">
              <span>{featured.source}</span>
              <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Read Full Story <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Secondary News Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {regular.map((item) => (
          <div
            key={item.id}
            onClick={() => setSelectedArticle(item)}
            className="group cursor-pointer bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md hover:border-cyan-400 transition-all flex flex-col justify-between"
          >
            {item.image && (
              <div className="relative h-48 bg-navy-950 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.headline}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <span className="absolute top-3 left-3 bg-navy-950/80 backdrop-blur-xs text-cyan-400 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                  {item.category}
                </span>
              </div>
            )}

            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1.5">
                  <span className="font-semibold text-navy-700">{item.source}</span>
                  <span>•</span>
                  <span>{item.date}</span>
                </div>
                <h3 className="text-sm font-bold text-navy-950 group-hover:text-cyan-700 transition-colors line-clamp-2 leading-snug">
                  {item.headline}
                </h3>
                <p className="text-xs text-gray-600 mt-2 line-clamp-2">
                  {item.summary}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-cyan-700 font-bold">
                <span>Read Story</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-gray-200">
            {selectedArticle.image && (
              <div className="relative h-56 bg-navy-950">
                <img
                  src={selectedArticle.image}
                  alt={selectedArticle.headline}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="absolute top-3 right-3 bg-black/60 text-white rounded-full p-1.5 hover:bg-black/90 transition-colors"
                >
                  ✕
                </button>
              </div>
            )}
            <div className="p-6">
              <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                <span className="bg-cyan-50 text-cyan-700 font-bold px-2 py-0.5 rounded text-[11px] uppercase">
                  {selectedArticle.category}
                </span>
                <span>{selectedArticle.source} • {selectedArticle.date}</span>
              </div>
              <h2 className="text-xl font-bold text-navy-950 leading-snug">
                {selectedArticle.headline}
              </h2>
              <div className="mt-4 space-y-3 text-sm text-gray-700 leading-relaxed border-t border-gray-100 pt-4">
                <p>{selectedArticle.summary}</p>
                <p>
                  Specialist commentators at the venue noted that the pitch has offered steady carry with slight variable seam movement under evening floodlights. The tactical balance between boundary scoring and strike rotation has emerged as the pivotal factor in this encounter.
                </p>
                <p>
                  As both teams eye qualification points for the knockout stages, field placements in the middle overs will remain under acute scrutiny from coaching staff and tactical analysts.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end">
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="px-5 py-2 bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold rounded-lg transition-colors"
                >
                  Close Article
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
