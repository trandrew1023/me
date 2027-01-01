import React, { useState } from 'react';
import milestones from '../static/data/resumeTimeline.json';

const newestFirst = [...milestones].reverse();

export default function ResumeTimeline() {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="resume-section" aria-labelledby="timeline-heading">
      <div className="timeline-heading">
        <h3 id="timeline-heading">Timeline</h3>
        <button
          className="timeline-toggle"
          type="button"
          aria-controls="timeline-milestones"
          aria-expanded={expanded}
          onClick={() => setExpanded((previous) => !previous)}
        >
          {expanded ? 'Collapse timeline' : 'Expand timeline'}
        </button>
      </div>
      <div
        className="timeline"
        id="timeline-milestones"
        data-expanded={expanded}
        role="region"
        aria-label="Timeline milestones"
        tabIndex={expanded ? -1 : 0}
      >
        <ol>
          {newestFirst.map(({ date, content }) => (
            <li key={date}>
              <div className="timeline-milestone">
                <p className="entry-date">{date}</p>
                <p>{content}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
