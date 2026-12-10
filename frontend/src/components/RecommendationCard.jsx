import React from 'react';
import { Sparkles, ArrowRight, CheckCircle2, Building, ShieldCheck } from 'lucide-react';

export const RecommendationCard = ({
  recommendation,
  type = 'idle', // 'idle' or 'match'
  onAction,
}) => {
  const isMatch = type === 'match';
  const score = isMatch ? recommendation.score : recommendation.idleScore;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 hover:border-slate-300/80 dark:hover:border-slate-600 p-5 shadow-2xs hover:shadow-sm labloop-card-enter labloop-card-hover labloop-theme-surface flex flex-col justify-between relative overflow-hidden">
      {/* Top Tag & Score Badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center space-x-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-500/15 px-2.5 py-1 rounded-lg">
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {isMatch ? 'Inter-Department Match' : 'Resource Sharing Opportunity'}
          </span>
        </div>

        {/* Score indicator */}
        <div className="flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
          <span>{score}%</span>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-normal">
            {isMatch ? 'Match' : 'Idle Score'}
          </span>
        </div>
      </div>

      {/* Equipment Information */}
      <div className="mt-3">
        <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-base leading-snug">
          {isMatch ? recommendation.equipment?.name : recommendation.equipmentName}
        </h4>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
          <span>
            {isMatch
              ? recommendation.equipment?.equipmentCode
              : recommendation.equipmentCode}
          </span>
          <span>•</span>
          <span className="font-sans font-medium text-slate-600 dark:text-slate-300">
            {isMatch
              ? recommendation.equipment?.department?.name
              : recommendation.department?.name}
          </span>
        </div>

        {/* Progress bar for match / idle score */}
        <div className="mt-3">
          <div className="flex justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            <span>Optimization Confidence</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{score}/100</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                score >= 80
                  ? 'bg-emerald-500'
                  : score >= 60
                  ? 'bg-blue-500'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${score}%` }}
            />
          </div>
        </div>

        {/* Explainable Logic Text */}
        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl leading-relaxed border border-slate-100 dark:border-slate-700/80">
          {recommendation.explanation}
        </p>

        {/* Score Breakdown (if match) */}
        {isMatch && recommendation.scoreBreakdown && (
          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span>Category Match: {recommendation.scoreBreakdown.categoryCompatibility}/30</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span>Availability: {recommendation.scoreBreakdown.availabilityCompatibility}/25</span>
            </div>
          </div>
        )}
      </div>

      {/* Action Footer */}
      {onAction && (
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-end">
          <button
            onClick={() => onAction(recommendation)}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-2xs hover:shadow-xs labloop-btn-interactive"
          >
            <span>{isMatch ? 'Request Sharing Transfer' : 'Review Sharing Option'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default RecommendationCard;

