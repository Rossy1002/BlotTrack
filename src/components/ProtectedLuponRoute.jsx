import { Navigate, useLocation } from 'react-router-dom';
import { useBlotTrack } from '../context/BlotTrackContext';

function ProtectedLuponRoute({ children }) {
  const { currentUser } = useBlotTrack();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/lupon-login" state={{ from: location }} replace />;
  }

  return children;
}

export default ProtectedLuponRoute;