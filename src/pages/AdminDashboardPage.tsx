import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Search, Shield, ShieldAlert } from 'lucide-react';
import { Book, BookReport, BorrowRequest, ExchangeRequest, UserProfile } from '../types';
import {
  deleteBookListing,
  listAllBooksForAdmin,
  removeDemoBooks,
  seedDemoBooks,
  updateBookStatus,
} from '../services/bookService';
import {
  confirmBookReturn,
  getBorrowerContactPhone,
  isBorrowOverdueOrUnreturned,
  listAllBorrowRequestsForAdmin,
  markBorrowOverdue,
} from '../services/borrowService';
import { listAllExchangesForAdmin } from '../services/exchangeService';
import { listAllReportsForAdmin, updateReportStatus } from '../services/reportService';
import {
  grantAdminAccess,
  listAdminUids,
  listAllUsersForAdmin,
  revokeAdminAccess,
} from '../services/userService';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase/config';
import { extractFriendlyErrorMessage } from '../firebase/errorHandler';
import { formatDateIN } from '../utils/indiaLocations';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

type AdminTab = 'books' | 'borrows' | 'donations' | 'exchanges' | 'reports' | 'users';

export function AdminDashboardPage() {
  const { user, profile, isAdmin, authReady } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('books');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [adminUids, setAdminUids] = useState<string[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [borrows, setBorrows] = useState<BorrowRequest[]>([]);
  const [exchanges, setExchanges] = useState<ExchangeRequest[]>([]);
  const [reports, setReports] = useState<BookReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [u, adm, b, brw, exc, rep] = await Promise.all([
        listAllUsersForAdmin(),
        listAdminUids(),
        listAllBooksForAdmin(),
        listAllBorrowRequestsForAdmin(),
        listAllExchangesForAdmin(),
        listAllReportsForAdmin(),
      ]);
      setUsers(u);
      setAdminUids(adm);
      setBooks(b);
      setBorrows(brw);
      setExchanges(exc);
      setReports(rep);
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, isAdmin, loadAdminData]);

  const queryLower = search.trim().toLowerCase();

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      if (statusFilter !== 'All' && b.availabilityStatus !== statusFilter) return false;
      if (!queryLower) return true;
      return `${b.title} ${b.author} ${b.ownerName} ${b.city} ${b.state}`
        .toLowerCase()
        .includes(queryLower);
    });
  }, [books, statusFilter, queryLower]);

  const borrowOnlyRequests = useMemo(() => {
    return borrows.filter((r) => {
      if (r.requestType !== 'borrow') return false;
      if (statusFilter !== 'All' && r.requestStatus !== statusFilter) return false;
      if (!queryLower) return true;
      return `${r.bookTitle} ${r.borrowerName} ${r.ownerName}`.toLowerCase().includes(queryLower);
    });
  }, [borrows, statusFilter, queryLower]);

  const donationRequests = useMemo(() => {
    return borrows.filter((r) => {
      if (r.requestType !== 'donation') return false;
      if (statusFilter !== 'All' && r.requestStatus !== statusFilter) return false;
      if (!queryLower) return true;
      return `${r.bookTitle} ${r.borrowerName} ${r.ownerName}`.toLowerCase().includes(queryLower);
    });
  }, [borrows, statusFilter, queryLower]);

  const filteredExchanges = useMemo(() => {
    return exchanges.filter((e) => {
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (!queryLower) return true;
      return `${e.requestedBookTitle} ${e.offeredBookTitle} ${e.requesterName} ${e.ownerName}`
        .toLowerCase()
        .includes(queryLower);
    });
  }, [exchanges, statusFilter, queryLower]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!queryLower) return true;
      return `${r.bookTitle} ${r.reporterName} ${r.reason}`.toLowerCase().includes(queryLower);
    });
  }, [reports, statusFilter, queryLower]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (!queryLower) return true;
      return `${u.fullName} ${u.email} ${u.city} ${u.state}`.toLowerCase().includes(queryLower);
    });
  }, [users, queryLower]);

  if (!authReady) {
    return (
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 text-center text-sm text-[#E8DCC7]/80">
        Verifying administrator permissions...
      </section>
    );
  }

  if (!user || !isAdmin) {
    return (
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-16">
        <div className="rounded-[18px] border border-[#E8DCC7]/22 bg-[#16120D]/68 backdrop-blur-md p-8 sm:p-10 text-center shadow-2xl shadow-black/35">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#4A1C18]/75 text-[#F29B92]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#F7F4EB]">
            Administrator Access Required
          </h1>
          <p className="mt-3 text-sm text-[#E8DCC7]/80 leading-relaxed max-w-md mx-auto">
            This dashboard is protected by Firestore Security Rules and is accessible only to
            verified Pustaka administrators provisioned in the trusted{' '}
            <code className="font-mono text-xs text-[#D99A63]">/admins</code> registry.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-[12px] bg-[#D99A63] border border-[#F7F4EB]/25 px-5 py-2.5 text-sm font-semibold text-[#16120D] hover:bg-[#E6AE7B]"
            >
              Go to Member Dashboard
            </Link>
            <Link
              to="/"
              className="rounded-[12px] border border-[#E8DCC7]/35 px-5 py-2.5 text-sm font-medium text-[#F7F4EB] hover:bg-white/10"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const availableBooksCount = books.filter((b) => b.availabilityStatus === 'Available').length;
  const borrowedBooksCount = books.filter(
    (b) => b.availabilityStatus === 'Borrowed' || b.availabilityStatus === 'Reserved'
  ).length;
  const overdueCount = borrows.filter(
    (r) =>
      r.requestStatus === 'Overdue' ||
      (r.requestStatus === 'Active' &&
        r.expectedReturnDate &&
        r.expectedReturnDate.toMillis() < Date.now())
  ).length;
  const openReportsCount = reports.filter((r) => r.status === 'Open').length;

  const runAdminAction = async (fn: () => Promise<void>, successMsg: string) => {
    setBusy(true);
    try {
      await fn();
      showToast(successMsg, 'success');
      await loadAdminData();
    } catch (err) {
      showToast(extractFriendlyErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 lg:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E8DCC7]/20">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase text-[#D99A63]">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Administration & Moderation
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#F7F4EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            Pustaka Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#E8DCC7]/85">
            Oversee books, borrowing workflows, overdue returns, exchanges, donations, and reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAdminAction(async () => {
                await seedDemoBooks(user.uid, profile?.fullName || user.displayName || 'Admin');
              }, 'Seeded sample testing books.')
            }
            className="rounded-[12px] border border-[#E8DCC7]/45 bg-[#16120D]/55 backdrop-blur-md px-4 py-2 text-xs font-medium text-[#F7F4EB] hover:bg-[#D99A63] hover:text-[#16120D] hover:border-[#D99A63]"
          >
            Seed Sample Books
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAdminAction(async () => {
                await removeDemoBooks(user.uid, true);
              }, 'Cleared all sample demo books.')
            }
            className="rounded-[12px] border border-[#F29B92]/45 bg-[#4A1C18]/55 backdrop-blur-md px-4 py-2 text-xs font-medium text-[#F29B92] hover:bg-[#4A1C18]/85"
          >
            Clear All Samples
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Registered Users', value: users.length },
          { label: 'Listed Books', value: books.length },
          { label: 'Available Books', value: availableBooksCount },
          { label: 'Borrowed / Reserved', value: borrowedBooksCount },
          { label: 'Overdue Returns', value: overdueCount },
          { label: 'Open Reports', value: openReportsCount },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-[14px] border border-[#E8DCC7]/20 bg-[#16120D]/62 backdrop-blur-md p-4">
            <p className="font-editorial text-3xl font-semibold text-[#D99A63] tabular-nums">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-[#E8DCC7]/80">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-8 border-b border-[#E8DCC7]/20 overflow-x-auto">
        <nav className="flex items-center gap-1 min-w-max">
          {[
            { id: 'books', label: `Books (${books.length})` },
            { id: 'borrows', label: `Borrowing & Overdue (${borrows.filter((r) => r.requestType === 'borrow').length})` },
            { id: 'donations', label: `Donations (${borrows.filter((r) => r.requestType === 'donation').length})` },
            { id: 'exchanges', label: `Exchanges (${exchanges.length})` },
            { id: 'reports', label: `Reported Books (${openReportsCount} open)` },
            { id: 'users', label: `Users & Roles (${users.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as AdminTab);
                setStatusFilter('All');
                setSearch('');
              }}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                tab === item.id
                  ? 'border-[#D99A63] text-[#F7F4EB]'
                  : 'border-transparent text-[#E8DCC7]/70 hover:text-[#F7F4EB]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Search & Status Filter */}
      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#E8DCC7]/60"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${tab}...`}
            className="w-full rounded-[12px] border border-[#E8DCC7]/22 bg-[#16120D]/68 backdrop-blur-md pl-10 pr-4 py-2.5 text-sm text-[#F7F4EB] placeholder:text-[#E8DCC7]/45 focus:border-[#A7C9B0] focus:outline-none"
          />
        </div>

        {tab !== 'users' && (
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-[12px] border border-[#E8DCC7]/22 bg-[#16120D]/75 backdrop-blur-md px-4 py-2.5 text-sm text-[#F7F4EB] [color-scheme:dark]"
          >
            <option value="All">All Statuses</option>
            {tab === 'books' &&
              ['Available', 'Reserved', 'Borrowed', 'Exchanged', 'Donated', 'Removed'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            {(tab === 'borrows' || tab === 'donations') &&
              ['Pending', 'Approved', 'Active', 'Overdue', 'Returned', 'Completed', 'Rejected', 'Cancelled'].map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                )
              )}
            {tab === 'exchanges' &&
              ['Pending', 'Accepted', 'Completed', 'Rejected', 'Cancelled'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            {tab === 'reports' &&
              ['Open', 'Reviewed', 'Resolved', 'Dismissed'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
          </select>
        )}
      </div>

      {/* Tables */}
      <div className="mt-6 overflow-x-auto rounded-[16px] border border-[#E8DCC7]/20 bg-[#16120D]/68 backdrop-blur-md">
        {loading ? (
          <p className="p-10 text-center text-sm text-[#E8DCC7]/80">Loading records...</p>
        ) : (
          <>
            {tab === 'books' && (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8DCC7]/18 bg-white/5 text-xs text-[#E8DCC7]/75">
                  <tr>
                    <th className="px-4 py-3 font-medium">Book</th>
                    <th className="px-4 py-3 font-medium">Owner</th>
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 font-medium">Mode</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DCC7]/12">
                  {filteredBooks.map((b) => (
                    <tr key={b.bookId} className="hover:bg-white/5">
                      <td className="px-4 py-3">
                        <Link
                          to={`/books/${b.bookId}`}
                          className="font-medium text-[#F7F4EB] hover:text-[#D99A63]"
                        >
                          {b.title}
                        </Link>
                        <p className="text-xs text-[#E8DCC7]/70">
                          {b.author}
                          {b.isDemo ? ' · Sample' : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#F7F4EB]">{b.ownerName}</td>
                      <td className="px-4 py-3 text-xs text-[#E8DCC7]/75">
                        {b.city}, {b.state}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#E8DCC7]/75">{b.sharingType}</td>
                      <td className="px-4 py-3 text-xs font-medium text-[#A7C9B0]">
                        {b.availabilityStatus}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        {b.availabilityStatus !== 'Removed' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAdminAction(
                                () => updateBookStatus(b.bookId, 'Removed', false),
                                'Listing hidden from public catalogue.'
                              )
                            }
                            className="text-xs font-medium text-[#D99A63] hover:underline"
                          >
                            Hide
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAdminAction(
                                () => updateBookStatus(b.bookId, 'Available', true),
                                'Listing restored to Available.'
                              )
                            }
                            className="text-xs font-medium text-[#A7C9B0] hover:underline"
                          >
                            Restore
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAdminAction(
                              () => deleteBookListing(b.bookId),
                              'Listing permanently deleted.'
                            )
                          }
                          className="text-xs font-medium text-[#F29B92] hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredBooks.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#E8DCC7]/75">
                        No books found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {(tab === 'borrows' || tab === 'donations') && (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8DCC7]/18 bg-white/5 text-xs text-[#E8DCC7]/75">
                  <tr>
                    <th className="px-4 py-3 font-medium">Book</th>
                    <th className="px-4 py-3 font-medium">Borrower / Recipient</th>
                    <th className="px-4 py-3 font-medium">Owner</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Due / Date</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DCC7]/12">
                  {(tab === 'borrows' ? borrowOnlyRequests : donationRequests).map((r) => {
                    const isPastDue =
                      r.requestStatus === 'Active' &&
                      r.expectedReturnDate &&
                      r.expectedReturnDate.toMillis() < Date.now();
                    const overduePhone = isBorrowOverdueOrUnreturned(r)
                      ? getBorrowerContactPhone(r) ||
                        users.find((u) => u.uid === r.borrowerId)?.mobileNumber ||
                        ''
                      : '';
                    return (
                      <tr key={r.requestId} className="hover:bg-white/5">
                        <td className="px-4 py-3 font-medium text-[#F7F4EB]">{r.bookTitle}</td>
                        <td className="px-4 py-3 text-xs text-[#F7F4EB]">
                          <p>{r.borrowerName}</p>
                          {overduePhone && (
                            <a
                              href={`tel:${overduePhone.replace(/[^+\d]/g, '')}`}
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#D99A63] hover:underline"
                            >
                              <Phone className="h-3 w-3" aria-hidden="true" />
                              {overduePhone}
                            </a>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#E8DCC7]/75">{r.ownerName}</td>
                        <td
                          className={`px-4 py-3 text-xs font-semibold ${
                            r.requestStatus === 'Overdue' || isPastDue
                              ? 'text-[#F29B92]'
                              : 'text-[#A7C9B0]'
                          }`}
                        >
                          {r.requestStatus}
                          {isPastDue ? ' (Past due)' : ''}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#E8DCC7]/75 tabular-nums">
                          {r.expectedReturnDate
                            ? formatDateIN(r.expectedReturnDate.toDate())
                            : formatDateIN(r.requestDate?.toDate())}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          {r.requestStatus === 'Active' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAdminAction(
                                  () => markBorrowOverdue(r, user.uid),
                                  'Marked overdue and notified borrower.'
                                )
                              }
                              className="text-xs font-medium text-[#F29B92] hover:underline"
                            >
                              Mark Overdue
                            </button>
                          )}
                          {(r.requestStatus === 'Active' || r.requestStatus === 'Overdue') && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAdminAction(
                                  () => confirmBookReturn(r, user.uid),
                                  'Return confirmed and book restored.'
                                )
                              }
                              className="text-xs font-medium text-[#A7C9B0] hover:underline"
                            >
                              Confirm Return
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {(tab === 'borrows' ? borrowOnlyRequests : donationRequests).length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#E8DCC7]/75">
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {tab === 'exchanges' && (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8DCC7]/18 bg-white/5 text-xs text-[#E8DCC7]/75">
                  <tr>
                    <th className="px-4 py-3 font-medium">Offered Book</th>
                    <th className="px-4 py-3 font-medium">Requested Book</th>
                    <th className="px-4 py-3 font-medium">Members</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DCC7]/12">
                  {filteredExchanges.map((e) => (
                    <tr key={e.exchangeId} className="hover:bg-white/5">
                      <td className="px-4 py-3 font-medium text-[#F7F4EB]">{e.offeredBookTitle}</td>
                      <td className="px-4 py-3 font-medium text-[#F7F4EB]">{e.requestedBookTitle}</td>
                      <td className="px-4 py-3 text-xs text-[#E8DCC7]/75">
                        {e.requesterName} ↔ {e.ownerName}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#A7C9B0]">{e.status}</td>
                      <td className="px-4 py-3 text-xs text-[#E8DCC7]/75 tabular-nums">
                        {formatDateIN(e.createdAt?.toDate())}
                      </td>
                    </tr>
                  ))}
                  {filteredExchanges.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#E8DCC7]/75">
                        No exchange requests found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {tab === 'reports' && (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8DCC7]/18 bg-white/5 text-xs text-[#E8DCC7]/75">
                  <tr>
                    <th className="px-4 py-3 font-medium">Book</th>
                    <th className="px-4 py-3 font-medium">Reporter</th>
                    <th className="px-4 py-3 font-medium">Reason</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DCC7]/12">
                  {filteredReports.map((rep) => (
                    <tr key={rep.reportId} className="hover:bg-white/5">
                      <td className="px-4 py-3">
                        <Link
                          to={`/books/${rep.bookId}`}
                          className="font-medium text-[#F7F4EB] hover:text-[#D99A63]"
                        >
                          {rep.bookTitle}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#E8DCC7]/75">{rep.reporterName}</td>
                      <td className="px-4 py-3 text-xs text-[#F7F4EB] max-w-xs">{rep.reason}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#D99A63]">
                        {rep.status}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAdminAction(async () => {
                              await updateBookStatus(rep.bookId, 'Removed', false);
                              await updateReportStatus(
                                rep.reportId,
                                'Resolved',
                                'Listing removed by administrator.'
                              );
                            }, 'Listing hidden and report resolved.')
                          }
                          className="text-xs font-medium text-[#F29B92] hover:underline"
                        >
                          Hide Book & Resolve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAdminAction(
                              () =>
                                updateReportStatus(
                                  rep.reportId,
                                  'Dismissed',
                                  'Reviewed and found compliant.'
                                ),
                              'Report dismissed.'
                            )
                          }
                          className="text-xs font-medium text-[#E8DCC7]/75 hover:underline"
                        >
                          Dismiss
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredReports.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#E8DCC7]/75">
                        No reported listings.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {tab === 'users' && (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8DCC7]/18 bg-white/5 text-xs text-[#E8DCC7]/75">
                  <tr>
                    <th className="px-4 py-3 font-medium">Member</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium text-right">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DCC7]/12">
                  {filteredUsers.map((u) => {
                    const isBootstrapped =
                      u.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
                    const hasAdminDoc = adminUids.includes(u.uid) || isBootstrapped;
                    return (
                      <tr key={u.uid} className="hover:bg-white/5">
                        <td className="px-4 py-3 font-medium text-[#F7F4EB]">{u.fullName}</td>
                        <td className="px-4 py-3 text-xs text-[#E8DCC7]/75">{u.email}</td>
                        <td className="px-4 py-3 text-xs text-[#E8DCC7]/75">
                          {u.city || '—'}
                          {u.state ? `, ${u.state}` : ''}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-[#A7C9B0]">
                          {hasAdminDoc ? 'Administrator' : 'Member'}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {isBootstrapped ? (
                            <span className="text-xs text-[#E8DCC7]/65">Primary Owner</span>
                          ) : hasAdminDoc ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAdminAction(
                                  () => revokeAdminAccess(u.uid),
                                  `Revoked admin access for ${u.fullName}.`
                                )
                              }
                              className="text-xs font-medium text-[#F29B92] hover:underline"
                            >
                              Revoke Admin
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAdminAction(
                                  () => grantAdminAccess(u, user.uid),
                                  `Granted admin access to ${u.fullName}.`
                                )
                              }
                              className="text-xs font-medium text-[#A7C9B0] hover:underline"
                            >
                              Make Admin
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#E8DCC7]/75">
                        No registered members yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
    </section>
  );
}
