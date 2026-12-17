import React from 'react';

const Table = ({ headers = [], data = [], renderRow, className = '', emptyMessage = 'No data available' }) => {
  return (
    <div className={`w-full overflow-x-auto rounded-lg border border-slate-800 ${className}`}>
      <table className="min-w-full divide-y divide-slate-800 bg-slate-900/20">
        <thead className="bg-slate-900/60">
          <tr>
            {headers.map((header, idx) => (
              <th
                key={idx}
                scope="col"
                className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase tracking-wider"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/80">
          {data.length > 0 ? (
            data.map((item, index) => renderRow(item, index))
          ) : (
            <tr>
              <td
                colSpan={headers.length}
                className="px-6 py-10 text-center text-sm text-slate-500 bg-slate-900/10"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
