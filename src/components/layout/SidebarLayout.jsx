import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function SidebarLayout({ children, activeKey, onSelectKey, counts = {} }) {
  const { role, name, canValidate, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('propchk_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('propchk_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const getNavItems = () => {
    if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      return [
        {
          key: 'operations',
          icon: '📋',
          label: counts.customers !== undefined ? `Customers (${counts.customers})` : 'Customers',
          route: '/admin?tab=operations',
        },
        {
          key: 'team',
          icon: '👥',
          label: counts.team !== undefined ? `Our Team (${counts.team})` : 'Our Team',
          route: '/admin?tab=team',
        },
        {
          key: 'schedule',
          icon: '🗓️',
          label: 'Engineers Schedule',
          route: '/schedule',
        },
        {
          key: 'mobile-credentials',
          icon: '📱',
          label:
            counts.mobileCreds !== undefined
              ? `Mobile Credentials (${counts.mobileCreds})`
              : 'Mobile Credentials',
          route: '/admin?tab=mobile-credentials',
        },
        {
          key: 'settings',
          icon: '⚙️',
          label: 'Automation Settings',
          route: '/settings',
        },
      ];
    }

    if (role === 'SALES') {
      const items = [
        { key: 'sales', icon: '📋', label: 'Customers', route: '/sales' },
        { key: 'schedule', icon: '🗓️', label: 'Engineers Schedule', route: '/schedule' },
      ];
      if (canValidate) {
        items.push({ key: 'validator', icon: '✅', label: 'Validations', route: '/validator' });
      }
      return items;
    }

    if (role === 'CITY_HEAD' || role === 'CITY_LEAD') {
      const items = [
        { key: 'cityhead', icon: '📋', label: 'Customers', route: '/cityhead' },
        { key: 'schedule', icon: '🗓️', label: 'Engineers Schedule', route: '/schedule' },
      ];
      if (canValidate) {
        items.push({ key: 'validator', icon: '✅', label: 'Validations', route: '/validator' });
      }
      return items;
    }

    if (role === 'CUSTOMER') {
      return [
        { key: 'customer', icon: '🏠', label: 'My Inspection', route: '/customer' },
        { key: 'my-bookings', icon: '📅', label: 'My Bookings', route: '/my-bookings' },
      ];
    }

    if (role === 'VALIDATOR') {
      return [{ key: 'validator', icon: '✅', label: 'Validations', route: '/validator' }];
    }

    return [];
  };

  const navItems = getNavItems();

  const resolvedActiveKey = (() => {
    if (activeKey) return activeKey;
    const p = location.pathname;
    if (p.startsWith('/settings')) return 'settings';
    if (p.startsWith('/schedule')) return 'schedule';
    if (p.startsWith('/profile')) return 'profile';
    if (p.startsWith('/my-bookings')) return 'my-bookings';
    if (p.startsWith('/validator')) return 'validator';
    if (p.startsWith('/sales')) return 'sales';
    if (p.startsWith('/cityhead')) return 'cityhead';
    if (p.startsWith('/customer')) return 'customer';
    if (p.startsWith('/admin')) {
      const tab = new URLSearchParams(location.search).get('tab');
      return tab || 'operations';
    }
    return '';
  })();

  const handleNavClick = (item) => {
    setMobileOpen(false);
    if (onSelectKey && location.pathname === '/admin' && ['operations', 'team', 'mobile-credentials'].includes(item.key)) {
      onSelectKey(item.key);
      return;
    }
    navigate(item.route);
  };

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/login');
  };

  const sidebarWidth = collapsed && !isMobile ? 70 : 236;

  const sidebarContent = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#ffffff',
        borderRight: '1px solid #e2e8f0',
        padding: collapsed && !isMobile ? '0.9rem 0.55rem' : '1rem 0.85rem',
        boxSizing: 'border-box',
      }}
    >
      {/* Brand + Collapse */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed && !isMobile ? 'center' : 'space-between',
          gap: '0.5rem',
          paddingBottom: '0.9rem',
          marginBottom: '0.9rem',
          borderBottom: '1px solid #f1f5f9',
        }}
      >
        {(!collapsed || isMobile) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0 }}>
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.9rem',
                flexShrink: 0,
              }}
            >
              P
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a', whiteSpace: 'nowrap' }}>
                PropCheck
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {role?.replace('_', ' ') || 'Portal'}
              </div>
            </div>
          </div>
        )}

        {!isMobile ? (
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#475569',
              borderRadius: '6px',
              width: '28px',
              height: '28px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              flexShrink: 0,
            }}
          >
            {collapsed ? '▶' : '◀'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: '1.15rem',
              cursor: 'pointer',
              color: '#475569',
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Main Nav Items */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: 1 }}>
        {navItems.map((item) => {
          const isActive = resolvedActiveKey === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item)}
              title={collapsed && !isMobile ? item.label : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
                gap: '0.65rem',
                padding: collapsed && !isMobile ? '0.65rem' : '0.62rem 0.78rem',
                borderRadius: '0.55rem',
                border: 'none',
                backgroundColor: isActive ? '#eef2ff' : 'transparent',
                color: isActive ? '#4338ca' : '#334155',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.875rem',
                cursor: 'pointer',
                textAlign: 'left',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                transition: 'background-color 0.15s ease',
              }}
            >
              <span style={{ fontSize: '1.05rem', flexShrink: 0 }}>{item.icon}</span>
              {(!collapsed || isMobile) && (
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile + Logout */}
      <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            navigate('/profile');
          }}
          title={collapsed && !isMobile ? (name || 'Profile') : undefined}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
            gap: '0.65rem',
            padding: collapsed && !isMobile ? '0.6rem' : '0.58rem 0.78rem',
            borderRadius: '0.55rem',
            border: 'none',
            backgroundColor: resolvedActiveKey === 'profile' ? '#eef2ff' : 'transparent',
            color: resolvedActiveKey === 'profile' ? '#4338ca' : '#334155',
            fontWeight: 500,
            fontSize: '0.875rem',
            cursor: 'pointer',
            textAlign: 'left',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
          }}
        >
          <span style={{ fontSize: '1.05rem', flexShrink: 0 }}>👤</span>
          {(!collapsed || isMobile) && (
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{name || 'Profile'}</span>
          )}
        </button>

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed && !isMobile ? 'Logout' : undefined}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
            gap: '0.65rem',
            padding: collapsed && !isMobile ? '0.6rem' : '0.58rem 0.78rem',
            borderRadius: '0.55rem',
            border: 'none',
            backgroundColor: 'transparent',
            color: '#dc2626',
            fontWeight: 500,
            fontSize: '0.875rem',
            cursor: 'pointer',
            textAlign: 'left',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ fontSize: '1.05rem', flexShrink: 0 }}>🚪</span>
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-color, #f8fafc)' }}>
      {/* Desktop Fixed Sidebar */}
      {!isMobile && (
        <aside
          style={{
            width: `${sidebarWidth}px`,
            flexShrink: 0,
            position: 'sticky',
            top: 0,
            height: '100vh',
            transition: 'width 0.18s ease',
            zIndex: 30,
          }}
        >
          {sidebarContent}
        </aside>
      )}

      {/* Mobile Drawer */}
      {isMobile && mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            zIndex: 900,
            display: 'flex',
          }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '250px', height: '100%' }}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {isMobile && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.7rem 1rem',
              backgroundColor: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              position: 'sticky',
              top: 0,
              zIndex: 25,
            }}
          >
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              style={{
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                borderRadius: '6px',
                padding: '0.35rem 0.65rem',
                fontSize: '1.05rem',
                cursor: 'pointer',
              }}
            >
              ☰
            </button>
            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>PropCheck Portal</span>
            <span style={{ width: '32px' }} />
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      </div>
    </div>
  );
}
