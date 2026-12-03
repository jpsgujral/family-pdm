import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { apiFetch, buildApiUrl, getAuthToken } from './lib/api';
import type { AppNotification, FamilyMember, PersonalDocument } from './types';
import { LoginPage } from './components/LoginPage';
import { Layout, type NavTab } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { DocumentList } from './components/DocumentList';
import { DocumentModal } from './components/DocumentModal';
import { DocumentDetailModal } from './components/DocumentDetailModal';
import { FamilyMembersPage } from './components/FamilyMembersPage';
import { AuthorizedUsersPage } from './components/AuthorizedUsersPage';
import { NotificationsPanel } from './components/NotificationsPanel';

function VaultApp() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [documents, setDocuments] = useState<PersonalDocument[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [showDocModal, setShowDocModal] = useState(false);
  const [initialCategory, setInitialCategory] = useState<string | undefined>();
  const [editingDoc, setEditingDoc] = useState<PersonalDocument | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<PersonalDocument | null>(null);

  const refreshData = useCallback(async () => {
    if (!user) return;
    try {
      const [docsRes, membersRes, notifRes] = await Promise.all([
        apiFetch<{ documents: PersonalDocument[] }>('/api/documents'),
        apiFetch<{ members: FamilyMember[] }>('/api/family-members'),
        apiFetch<{ notifications: AppNotification[]; unreadCount: number }>('/api/notifications'),
      ]);
      setDocuments(docsRes.documents);
      setMembers(membersRes.members);
      setNotifications(notifRes.notifications);
      setUnreadCount(notifRes.unreadCount);
    } catch (err) {
      console.error('Failed to refresh vault data:', err);
    }
  }, [user]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Real-time SSE sync + focus/visibility + 30s fallback polling
  useEffect(() => {
    if (!user) return;
    const token = getAuthToken();
    let es: EventSource | null = null;

    if (token && typeof EventSource !== 'undefined') {
      es = new EventSource(buildApiUrl(`/api/events?token=${encodeURIComponent(token)}`));
      es.addEventListener('vault_updated', () => {
        refreshData();
      });
    }

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        refreshData();
      }
    };
    window.addEventListener('focus', refreshData);
    document.addEventListener('visibilitychange', handleResume);

    const interval = setInterval(refreshData, 30000);

    return () => {
      es?.close();
      window.removeEventListener('focus', refreshData);
      document.removeEventListener('visibilitychange', handleResume);
      clearInterval(interval);
    };
  }, [user, refreshData]);

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (showDocModal) {
        setShowDocModal(false);
        return;
      }
      if (selectedDoc) {
        setSelectedDoc(null);
        return;
      }
      const tabFromState = (e.state as { tab?: NavTab } | null)?.tab;
      setActiveTab(tabFromState || 'dashboard');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [showDocModal, selectedDoc]);

  const navigateToTab = useCallback(
    (nextTab: NavTab) => {
      if (nextTab === activeTab) return;
      window.history.pushState({ tab: nextTab }, '');
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
        Loading FamilyVault...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const openNewDocModal = (categoryId?: string) => {
    setEditingDoc(null);
    setInitialCategory(categoryId);
    setShowDocModal(true);
  };

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={navigateToTab}
      unreadCount={unreadCount}
      onAddDocument={() => openNewDocModal()}
      onRefresh={refreshData}
    >
      {activeTab === 'dashboard' && (
        <Dashboard
          documents={documents}
          members={members}
          onQuickAddCategory={(cat) => openNewDocModal(cat)}
          onSelectDocument={(doc) => setSelectedDoc(doc)}
          onViewAllDocuments={() => navigateToTab('documents')}
        />
      )}

      {activeTab === 'documents' && (
        <DocumentList
          documents={documents}
          members={members}
          onSelectDocument={(doc) => setSelectedDoc(doc)}
          onAddDocument={() => openNewDocModal()}
        />
      )}

      {activeTab === 'family' && <FamilyMembersPage members={members} onRefresh={refreshData} />}

      {activeTab === 'notifications' && (
        <NotificationsPanel notifications={notifications} onRefresh={refreshData} />
      )}

      {activeTab === 'access' && <AuthorizedUsersPage />}

      {showDocModal && (
        <DocumentModal
          members={members}
          initialCategory={initialCategory}
          editingDoc={editingDoc}
          onClose={() => setShowDocModal(false)}
          onSaved={() => {
            setShowDocModal(false);
            setEditingDoc(null);
            refreshData();
          }}
        />
      )}

      {selectedDoc && (
        <DocumentDetailModal
          doc={documents.find((d) => d.id === selectedDoc.id) || selectedDoc}
          onClose={() => setSelectedDoc(null)}
          onEdit={(doc) => {
            setSelectedDoc(null);
            setEditingDoc(doc);
            setShowDocModal(true);
          }}
          onUpdated={refreshData}
        />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <VaultApp />
    </AuthProvider>
  );
}
