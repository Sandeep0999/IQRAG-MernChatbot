import { AnimatePresence, motion } from 'framer-motion';
import {
  FileText,
  FolderOpen,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getUserInitials } from '../utils/formatters';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

export function WorkspaceLayout({
  children,
  documents = [],
  selectedDocumentId = '',
  onSelectDocument,
  onNewChat,
  lockViewportHeight = false,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname, location.search]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((doc) =>
      doc.originalName?.toLowerCase().includes(q)
    );
  }, [documents, searchQuery]);

  const handleSelectDoc = (docId) => {
    setMobileDrawerOpen(false);
    if (onSelectDocument) {
      onSelectDocument(docId);
    } else {
      navigate(`/chat?doc=${docId}`);
    }
  };

  const handleNewChatClick = () => {
    setMobileDrawerOpen(false);
    if (onNewChat) {
      onNewChat();
    } else {
      navigate('/chat');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;

    return (
      <div className="flex flex-col h-full bg-bg-sidebar border-r border-border select-none">
        {/* Top Brand + Collapse Control */}
        <div
          className={`h-14 px-3 flex items-center shrink-0 border-b border-border/60 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!collapsed && (
            <Link to="/" className="px-1 rounded-md">
              <BrandLogo size="sm" />
            </Link>
          )}

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-md text-text-secondary hover:text-text hover:bg-bg-secondary transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-md text-text-secondary hover:text-text hover:bg-bg-secondary transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* New Chat + Primary Nav */}
        <div className="p-3 space-y-2 shrink-0">
          <Button
            variant="secondary"
            onClick={handleNewChatClick}
            title="New chat"
            className={`w-full ${collapsed ? 'px-0 justify-center' : 'justify-start'}`}
          >
            <Plus className="h-4 w-4 shrink-0 text-accent" />
            {!collapsed && <span>New chat</span>}
          </Button>

          <nav className="space-y-1 pt-1" aria-label="Workspace navigation">
            <NavLink
              to="/chat"
              className={({ isActive }) =>
                `flex items-center gap-2.5 h-9 px-2.5 rounded-md text-[13.5px] font-medium transition-colors duration-fast ${
                  collapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-accent-subtle text-accent'
                    : 'text-text-secondary hover:text-text hover:bg-bg-secondary'
                }`
              }
              title="Chat"
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Chat</span>}
            </NavLink>

            <NavLink
              to="/documents"
              className={({ isActive }) =>
                `flex items-center gap-2.5 h-9 px-2.5 rounded-md text-[13.5px] font-medium transition-colors duration-fast ${
                  collapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-accent-subtle text-accent'
                    : 'text-text-secondary hover:text-text hover:bg-bg-secondary'
                }`
              }
              title="Documents"
            >
              <FolderOpen className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Documents</span>}
            </NavLink>
          </nav>
        </div>

        {/* Document Conversations List */}
        {!collapsed ? (
          <div className="flex-1 min-h-0 flex flex-col px-3 pt-2 pb-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted px-1 mb-2">
              Document Chats
            </div>

            {documents.length > 0 && (
              <div className="relative mb-2">
                <Search className="h-3.5 w-3.5 text-text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter PDFs…"
                  aria-label="Filter document chats"
                  className="w-full h-8 pl-8 pr-2.5 text-[12.5px] rounded-md border border-border bg-bg text-text placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
                />
              </div>
            )}

            <div className="flex-1 overflow-y-auto scroll-container space-y-0.5 pr-0.5">
              {filteredDocuments.length === 0 ? (
                <p className="px-2 py-3 text-[12.5px] text-text-muted">
                  {documents.length === 0
                    ? 'Upload a PDF to start asking questions.'
                    : 'No matching documents.'}
                </p>
              ) : (
                filteredDocuments.map((doc) => {
                  const isActive =
                    location.pathname === '/chat' && selectedDocumentId === doc._id;
                  const statusDotColor =
                    doc.status === 'ready'
                      ? 'bg-[var(--color-success)]'
                      : doc.status === 'processing'
                        ? 'bg-[var(--color-warning)] animate-pulse'
                        : 'bg-[var(--color-danger)]';

                  return (
                    <button
                      key={doc._id}
                      type="button"
                      onClick={() => handleSelectDoc(doc._id)}
                      className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-left text-[13px] transition-colors duration-fast ${
                        isActive
                          ? 'bg-bg text-text font-medium border border-border shadow-subtle'
                          : 'text-text-secondary hover:text-text hover:bg-bg-secondary border border-transparent'
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0 text-text-muted" />
                      <span className="truncate flex-1">{doc.originalName}</span>
                      <span
                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${statusDotColor}`}
                        title={`Status: ${doc.status}`}
                      />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Bottom Settings & User Profile */}
        <div className="p-3 border-t border-border space-y-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Settings"
            className={`w-full flex items-center gap-2.5 h-9 px-2.5 rounded-md text-[13px] font-medium text-text-secondary hover:text-text hover:bg-bg-secondary transition-colors duration-fast ${
              collapsed ? 'justify-center px-0' : ''
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Settings</span>}
          </button>

          <div
            className={`flex items-center gap-2.5 p-1.5 rounded-md ${
              collapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="h-8 w-8 shrink-0 rounded-full bg-accent-subtle text-accent border border-accent/20 flex items-center justify-center text-[12px] font-semibold"
                title={user?.name}
              >
                {getUserInitials(user?.name)}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-text truncate">
                    {user?.name}
                  </div>
                  <div className="text-[11.5px] text-text-secondary truncate">
                    {user?.email}
                  </div>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-md text-text-secondary hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`bg-bg text-text flex ${
        lockViewportHeight ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-normal ease-out ${
          lockViewportHeight
            ? 'h-full'
            : 'sticky top-0 h-[100dvh]'
        } ${sidebarCollapsed ? 'w-[68px]' : 'w-[268px]'}`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-[var(--z-sidebar)] lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-[280px] max-w-[85vw] h-full z-10 shadow-floating"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div
        className={`flex-1 min-w-0 flex flex-col ${
          lockViewportHeight ? 'h-full overflow-hidden' : 'min-h-screen'
        }`}
      >
        {/* Mobile Top Bar trigger passed cleanly above pages on <lg screens */}
        <div className="lg:hidden h-13 shrink-0 px-3 py-2 border-b border-border bg-bg flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 rounded-md text-text-secondary hover:text-text hover:bg-bg-secondary transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandLogo size="sm" />
          </div>
          <ThemeSwitcher variant="compact" />
        </div>

        {children}
      </div>

      {/* Settings Modal */}
      <Modal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Workspace Settings"
        description="Manage your appearance preference and account session."
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-text">Theme</div>
              <div className="text-[12.5px] text-text-secondary">
                Choose Light, Dark, or follow your OS setting.
              </div>
            </div>
            <ThemeSwitcher variant="segmented" />
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[14px] font-medium text-text truncate">
                {user?.name}
              </div>
              <div className="text-[12.5px] text-text-secondary truncate">
                {user?.email}
              </div>
            </div>
            <Button variant="danger" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
