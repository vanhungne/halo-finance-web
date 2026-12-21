import React, { useState, useMemo } from 'react';
import {
  Search, SearchX, Receipt, Trash2, Edit3, Calendar,
  ArrowUpDown
} from 'lucide-react';
import dayjs from 'dayjs';
import { useLanguage } from '../../../contexts/LanguageContext.jsx';
import { getCategoryName, getExpenseCategory, getGroupExpenses, formatMoney, SPLIT_MODES } from '../groupSplitLogic';
import GroupEmptyState from './GroupEmptyState';

function getTimeframeLabel(dateStr, isEnglish) {
  if (!dateStr) return isEnglish ? 'Other / Unknown date' : 'Khác / Chưa rõ ngày';
  const d = dayjs(dateStr);
  const today = dayjs().startOf('day');
  const expDay = d.startOf('day');

  if (expDay.isSame(today)) {
    return isEnglish ? 'Today' : 'Hôm nay';
  }
  if (expDay.isSame(today.subtract(1, 'day'))) {
    return isEnglish ? 'Yesterday' : 'Hôm qua';
  }
  if (expDay.isAfter(today.subtract(7, 'day'))) {
    return isEnglish ? 'This week' : 'Tuần này';
  }
  if (expDay.isSame(today, 'month')) {
    return isEnglish ? 'This month' : 'Tháng này';
  }
  if (expDay.isSame(today.subtract(1, 'month'), 'month')) {
    return isEnglish ? 'Last month' : 'Tháng trước';
  }
  return isEnglish ? d.locale('en').format('MMMM YYYY') : `Tháng ${d.format('MM/YYYY')}`;
}

