import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import Button from '../components/Button';

const NotFound = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 p-4 text-center">
      <div className="p-4 bg-slate-900/50 rounded-full text-indigo-500 mb-6 ring-8 ring-slate-900/20 border border-slate-800">
        <AlertCircle size={48} />
      </div>
      <h1 className="text-4xl font-extrabold text-slate-100 tracking-tight mb-2">
        Page Not Found
      </h1>
      <p className="text-slate-400 text-sm max-w-sm mb-8 leading-relaxed">
        The page you are looking for does not exist or has been relocated by system organizers.
      </p>
      <Link to="/dashboard">
        <Button>Back to Dashboard</Button>
      </Link>
    </div>
  );
};

export default NotFound;
