import { useCallback, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { clearToken, getToken } from "./api";
import Layout from "./components/Layout";
import Sky from "./components/Sky";
import CountdownPage from "./pages/CountdownPage";
import IntroPage from "./pages/IntroPage";
import AlbumPage from "./pages/AlbumPage";
import AlbumsPage from "./pages/AlbumsPage";
import AskPage from "./pages/AskPage";
import BookReaderPage from "./pages/BookReaderPage";
import BooksPage from "./pages/BooksPage";
import CourtPage from "./pages/CourtPage";
import DictionaryPage from "./pages/DictionaryPage";
import LoginPage from "./pages/LoginPage";
import MemoriesPage from "./pages/MemoriesPage";
import PeoplePage from "./pages/PeoplePage";
import PersonProfilePage from "./pages/PersonProfilePage";
import PhotosPage from "./pages/PhotosPage";
import SecretNotesPage from "./pages/SecretNotesPage";
import StatsPage from "./pages/StatsPage";
import "./pages/intro/introAudio";

const NAME_KEY = "username";
const COUNTDOWN_KEY = "countdown_done_v2";
const INTRO_KEY_PREFIX = "intro_done_v2_";

function readName() {
  try {
    return localStorage.getItem(NAME_KEY) || "";
  } catch {
    return "";
  }
}

function saveName(name) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
  }
}

function hasQueryFlag(name) {
  try {
    return new URLSearchParams(window.location.search).has(name);
  } catch {
    return false;
  }
}

function shouldShowCountdown() {
  try {
    if (hasQueryFlag("countdown")) return true;
    return localStorage.getItem(COUNTDOWN_KEY) !== "1";
  } catch {
    return false;
  }
}

function markCountdownDone() {
  try {
    localStorage.setItem(COUNTDOWN_KEY, "1");
  } catch {
  }
}

function hasSeenIntro(name) {
  try {
    return localStorage.getItem(INTRO_KEY_PREFIX + name) === "1";
  } catch {
    return false;
  }
}

function markIntroDone(name) {
  try {
    localStorage.setItem(INTRO_KEY_PREFIX + name, "1");
  } catch {
  }
}

function setMediaCookie(token) {
  try {
    document.cookie = token
      ? `media_token=${token}; path=/; SameSite=Lax; max-age=31536000`
      : "media_token=; path=/; max-age=0";
  } catch {
  }
}

setMediaCookie(getToken());

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(getToken()));
  const [showIntro, setShowIntro] = useState(
    () => Boolean(getToken()) && hasQueryFlag("intro"),
  );
  const [username, setUsername] = useState(readName);
  const [showCountdown, setShowCountdown] = useState(shouldShowCountdown);

  const finishIntro = useCallback(() => {
    markIntroDone(username);
    setShowIntro(false);
  }, [username]);

  const finishCountdown = useCallback(() => {
    markCountdownDone();
    setShowCountdown(false);
  }, []);

  function handleLoggedIn(data) {
    const name = data?.user?.username || "";
    saveName(name);
    setUsername(name);
    setMediaCookie(data?.token || getToken());
    setLoggedIn(true);
    setShowIntro(!hasSeenIntro(name) || hasQueryFlag("intro"));
  }

  function handleLogout() {
    clearToken();
    setMediaCookie(null);
    setLoggedIn(false);
    setShowIntro(false);
  }

  let content;

  if (showCountdown) {
    content = <CountdownPage onDone={finishCountdown} />;
  } else if (!loggedIn) {
    content = <LoginPage onLoggedIn={handleLoggedIn} />;
  } else if (showIntro) {
    content = <IntroPage username={username} onDone={finishIntro} />;
  } else {
    content = (
      <Routes>
        <Route element={<Layout onLogout={handleLogout} />}>
          <Route path="/" element={<Navigate to="/people" replace />} />
          <Route path="/people" element={<PeoplePage />} />
          <Route path="/people/:id" element={<PersonProfilePage />} />
          <Route path="/albums" element={<AlbumsPage />} />
          <Route path="/albums/:id" element={<AlbumPage />} />
          <Route path="/photos" element={<PhotosPage />} />
          <Route path="/memories" element={<MemoriesPage />} />
          <Route path="/dictionary" element={<DictionaryPage />} />
          <Route path="/court" element={<CourtPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/book" element={<BooksPage />} />
          <Route path="/book/:id" element={<BookReaderPage />} />
          <Route path="/secret-notes" element={<SecretNotesPage />} />
          <Route path="/ask" element={<AskPage />} />
          <Route path="*" element={<Navigate to="/people" replace />} />
        </Route>
      </Routes>
    );
  }

  return (
    <>
      <Sky />
      {content}
    </>
  );
}