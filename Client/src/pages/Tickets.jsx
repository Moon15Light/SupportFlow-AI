import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, SlidersHorizontal, X, RefreshCw, Ticket as TicketIcon } from 'lucide-react';
import TicketTable from '../components/TicketTable.jsx';
import SearchBar from '../components/SearchBar.jsx';
import Pagination from '../components/Pagination.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Spinner from '../components/Spinner.jsx';
import ticketService from '../services/ticket.service.js';
import useDebounce from '../hooks/useDebounce.js';
import { STATUSES, PRIORITIES, CATEGORIES, SENTIMENTS, PAGE_SIZE } from '../utils/constants.js';
import cn from '../utils/cn.js';

const SORT_MAP = {
  subject: { sortBy: 'createdAt', order: 'desc' },
  createdAt: { sortBy: 'createdAt', order: 'desc' },
  priority: { sortBy: 'priority', order: 'desc' },
  status: { sortBy: 'status', order: 'desc' },
};

function FilterSelect({ label, value, onChange, options, allLabel }) {
  const active = value && value !== 'all';
  return (
    <div className="relative">
      <select
        value={value || 'all'}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={cn(
          'h-10 cursor-pointer appearance-none whitespace-nowrap rounded-xl border bg-white py-2 pl-3 pr-8 text-[13px] font-medium transition-colors focus:outline-none focus:ring-4 focus:ring-brand-500/10',
          active ? 'border-brand-300 bg-brand-50/60 text-brand-700' : 'border-line text-ink-soft hover:bg-slate-50',
        )}
      >
        <option value="all">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <svg className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
        <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" />
      </svg>
    </div>
  );
}

export default function Tickets() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(search, 350);

  const page = Number(searchParams.get('page') || 1);
  const status = searchParams.get('status') || 'all';
  const priority = searchParams.get('priority') || 'all';
  const category = searchParams.get('category') || 'all';
  const sentiment = searchParams.get('sentiment') || 'all';
  const assignedTo = searchParams.get('assignedTo') || 'all';
  const sortKey = searchParams.get('sort') || 'createdAt';
  const limit = Number(searchParams.get('limit') || PAGE_SIZE);

  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const updateParams = useCallback((patch, { resetPage = true } = {}) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '' || value === 'all') next.delete(key);
      else next.set(key, String(value));
    });
    if (resetPage && !('page' in patch)) next.delete('page');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // Keep URL in sync with the search box (debounced)
  useEffect(() => {
    const current = searchParams.get('search') || '';
    if (debouncedSearch !== current) {
      updateParams({ search: debouncedSearch.trim() || null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sort = SORT_MAP[sortKey] || SORT_MAP.createdAt;
      const res = await ticketService.list({
        page, limit, status, priority, category, sentiment, assignedTo,
        search: debouncedSearch.trim() || undefined,
        sortBy: sort.sortBy, order: sort.order,
      });
      setTickets(res.data.tickets);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, status, priority, category, sentiment, assignedTo, sortKey, debouncedSearch]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const activeFilters = useMemo(() => {
    const chips = [];
    if (status !== 'all') chips.push({ key: 'status', label: `Status: ${STATUSES.find((s) => s.value === status)?.label || status}` });
    if (priority !== 'all') chips.push({ key: 'priority', label: `Priority: ${priority}` });
    if (category !== 'all') chips.push({ key: 'category', label: `Category: ${category}` });
    if (sentiment !== 'all') chips.push({ key: 'sentiment', label: `Sentiment: ${sentiment}` });
    if (assignedTo !== 'all') {
      const label = assignedTo === 'me' ? 'My tickets' : assignedTo === 'unassigned' ? 'Unassigned' : 'Specific agent';
      chips.push({ key: 'assignedTo', label });
    }
    return chips;
  }, [status, priority, category, sentiment, assignedTo]);

  const clearAll = () => {
    setSearch('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const handleSort = (key) => {
    if (sortKey === key) {
      const next = SORT_MAP[key] || SORT_MAP.createdAt;
      updateParams({ sort: key, order: next.order === 'desc' ? 'asc' : 'desc' });
    } else {
      updateParams({ sort: key });
    }
  };

  const order = sortKey === 'createdAt' ? 'desc' : 'desc';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search tickets, customers, emails…"
            className="w-full xl:w-[300px] xl:shrink-0"
          />
          <div className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5 xl:flex-1">
            <FilterSelect
              label="Filter by status" value={status} onChange={(v) => updateParams({ status: v })}
              options={STATUSES} allLabel="All statuses"
            />
            <FilterSelect
              label="Filter by priority" value={priority} onChange={(v) => updateParams({ priority: v })}
              options={PRIORITIES} allLabel="All priorities"
            />
            <FilterSelect
              label="Filter by category" value={category} onChange={(v) => updateParams({ category: v })}
              options={CATEGORIES} allLabel="All categories"
            />
            <FilterSelect
              label="Filter by sentiment" value={sentiment} onChange={(v) => updateParams({ sentiment: v })}
              options={SENTIMENTS} allLabel="All sentiments"
            />
            <FilterSelect
              label="Filter by assignee" value={assignedTo} onChange={(v) => updateParams({ assignedTo: v })}
              options={[{ value: 'me', label: 'Assigned to me' }, { value: 'unassigned', label: 'Unassigned' }]}
              allLabel="Anyone"
            />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={fetchTickets} className="btn-secondary h-10 w-10 px-0" aria-label="Refresh tickets" title="Refresh">
              {loading ? <Spinner /> : <RefreshCw className="h-4 w-4" />}
            </button>
            <Link to="/tickets/new" className="btn-brand h-10 flex-1 justify-center xl:flex-none">
              <Plus className="h-4 w-4" strokeWidth={2.4} />
              New Ticket
            </Link>
          </div>
        </div>

        {(activeFilters.length > 0 || search) && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-faint">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Active:
            </span>
            {search && (
              <button type="button" onClick={() => setSearch('')} className="chip bg-slate-100 text-ink-soft hover:bg-slate-200">
                “{search}” <X className="h-3 w-3" />
              </button>
            )}
            {activeFilters.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => updateParams({ [chip.key]: null })}
                className="chip bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-500/20 transition-colors hover:bg-brand-100"
              >
                {chip.label} <X className="h-3 w-3" />
              </button>
            ))}
            <button type="button" onClick={clearAll} className="text-[12px] font-semibold text-ink-muted underline-offset-2 hover:text-ink hover:underline">
              Clear all
            </button>
          </div>
        )}
      </div>

      {error ? (
        <div className="card">
          <ErrorState title="Tickets could not be loaded" message={error.message} onRetry={fetchTickets} />
        </div>
      ) : (
        <>
          <TicketTable
            tickets={tickets}
            loading={loading}
            sortBy={sortKey}
            order={order}
            onSort={handleSort}
          />

          {pagination && pagination.total > 0 && (
            <div className="card overflow-hidden">
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                limit={pagination.limit}
                onPageChange={(p) => updateParams({ page: p }, { resetPage: false })}
                onLimitChange={(l) => updateParams({ limit: l })}
              />
            </div>
          )}

          {!loading && pagination && pagination.total === 0 && (
            <div className="flex justify-center">
              <Link to="/tickets/new" className="btn-secondary btn-sm">
                <TicketIcon className="h-4 w-4" /> Create the first ticket
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