export default function ExpenseList({
  group,
  onEditExpense,
  onDeleteExpense
}) {
  const { lang, isEnglish } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date_desc'); // 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'

  const isReadOnly = !!group.isReadOnly;
  const expenses = useMemo(() => getGroupExpenses(group), [group]);
  const participants = useMemo(() => group.participants || [], [group.participants]);

  const participantsMap = useMemo(() => {
    const map = {};
    participants.forEach(p => {
      map[p.id] = p;
    });
    return map;
  }, [participants]);

  const filteredExpenses = useMemo(() => {
    let list = expenses;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      list = list.filter(e => {
        const titleMatch = (e.title || '').toLowerCase().includes(q);
        const payerNames = Array.isArray(e.payers) && e.payers.length > 0
          ? e.payers.map(p => participantsMap[p.participantId]?.name || '').join(' ')
          : (participantsMap[e.paidById]?.name || '');
        const payerMatch = payerNames.toLowerCase().includes(q);
        const notesMatch = (e.notes || '').toLowerCase().includes(q);
        return titleMatch || payerMatch || notesMatch;
      });
    }

    return [...list].sort((a, b) => {
      if (sortBy === 'date_desc') return new Date(b.date || 0) - new Date(a.date || 0);
      if (sortBy === 'date_asc') return new Date(a.date || 0) - new Date(b.date || 0);
      if (sortBy === 'amount_desc') return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      if (sortBy === 'amount_asc') return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      return 0;
    });
  }, [expenses, searchTerm, participantsMap, sortBy]);

  const groupedSections = useMemo(() => {
    const map = {};
    filteredExpenses.forEach(exp => {
      const label = getTimeframeLabel(exp.date, isEnglish);
      const timestamp = new Date(exp.date || 0).getTime() || 0;
      if (!map[label]) {
        map[label] = { label, expenses: [], total: 0, latestDate: timestamp };
      }
      map[label].expenses.push(exp);
      map[label].total += Number(exp.amount) || 0;
      map[label].latestDate = Math.max(map[label].latestDate, timestamp);
    });

    const direction = sortBy === 'date_asc' ? 1 : -1;
    return Object.values(map).sort((a, b) => direction * (a.latestDate - b.latestDate));
  }, [filteredExpenses, sortBy, isEnglish]);

  const getParticipantName = id => participantsMap[id]?.name || (isEnglish ? 'Unknown member' : 'Thành viên không rõ');

  if (expenses.length === 0) {
    return (
      <div className="py-6">
        <GroupEmptyState
          icon={<Receipt />}
          title={isEnglish ? 'No expenses yet' : 'Chưa có khoản chi'}
          description={isReadOnly
            ? (isEnglish ? 'Group expenses will appear here.' : 'Các khoản chi của nhóm sẽ xuất hiện tại đây.')
            : (isEnglish ? 'Click Add expense to record your group’s first shared cost.' : 'Bấm Thêm chi tiêu để ghi lại khoản chi đầu tiên của nhóm.')}
        />
      </div>
    );
  }

  return (
    <div className="py-6 space-y-4">
      {/* Search and Quick Filters Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label={isEnglish ? 'Search expenses' : 'Tìm khoản chi'}
            placeholder={isEnglish ? 'Search by expense title, payer...' : 'Tìm theo tên chi tiêu, người trả...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-11 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
          />
          {searchTerm && (
            <button
              type="button"
              aria-label={isEnglish ? 'Clear search query' : 'Xóa từ khóa tìm kiếm'}
              onClick={() => setSearchTerm('')}
              className="absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center text-sm text-slate-500 hover:text-slate-700 cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Sorting within the time groups */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-h-11 items-center gap-1.5 px-3 bg-white border border-slate-200 rounded-xl text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              aria-label={isEnglish ? 'Sort expenses' : 'Sắp xếp khoản chi'}
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="date_desc">{isEnglish ? 'Newest' : 'Mới nhất'}</option>
              <option value="date_asc">{isEnglish ? 'Oldest' : 'Cũ nhất'}</option>
              <option value="amount_desc">{isEnglish ? 'Highest amount' : 'Số tiền lớn nhất'}</option>
              <option value="amount_asc">{isEnglish ? 'Lowest amount' : 'Số tiền nhỏ nhất'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Expenses Cards List */}
      {filteredExpenses.length === 0 ? (
        <GroupEmptyState
          icon={<SearchX />}
          title={isEnglish ? 'No matching expenses' : 'Không tìm thấy khoản chi'}
          description={isEnglish
            ? 'Try another keyword or clear your search to view all expenses.'
            : 'Thử từ khóa khác hoặc xóa tìm kiếm để xem lại tất cả khoản chi.'}
        />
      ) : (
        <div className="space-y-5">
          {groupedSections.map((section, sIdx) => (
            <div key={section.label || sIdx} className="space-y-2.5">
              {/* Section Header */}
              {section.label && (
                <div className="flex items-center justify-between pt-2 pb-1 text-xs border-b border-slate-200/70">
                  <div className="flex items-center gap-2 text-slate-800 font-bold">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>{section.label}</span>
                    <span className="text-[11px] text-slate-400 font-normal">
                      {isEnglish
                        ? `(${section.expenses.length} ${section.expenses.length === 1 ? 'item' : 'items'})`
                        : `(${section.expenses.length} khoản)`}
                    </span>
                  </div>
                  <div className="font-bold text-slate-700">
                    {formatMoney(section.total, group.currency, lang)}
                  </div>
                </div>
              )}

              <ul className="divide-y divide-slate-100 bg-white">
                {section.expenses.map((exp) => {
                  const cat = getExpenseCategory(group, exp.category);
                  const catLabel = getCategoryName(cat, lang);
                  const payerIds = new Set(Array.isArray(exp.payers) && exp.payers.length
                    ? exp.payers.filter(payer => Number(payer.amount) > 0).map(payer => payer.participantId)
                    : [exp.paidById]);
                  const recipientIds = new Set((exp.paidFor || [])
                    .filter(recipient => !exp.splitMode || exp.splitMode === SPLIT_MODES.EVENLY || Number(recipient.shares) > 0)
                    .map(recipient => recipient.participantId));
                  const payerNames = [...payerIds].map(getParticipantName).join(', ');
                  const recipientNames = [...recipientIds].map(getParticipantName).join(', ');
                  const multiplePayers = payerIds.size > 1;
                  const sameMembers = multiplePayers && payerIds.size === recipientIds.size &&
                    [...payerIds].every(id => recipientIds.has(id));
                  const date = exp.date ? dayjs(exp.date) : null;

                  return (
                    <li
                      key={exp.id}
                      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2 px-2 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:gap-x-4 sm:px-4"
                    >
                      <span role="img" aria-label={catLabel} title={catLabel} className="w-5 text-center text-base leading-6">
                        {cat.icon}
                      </span>
                      <div className="min-w-0">
                        <h4 className="break-words text-sm font-semibold leading-6 text-slate-900 sm:text-base">
                          {exp.title}
                        </h4>
                        <p className="mt-0.5 break-words text-xs leading-5 text-slate-600 sm:text-sm">
                          <strong className="font-semibold">{payerNames}</strong>
                          {sameMembers
                            ? (isEnglish ? ' paid and split together' : ' cùng thanh toán và chia chi phí')
                            : (
                              <>
                                {multiplePayers
                                  ? (isEnglish ? ' paid together' : ' cùng thanh toán')
                                  : (isEnglish ? ' paid' : ' thanh toán')}
                                {recipientNames && (
                                  <span className={multiplePayers ? 'block' : undefined}>
                                    {multiplePayers
                                      ? (isEnglish ? 'Split among ' : 'Chia cho ')
                                      : (isEnglish ? ' · Split among ' : ' · Chia cho ')}
                                    <strong className="font-semibold">{recipientNames}</strong>
                                  </span>
                                )}
                              </>
                            )}
                        </p>

                        {exp.notes && (
                          <p className="mt-0.5 line-clamp-1 break-words text-xs leading-5 text-slate-600" title={exp.notes}>
                            {exp.notes}
                          </p>
                        )}
                      </div>

                      <div className="text-right tabular-nums">
                        <div className="whitespace-nowrap text-sm font-bold leading-6 text-slate-900 sm:text-base">
                          {formatMoney(exp.amount, group.currency, lang)}
                        </div>
                        <div className="mt-0.5 text-xs leading-5 text-slate-600 sm:text-sm">
                          {date?.isValid() ? (
                            <time dateTime={date.format('YYYY-MM-DD')}>
                              {isEnglish ? date.locale('en').format('MMM DD, YYYY') : date.format('DD/MM/YYYY')}
                            </time>
                          ) : (isEnglish ? 'Unknown date' : 'Chưa rõ ngày')}
                        </div>
                      </div>

                      {!isReadOnly && (
                        <div className="col-start-3 flex justify-self-end sm:col-start-4 sm:self-center">
                          <button
                            type="button"
                            title={isEnglish ? 'Edit' : 'Chỉnh sửa'}
                            aria-label={isEnglish ? `Edit ${exp.title}` : `Chỉnh sửa ${exp.title}`}
                            onClick={() => onEditExpense(exp)}
                            className="grid size-11 sm:size-9 place-items-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title={isEnglish ? 'Delete' : 'Xóa'}
                            aria-label={isEnglish ? `Delete ${exp.title}` : `Xóa ${exp.title}`}
                            onClick={() => {
                              const confirmDelete = isEnglish
                                ? `Are you sure you want to delete the expense "${exp.title}"?`
                                : `Bạn có chắc muốn xóa khoản chi "${exp.title}"?`;
                              if (window.confirm(confirmDelete)) {
                                onDeleteExpense(exp.id);
                              }
                            }}
                            className="grid size-11 sm:size-9 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
