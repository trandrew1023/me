import React from 'react';
import imageCamera from '../static/images/camera.png';

export default function Photography() {
  return (
    <section className="portfolio-section" id="photography" aria-labelledby="photography-heading">
      <div className="photo-panel">
        <div className="photo-content">
          <h2 id="photography-heading">Photography</h2>
          <p>I’m growing photography from a hobby into something I can do on the side.</p>
          <div className="actions">
            <a className="button photo-gallery-link" href="https://andrewtran32.pixieset.com/andrewsgallery/">
              View photo gallery
              <span aria-hidden="true">↗</span>
            </a>
            <a className="button photo-contact-link" href="mailto:andrewtran1023@live.com?subject=Photography%20inquiry">
              Get in touch
            </a>
          </div>
          <p className="photo-gear">My go-to setup is a Lumix S5IIX with the Lumix S 24–60mm f/2.8.</p>
        </div>
        <div className="photo-illustration" aria-hidden="true">
          <div className="photo-viewfinder">
            <img src={imageCamera} alt="" loading="lazy" />
          </div>
        </div>
      </div>
    </section>
  );
}
