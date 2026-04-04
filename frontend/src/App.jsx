import { useState, useMemo } from 'react';
import Header from './components/Header';
import LeftSidebar from './components/LeftSidebar';
import RightSidebar from './components/RightSidebar';
import BottomBar from './components/BottomBar';
import WarRoomMap from './components/WarRoomMap';
import useDisasterSocket from './hooks/useDisasterSocket';

export default function App() {
  const { alerts, isConnected } = useDisasterSocket();
  const [analysisResult, setAnalysisResult] = useState(null);

  // Derive latest active alert for the threat matrix
  const latestAlert = useMemo(() => {
    const activeAlerts = alerts.filter((a) => a.severity === 'red' || a.severity === 'orange');
    if (!activeAlerts.length) return null;
    const last = activeAlerts[activeAlerts.length - 1];
    return {
      type: last.classification || 'Detected Threat',
      confidence: last.confidence ? last.confidence * 100 : 98.4,
      lat: last.coordinates.lat,
      lng: last.coordinates.lng,
      severity: last.severity
    };
  }, [alerts]);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-background text-on-background">
      <Header wsConnected={isConnected} />

      <div className="flex flex-1 pt-16 h-full min-h-0">
        <LeftSidebar
          analysisResult={analysisResult}
          setAnalysisResult={setAnalysisResult}
        />

        <main className="flex-1 relative flex flex-col bg-surface-container-lowest overflow-hidden min-w-0">
          <WarRoomMap alerts={alerts} />
          <BottomBar />
        </main>

        <RightSidebar latestRedAlert={latestAlert} />
      </div>

      {/* Bottom glow line */}
      <div className="hidden md:flex fixed bottom-0 left-80 right-80 h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent z-200" />
    </div>
  );
}
