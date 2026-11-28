import React, { useState, useEffect } from 'react';
import { Newspaper, Clock, ExternalLink, ChevronRight, Bookmark, Share2 } from 'lucide-react';
import { api } from '../../services/api';

export default function NewsTab({ match }) {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadNews() {
      try {
        const res = await api.getNews();
        if (mounted && res && res.data) {
          setNews(res.data);
        }
      } catch (e) {
        console.warn('Failed to load news:', e);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadNews();
    return () => { mounted = false; };
  }, [match]);

  return (
    <div className="space-y-6">
      {/* Tab Header Banner */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-navy-100 text-navy-800 flex items-center justify-center">
            <Newspaper className="w-5 h-5 text-navy-800" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-950">Match News, Reports & Analysis</h2>
            <p className="text-xs text-gray-500">Live reporting from journalists at {match?.venue || 'the venue'}</p>
          </div>
        </div>
        <span className="text-xs bg-navy-50 text-navy-700 font-semibold px-2.5 py-1 rounded-full border border-navy-200">
          {news.length} Articles
        </span>
      </div>

      {/* News Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {news.map((item) => (
          <article
            key={item.id}
            onClick={() => setSelectedArticle(item)}
            className="group cursor-pointer bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md hover:border-cyan-400/60 transition-all flex flex-col"
          >
            {item.image && (
              <div className="relative h-44 bg-navy-950 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.headline}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <span className="absolute top-3 left-3 bg-navy-950/80 backdrop-blur-sm text-cyan-400 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded">
                  {item.category || 'Cricket'}
                </span>
              </div>
            )}

            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-2">
                  <span className="font-semibold text-navy-700">{item.source || 'XY Cricket'}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {item.date || 'Recent'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-navy-950 group-hover:text-cyan-700 transition-colors line-clamp-2 leading-snug">
                  {item.headline}
                </h3>
                <p className="text-xs text-gray-600 mt-2 line-clamp-3 leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-cyan-700 font-semibold group-hover:text-cyan-800">
                <span>Read Full Coverage</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Reader Modal */}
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
