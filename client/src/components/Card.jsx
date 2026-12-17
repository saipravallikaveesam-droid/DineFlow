import React from 'react';

const Card = ({ children, className = '', title, subtitle, footer }) => {
  return (
    <div className={`glass rounded-xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 ${className}`}>
      {(title || subtitle) && (
        <div className="border-b border-slate-800 p-5 bg-slate-900/40">
          {title && <h3 className="text-lg font-bold text-slate-100">{title}</h3>}
          {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
        </div>
      )}
      <div className="p-6">{children}</div>
      {footer && (
        <div className="border-t border-slate-800 px-6 py-4 bg-slate-900/40">
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card;
