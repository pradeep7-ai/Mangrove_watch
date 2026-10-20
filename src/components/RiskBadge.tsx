import React from 'react';
import { VulnerabilityLevel } from '../types/mangrove';
import { ShieldCheck, AlertTriangle, AlertOctagon } from 'lucide-react';

interface RiskBadgeProps {
  level: VulnerabilityLevel;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  level,
  size = 'md',
  showIcon = true,
  className = '',
}) => {
  const configs = {
    Low: {
      bg: 'bg-[#D1FAE5]',
      text: 'text-[#065F46]',
      border: 'border-[#A7F3D0]',
      dot: 'bg-[#10B981]',
      label: 'Low Risk',
      icon: ShieldCheck,
    },
    Moderate: {
      bg: 'bg-[#FEF3C7]',
      text: 'text-[#92400E]',
      border: 'border-[#FDE68A]',
      dot: 'bg-[#F59E0B]',
      label: 'Moderate Risk',
      icon: AlertTriangle,
    },
    High: {
      bg: 'bg-[#FEE2E2]',
      text: 'text-[#991B1B]',
      border: 'border-[#FECACA]',
      dot: 'bg-[#EF4444]',
      label: 'High Risk',
      icon: AlertOctagon,
    },
  };

  const config = configs[level] || configs.Low;
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1 font-medium',
    md: 'text-xs md:text-sm px-2.5 py-1 gap-1.5 font-semibold',
    lg: 'text-sm md:text-base px-3.5 py-1.5 gap-2 font-bold',
  };

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 16,
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border ${config.bg} ${config.text} ${config.border} ${sizeClasses[size]} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {showIcon && <Icon size={iconSizes[size]} className="shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
};
