// Loading Overlay with scan animation
import { motion } from 'framer-motion';

interface LoadingOverlayProps {
  bounds?: { top: number; left: number; width: number; height: number };
}

export const LoadingOverlay = ({ bounds }: LoadingOverlayProps) => {
  // If no bounds, cover the entire viewport
  const style = bounds ? {
    position: 'fixed' as const,
    top: bounds.top,
    left: bounds.left,
    width: bounds.width,
    height: bounds.height,
  } : {
    position: 'fixed' as const,
    inset: 0,
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={style}
      className="z-[999998] flex items-center justify-center overflow-hidden"
    >
      {/* Dark overlay */}
      <div 
        className="absolute inset-0"
        style={{ 
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(4px)'
        }} 
      />
      
      {/* Scan line animation */}
      <motion.div
        className="absolute left-0 right-0 h-1"
        style={{
          background: 'linear-gradient(to right, transparent, #e12320, transparent)',
          boxShadow: '0 0 20px #e12320, 0 0 40px #e12320'
        }}
        initial={{ top: '0%' }}
        animate={{ top: '100%' }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: 'linear'
        }}
      />
      
      {/* Content */}
      <div className="relative z-10 text-center">
        {/* Spinner */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-4 border-white border-t-[#e12320] rounded-full mx-auto mb-4"
        />
        
        {/* Text */}
        <motion.p
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-white font-black uppercase tracking-[0.3em] text-sm"
        >
          Analyzing...
        </motion.p>
        
        {/* Progress bar */}
        <div className="mt-4 w-48 h-2 bg-gray-700 border border-white mx-auto overflow-hidden">
          <motion.div
            className="h-full bg-[#e12320]"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 2, ease: 'easeInOut' }}
          />
        </div>
      </div>
    </motion.div>
  );
};

export default LoadingOverlay;
