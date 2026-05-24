import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { DashboardPage } from './pages/DashboardPage';
import { RoutinePage } from './pages/RoutinePage';
import { TasksPage } from './pages/TasksPage';
import { HabitsPage } from './pages/HabitsPage';
import { FocusPage } from './pages/FocusPage';
import { ReportsPage } from './pages/ReportsPage';
import { ProModePage } from './pages/ProModePage';
import { SettingsPage } from './pages/SettingsPage';
import { TemplatesPage } from './pages/TemplatesPage';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/routine" element={<RoutinePage />} />
      <Route path="/tasks" element={<TasksPage />} />
      <Route path="/habits" element={<HabitsPage />} />
      <Route path="/focus" element={<FocusPage />} />
      <Route path="/reports" element={<ReportsPage />} />
      <Route path="/pro" element={<ProModePage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/settings/templates" element={<TemplatesPage />} />
    </Routes>
  );
}
