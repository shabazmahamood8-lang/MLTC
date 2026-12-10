import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Tags,
  Users,
  ClipboardList,
  Layers,
  UserCheck,
  CreditCard,
  CalendarClock,
  CheckSquare,
  FileText,
  Award,
  Bell,
  MessageSquare,
  Sparkles,
  Globe,
  PlaneTakeoff,
  Mail,
  Smartphone,
  Inbox,
  BarChart3,
  Shield,
  Settings,
  History,
} from 'lucide-react';
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell';
import { useAuth } from '../context/AuthContext';
import {
  AdminOverviewModule,
  AdminCoursesModule,
  AdminCategoriesModule,
  AdminStudentsModule,
  AdminEnrollmentsModule,
  AdminBatchesModule,
  AdminMentorsModule,
} from './admin/AdminCoreModules';
import {
  AdminPaymentsModule,
  AdminInstallmentsModule,
  AdminAttendanceModule,
  AdminExamsModule,
  AdminExamResultsModule,
  AdminNoticesModule,
  AdminReviewsModule,
  AdminSuccessStoriesModule,
} from './admin/AdminOperationsModules';
import {
  AdminCMSModule,
  AdminContactMessagesModule,
  AdminSmsModule,
  AdminEmailLogsModule,
  AdminReportsModule,
  AdminUsersModule,
  AdminAuditLogsModule,
} from './admin/AdminSystemModules';
import { AdminGlobalImmigrationWorkspace } from './admin/immigration/ImmigrationWorkspace';

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState(() =>
    location.pathname.includes('/admin/global-immigration') ? 'global-immigration' : 'dashboard'
  );

  useEffect(() => {
    if (!loading && (!user || !['super_admin', 'admin', 'accountant'].includes(user.role))) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  const isAccountantOnly = user?.role === 'accountant';

  const allItems: SidebarNavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'courses', label: 'Course Management', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'categories', label: 'Category Management', icon: <Tags className="w-4 h-4" /> },
    { id: 'students', label: 'Student Management', icon: <Users className="w-4 h-4" /> },
    { id: 'enrollments', label: 'Enrollment Management', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'batches', label: 'Batch Management', icon: <Layers className="w-4 h-4" /> },
    { id: 'mentors', label: 'Mentor Management', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'payments', label: 'Payment Management', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'installments', label: 'Installment Management', icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'attendance', label: 'Attendance Management', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'exams', label: 'Exam Management', icon: <FileText className="w-4 h-4" /> },
    { id: 'exam-results', label: 'Exam Results', icon: <Award className="w-4 h-4" /> },
    { id: 'notices', label: 'Notice Management', icon: <Bell className="w-4 h-4" /> },
    { id: 'reviews', label: 'Review Management', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'stories', label: 'Success Story Management', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'cms', label: 'Website Content Management', icon: <Globe className="w-4 h-4" /> },
    { id: 'global-immigration', label: 'Global Immigration', icon: <PlaneTakeoff className="w-4 h-4" /> },
    { id: 'contacts', label: 'Contact Messages', icon: <Inbox className="w-4 h-4" /> },
    { id: 'sms', label: 'SMS Management', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'email', label: 'Email Management', icon: <Mail className="w-4 h-4" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'admin-users', label: 'Admin Users', icon: <Shield className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'audit-logs', label: 'Audit Logs', icon: <History className="w-4 h-4" /> },
  ];

  const items = isAccountantOnly
    ? allItems.filter((i) => ['dashboard', 'students', 'enrollments', 'payments', 'installments', 'reports'].includes(i.id))
    : allItems;

  return (
    <DashboardShell portalTitle="Admin Console" items={items} activeId={tab} onSelect={setTab}>
      {tab === 'dashboard' && <AdminOverviewModule />}
      {tab === 'courses' && <AdminCoursesModule />}
      {tab === 'categories' && <AdminCategoriesModule />}
      {tab === 'students' && <AdminStudentsModule />}
      {tab === 'enrollments' && <AdminEnrollmentsModule />}
      {tab === 'batches' && <AdminBatchesModule />}
      {tab === 'mentors' && <AdminMentorsModule />}
      {tab === 'payments' && <AdminPaymentsModule />}
      {tab === 'installments' && <AdminInstallmentsModule />}
      {tab === 'attendance' && <AdminAttendanceModule />}
      {tab === 'exams' && <AdminExamsModule />}
      {tab === 'exam-results' && <AdminExamResultsModule />}
      {tab === 'notices' && <AdminNoticesModule />}
      {tab === 'reviews' && <AdminReviewsModule />}
      {tab === 'stories' && <AdminSuccessStoriesModule />}
      {tab === 'cms' && <AdminCMSModule mode="cms" />}
      {tab === 'global-immigration' && <AdminGlobalImmigrationWorkspace />}
      {tab === 'contacts' && <AdminContactMessagesModule />}
      {tab === 'sms' && <AdminSmsModule />}
      {tab === 'email' && <AdminEmailLogsModule />}
      {tab === 'reports' && <AdminReportsModule />}
      {tab === 'admin-users' && <AdminUsersModule />}
      {tab === 'settings' && <AdminCMSModule mode="settings" />}
      {tab === 'audit-logs' && <AdminAuditLogsModule />}
    </DashboardShell>
  );
}
