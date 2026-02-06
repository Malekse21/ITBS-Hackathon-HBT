// Audit Popup - "Send to Click or Cap?" modal
import { motion } from 'framer-motion';

interface AuditPopupProps {
  onSend: () => void;
  onCancel: () => void;
}

export const AuditPopup = ({ onSend, onCancel }: AuditPopupProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[999999]"
    >
      <div 
        className="bg-[#FAF9F6] border-[3px] border-black p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] min-w-[280px]"
      >
        {/* Header */}
        <div className="flex items-center gap-2 mb-4">
          <span className="text-2xl">🧢</span>
          <h2 className="font-black uppercase tracking-tight text-xl">
            Click or Cap?
          </h2>
        </div>
        
        {/* Divider */}
        <div className="w-full h-[3px] bg-black mb-4" />
        
        {/* Description */}
        <p className="text-sm font-bold text-gray-600 mb-6">
          Analyze this content for disinformation?
        </p>
        
        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onSend}
            className="flex-1 bg-black text-white border-[3px] border-black py-3 px-4 font-black uppercase text-sm tracking-widest shadow-[4px_4px_0px_0px_#e12320] hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_#e12320] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
          >
            <span>✓</span> Send Audit
          </button>
          
          <button
            onClick={onCancel}
            className="flex-1 bg-white text-black border-[3px] border-black py-3 px-4 font-black uppercase text-sm tracking-widest shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
          >
            <span>✗</span> Cancel
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default AuditPopup;
