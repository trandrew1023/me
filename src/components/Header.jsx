import PropTypes from 'prop-types';
import React from 'react';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';

export default function Header({ darkMode, toggleDarkMode }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#top">
          <span className="brand-mark" aria-hidden="true">
            at
            <span>.</span>
          </span>
          <span>Andrew Tran</span>
        </a>
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#photography">Photography</a>
          <a href="#resume">Résumé</a>
          <a href="#projects">Projects</a>
        </nav>
        <button
          className="theme-button"
          type="button"
          onClick={toggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {darkMode ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
        </button>
      </div>
    </header>
  );
}

Header.propTypes = {
  darkMode: PropTypes.bool.isRequired,
  toggleDarkMode: PropTypes.func.isRequired,
};
