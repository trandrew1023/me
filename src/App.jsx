import React, { useEffect, useState } from 'react';
import Footer from './components/Footer';
import Header from './components/Header';
import Home from './components/Home';
import Photography from './components/Photography';
import Projects from './components/Projects';
import Resume from './components/Resume';
import projects from './static/data/projects.json';

const sectionAliases = new Map([
  ['#/', 'top'],
  ['#/projects', 'projects'],
  ['#/resume', 'resume'],
  ['#/portfolio', 'photography'],
  ['#creative', 'photography'],
  ['#/blog', 'top'],
]);

function getFragmentAlias(hash) {
  if (!hash.startsWith('#/project/')) return sectionAliases.get(hash);

  try {
    const name = decodeURIComponent(hash.slice('#/project/'.length).split('?')[0]);
    const project = projects.find((entry) => entry.name === name);
    return project ? `project-${project.key}` : 'projects';
  } catch {
    return 'projects';
  }
}

function followFragment() {
  const { hash } = window.location;
  const aliasId = getFragmentAlias(hash);
  const id = aliasId || hash.slice(1);
  const target = document.getElementById(id);

  if (!target) return;
  if (aliasId) window.history.replaceState(null, '', `#${id}`);

  const details = target.querySelector('details');
  if (id.startsWith('project-') && details) details.open = true;
  target.scrollIntoView();
}

function App() {
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('dark-mode-pref') === 'dark',
  );

  useEffect(() => {
    followFragment();
    window.addEventListener('hashchange', followFragment);
    return () => window.removeEventListener('hashchange', followFragment);
  }, []);

  const toggleDarkMode = () => {
    const next = !darkMode;
    localStorage.setItem('dark-mode-pref', next ? 'dark' : 'light');
    setDarkMode(next);
  };

  return (
    <div className="site" id="top" data-theme={darkMode ? 'dark' : 'light'}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
      <main className="container" id="main-content" tabIndex={-1}>
        <Home />
        <Photography />
        <Resume />
        <Projects />
      </main>
      <Footer />
    </div>
  );
}

export default App;
