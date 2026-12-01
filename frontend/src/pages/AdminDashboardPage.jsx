import React, { useState } from 'react';
import AdminDashboard from '../admin/AdminDashboard';
import AdminLogin from '../admin/AdminLogin';
import { getAdminToken, setAdminToken } from '../api';

export const AdminDashboardPage = ({ onNavigateToPublic, onRefreshData, ...props }) => {
  const [isAuthed, setIsAuthed] = useState(() => {
    const hasSession =
      sessionStorage.getItem('triples_admin_auth') === 'true' ||
      sessionStorage.getItem('diffsnow_admin_authed') === 'true';
    return hasSession && Boolean(getAdminToken());
  });

  const handleLoginSuccess = () => {
    sessionStorage.setItem('triples_admin_auth', 'true');
    sessionStorage.setItem('diffsnow_admin_authed', 'true');
    setIsAuthed(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('triples_admin_auth');
    sessionStorage.removeItem('diffsnow_admin_authed');
    setAdminToken('');
    setIsAuthed(false);
    if (onRefreshData) onRefreshData();
    if (onNavigateToPublic) onNavigateToPublic();
  };

  const handleGoToLiveSite = () => {
    if (onRefreshData) onRefreshData();
    if (onNavigateToPublic) onNavigateToPublic();
  };

  if (!isAuthed) {
    return (
      <AdminLogin 
        onLoginSuccess={handleLoginSuccess}
        onBackToHome={handleGoToLiveSite}
        uiSettings={props.uiSettings}
      />
    );
  }

  return (
    <AdminDashboard 
      {...props}
      onLogout={handleLogout}
      onGoToLiveSite={handleGoToLiveSite}
      onRefreshData={onRefreshData}
    />
  );
};

export default AdminDashboardPage;
