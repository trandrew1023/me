import React from 'react';
import LogicCanvas from './LogicCanvas';

export default function Home() {
  return (
    <section className="hero" aria-labelledby="intro-heading">
      <div>
        <p className="eyebrow hero-role">
          <span aria-hidden="true" />
          Senior Software Application Engineer
        </p>
        <h1 id="intro-heading">
          <span className="hero-first-name">Andrew</span>
          {' '}
          Tran
          <span>.</span>
        </h1>
        <p className="hero-description">
          I build backend software for surgery and clinical inventory at Oracle Health.
        </p>
        <div className="actions">
          <a className="button button-primary" href="#projects">
            Explore projects
            <span aria-hidden="true">↓</span>
          </a>
          <a className="button button-secondary" href="#resume">View résumé</a>
        </div>
      </div>
      <LogicCanvas />
    </section>
  );
}
