'use client';

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import StarRating from '@/components/ui/StarRating';
import Badge from '@/components/ui/Badge';
import { toast } from 'sonner';
import { Check, X, Loader2, Eye, EyeOff, Search, Filter, SortAsc, SortDesc, Trash2 } from 'lucide-react';

interface Review {
  id: string;
  user_id: string;
  product_id: string;
  order_id: string;
  rating: number;
  title: string | null;
  description: string | null;
  is_approved: boolean;
  created_at: string;
  product?: { name: string };
  order?: { first_name: string; last_name: string };
}

type FilterType = 'all' | 'approved' | 'hidden' | '5-star' | '4-star' | '3-star' | '2-star' | '1-star';
type SortType = 'newest' | 'oldest' | 'rating-high' | 'rating-low';

export default function AdminReviewsPage() {
  const supabase = createClient();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortBy, setSortBy] = useState<SortType>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedReviews, setExpandedReviews] = useState<Set<string>>(new Set());

  const fetchReviews = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('reviews')
      .select('*, product:products(name), order:orders(first_name,last_name)')
      .order('created_at', { ascending: false });

    if (data) setReviews(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const toggleApproval = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('reviews')
      .update({ is_approved: !currentStatus })
      .eq('id', id);

    if (error) {
      toast.error('Failed to update review');
    } else {
      toast.success(currentStatus ? 'Review hidden from website' : 'Review approved and visible');
      fetchReviews();
    }
  };

  const deleteReview = async (id: string) => {
    if (!confirm('Permanently delete this review? This cannot be undone.')) return;

    const { error } = await supabase.from('reviews').delete().eq('id', id);

    if (error) {
      toast.error('Failed to delete review');
    } else {
      toast.success('Review deleted');
      fetchReviews();
    }
  };

  const filteredAndSortedReviews = useMemo(() => {
    let filtered = reviews;

    // Apply filter
    if (filter === 'approved') {
      filtered = filtered.filter(r => r.is_approved);
    } else if (filter === 'hidden') {
      filtered = filtered.filter(r => !r.is_approved);
    } else if (filter.includes('-star')) {
      const rating = parseInt(filter.split('-')[0]);
      filtered = filtered.filter(r => r.rating === rating);
    }

    // Apply search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(r =>
        r.product?.name.toLowerCase().includes(q) ||
        r.order?.first_name.toLowerCase().includes(q) ||
        r.order?.last_name.toLowerCase().includes(q) ||
        r.title?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q)
      );
    }

    // Apply sort
    const sorted = [...filtered];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    } else if (sortBy === 'rating-high') {
      sorted.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'rating-low') {
      sorted.sort((a, b) => a.rating - b.rating);
    }

    return sorted;
  }, [reviews, filter, searchQuery, sortBy]);

  const toggleExpand = (id: string) => {
    const newExpanded = new Set(expandedReviews);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedReviews(newExpanded);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-muted" />
      </div>
    );
  }

  return (
    <div className="pb-20 md:pb-0">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl md:text-2xl font-heading font-light tracking-wide mb-1">Reviews Management</h1>
        <p className="text-sm text-muted">{reviews.length} total reviews</p>
      </div>

      {/* Desktop Filters */}
      <div className="hidden md:flex items-center gap-4 mb-6 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search reviews, products, customers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border border-gold-200/60 pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-foreground"
          />
        </div>

        {/* Filter */}
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as FilterType)}
          className="border border-gold-200/60 px-3 py-2 text-sm focus:outline-none focus:border-foreground"
        >
          <option value="all">All Reviews</option>
          <option value="approved">✓ Approved (Visible)</option>
          <option value="hidden">✕ Hidden</option>
          <option value="5-star">⭐⭐⭐⭐⭐ 5 Stars</option>
          <option value="4-star">⭐⭐⭐⭐ 4 Stars</option>
          <option value="3-star">⭐⭐⭐ 3 Stars</option>
          <option value="2-star">⭐⭐ 2 Stars</option>
          <option value="1-star">⭐ 1 Star</option>
        </select>

        {/* Sort */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortType)}
          className="border border-gold-200/60 px-3 py-2 text-sm focus:outline-none focus:border-foreground"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="rating-high">Highest Rating</option>
          <option value="rating-low">Lowest Rating</option>
        </select>
      </div>

      {/* Mobile Filters */}
      <div className="md:hidden space-y-3 mb-6">
        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border border-gold-200/60 pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-foreground"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Filter */}
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as FilterType)}
            className="border border-gold-200/60 px-3 py-2 text-xs focus:outline-none focus:border-foreground"
          >
            <option value="all">All</option>
            <option value="approved">Visible</option>
            <option value="hidden">Hidden</option>
            <option value="5-star">5⭐</option>
            <option value="4-star">4⭐</option>
            <option value="3-star">3⭐</option>
            <option value="2-star">2⭐</option>
            <option value="1-star">1⭐</option>
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortType)}
            className="border border-gold-200/60 px-3 py-2 text-xs focus:outline-none focus:border-foreground"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="rating-high">High ⭐</option>
            <option value="rating-low">Low ⭐</option>
          </select>
        </div>
      </div>

      {/* Results count */}
      {filteredAndSortedReviews.length !== reviews.length && (
        <p className="text-xs text-muted mb-4">
          Showing {filteredAndSortedReviews.length} of {reviews.length} reviews
        </p>
      )}

      {/* Reviews List - Desktop */}
      <div className="hidden md:block space-y-3">
        {filteredAndSortedReviews.length === 0 ? (
          <div className="text-center py-12 border border-gold-200/40">
            <p className="text-muted text-sm">No reviews found</p>
          </div>
        ) : (
          filteredAndSortedReviews.map((review) => {
            const isExpanded = expandedReviews.has(review.id);
            const maxLength = 200;
            const needsTruncation = review.description && review.description.length > maxLength;
            const displayText = needsTruncation && !isExpanded
              ? (review.description?.slice(0, maxLength) || '') + '...'
              : review.description;

            return (
              <div key={review.id} className="bg-white border border-gold-200/40 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Product & Customer */}
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-sm text-foreground">{review.product?.name || 'Product'}</p>
                        <p className="text-xs text-muted">
                          {review.order?.first_name} {review.order?.last_name} · {new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                      <StarRating rating={review.rating} size={14} />
                    </div>

                    {/* Review Content */}
                    {review.title && <h4 className="font-medium text-sm mb-1">{review.title}</h4>}
                    {review.description && (
                      <div>
                        <p className="text-sm text-muted">{displayText}</p>
                        {needsTruncation && (
                          <button
                            onClick={() => toggleExpand(review.id)}
                            className="text-xs text-foreground hover:text-gold-500 mt-1 font-medium"
                          >
                            {isExpanded ? 'See less' : 'See more'}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Status Badge */}
                    <div className="mt-3">
                      <Badge color={review.is_approved ? 'green' : 'yellow'}>
                        {review.is_approved ? '✓ Visible on Website' : '✕ Hidden from Website'}
                      </Badge>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => toggleApproval(review.id, review.is_approved)}
                      className={`p-2 rounded transition-colors ${
                        review.is_approved
                          ? 'hover:bg-yellow-50 text-yellow-600'
                          : 'hover:bg-green-50 text-green-600'
                      }`}
                      title={review.is_approved ? 'Hide from website' : 'Show on website'}
                    >
                      {review.is_approved ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button
                      onClick={() => deleteReview(review.id)}
                      className="p-2 rounded hover:bg-red-50 text-red-500 transition-colors"
                      title="Delete permanently"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Reviews List - Mobile */}
      <div className="md:hidden space-y-3">
        {filteredAndSortedReviews.length === 0 ? (
          <div className="text-center py-12 border border-gold-200/40">
            <p className="text-muted text-sm">No reviews</p>
          </div>
        ) : (
          filteredAndSortedReviews.map((review) => {
            const isExpanded = expandedReviews.has(review.id);
            const maxLength = 120;
            const needsTruncation = review.description && review.description.length > maxLength;
            const displayText = needsTruncation && !isExpanded
              ? (review.description?.slice(0, maxLength) || '') + '...'
              : review.description;

            return (
              <div key={review.id} className="bg-white border border-gold-200/40 p-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-xs text-foreground truncate">{review.product?.name || 'Product'}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <StarRating rating={review.rating} size={12} />
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => toggleApproval(review.id, review.is_approved)}
                      className={`p-1.5 rounded ${
                        review.is_approved ? 'bg-yellow-50 text-yellow-600' : 'bg-green-50 text-green-600'
                      }`}
                    >
                      {review.is_approved ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button
                      onClick={() => deleteReview(review.id)}
                      className="p-1.5 rounded bg-red-50 text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Customer & Date */}
                <p className="text-[10px] text-muted mb-2">
                  {review.order?.first_name} · {new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>

                {/* Review Content */}
                {review.title && <h4 className="font-medium text-xs mb-1">{review.title}</h4>}
                {review.description && (
                  <div>
                    <p className="text-xs text-muted leading-relaxed">{displayText}</p>
                    {needsTruncation && (
                      <button
                        onClick={() => toggleExpand(review.id)}
                        className="text-[10px] text-foreground hover:text-gold-500 mt-1 font-medium"
                      >
                        {isExpanded ? 'Less' : 'More'}
                      </button>
                    )}
                  </div>
                )}

                {/* Status */}
                <div className="mt-2">
                  <span className={`text-[9px] px-2 py-0.5 rounded-full ${
                    review.is_approved ? 'bg-green-50 text-green-600' : 'bg-yellow-50 text-yellow-600'
                  }`}>
                    {review.is_approved ? 'Visible' : 'Hidden'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
