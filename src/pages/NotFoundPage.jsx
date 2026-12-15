import { useNavigate } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Card } from '../components/ui';
import { CharacterDisplay } from '../components/companion/CharacterDisplay';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[60dvh] flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-6 sm:p-8 text-center space-y-4">
        <CharacterDisplay
          character="spot"
          expression="404"
          size={136}
          variant="main"
          priority
          framed={false}
          className="mx-auto"
        />
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
            404 • Route Not Found
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold">Pip Couldn’t Find That Coordinate</h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--kp-text-muted)' }}>
            This route does not exist in KeyPilot. Return to the Dashboard to pick up where you left off.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-accent)',
            color: 'var(--kp-accent-contrast)',
          }}
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </button>
      </Card>
    </div>
  );
}

export default NotFoundPage;
