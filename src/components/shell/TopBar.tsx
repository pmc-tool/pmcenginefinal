/**
 * TopBar - Persistent Top Navigation Bar
 * Contains: Logo, Site Name, Save Status, Preview Toggle, Publish, AI Credits, Help
 * Constitutional requirement: FR-001, always visible in edit mode
 */

import React, { useState, useEffect } from 'react'
import { useDashboardStore } from '../../store/dashboardStore'
import { useCodeStore } from '../../store/codeStore'
import { Button } from '../ui/Button'
import { debounce } from '../../utils/debounce'
import './TopBar.css'

export const TopBar: React.FC = () => {
  const siteName = useDashboardStore((state) => state.topBar.siteName)
  const saveStatus = useDashboardStore((state) => state.shell.saveStatus)
  const saveText = useDashboardStore((state) => state.topBar.saveText)
  const isPreviewMode = useDashboardStore((state) => state.shell.isPreviewMode)
  const publishEnabled = useDashboardStore((state) => state.topBar.publishEnabled)
  const aiCreditsCount = useDashboardStore((state) => state.shell.aiCreditsCount)

  const setSiteName = useDashboardStore((state) => state.setSiteName)
  const togglePreviewMode = useDashboardStore((state) => state.togglePreviewMode)
  const toggleHelpPanel = useDashboardStore((state) => state.toggleHelpPanel)
  const setSaveStatus = useDashboardStore((state) => state.setSaveStatus)

  // Code/Canvas toggle
  const viewMode = useCodeStore((state) => state.viewMode)
  const toggleViewMode = useCodeStore((state) => state.toggleViewMode)

  const [isEditingSiteName, setIsEditingSiteName] = useState(false)
  const [tempSiteName, setTempSiteName] = useState(siteName)

  // Auto-save simulation (debounced)
  const triggerAutoSave = React.useMemo(
    () =>
      debounce(() => {
        setSaveStatus('saving')
        // Simulate save delay
        setTimeout(() => {
          setSaveStatus('saved')
        }, 1000)
      }, 500),
    [setSaveStatus]
  )

  useEffect(() => {
    if (tempSiteName !== siteName) {
      triggerAutoSave()
    }
  }, [tempSiteName, siteName, triggerAutoSave])

  const handleSiteNameClick = () => {
    setIsEditingSiteName(true)
  }

  const handleSiteNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTempSiteName(e.target.value)
  }

  const handleSiteNameBlur = () => {
    setIsEditingSiteName(false)
    setSiteName(tempSiteName)
  }

  const handleSiteNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setIsEditingSiteName(false)
      setSiteName(tempSiteName)
    } else if (e.key === 'Escape') {
      setIsEditingSiteName(false)
      setTempSiteName(siteName)
    }
  }

  const aiCreditsLow = aiCreditsCount < 50

  return (
    <div className="shell-topbar topbar">
      <div className="topbar__left">
        <div className="topbar__logo" aria-label="PMC Engine Editor">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="4" fill="#EA2724" />
            <path d="M8 8h16v16H8z" fill="white" fillOpacity="0.2" />
            <text x="16" y="22" fontSize="14" fontWeight="bold" fill="white" textAnchor="middle">
              PMC
            </text>
          </svg>
        </div>

        {isEditingSiteName ? (
          <input
            type="text"
            className="topbar__site-name-input"
            value={tempSiteName}
            onChange={handleSiteNameChange}
            onBlur={handleSiteNameBlur}
            onKeyDown={handleSiteNameKeyDown}
            autoFocus
            aria-label="Edit site name"
          />
        ) : (
          <button
            className="topbar__site-name"
            onClick={handleSiteNameClick}
            aria-label={`Site name: ${siteName}. Click to edit.`}
          >
            {siteName}
          </button>
        )}

        <div
          className={`topbar__save-status topbar__save-status--${saveStatus}`}
          role="status"
          aria-live="polite"
        >
          {saveText}
        </div>
      </div>

      <div className="topbar__center">
        {/* Code/Canvas Toggle */}
        <div className="topbar__view-toggle" role="group" aria-label="View mode toggle">
          <button
            className={`topbar__view-toggle-option ${viewMode === 'canvas' ? 'topbar__view-toggle-option--active' : ''}`}
            onClick={() => viewMode !== 'canvas' && toggleViewMode()}
            aria-label="Canvas view"
            aria-pressed={viewMode === 'canvas'}
          >
            <span aria-hidden="true">▢</span> Canvas
          </button>
          <button
            className={`topbar__view-toggle-option ${viewMode === 'code' ? 'topbar__view-toggle-option--active' : ''}`}
            onClick={() => viewMode !== 'code' && toggleViewMode()}
            aria-label="Code view"
            aria-pressed={viewMode === 'code'}
          >
            <span aria-hidden="true">‹/›</span> Code
          </button>
        </div>
      </div>

      <div className="topbar__right">

        <Button
          variant="secondary"
          size="sm"
          onClick={togglePreviewMode}
          aria-label={isPreviewMode ? 'Exit preview mode' : 'Enter preview mode'}
          aria-pressed={isPreviewMode}
        >
          {isPreviewMode ? '← Edit' : 'Preview →'}
        </Button>

        <Button
          variant="primary"
          size="sm"
          disabled={!publishEnabled}
          aria-label="Publish site"
        >
          Publish
        </Button>

        <div
          className={`topbar__credits ${aiCreditsLow ? 'topbar__credits--low' : ''}`}
          role="status"
          aria-live="polite"
          aria-label={`AI credits: ${aiCreditsCount}${aiCreditsLow ? ' (low balance)' : ''}`}
        >
          <span className="topbar__credits-icon" aria-hidden="true">
            ✨
          </span>
          <span className="topbar__credits-count">{aiCreditsCount} credits</span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={toggleHelpPanel}
          aria-label="Toggle help panel"
          className="topbar__help-button"
        >
          ?
        </Button>
      </div>
    </div>
  )
}
