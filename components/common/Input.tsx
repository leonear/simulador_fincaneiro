
import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const Input: React.FC<InputProps> = ({ label, id, ...props }) => {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-600 dark:text-slate-400 mb-2">
        {label}
      </label>
      <input
        id={id}
        className="w-full px-4 py-3 bg-gray-100 dark:bg-slate-700 border-transparent text-gray-800 dark:text-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:outline-none transition-shadow"
        {...props}
      />
    </div>
  );
};

export default Input;