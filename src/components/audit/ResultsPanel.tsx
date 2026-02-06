// Results Panel - Container for 3 pie charts + interpretation
import { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { AuditResponse, AxisType } from '../../types/audit';
import PieChart from './PieChart';
import InterpretationCard from './InterpretationCard';

interface ResultsPanelProps {
  data: AuditResponse;
  onClose: () => void;
}

export const ResultsPanel = ({ data, onClose }: ResultsPanelProps) => {
  const [selectedAxis, setSelectedAxis] = useState<AxisType | null>(null);

  const handlePieClick = (axis: AxisType) => {
    setSelectedAxis(prev => prev === axis ? null : axis);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed inset-0 z-[999999] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.7)' }}
    >
      <div 
        className="w-full max-w-md bg-[#FAF9F6] border-[3px] border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b-[3px] border-black bg-black text-white">
          <div className="flex items-center gap-2">
            <span className="text-xl">🔍</span>
            <h2 className="font-black uppercase tracking-tight text-lg">Audit Complete</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 bg-white border-2 border-white rounded-sm text-black hover:bg-gray-200 transition-colors"
          >
            <X size={18} strokeWidth={3} />
          </button>
        </div>

        {/* Pie Charts */}
        <div className="p-6">
          <div className="grid grid-cols-3 gap-3 mb-4">
            <PieChart 
              axis="toxicity"
              score={data.axes.toxicity.score}
              isSelected={selectedAxis === 'toxicity'}
              onClick={() => handlePieClick('toxicity')}
            />
            <PieChart 
              axis="veracity"
              score={data.axes.veracity.score}
              isSelected={selectedAxis === 'veracity'}
              onClick={() => handlePieClick('veracity')}
            />
            <PieChart 
              axis="authenticity"
              score={data.axes.authenticity.score}
              isSelected={selectedAxis === 'authenticity'}
              onClick={() => handlePieClick('authenticity')}
            />
          </div>

          {/* Click hint */}
          {!selectedAxis && (
            <p className="text-center text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
              ↑ Click an axis to see details ↑
            </p>
          )}

          {/* Interpretation Panel */}
          {selectedAxis && (
            <InterpretationCard
              axis={selectedAxis}
              data={data.axes[selectedAxis]}
              isVisible={true}
            />
          )}

          {/* Trust Impact Footer */}
          <div className="mt-6 pt-4 border-t-[3px] border-black">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                  Trust Impact
                </span>
                <span className={`text-2xl font-black ${
                  data.overall_trust_impact >= 0 ? 'text-green-600' : 'text-[#e12320]'
                }`}>
                  {data.overall_trust_impact >= 0 ? '+' : ''}{data.overall_trust_impact} pts
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                  YSCI Category
                </span>
                <span className="text-sm font-black text-black">
                  {data.ysci_category}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ResultsPanel;
