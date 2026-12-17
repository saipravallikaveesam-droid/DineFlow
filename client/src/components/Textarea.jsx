import React from 'react';

const Textarea = ({
  label,
  name,
  value,
  onChange,
  placeholder,
  error,
  required = false,
  rows = 4,
  className = '',
  ...props
}) => {
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <textarea
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        rows={rows}
        className={`w-full bg-slate-800 border ${
          error ? 'border-red-500 focus:ring-red-500' : 'border-slate-700 focus:ring-indigo-500'
        } text-slate-100 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200 resize-none`}
        {...props}
      />
      {error && <span className="text-xs text-red-500 mt-1 block">{error}</span>}
    </div>
  );
};

export default Textarea;
