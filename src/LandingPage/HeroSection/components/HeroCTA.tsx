import { Link } from 'react-router-dom';
import { AmazingButton } from "../AmazingButton";
import { CornerFrameAnimatedButton } from "../CornerFrameButton";

export function HeroCTA() {
  return (
    <div className="flex flex-row items-center gap-6 sm:gap-8">
      <Link to="/login" className="shrink-0">
        <AmazingButton />
      </Link>
      <a href="#how-it-works" className="shrink-0">
        <CornerFrameAnimatedButton buttonText="See How It Works" />
      </a>
    </div>
  );
}
