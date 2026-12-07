// src/app/operator/trips/loading.tsx
import React from "react";

export default function OperatorTripsLoading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="h-4 w-3/4 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-1/2 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="h-9 w-32 bg-slate-200 rounded animate-pulse flex items-center justify-center" />
      </div>

      {/* KPI Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
            <div className="h-4 w-full bg-slate-200 rounded animate-pulse mb-2" />
            <div className="h-8 w-3/4 bg-slate-200 rounded animate-pulse mb-1" />
            <div className="h-4 w-1/3 bg-slate-200 rounded animate-pulse" />
          </div>
        ))}
      </div>

      {/* Table Skeleton */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="py-3.5 px-4"><div className="h-4 w-32 bg-slate-200 rounded animate-pulse" /></th>
              <th className="py-3.5 px-4"><div className="h-4 w-24 bg-slate-200 rounded animate-pulse" /></th>
              <th className="py-3.5 px-4"><div className="h-4 w-32 bg-slate-200 rounded animate-pulse" /></th>
              <th className="py-3.5 px-4"><div className="h-4 w-24 bg-slate-200 rounded animate-pulse" /></th>
              <th className="py-3.5 px-4"><div className="h-4 w-16 bg-slate-200 rounded animate-pulse" /></th>
              <th className="py-3.5 px-4"><div className="h-4 w-16 bg-slate-200 rounded animate-pulse" /></th>
              <th className="py-3.5 px-4"><div className="h-4 w-20 bg-slate-200 rounded animate-pulse" /></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <tr key={i} className="hover:bg-slate-50/80">
                <td className="py-4 px-4">
                  <div className="h-4 w-16 bg-slate-200 rounded animate-pulse mb-2" />
                  <div className="h-3 w-48 bg-slate-200 rounded animate-pulse" />
                </td>
                <td className="py-4 px-4">
                  <div className="h-4 w-24 bg-slate-200 rounded animate-pulse" />
                </td>
                <td className="py-4 px-4">
                  <div className="h-4 w-16 bg-slate-200 rounded animate-pulse mb-1" />
                  <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 rounded-full bg-slate-200 overflow-hidden animate-pulse" />
                    <div className="w-12 h-2 bg-slate-200 rounded animate-pulse" />
                  </div>
                </td>
                <td className="py-4 px-4">
                  <div className="h-4 w-16 bg-slate-200 rounded animate-pulse" />
                </td>
                <td className="py-4 px-4">
                  <div className="h-4 w-12 bg-slate-200 rounded animate-pulse" />
                </td>
                <td className="py-4 px-4 text-right">
                  <div className="h-6 w-20 bg-slate-200 rounded animate-pulse" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}