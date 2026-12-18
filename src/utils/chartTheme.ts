export function getChartTheme(isDark: boolean) {
  return {
    gridStroke: isDark ? '#1E293B' : '#E2E8F0',
    axisTick: isDark ? '#94A3B8' : '#475569',
    axisLabelStrong: isDark ? '#CBD5E1' : '#334155',
    tariffTick: isDark ? '#FDA4AF' : '#E11D48',
    emeraldTick: isDark ? '#34D399' : '#059669',
    tooltipStyle: {
      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
      borderColor: isDark ? '#334155' : '#CBD5E1',
      borderRadius: '12px',
      color: isDark ? '#F1F5F9' : '#0F172A',
      fontSize: '12px',
      boxShadow: isDark
        ? '0 10px 24px -10px rgba(2,6,23,0.75)'
        : '0 10px 24px -10px rgba(15,23,42,0.16)',
    },
  };
}
