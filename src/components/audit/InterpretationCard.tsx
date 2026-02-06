// Interpretation Card Component - Expandable panel for axis details
import { motion, AnimatePresence } from 'framer-motion';
import type { AuditAxis, AxisType } from '../../types/audit';

interface InterpretationCardProps {
  axis: AxisType;
  data: AuditAxis;
  isVisible: boolean;
}

const axisColors = {
  toxicity: '#e12320',
  veracity: '#0077B6',
  authenticity: '#f59e0b'
};

const axisLabels = {
  toxicity: 'TOXICITY',
  veracity: 'VERACITY',
  authenticity: 'AUTHENTICITY'
};

const axisGoals = {
  toxicity: 'Digital Citizenship & Social Inclusion',
  veracity: 'Fighting Disinformation',
  authenticity: 'Ethical Usage of AI'
};

export const InterpretationCard = ({ axis, data, isVisible }: InterpretationCardProps) => {
  const color = axisColors[axis];
  
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="overflow-hidden"
        >
          <div className="bg-white border-[3px] border-black mt-4">
            {/* Accent bar */}
            <div className="h-1" style={{ backgroundColor: color }} />
            
            <div className="p-4">
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <h3 
                  className="font-black uppercase text-sm tracking-tight"
                  style={{ color }}
                >
                  {axisLabels[axis]} ANALYSIS
                </h3>
                <span 
                  className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 border-2 border-black ${
                    data.severity === 'HIGH' ? 'bg-red-100 text-red-800' :
                    data.severity === 'MODERATE' ? 'bg-amber-100 text-amber-800' :
                    'bg-green-100 text-green-800'
                  }`}
                >
                  {data.severity}
                </span>
              </div>
              
              {/* Markers */}
              <div className="flex flex-wrap gap-1 mb-3">
                {data.markers.map((marker, i) => (
                  <span 
                    key={i}
                    className="text-[10px] font-bold uppercase bg-gray-100 border border-black px-2 py-0.5"
                  >
                    {marker}
                  </span>
                ))}
              </div>
              
              {/* Interpretation text */}
              <p className="text-sm text-gray-700 font-medium leading-relaxed mb-4">
                {data.interpretation}
              </p>
              
              {/* YSCI Goal */}
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">
                🎯 YSCI Goal: {axisGoals[axis]}
              </div>
              
              {/* Action buttons */}
              {data.action_options && data.action_options.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {data.action_options.map((action, i) => (
                    <button 
                      key={i}
                      className="text-xs font-bold uppercase tracking-wide bg-black text-white border-2 border-black py-1.5 px-3 shadow-[2px_2px_0px_0px_#e12320] hover:translate-y-0.5 hover:shadow-none transition-all"
                    >
                      {action}
                    </button>
                  ))}
                </div>
              )}
              
              {/* Fact-check link */}
              {data.fact_check_url && (
                <a 
                  href={data.fact_check_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold underline mt-2"
                  style={{ color }}
                >
                  🔗 Verify with Fact-Check Source
                </a>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default InterpretationCard;
