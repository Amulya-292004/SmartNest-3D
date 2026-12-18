import { useEffect } from 'react';
import { motion } from 'motion/react';
import { SidebarLayout } from './components/layout/SidebarLayout';
import { useHomeStore } from './state/homeStore';
import { CommandCenterModule } from './modules/command-center/CommandCenterModule';
import { SmartHome3DModule } from './modules/smart-home-3d/SmartHome3DModule';
import { ApplianceControlModule } from './modules/appliance-control/ApplianceControlModule';
import { EnergyMonitoringModule } from './modules/energy-monitoring/EnergyMonitoringModule';
import { FuzzyLabModule } from './modules/fuzzy-lab/FuzzyLabModule';
import { GeneticStudioModule } from './modules/genetic-studio/GeneticStudioModule';
import { SolarBatteryModule } from './modules/solar-battery/SolarBatteryModule';
import { ChallengeModeModule } from './modules/challenge-mode/ChallengeModeModule';
import { AnalyticsModule } from './modules/analytics/AnalyticsModule';
import { LearningCenterModule } from './modules/learning-center/LearningCenterModule';

export default function App() {
  const activeSection = useHomeStore((s) => s.activeSection);
  const theme = useHomeStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const renderSection = () => {
    switch (activeSection) {
      case 'command-center':
        return <CommandCenterModule />;
      case 'smart-home-3d':
        return <SmartHome3DModule />;
      case 'appliance-control':
        return <ApplianceControlModule />;
      case 'energy-monitoring':
        return <EnergyMonitoringModule />;
      case 'fuzzy-lab':
        return <FuzzyLabModule />;
      case 'genetic-studio':
        return <GeneticStudioModule />;
      case 'solar-battery':
        return <SolarBatteryModule />;
      case 'challenge-mode':
        return <ChallengeModeModule />;
      case 'analytics':
        return <AnalyticsModule />;
      case 'learning-center':
        return <LearningCenterModule />;
      default:
        return <CommandCenterModule />;
    }
  };

  return (
    <SidebarLayout>
      <motion.div
        key={activeSection}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      >
        {renderSection()}
      </motion.div>
    </SidebarLayout>
  );
}
