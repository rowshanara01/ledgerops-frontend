import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { AuditLogEntry } from '../shared/schemas.ts';

interface AuditViewProps {
  logs: AuditLogEntry[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function AuditView({ logs, loading, error, onRetry }: AuditViewProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="border-b border-slate-200 px-6 py-4">
        <h2 className="text-base font-semibold text-slate-900">Audit Activity Log</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Immutable record of inventory adjustments, invoices, customer payments, and admin actions
        </p>
      </div>

      {loading && logs.length === 0 ? (
        <div className="divide-y divide-slate-100 p-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-11 animate-pulse py-2" />
          ))}
        </div>
      ) : error ? (
        <div className="p-8 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      ) : logs.length === 0 ? (
        <div className="p-12 text-center text-sm text-slate-500">No audit entries recorded yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-5 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {entry.createdAt.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{entry.actor}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {entry.action}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-blue-700 whitespace-nowrap">
                    {entry.entityLabel}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{entry.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
