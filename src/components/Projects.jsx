import React from 'react';
import projects from '../static/data/projects.json';
import ProjectCard from './ProjectCard';

const featured = ['281++', 'EDI Translator', 'aCOUPlefarms'];

export default function Projects() {
  return (
    <section className="portfolio-section" id="projects" aria-labelledby="projects-heading">
      <div className="section-header">
        <h2 id="projects-heading">Projects</h2>
      </div>
      <div className="project-grid">
        {featured.map((name) => projects.find((project) => project.name === name))
          .concat(projects.filter((project) => !featured.includes(project.name)))
          .map((project) => <ProjectCard key={project.name} projectDetails={project} />)}
      </div>
    </section>
  );
}
