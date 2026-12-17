import React from 'react';
import { Database } from 'lucide-react';
import Button from './Button';

const EmptyState = ({
  title = 'No records found',
  description = 'Try adjusting your search filters or create a new entry.',
  actionText,
  onAction,
  icon: Icon = Database,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 glass rounded-xl border border-dashed border-slate-800">
      <div className="p-4 bg-slate-800/50 rounded-full text-slate-500 mb-4 ring-8 ring-slate-900/50">
        <Icon size={32} />
      </div>
      <h3 className="text-lg font-bold text-slate-100 mb-1">{title}</h3>
      <p className="text-sm text-slate-400 max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {actionText && onAction && (
        <Button onClick={onAction} size="sm">
          {actionText}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
