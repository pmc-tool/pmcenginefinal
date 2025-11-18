/**
 * Zustand Code Store
 * Feature: 003-ai-coding-mode
 * Source: data-model.md, state-schema.json
 */

import { create } from 'zustand';
import type {
  CodePanelState,
  CodeOperation,
  DiffPreview,
  UndoSnapshot,
  OperationStep,
  OperationError,
} from '../types/code';

// ============================================================================
// Store Interface
// ============================================================================

export interface CodeStore {
  // View Mode: 'canvas' (preview) or 'code' (editor)
  viewMode: 'canvas' | 'code';

  // Code Panel State
  codePanel: CodePanelState;

  // Operations Queue
  operations: Record<string, CodeOperation>;
  operationQueue: string[]; // Array of operation IDs in FIFO order

  // Diff Previews
  diffPreviews: Record<string, DiffPreview>;
  activeDiffId: string | null;

  // Undo Stack
  undoStack: UndoSnapshot[];
  currentSnapshotIndex: number;
  canUndo: boolean; // Derived: currentSnapshotIndex > 0
  canRedo: boolean; // Derived: currentSnapshotIndex < stack.length - 1

  // Actions
  setViewMode: (mode: 'canvas' | 'code') => void;
  toggleViewMode: () => void;
  setCodePanelVisibility: (visible: boolean) => void;
  loadFile: (filePath: string, content: string) => void;
  updateCurrentCode: (code: string) => void;
  setSelectedLines: (startLine: number | null, endLine: number | null) => void;

  queueCodeRequest: (operationId: string, operation: CodeOperation) => void;
  addOperation: (operation: CodeOperation) => void;
  updateOperation: (operationId: string, updates: Partial<CodeOperation>) => void;
  updateOperationProgress: (operationId: string, step: OperationStep) => void;
  completeOperation: (operationId: string, diff: DiffPreview) => void;
  failOperation: (operationId: string, error: OperationError) => void;

  addDiffPreview: (diff: DiffPreview) => void;

  acceptDiff: (diffId: string) => void;
  rejectDiff: (diffId: string) => void;
  setActiveDiffId: (diffId: string | null) => void;

  performUndo: () => void;
  performRedo: () => void;
}

// ============================================================================
// Initial State
// ============================================================================

const initialCodePanelState: CodePanelState = {
  isVisible: false,
  currentCode: '',
  filePath: '',
  language: 'tsx',
  selectedLineStart: null,
  selectedLineEnd: null,
  highlightedRanges: [],
  editorOptions: {
    readOnly: false, // Editable with warning modal
    minimap: { enabled: false },
    lineNumbers: 'on',
    theme: 'vs-light',
    fontSize: 14,
    wordWrap: 'off',
  },
  lastUpdated: Date.now(),
  isDirty: false,
};

// ============================================================================
// Store Implementation
// ============================================================================

