import { FilterX } from 'lucide-react';
import type { Employee } from '../../../types';
import { Button } from '../../../components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import { leaveTypeMeta } from '../leave-status';

const STATUS_FILTERS = [
  { key: '', label: 'All Requests' },
  { key: 'Pending Manager Approval', label: 'Awaiting Manager' },
  { key: 'Pending HR Approval', label: 'Awaiting HR' },
  { key: 'Approved', label: 'Approved' },
  { key: 'Rejected', label: 'Rejected' },
];

const LEAVE_TYPES = [
  'Annual Leave',
  'Sick Leave',
  'Casual Leave',
  'Maternity/Paternity Leave',
  'Unpaid Leave',
] as const;

interface TeamLeaveToolbarProps {
  employees: Employee[];
  filters: Record<string, string>;
  onFilterChange: (key: string, value: string) => void;
  onClear: () => void;
  total: number;
  loading?: boolean;
}

export default function TeamLeaveToolbar({
  employees,
  filters,
  onFilterChange,
  onClear,
  total,
  loading = false,
}: TeamLeaveToolbarProps) {
  const hasFilters = Boolean(filters.status || filters.employeeId || filters.leaveType);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-bold text-slate-900">Review Team Requests</h3>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
            {loading ? 'Loading…' : `${total} request${total === 1 ? '' : 's'}`}
          </span>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Select
            value={filters.employeeId || 'all'}
            onValueChange={(value) => onFilterChange('employeeId', value === 'all' ? '' : value)}
          >
            <SelectTrigger className="h-9 w-full text-xs sm:w-[185px] rounded-xl border-slate-200">
              <SelectValue placeholder="All employees" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all" className="text-xs">All employees</SelectItem>
              {employees.map((employee) => (
                <SelectItem key={employee.id} value={employee.id} className="text-xs">
                  {employee.firstName} {employee.lastName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.leaveType || 'all'}
            onValueChange={(value) => onFilterChange('leaveType', value === 'all' ? '' : value)}
          >
            <SelectTrigger className="h-9 w-full text-xs sm:w-[170px] rounded-xl border-slate-200">
              <SelectValue placeholder="All leave types" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all" className="text-xs">All leave types</SelectItem>
              {LEAVE_TYPES.map((type) => (
                <SelectItem key={type} value={type} className="text-xs">
                  {leaveTypeMeta(type).label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-9 rounded-xl gap-1 text-xs text-slate-600 hover:text-slate-900"
            >
              <FilterX className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Modern Rounded Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
        <span className="text-xs font-medium text-slate-400 mr-1">Status:</span>
        {STATUS_FILTERS.map(({ key, label }) => {
          const active = (filters.status ?? '') === key;
          return (
            <button
              key={key || 'all'}
              type="button"
              onClick={() => onFilterChange('status', key)}
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer border ${
                active
                  ? 'bg-slate-900 border-slate-900 text-white shadow-2xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
