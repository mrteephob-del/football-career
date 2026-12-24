import { GameProvider, useGame } from './context/GameContext';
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

function CareerRouter() {
  const { state, activeTab } = useGame();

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
