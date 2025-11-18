/**
 * Shell - Root Dashboard Container
 * Implements persistent 5-region layout per constitutional requirements
 * Maintains consistency across all states (wizard, edit, preview, settings)
 */

import React from 'react'
import { useDashboardStore } from '../../store/dashboardStore'
import { useCodeStore } from '../../store/codeStore'
import { TopBar } from './TopBar'
import { LeftRail } from './LeftRail'
import { PageSidebar } from './PageSidebar'
import { SettingsSidebar } from './SettingsSidebar'
import { Canvas } from './Canvas'
import { Inspector } from './Inspector'
import { ChatPanel } from '../chat/ChatPanel'
import { CodePanel } from '../code/CodePanel'
import { FileExplorerSidebar } from '../code/FileExplorerSidebar'
import { HelpPanel } from '../overlays/HelpPanel'
import { SkipLinks } from '../ui/SkipLinks'
import { ToastContainer } from '../ui/ToastContainer'
import '../../styles/layout.css'
import '../../styles/responsive.css'

export const Shell: React.FC = () => {
  const isPreviewMode = useDashboardStore((state) => state.shell.isPreviewMode)
  const activeLeftRailTab = useDashboardStore((state) => state.shell.activeLeftRailTab)
  const isChatOpen = useDashboardStore((state) => state.chat.isOpen)
  const isAITrainingOpen = useDashboardStore((state) => state.shell.isAITrainingOpen)
  const togglePreviewMode = useDashboardStore((state) => state.togglePreviewMode)
  const toggleChat = useDashboardStore((state) => state.toggleChat)

  // Check view mode (canvas or code)
  const viewMode = useCodeStore((state) => state.viewMode)

  // Determine if page/file sidebar should be visible
  // In code mode, file explorer is always visible
  // In canvas mode, page sidebar shows when pages tab is active
  const showPagesSidebar = activeLeftRailTab === 'pages' && viewMode === 'canvas' && !isChatOpen
  const showSettingsSidebar = activeLeftRailTab === 'settings' && viewMode === 'canvas' && !isChatOpen
  const showFileExplorer = viewMode === 'code'

  // Handle keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape to close chat or exit preview mode (FR-017)
      if (e.key === 'Escape') {
        if (isChatOpen && !isPreviewMode) {
          toggleChat()
        } else if (isPreviewMode) {
          togglePreviewMode()
        }
      }

      // Cmd+P (Mac) or Ctrl+P (Windows/Linux) to toggle preview mode
      if ((e.metaKey || e.ctrlKey) && e.key === 'p') {
        e.preventDefault()
        togglePreviewMode()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPreviewMode, isChatOpen, togglePreviewMode, toggleChat])

  return (
    <div
      className={`shell ${isChatOpen ? 'shell--chat-open' : ''}`}
      data-preview-mode={isPreviewMode}
      data-view-mode={viewMode}
      data-ai-training-open={isAITrainingOpen}
    >
      {!isPreviewMode && <SkipLinks />}
      {!isPreviewMode && <TopBar />}
      {!isPreviewMode && <LeftRail />}

      {/* Sidebar: Chat, File Explorer, Page Sidebar, or Settings Sidebar */}
      {!isPreviewMode && isChatOpen && <ChatPanel />}
      {!isPreviewMode && showFileExplorer && <FileExplorerSidebar />}
      {!isPreviewMode && showPagesSidebar && viewMode === 'canvas' && <PageSidebar visible={true} />}
      {!isPreviewMode && showSettingsSidebar && viewMode === 'canvas' && <SettingsSidebar visible={true} />}

      {/* Main Area: Canvas OR Code Panel (never both) */}
      {/* Hide Canvas when AI Training is open */}
      {viewMode === 'canvas' && !isAITrainingOpen && <Canvas />}
      {viewMode === 'code' && <CodePanel />}

      {/* Inspector visible in Canvas mode */}
      {/* Hide Inspector when AI Training is open */}
      {!isPreviewMode && viewMode === 'canvas' && !isAITrainingOpen && <Inspector />}

      <HelpPanel />
      <ToastContainer />
    </div>
  )
}
