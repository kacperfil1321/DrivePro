import React, { useEffect, useState } from 'react';
import {
  fetchNotifications,
  markNotificationsRead,
  type NotificationItem,
} from '../lib/notificationService';
import { supabase } from '../lib/supabase';

const NotificationCenter: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const loadNotifications = async () => {
    try {
      setNotifications(await fetchNotifications());
    } catch (error) {
      console.error('Nie udało się pobrać powiadomień:', error);
    }
  };

  useEffect(() => {
    let active = true;
    const client = supabase;
    void loadNotifications();
    const interval = window.setInterval(() => {
      if (active) void loadNotifications();
    }, 30000);

    if (client) {
      const channel = client
        .channel('notifications-center')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'powiadomienia' }, () => {
          if (active) void loadNotifications();
        })
        .subscribe();

      return () => {
        active = false;
        window.clearInterval(interval);
        void client.removeChannel(channel);
      };
    }

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const unreadCount = notifications.filter((item) => !item.read_at).length;

  const openAndRead = () => {
    setIsOpen((open) => !open);
    if (!isOpen) {
      const unreadIds = notifications
        .filter((item) => !item.read_at)
        .map((item) => item.id);
      if (unreadIds.length) {
        setNotifications((current) => current.map((item) =>
          unreadIds.includes(item.id) ? { ...item, read_at: new Date().toISOString() } : item,
        ));
        void markNotificationsRead(unreadIds);
      }
    }
  };

  return (
    <div className="notification-center">
      <button type="button" className="notification-bell" onClick={openAndRead} aria-label="Powiadomienia">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && <span>{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-dropdown-header">
            <strong>Powiadomienia</strong>
            {unreadCount > 0 && <span>{unreadCount} nowych</span>}
          </div>
          <div className="notification-list">
            {notifications.length === 0 ? (
              <p className="notification-empty">Brak powiadomień.</p>
            ) : notifications.map((item) => (
              <div className={`notification-item${item.read_at ? '' : ' unread'}`} key={item.id}>
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <time>{new Date(item.created_at).toLocaleString('pl-PL', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}</time>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
