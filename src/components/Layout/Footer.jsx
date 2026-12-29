import React from 'react';
import { Link } from 'react-router-dom';
import { useSiteConfig } from '../../config/siteConfig';
import { shownSections } from '../../config/siteConfigSchema';
import styles from './Footer.module.css';

const READ_LINKS = {
  blog: 'Blog',
  findings: 'Findings',
  garden: 'Digital Garden',
  til: 'Today I Learned',
  reviews: 'Reviews',
};

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { site, siteInfo, ...config } = useSiteConfig();
  const copyright = (siteInfo?.copyright || '').replaceAll('{year}', String(currentYear));
  const { github, linkedin, email } = site.social;
  
  return (
    <footer className={styles.footer}>
      <div className={styles.footerContainer}>
        <div className={styles.footerMain}>
          <div className={styles.footerBrand}>
            <Link to="/" className={styles.footerLogo}>{site.title}</Link>
            {site.tagline && <p className={styles.footerTagline}>{site.tagline}</p>}
          </div>
          
          <div className={styles.footerGrid}>
            <div className={styles.footerSection}>
              <h4 className={styles.sectionTitle}>Write</h4>
              <ul className={styles.footerList}>
                <li><a href="#" className={styles.footerLink}>Start writing</a></li>
                <li><a href="#" className={styles.footerLink}>Writing tips</a></li>
                <li><a href="#" className={styles.footerLink}>Publishing guide</a></li>
              </ul>
            </div>
            
            <div className={styles.footerSection}>
              <h4 className={styles.sectionTitle}>Read</h4>
              <ul className={styles.footerList}>
                {shownSections({ site, ...config }).map((id) => (
                  <li key={id}><Link to={'/' + id} className={styles.footerLink}>{READ_LINKS[id]}</Link></li>
                ))}
              </ul>
            </div>
            
            <div className={styles.footerSection}>
              <h4 className={styles.sectionTitle}>Connect</h4>
              <ul className={styles.footerList}>
                {github && <li><a href={github} target="_blank" rel="noopener noreferrer" className={styles.footerLink}>GitHub</a></li>}
                {linkedin && <li><a href={linkedin} target="_blank" rel="noopener noreferrer" className={styles.footerLink}>LinkedIn</a></li>}
                {email && <li><a href={'mailto:' + email} className={styles.footerLink}>Email</a></li>}
              </ul>
            </div>
            
            <div className={styles.footerSection}>
              <h4 className={styles.sectionTitle}>About</h4>
              <ul className={styles.footerList}>
                <li><Link to="/about" className={styles.footerLink}>About Me</Link></li>
                <li><a href="#" className={styles.footerLink}>Contact</a></li>
                <li><a href="#" className={styles.footerLink}>Privacy</a></li>
              </ul>
            </div>
          </div>
        </div>
        
        <div className={styles.footerBottom}>
          <div className={styles.copyright}>
            {copyright ? <span>{copyright}</span> : (
              <>
                <span>&copy; {currentYear} {site.title}</span>
                <span className={styles.separator}>·</span>
                <span>All rights reserved</span>
              </>
            )}
          </div>
          <div className={styles.footerMeta}>
            <a href="#" className={styles.metaLink}>Terms</a>
            <a href="#" className={styles.metaLink}>Privacy</a>
            <a href="#" className={styles.metaLink}>Help</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
