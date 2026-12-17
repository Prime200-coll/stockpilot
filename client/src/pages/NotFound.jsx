import { Link } from 'react-router-dom';
import { Empty } from '../ui';

export default function NotFound() {
  return (
    <div className="section">
      <Empty emoji="🧭" title="Page not found" text="The page you're looking for doesn't exist or has moved." action={<Link to="/" className="btn btn-primary">Back to home</Link>} />
    </div>
  );
}