export const useCodeStore = create<CodeStore>((set, get) => ({
  // Initial State
  viewMode: 'canvas', // Default to canvas view
  codePanel: initialCodePanelState,
  operations: {},
  operationQueue: [],
  diffPreviews: {},
  activeDiffId: null,
  undoStack: [],
  currentSnapshotIndex: -1,
  canUndo: false,
  canRedo: false,

  // View Mode Actions
  setViewMode: (mode: 'canvas' | 'code') =>
    set({ viewMode: mode }),

  toggleViewMode: () =>
    set((state) => ({
      viewMode: state.viewMode === 'canvas' ? 'code' : 'canvas',
    })),

  // Code Panel Actions
  setCodePanelVisibility: (visible: boolean) =>
    set((state) => ({
      codePanel: {
        ...state.codePanel,
        isVisible: visible,
      },
    })),

  loadFile: (filePath: string, content: string) => {
    // Determine language from file extension
    const getLanguage = (path: string): string => {
      const ext = path.split('.').pop()?.toLowerCase() || '';
      const langMap: Record<string, string> = {
        tsx: 'typescript',
        ts: 'typescript',
        jsx: 'javascript',
        js: 'javascript',
        css: 'css',
        json: 'json',
        md: 'markdown',
        html: 'html',
      };
      return langMap[ext] || 'plaintext';
    };

    set((state) => ({
      codePanel: {
        ...state.codePanel,
        isVisible: true,
        filePath,
        language: getLanguage(filePath),
        currentCode: content,
        selectedLineStart: null,
        selectedLineEnd: null,
        highlightedRanges: [],
        lastUpdated: Date.now(),
        isDirty: false,
      },
    }));
  },

  updateCurrentCode: (code: string) =>
    set((state) => ({
      codePanel: {
        ...state.codePanel,
        currentCode: code,
        lastUpdated: Date.now(),
        isDirty: false,
      },
    })),

  setSelectedLines: (startLine: number | null, endLine: number | null) =>
    set((state) => ({
      codePanel: {
        ...state.codePanel,
        selectedLineStart: startLine,
        selectedLineEnd: endLine,
      },
    })),

  // Operation Actions
  queueCodeRequest: (operationId: string, operation: CodeOperation) =>
    set((state) => ({
      operations: {
        ...state.operations,
        [operationId]: operation,
      },
      operationQueue: [...state.operationQueue, operationId],
    })),

  addOperation: (operation: CodeOperation) =>
    set((state) => ({
      operations: {
        ...state.operations,
        [operation.id]: operation,
      },
      operationQueue: [...state.operationQueue, operation.id],
    })),

  updateOperation: (operationId: string, updates: Partial<CodeOperation> | ((prev: CodeOperation) => Partial<CodeOperation>)) =>
    set((state) => {
      const operation = state.operations[operationId];
      if (!operation) return state;

      const updateObj = typeof updates === 'function' ? updates(operation) : updates;

      return {
        operations: {
          ...state.operations,
          [operationId]: {
            ...operation,
            ...updateObj,
          },
        },
      };
    }),

  updateOperationProgress: (operationId: string, step: OperationStep) =>
    set((state) => {
      const operation = state.operations[operationId];
      if (!operation) return state;

      return {
        operations: {
          ...state.operations,
          [operationId]: {
            ...operation,
            currentStep: step.message,
            stepHistory: [...operation.stepHistory, step],
          },
        },
      };
    }),

  completeOperation: (operationId: string, diff: DiffPreview) =>
    set((state) => {
      const operation = state.operations[operationId];
      if (!operation) return state;

      return {
        operations: {
          ...state.operations,
          [operationId]: {
            ...operation,
            status: 'success',
            diffPreview: diff,
            completedAt: Date.now(),
          },
        },
        diffPreviews: {
          ...state.diffPreviews,
          [diff.id]: diff,
        },
        activeDiffId: diff.id,
        codePanel: {
          ...state.codePanel,
          isDirty: true,
        },
      };
    }),

  failOperation: (operationId: string, error: OperationError) =>
    set((state) => {
      const operation = state.operations[operationId];
      if (!operation) return state;

      return {
        operations: {
          ...state.operations,
          [operationId]: {
            ...operation,
            status: 'error',
            error,
            completedAt: Date.now(),
          },
        },
      };
    }),

  // Diff Actions
  addDiffPreview: (diff: DiffPreview) =>
    set((state) => ({
      diffPreviews: {
        ...state.diffPreviews,
        [diff.id]: diff,
      },
    })),

  acceptDiff: (diffId: string) =>
    set((state) => {
      const diff = state.diffPreviews[diffId];
      if (!diff || !diff.isValid) return state;

      // Update diff status
      const updatedDiff: DiffPreview = {
        ...diff,
        status: 'accepted',
        respondedAt: Date.now(),
      };

      // Apply code change
      return {
        diffPreviews: {
          ...state.diffPreviews,
          [diffId]: updatedDiff,
        },
        codePanel: {
          ...state.codePanel,
          currentCode: diff.newCode,
          lastUpdated: Date.now(),
          isDirty: false,
        },
        activeDiffId: null,
      };
    }),

  rejectDiff: (diffId: string) =>
    set((state) => {
      const diff = state.diffPreviews[diffId];
      if (!diff) return state;

      const updatedDiff: DiffPreview = {
        ...diff,
        status: 'rejected',
        respondedAt: Date.now(),
      };

      return {
        diffPreviews: {
          ...state.diffPreviews,
          [diffId]: updatedDiff,
        },
        activeDiffId: null,
        codePanel: {
          ...state.codePanel,
          isDirty: false,
        },
      };
    }),

  setActiveDiffId: (diffId: string | null) =>
    set({
      activeDiffId: diffId,
    }),

  // Undo/Redo Actions
  performUndo: () =>
    set((state) => {
      if (state.currentSnapshotIndex <= 0) return state;

      const newIndex = state.currentSnapshotIndex - 1;
      const snapshot = state.undoStack[newIndex];

      return {
        currentSnapshotIndex: newIndex,
        canUndo: newIndex > 0,
        canRedo: true,
        codePanel: {
          ...state.codePanel,
          currentCode: snapshot.codeBefore,
          lastUpdated: Date.now(),
        },
        undoStack: state.undoStack.map((s, i) => ({
          ...s,
          isCurrent: i === newIndex,
        })),
      };
    }),

  performRedo: () =>
    set((state) => {
      if (state.currentSnapshotIndex >= state.undoStack.length - 1) return state;

      const newIndex = state.currentSnapshotIndex + 1;
      const snapshot = state.undoStack[newIndex];

      return {
        currentSnapshotIndex: newIndex,
        canUndo: true,
        canRedo: newIndex < state.undoStack.length - 1,
        codePanel: {
          ...state.codePanel,
          currentCode: snapshot.codeAfter,
          lastUpdated: Date.now(),
        },
        undoStack: state.undoStack.map((s, i) => ({
          ...s,
          isCurrent: i === newIndex,
        })),
      };
    }),
}));
