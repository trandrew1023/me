import PropTypes from 'prop-types';
import React from 'react';
import projectImages from '../static/data/projectImages';
import projectPageDetails from '../static/data/projectPageDescriptions.json';

export default function ProjectCard({ projectDetails }) {
  const { name, description, url, site, key } = projectDetails;
  const { cover, detail, kind } = projectImages[name];
  const { alt, descriptionBody, techStack, site: projectSite } = projectPageDetails[name];
  const website = projectSite || site;
  const notes = descriptionBody.filter((part) => part.description !== description);

  return (
    <article className="project-card" id={`project-${key}`}>
      <div className={`project-cover tone-${key % 3}${kind ? ` cover-${kind}` : ''}`}>
        <img src={cover} alt="" loading="lazy" />
      </div>
      <div className="project-card-content">
        <div className="project-card-title"><h3>{name}</h3></div>
        <p>{description}</p>
        <ul className="tags" aria-label="Technologies">
          {techStack.map((tech) => <li key={tech}>{tech}</li>)}
        </ul>
      </div>
      {(notes.length > 0 || detail !== cover) && (
        <details className="project-description">
          <summary aria-label={`Details for ${name}`}>Project details</summary>
          <div className="project-description-content">
            {detail !== cover && <img src={detail} alt={alt} loading="lazy" />}
            {notes.map(({ key: noteKey, description: note }) => (
              <p key={noteKey}>{note.replace(/&nbsp;/g, ' ')}</p>
            ))}
          </div>
        </details>
      )}
      <div className="project-card-links">
        <a href={url} aria-label={`Source code for ${name}`}>Source code</a>
        {website && <a href={website} aria-label={`Website for ${name}`}>Website</a>}
      </div>
    </article>
  );
}

ProjectCard.propTypes = {
  projectDetails: PropTypes.shape({
    description: PropTypes.string.isRequired,
    key: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    site: PropTypes.string,
    url: PropTypes.string.isRequired,
  }).isRequired,
};
