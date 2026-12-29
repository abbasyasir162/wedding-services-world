import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Listing } from '../data/constants';
import { cleanGlobalNumber, getCountryByNameOrCode } from '../data/global';

interface ListingComment {
  id: string;
  listingId: string;
  authorUid: string;
  authorName: string;
  text: string;
  rating: number;
  createdAtMs: number;
}

interface CommentsModalProps {
  listing: Listing;
  user: User | null;
  isAdmin: boolean;
  isBlocked?: boolean;
  onClose: () => void;
  onRequestLogin: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

function formatCommentDate(ms: number): string {
  if (!ms) return 'Abhi abhi';
  try {
    return new Date(ms).toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function CommentsModal({
  listing,
  user,
  isAdmin,
  isBlocked = false,
  onClose,
  onRequestLogin,
  onNotify,
}: CommentsModalProps) {
  const countryCode = getCountryByNameOrCode(listing.country).code;
  const listingId = cleanGlobalNumber(listing.number, countryCode);
  const [comments, setComments] = useState<ListingComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!listingId) {
      setLoading(false);
      return;
    }
    const path = `listings/${listingId}/comments`;
    const q = query(collection(db, 'listings', listingId, 'comments'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: ListingComment[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const ts = d.createdAt;
          const ms =
            ts && typeof ts.toMillis === 'function'
              ? ts.toMillis()
              : ts && typeof ts.seconds === 'number'
                ? ts.seconds * 1000
                : 0;
          list.push({
            id: docSnap.id,
            listingId: String(d.listingId || listingId),
            authorUid: String(d.authorUid || ''),
            authorName: String(d.authorName || 'Customer'),
            text: String(d.text || ''),
            rating: Math.min(5, Math.max(1, Math.round(Number(d.rating) || 5))),
            createdAtMs: ms,
          });
        });
        setComments(list);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // Logged
        }
      }
    );
    return unsubscribe;
  }, [listingId]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestLogin();
      return;
    }
    if (!isAdmin && isBlocked) {
      onNotify('Your account has been restricted from posting comments.', 'error');
      return;
    }
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      onNotify('Kam az kam 2 alfaz ka comment likhein.', 'error');
      return;
    }
    setSubmitting(true);
    const path = `listings/${listingId}/comments`;
    const authorName = (user.displayName || user.email?.split('@')[0] || 'Customer').trim().slice(0, 80);
    try {
      await addDoc(collection(db, 'listings', listingId, 'comments'), {
        listingId,
        authorUid: user.uid,
        authorName,
        text: trimmed.slice(0, 400),
        rating: Math.min(5, Math.max(1, Math.round(rating))),
        createdAt: serverTimestamp(),
      });
      setText('');
      setRating(5);
      onNotify('Aapka comment shamil ho gaya! Shukriya.', 'success');
    } catch (error) {
      onNotify('Comment save nahi ho saka. Dobara koshish karein.', 'error');
      try {
        handleFirestoreError(error, OperationType.CREATE, path);
      } catch {
        // Logged
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    const path = `listings/${listingId}/comments/${commentId}`;
    try {
      await deleteDoc(doc(db, 'listings', listingId, 'comments', commentId));
      setConfirmDeleteId(null);
      onNotify('Comment delete ho gaya.', 'info');
    } catch (error) {
      onNotify('Comment delete nahi ho saka.', 'error');
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch {
        // Logged
      }
    }
  };

  const avgRating =
    comments.length > 0
      ? (comments.reduce((sum, c) => sum + c.rating, 0) / comments.length).toFixed(1)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Comments for ${listing.shopName}`}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] flex flex-col bg-[#FFF9EC] border-2 border-[#FFD700] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#8B0000] text-[#FFD700] px-4 py-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-black truncate">💬 Comments — {listing.shopName}</h3>
            <p className="text-xs text-[#FFF9EC]/90 mt-0.5">
              {comments.length} {comments.length === 1 ? 'review' : 'reviews'}
              {avgRating ? ` · ⭐ ${avgRating} / 5` : ' · Apna tajurba share karein'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Band karein"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white font-black flex items-center justify-center shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <p className="text-center text-xs font-bold text-[#6B4E3D] py-6">
              Loading comments...
            </p>
          ) : comments.length === 0 ? (
            <div className="text-center py-6 bg-white rounded-xl border border-[#8B0000]/15">
              <div className="text-2xl">📝</div>
              <p className="text-sm font-bold text-[#8B0000] mt-1">No comments yet</p>
              <p className="text-xs text-[#6B4E3D] mt-0.5">
                Be the first to write a helpful review!
              </p>
            </div>
          ) : (
            comments.map((c) => {
              const canDel = Boolean(user && (isAdmin || c.authorUid === user.uid));
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-xl p-3 border-l-4 border-[#8B0000] shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-[#2A1810]">{c.authorName}</div>
                      <div className="text-[11px] text-amber-500 leading-none mt-0.5">
                        {'★'.repeat(c.rating)}
                        <span className="text-gray-300">{'★'.repeat(5 - c.rating)}</span>
                        <span className="text-[#6B4E3D] ml-1.5">{formatCommentDate(c.createdAtMs)}</span>
                      </div>
                    </div>
                    {canDel && (
                      <div className="shrink-0">
                        {confirmDeleteId === c.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDelete(c.id)}
                              className="px-2 py-0.5 bg-[#8B0000] text-[#FFD700] text-[10px] font-bold rounded"
                            >
                              Haan
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-0.5 bg-gray-200 text-[#2A1810] text-[10px] font-bold rounded"
                            >
                              Nahi
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(c.id)}
                            className="text-[11px] font-bold text-[#8B0000]/80 hover:text-[#8B0000] px-1.5 py-0.5 rounded hover:bg-red-50"
                            title="Delete comment"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#3F2A1D] mt-1.5 leading-relaxed whitespace-pre-wrap break-words">
                    {c.text}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Add Comment Form */}
        <div className="border-t border-[#8B0000]/20 bg-white p-3.5">
          {!user ? (
            <div className="text-center space-y-2">
              <p className="text-xs font-bold text-[#6B4E3D]">
                Comment ya review likhne ke liye Google Login zaroori hai
              </p>
              <button
                type="button"
                onClick={onRequestLogin}
                className="min-h-[42px] px-5 bg-[#8B0000] hover:bg-[#6E0000] text-[#FFD700] font-extrabold text-sm rounded-lg"
              >
                🔐 Google Se Login Karein
              </button>
            </div>
          ) : !isAdmin && isBlocked ? (
            <div className="bg-red-50 border border-red-300 rounded-lg p-3 text-center text-xs font-bold text-red-800">
              🚫 Your account has been restricted from posting comments.
            </div>
          ) : (
            <form onSubmit={handlePost} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#8B0000]">Rating chunein:</span>
                <div className="flex items-center gap-1" role="group" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`${star} star`}
                      className={`text-xl leading-none transition-transform active:scale-90 ${
                        star <= rating ? 'text-amber-500' : 'text-gray-300'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={400}
                placeholder="Apna review ya comment likhein..."
                className="w-full px-3 py-2 bg-[#FFF9EC] border border-[#8B0000]/30 rounded-lg text-sm focus:outline-none focus:border-[#8B0000]"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#6B4E3D] tabular-nums">{text.length}/400</span>
                <button
                  type="submit"
                  disabled={submitting || text.trim().length < 2}
                  className="min-h-[40px] px-4 bg-[#00A651] hover:bg-[#008C44] disabled:bg-gray-300 text-white disabled:text-gray-600 font-extrabold text-sm rounded-lg"
                >
                  {submitting ? 'Post ho raha hai...' : '💬 Comment Post Karein'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
