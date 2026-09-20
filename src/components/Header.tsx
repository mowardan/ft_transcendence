import { Link } from "react-router-dom";

function Header() {
  return (
    <header>
      <div>
        <Link to="/dashboard">
          Secure File Sharing
        </Link>
      </div>

      <nav aria-label="User navigation">
        <ul>
          <li>
            <Link to="/profile">Profile</Link>
          </li>

          <li>
            <Link to="/settings">Settings</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}

export default Header;