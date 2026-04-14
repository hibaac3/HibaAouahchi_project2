/**
 * background.js — Service Worker for Darija Translator Extension
 *
 * Responsibilities:
 *  1. Register a context-menu item ("Translate to Darija")
 *  2. When clicked, inject the selected text into the side panel
 *  3. Open the side panel on action-button click
 */

// ─── Context Menu ────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id:       "translateToDarija",
    title:    "Translate to Darija",
    contexts: ["selection"],   // only show when text is selected
  });
});

// ─── Context-menu click handler ───────────────────────────────────────────────

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "translateToDarija") return;

  const selectedText = info.selectionText?.trim();
  if (!selectedText) return;

  // Store selected text so the side panel can pick it up
  await chrome.storage.session.set({ pendingText: selectedText });

  // Open the side panel for the current tab
  await chrome.sidePanel.open({ tabId: tab.id });
});

// ─── Toolbar action button ────────────────────────────────────────────────────

chrome.action.onClicked.addListener(async (tab) => {
  await chrome.sidePanel.open({ tabId: tab.id });
});

// ─── Allow side panel on every site ──────────────────────────────────────────

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
