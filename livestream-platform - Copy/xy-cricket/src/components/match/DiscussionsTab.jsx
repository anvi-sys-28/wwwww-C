import React, { useState } from 'react';
import { api } from '../../services/api';
import { MessageSquare, ThumbsUp, Send, User, Reply } from 'lucide-react';

export function DiscussionsTab({ match, onCommentAdded }) {
  if (!match) return null;
  const [commentText, setCommentText] = useState('');
  const [authorName, setAuthorName] = useState('Cricket Fan');
  const [submitting, setSubmitting] = useState(false);
  const [localComments, setLocalComments] = useState(match?.comments || []);
  const [replyTo, setReplyTo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setSubmitting(true);
    const newComment = {
      commentId: 'c_' + Date.now(),
      author: authorName.trim() || 'Guest Fan',
      text: commentText.trim(),
      likes: 0,
      timestamp: new Date()
    };

    // Optimistic UI update
    setLocalComments(prev => [newComment, ...prev]);
    setCommentText('');
    setReplyTo(null);

    try {
      await api.addComment(match.externalMatchId, {
        author: newComment.author,
        text: newComment.text
      });
      if (onCommentAdded) onCommentAdded();
    } catch (err) {
      console.warn('Comment sync error:', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (commentId) => {
    setLocalComments(prev =>
      prev.map(c => c.commentId === commentId ? { ...c, likes: (c.likes || 0) + 1 } : c)
    );
    try {
      await api.likeComment(match.externalMatchId, commentId);
    } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Discussion Input Box */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <MessageSquare size={15} className="text-cyan-600" />
            <span>Join the Match Discussion</span>
          </h3>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            Guest Mode (No login required)
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex gap-3">
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Your Name (e.g. Rahul S.)"
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-cyan-500 font-medium w-48"
            />
            {replyTo && (
              <span className="text-xs text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded-md border border-cyan-200 flex items-center gap-1">
                Replying to: <strong>{replyTo}</strong>
                <button type="button" onClick={() => setReplyTo(null)} className="ml-1 text-slate-400 hover:text-slate-600">✕</button>
              </span>
            )}
          </div>

          <textarea
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Share your thoughts, match predictions, or tactical reactions..."
            rows={3}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-800 focus:outline-none focus:border-cyan-500 resize-none"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !commentText.trim()}
              className="flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
            >
              <Send size={13} />
              <span>{submitting ? 'Posting...' : 'Post Comment'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Comments List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800">
          <span>Live Match Comments ({localComments.length})</span>
          <span className="text-[11px] text-slate-500 font-normal">Auto-moderated community</span>
        </div>

        <div className="divide-y divide-slate-100">
          {localComments.length > 0 ? (
            localComments.map((c, idx) => (
              <div key={c.commentId || idx} className="p-4 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-[10px] font-bold">
                      {c.author ? c.author[0].toUpperCase() : 'U'}
                    </div>
                    <span className="font-bold text-xs text-slate-900">{c.author}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {c.timestamp ? new Date(c.timestamp).toLocaleTimeString() : 'Just now'}
                  </span>
                </div>

                <p className="text-xs text-slate-700 pl-8 leading-relaxed mb-2.5">
                  {c.text}
                </p>

                <div className="pl-8 flex items-center gap-4 text-[11px] text-slate-500">
                  <button
                    onClick={() => handleLike(c.commentId)}
                    className="flex items-center gap-1 hover:text-cyan-600 transition-colors font-medium"
                  >
                    <ThumbsUp size={12} />
                    <span>{c.likes || 0} Likes</span>
                  </button>

                  <button
                    onClick={() => setReplyTo(c.author)}
                    className="flex items-center gap-1 hover:text-cyan-600 transition-colors font-medium"
                  >
                    <Reply size={12} />
                    <span>Reply</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-slate-400 text-xs">
              Be the first to comment on this match!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DiscussionsTab;
