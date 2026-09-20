import { Link } from "react-router-dom";

function Sidebar() {
  return (
    <nav aria-label="Main navigation">
      <ul>
        <li>
          <Link to="/dashboard">
            Dashboard
          </Link>
        </li>

        <li>
          <Link to="/files">
            My Files
          </Link>
        </li>

        <li>
          <Link to="/shared">
            Shared With Me
          </Link>
        </li>

        <li>
          <Link to="/profile">
            Profile
          </Link>
        </li>

        <li>
          <Link to="/settings">
            Settings
          </Link>
        </li>
      </ul>
    </nav>
  );
}

export default Sidebar;
