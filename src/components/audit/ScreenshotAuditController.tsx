// Main Screenshot Audit Controller Component
import { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence } from 'framer-motion';
import AuditPopup from './AuditPopup';
import LoadingOverlay from './LoadingOverlay';
import ResultsPanel from './ResultsPanel';
import { submitScreenshotAudit } from '../../lib/auditApi';
import type { AuditResponse } from '../../types/audit';

type AuditState = 'idle' | 'confirm' | 'loading' | 'results';

interface ScreenshotAuditControllerProps {
  imageBase64: string;
  userId: string;
  sourceUrl: string;
  onComplete: () => void;
}

export const ScreenshotAuditController = ({
  imageBase64,
  userId,
  sourceUrl,
  onComplete
}: ScreenshotAuditControllerProps) => {
  const [state, setState] = useState<AuditState>('confirm');
  const [results, setResults] = useState<AuditResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSend = useCallback(async () => {
    setState('loading');
    try {
      const response = await submitScreenshotAudit(imageBase64, userId, sourceUrl);
      setResults(response);
      setState('results');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audit failed');
      setState('idle');
      onComplete();
    }
  }, [imageBase64, userId, sourceUrl, onComplete]);

  const handleCancel = useCallback(() => {
    setState('idle');
    onComplete();
  }, [onComplete]);

  const handleClose = useCallback(() => {
    setState('idle');
    onComplete();
  }, [onComplete]);

  // Listen for Escape key to cancel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (state === 'confirm') {
          handleCancel();
        } else if (state === 'results') {
          handleClose();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, handleCancel, handleClose]);

  if (state === 'idle') return null;

  return (
    <>
      {/* Backdrop for confirm state */}
      {state === 'confirm' && (
        <div 
          className="fixed inset-0 z-[999997]"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
          onClick={handleCancel}
        />
      )}
      
      <AnimatePresence mode="wait">
        {state === 'confirm' && (
          <AuditPopup 
            key="popup"
            onSend={handleSend} 
            onCancel={handleCancel} 
          />
        )}
        
        {state === 'loading' && (
          <LoadingOverlay key="loading" />
        )}
        
        {state === 'results' && results && (
          <ResultsPanel 
            key="results"
            data={results} 
            onClose={handleClose} 
          />
        )}
      </AnimatePresence>
      
      {error && (
        <div className="fixed bottom-4 right-4 bg-[#e12320] text-white border-2 border-black p-4 z-[999999] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <p className="font-bold text-sm">⚠️ {error}</p>
        </div>
      )}
    </>
  );
};

// Function to mount the audit UI into the page
export function mountScreenshotAudit(
  imageBase64: string,
  userId: string,
  sourceUrl: string
) {
  // Create container
  const container = document.createElement('div');
  container.id = 'click-or-cap-audit-root';
  document.body.appendChild(container);

  // Cleanup function
  let rootRef: ReturnType<typeof createRoot> | null = null;
  
  const cleanup = () => {
    if (rootRef) {
      rootRef.unmount();
    }
    container.remove();
  };

  // Mount React app
  const root = createRoot(container);
  rootRef = root;
  
  root.render(
    <ScreenshotAuditController
      imageBase64={imageBase64}
      userId={userId}
      sourceUrl={sourceUrl}
      onComplete={cleanup}
    />
  );

  return cleanup;
}

export default ScreenshotAuditController;
