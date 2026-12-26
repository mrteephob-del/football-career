import { GameProvider, useGame } from './context/GameContext';
import LoginScreen from './components/LoginScreen';
import SaveSlotScreen from './components/SaveSlotScreen';
import YouthCreation from './components/YouthCreation';
import ClubTrials from './components/ClubTrials';
import LayoutShell from './components/LayoutShell';
import WeeklyDashboard from './components/WeeklyDashboard';
import MatchSimulator from './components/MatchSimulator';
import LeagueHub from './components/LeagueHub';
import CareerMarketHub from './components/CareerMarketHub';
import PlayerProfile from './components/PlayerProfile';
import EndOfSeason from './components/EndOfSeason';
import LifestyleHub from './components/LifestyleHub';
import NationalTeamHub from './components/NationalTeamHub';
import WorldCupTournament from './components/WorldCupTournament';
import ServerLeaderboardHub from './components/ServerLeaderboardHub';
import AuthModal from './components/AuthModal';
import PitchPathLogo from './components/ui/PitchPathLogo';

function CareerRouter() {
  const { state, activeTab, authLoading, appScreen } = useGame();

  if (authLoading) {
    return (
      <div className="min-h-screen w-full bg-slate-950 text-white flex flex-col items-center justify-center gap-4">
        <PitchPathLogo size={52} subtitle="LOADING..." darkSurface />
        <div className="w-7 h-7 rounded-full border-2 border-emerald-400/30 border-t-emerald-400 animate-spin" />
      </div>
    );
  }

  if (appScreen === 'LOGIN') {
    return (
      <div key="LOGIN" className="animate-phase-enter">
        <LoginScreen />
      </div>
    );
  }

  if (appScreen === 'SAVE_SELECT') {
    return (
      <div key="SAVE_SELECT" className="animate-phase-enter">
        <SaveSlotScreen />
      </div>
    );
  }

  let content = null;
  switch (state.phase) {
    case 'CREATION':
      content = <YouthCreation />;
      break;
    case 'TRIALS':
      content = <ClubTrials />;
      break;
    case 'MATCH':
      content = <MatchSimulator />;
      break;
    case 'END_OF_SEASON':
      content = <EndOfSeason />;
      break;
    case 'WORLD_CUP':
      content = <WorldCupTournament />;
      break;
    case 'DASHBOARD':
    default:
      content = (
        <LayoutShell>
          {activeTab === 'HOME' && <WeeklyDashboard mode="HOME" />}
          {activeTab === 'TRAINING' && <WeeklyDashboard mode="TRAINING" />}
          {activeTab === 'LEAGUE' && <LeagueHub />}
          {activeTab === 'NATIONAL' && <NationalTeamHub />}
          {activeTab === 'LIFESTYLE' && <LifestyleHub />}
          {activeTab === 'MARKET' && <CareerMarketHub />}
          {activeTab === 'SERVER' && <ServerLeaderboardHub />}
          {activeTab === 'PROFILE' && <PlayerProfile />}
        </LayoutShell>
      );
      break;
  }

  return (
    <div key={state.phase} className="animate-phase-enter">
      {content}
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <CareerRouter />
    </GameProvider>
  );
}
