// Pie Chart Component for Audit Results
import { motion } from 'framer-motion';
import type { AxisType } from '../../types/audit';

interface PieChartProps {
  axis: AxisType;
  score: number;
  isSelected: boolean;
  onClick: () => void;
}

const axisConfig = {
  toxicity: {
    label: 'TOXICITY',
    icon: '☢️',
    color: '#e12320',
    darkColor: '#991b1b'
  },
  veracity: {
    label: 'VERACITY',
    icon: '🔍',
    color: '#0077B6',
    darkColor: '#0369a1'
  },
  authenticity: {
    label: 'AUTHENTICITY',
    icon: '🤖',
    color: '#f59e0b',
    darkColor: '#d97706'
  }
};

export const PieChart = ({ axis, score, isSelected, onClick }: PieChartProps) => {
  const config = axisConfig[axis];
  const circumference = 2 * Math.PI * 36; // radius = 36
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <motion.div
      onClick={onClick}
      className={`flex flex-col items-center cursor-pointer transition-all ${
        isSelected 
          ? 'scale-105' 
          : 'hover:scale-102'
      }`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.98 }}
    >
      <div 
        className={`relative w-24 h-24 bg-white border-[3px] border-black rounded-sm flex items-center justify-center transition-shadow ${
          isSelected ? 'shadow-[4px_4px_0px_0px_#e12320]' : ''
        }`}
      >
        <svg 
          width="80" 
          height="80" 
          viewBox="0 0 80 80"
          className="transform -rotate-90"
        >
          {/* Background circle */}
          <circle
            cx="40"
            cy="40"
            r="36"
            stroke="#e5e5e5"
            strokeWidth="8"
            fill="none"
          />
          {/* Progress circle */}
          <motion.circle
            cx="40"
            cy="40"
            r="36"
            stroke={config.color}
            strokeWidth="8"
            fill="none"
            strokeLinecap="square"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </svg>
        
        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-black">{score}%</span>
        </div>
      </div>
      
      {/* Label */}
      <div className="mt-2 flex items-center gap-1">
        <span className="text-lg">{config.icon}</span>
        <span 
          className="text-[10px] font-black uppercase tracking-widest"
          style={{ color: isSelected ? config.color : '#000' }}
        >
          {config.label}
        </span>
      </div>
    </motion.div>
  );
};

export default PieChart;
