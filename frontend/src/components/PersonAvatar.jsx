import { mediaPath } from "../api";
import "./PersonAvatar.css";

const AVATAR_COLORS = [
  "#ff9a62,#7b4bb0",
  "#4a64c9,#273a7a",
  "#ff7ab0,#a04a9c",
  "#d9a066,#7a4a3a",
  "#7fb6e6,#445a9c",
  "#ff6a3a,#7a2a3a",
];

export default function PersonAvatar({ person, size }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };

  if (person.avatar) {
    return (
      <img
        className="person-avatar"
        style={style}
        src={mediaPath(person.avatar)}
        alt=""
      />
    );
  }

  const colors = AVATAR_COLORS[person.id % AVATAR_COLORS.length];
  return (
    <div
      className="person-avatar fallback"
      style={{ ...style, background: `linear-gradient(150deg, ${colors})` }}
    >
      {person.name.trim().charAt(0)}
    </div>
  );
}