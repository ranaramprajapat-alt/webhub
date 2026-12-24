import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, Trash2, Loader2 } from 'lucide-react';
import { Comment } from '../../types';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

interface CommentSectionProps {
  projectId: string;
}

export const CommentSection: React.FC<CommentSectionProps> = ({ projectId }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchComments();
  }, [projectId]);

  const fetchComments = async () => {
    try {
      const data = await api.getComments(projectId);
      setComments(data.comments || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert('Please log in to add comments');
      return;
    }
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const data = await api.addComment(projectId, newComment.trim());
      setComments([data.comment, ...comments]);
      setNewComment('');
    } catch (err: any) {
      alert(err.message || 'Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;
    try {
      await api.deleteComment(commentId);
      setComments(comments.filter(c => c.id !== commentId));
    } catch (err: any) {
      alert(err.message || 'Failed to delete comment');
    }
  };

  return (
    <div className="rounded-2xl glass-panel border border-red-500/20 dark:border-slate-800 p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between border-b border-red-500/20 dark:border-slate-800 pb-4">
        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-red-500 dark:text-indigo-400" />
          <span>Discussion & Comments ({comments.length})</span>
        </h3>
      </div>

      {/* New Comment Input */}
      {user ? (
        <form onSubmit={handleAddComment} className="flex flex-col gap-3">
          <textarea
            rows={3}
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            placeholder="Share your thoughts, suggestions, or feedback on this web project..."
            className="w-full bg-white/80 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-xl p-3.5 text-sm text-gray-900 dark:text-slate-200 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:border-red-500 dark:focus:border-indigo-500 transition-all resize-none"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-medium text-sm flex items-center gap-2 transition-all shadow-md shadow-red-600/20"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Post Comment</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 rounded-xl bg-gray-100 dark:bg-slate-900/60 border border-red-500/20 dark:border-slate-800 text-sm text-gray-600 dark:text-slate-400 text-center">
          Please sign in to participate in the conversation.
        </div>
      )}

      {/* Comments List */}
      {loading ? (
        <div className="py-8 text-center text-gray-500 dark:text-slate-500 text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-red-500 dark:text-indigo-400" />
          <span>Loading comments...</span>
        </div>
      ) : comments.length === 0 ? (
        <div className="py-8 text-center text-gray-500 dark:text-slate-500 text-sm">
          No comments yet. Be the first to comment on this project!
        </div>
      ) : (
        <div className="space-y-4 pt-2">
          {comments.map(comment => (
            <div key={comment.id} className="p-4 rounded-xl bg-white/80 dark:bg-slate-950/60 border border-gray-200 dark:border-slate-800/80 flex gap-3 group">
              <img
                src={comment.user.avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${comment.user.username}`}
                alt={comment.user.username}
                className="w-8 h-8 rounded-full border border-gray-300 dark:border-slate-700 object-cover shrink-0 mt-0.5"
              />
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-gray-900 dark:text-slate-200">{comment.user.displayName || comment.user.username}</span>
                    <span className="text-xs text-gray-500 dark:text-slate-500">@{comment.user.username}</span>
                    <span className="text-xs text-gray-400 dark:text-slate-600">• {new Date(comment.createdAt).toLocaleDateString()}</span>
                  </div>
                  {(user?.id === comment.userId || user?.role === 'ADMIN') && (
                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 dark:text-slate-500 hover:text-rose-500 transition-all"
                      title="Delete Comment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-sm text-gray-800 dark:text-slate-300 leading-relaxed">{comment.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
