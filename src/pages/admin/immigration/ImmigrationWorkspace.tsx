import { useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Globe2,
  Inbox,
  LayoutGrid,
  MessageCircle,
  PhoneCall,
  Search,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  HeroManagementPanel,
  ImmigrationServicesPanel,
  OverviewPanel,
  StudyDestinationsPanel,
  SuccessStoriesPanel,
  WhyChoosePanel,
  type ImmigrationSubTab,
} from './ImmigrationContentPanels';
import {
  ConsultationSettingsPanel,
  SeoSettingsPanel,
  StudentInquiriesPanel,
  WhatsAppSettingsPanel,
} from './ImmigrationOperationsPanels';

const NAV_TABS: { id: ImmigrationSubTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'hero', label: 'Hero Management', icon: Sparkles },
  { id: 'destinations', label: 'Study Destinations', icon: Globe2 },
  { id: 'services', label: 'Immigration Services', icon: Briefcase },
  { id: 'stories', label: 'Success Stories', icon: Award },
  { id: 'why-choose', label: 'Why Choose Us', icon: CheckCircle2 },
  { id: 'consultation', label: 'Consultation Settings', icon: PhoneCall },
  { id: 'inquiries', label: 'Student Inquiries', icon: Inbox },
  { id: 'whatsapp', label: 'WhatsApp Settings', icon: MessageCircle },
  { id: 'seo', label: 'SEO Settings', icon: Search },
];

export function AdminGlobalImmigrationWorkspace() {
  const [activeTab, setActiveTab] = useState<ImmigrationSubTab>('overview');

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Mission Global Immigration — Management Console
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage hero banners, study destinations, services, success stories, inquiries, global WhatsApp settings, and SEO.
          </p>
        </div>
        <Link
          to="/global-immigration"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <span>View Public Page</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 flex flex-wrap gap-1.5">
        {NAV_TABS.map((t) => {
          const Icon = t.icon;
          const active = t.id === activeTab;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                active
                  ? 'bg-blue-900 text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">{t.label}</span>
            </button>
          );
        })}
      </div>

      <div>
        {activeTab === 'overview' && <OverviewPanel onNavigate={setActiveTab} />}
        {activeTab === 'hero' && <HeroManagementPanel />}
        {activeTab === 'destinations' && <StudyDestinationsPanel />}
        {activeTab === 'services' && <ImmigrationServicesPanel />}
        {activeTab === 'stories' && <SuccessStoriesPanel />}
        {activeTab === 'why-choose' && <WhyChoosePanel />}
        {activeTab === 'consultation' && <ConsultationSettingsPanel />}
        {activeTab === 'inquiries' && <StudentInquiriesPanel />}
        {activeTab === 'whatsapp' && <WhatsAppSettingsPanel />}
        {activeTab === 'seo' && <SeoSettingsPanel />}
      </div>
    </div>
  );
}
