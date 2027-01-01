import React from 'react';
import resumeAwards from '../static/data/resumeAwards.json';
import resumeEducation from '../static/data/resumeEducation.json';
import resumeExperience from '../static/data/resumeExperience.json';
import resumeSkills from '../static/data/resumeSkills.json';
import resumePdf from '../static/documents/resume.pdf';
import ResumeTimeline from './ResumeTimeline';

const experience = [...resumeExperience].reverse();

export default function Resume() {
  return (
    <section className="portfolio-section" id="resume" aria-labelledby="resume-heading">
      <div className="section-header">
        <h2 id="resume-heading">Résumé</h2>
        <a className="button button-primary" href={resumePdf} target="_blank" rel="noreferrer">
          View PDF
          <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="resume-layout">
        <div>
          <section className="resume-section">
            <h3>Experience</h3>
            {experience.map(({ name, position, location, date, list }) => (
              <article className="resume-entry" key={position}>
                <h4>{position}</h4>
                <p>{location ? `${name} · ${location}` : name}</p>
                <p className="entry-date">{date}</p>
                <ul>{list.map((item) => <li key={item}>{item.replace(/\\'/g, "'")}</li>)}</ul>
              </article>
            ))}
          </section>
        </div>
        <div>
          <section className="resume-section">
            <h3>Education</h3>
            {resumeEducation.map(({ name, position, location, date }) => (
              <article className="resume-entry" key={name}>
                <h4>{name}</h4>
                <p>{position}</p>
                <p>{location}</p>
                <p className="entry-date">{date}</p>
              </article>
            ))}
          </section>
          <section className="resume-section">
            <h3>Skills</h3>
            {resumeSkills.map(({ title, list }) => (
              <div className="resume-entry" key={title}>
                <h4>{title.replace(/:$/, '')}</h4>
                <ul className="tags">
                  {Object.values(list).map((skill) => <li key={skill}>{skill}</li>)}
                </ul>
              </div>
            ))}
          </section>
          <section className="resume-section">
            <h3>Honors &amp; awards</h3>
            {resumeAwards.map(({ name, position, date }) => (
              <article className="resume-entry" key={name}>
                <h4>{name}</h4>
                <p>{position}</p>
                <p className="entry-date">{date}</p>
              </article>
            ))}
          </section>
        </div>
      </div>
      <ResumeTimeline />
    </section>
  );
}
