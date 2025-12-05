import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface NotificationProps {
  message: string;
  type: 'success' | 'info' | 'warning';
  icon: React.ComponentType<{ className?: string }>;
  onDismiss: () => void;
}

const Notification: React.FC<NotificationProps> = ({ message, type, icon: Icon, onDismiss }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true); // Fade in
    const timer = setTimeout(() => {
      handleDismiss();
    }, 5000); // Auto-dismiss after 5 seconds

    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(onDismiss, 300); // Wait for fade-out animation
  };

  const baseClasses = 'flex items-center p-3 rounded-lg shadow-lg text-sm font-medium transition-all duration-300 transform';
  
  const typeClasses = {
    success: 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-300 border-l-4 border-green-500',
    info: 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 border-l-4 border-blue-500',
    warning: 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-800 dark:text-yellow-300 border-l-4 border-yellow-500',
  };

  const visibilityClass = visible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4';

  return (
    <div className={`${baseClasses} ${typeClasses[type]} ${visibilityClass}`}>
      <Icon className="h-5 w-5 mr-3 flex-shrink-0" />
      <span className="flex-grow">{message}</span>
      <button onClick={handleDismiss} className="ml-4 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

export default Notification;