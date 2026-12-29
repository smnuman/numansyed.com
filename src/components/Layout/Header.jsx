import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { blogPosts } from '../../data/blogPosts';
import { useEditorSignedIn } from '../EditorAuth/EditLink';
import { WRITE_MENU_SECTIONS, WRITE_SECTION_EVENT, readWriteSection, rememberWriteSection } from '../../pages/EditorPage/editorSections';
import OwnerSignIn from './OwnerSignIn';
import styles from './Header.module.css';

const ComposeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4Z" />
  </svg>
);


const WriteMenu = ({ wrapperClass, buttonClass, routeKey, onNavigate }) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const dismissed = useRef(false);
  const menuId = React.useId();
  const navigate = useNavigate();
  const [current, setCurrent] = useState(() => readWriteSection());

  useEffect(() => {
    const sync = () => setCurrent(readWriteSection());
    sync();
    window.addEventListener(WRITE_SECTION_EVENT, sync);
    return () => window.removeEventListener(WRITE_SECTION_EVENT, sync);
  }, [routeKey]);

  useEffect(() => {
    setOpen(false);
  }, [routeKey]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        dismissed.current = true;
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    const onMove = (e) => {
      if (dismissed.current && wrapperRef.current && !wrapperRef.current.contains(e.target)) dismissed.current = false;
    };
    document.addEventListener('pointermove', onMove);
    return () => document.removeEventListener('pointermove', onMove);
  }, []);

  const items = () => [...(menuRef.current?.querySelectorAll('[role="menuitem"]') || [])];

  const focusItem = (index) => {
    requestAnimationFrame(() => {
      const list = items();
      if (list.length) list[(index + list.length) % list.length].focus();
    });
  };

  const onButtonKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      focusItem(e.key === 'ArrowDown' ? 0 : -1);
    }
  };

  const onMenuKeyDown = (e) => {
    const list = items();
    const index = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusItem(index + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusItem(index - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusItem(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusItem(-1);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const onButtonClick = (e) => {
    const touch = e.detail > 0 && window.matchMedia('(pointer: coarse)').matches;
    if (touch) {
      if (open) {
        dismissed.current = true;
        setOpen(false);
      } else {
        dismissed.current = false;
        setOpen(true);
      }
      return;
    }
    setOpen(false);
    onNavigate?.();
    navigate('/write?section=' + readWriteSection());
  };


  const onPointerEnter = (e) => {
    if (e.pointerType === 'mouse' && !dismissed.current) setOpen(true);
  };

  const onPointerLeave = (e) => {
    if (e.pointerType !== 'mouse') return;
    dismissed.current = false;
    if (wrapperRef.current && wrapperRef.current.contains(document.activeElement) && document.activeElement !== buttonRef.current) return;
    setOpen(false);
  };

  const onBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  };

  return (
    <div
      className={wrapperClass ? styles.writeMenu + ' ' + wrapperClass : styles.writeMenu}
      ref={wrapperRef}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onBlur={onBlur}
    >
      <button
        type="button"
        ref={buttonRef}
        className={buttonClass}
        title="Write"
        aria-label="Write"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={onButtonClick}
        onKeyDown={onButtonKeyDown}
      >
        <ComposeIcon />
      </button>
      {open && (
        <div className={styles.writeDropdown}>
          <div className={styles.writeMenuList} role="menu" id={menuId} aria-label="Write in section" ref={menuRef} onKeyDown={onMenuKeyDown}>
            {WRITE_MENU_SECTIONS.map((section) => (
              <Link
                key={section.id}
                to={section.to}
                role="menuitem"
                className={styles.writeMenuItem}
                onClick={() => {
                  rememberWriteSection(section.id);
                  setCurrent(section.id);
                  setOpen(false);
                  onNavigate?.();
                }}
                aria-current={section.id === current ? 'true' : undefined}
              >
                <span>{section.label}</span>
                <span className={styles.writeMenuCheck} aria-hidden="true">{section.id === current ? '\u2713' : ''}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const Header = ({ toggleTheme, currentTheme }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const searchInputRef = useRef(null);
  const searchContainerRef = useRef(null);
  const location = useLocation();
  const signedIn = useEditorSignedIn();

  const toggleMenu = () => setMenuOpen(!menuOpen);
  const closeMenu = () => setMenuOpen(false);

  const isActive = (path) => location.pathname === path;

  const fuzzyMatch = (text, query) => {
    const textLower = text.toLowerCase();
    const queryLower = query.toLowerCase();
    
    if (textLower.includes(queryLower)) {
      return { match: true, score: queryLower.length / textLower.length };
    }
    
    let queryIndex = 0;
    let score = 0;
    let prevMatchIndex = -1;
    
    for (let i = 0; i < textLower.length && queryIndex < queryLower.length; i++) {
      if (textLower[i] === queryLower[queryIndex]) {
        score += 1;
        if (prevMatchIndex === i - 1 || prevMatchIndex === -1) {
          score += 0.5;
        }
        prevMatchIndex = i;
        queryIndex++;
      }
    }
    
    if (queryIndex === queryLower.length) {
      return { match: true, score: score / textLower.length };
    }
    
    return { match: false, score: 0 };
  };

  const searchPosts = (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    const results = blogPosts
      .map(post => {
        const titleMatch = fuzzyMatch(post.title, query);
        const excerptMatch = fuzzyMatch(post.excerpt, query);
        const contentMatch = post.content ? fuzzyMatch(post.content, query) : { score: 0 };
        const tagMatch = post.tags.some(tag => fuzzyMatch(tag, query).match);
        
        const maxScore = Math.max(titleMatch.score, excerptMatch.score, contentMatch.score);
        
        return {
          ...post,
          matchScore: maxScore + (tagMatch ? 0.3 : 0),
        };
      })
      .filter(post => post.matchScore > 0)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5);

    setSearchResults(results);
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    searchPosts(query);
  };

  const toggleSearch = () => {
    if (searchExpanded) {
      if (searchQuery) {
        setSearchQuery('');
        setSearchResults([]);
      } else {
        setSearchExpanded(false);
      }
    } else {
      setSearchExpanded(true);
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  };

  const handleSearchBlur = () => {
    if (!searchQuery) {
      setSearchExpanded(false);
    }
  };

  const closeSearch = () => {
    setSearchExpanded(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  useEffect(() => {
    closeSearch();
  }, [location.pathname]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        if (searchQuery) {
          setSearchQuery('');
          setSearchResults([]);
        } else {
          setSearchExpanded(false);
        }
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target) && searchExpanded && !searchQuery) {
        setSearchExpanded(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [searchExpanded, searchQuery]);

  return (
    <header className={styles.header}>
      <div className={`${styles.headerContainer} container`}>
        <div className={styles.leftSection}>
          <Link to="/" className={styles.logo} onClick={closeMenu}>
            <span className={styles.numan}>Numan</span>
            <span className={styles.syed}>Syed</span>
          </Link>
          
          <nav className={`${styles.nav} ${menuOpen ? styles.open : ''}`}>
            <Link 
              to="/" 
              className={styles.navLink} 
              onClick={closeMenu}
              style={isActive('/') ? { color: 'var(--color-text-primary)' } : {}}
            >
              Home
            </Link>
            <Link 
              to="/blog" 
              title="Thoughts, tutorials, and lessons learned."
              className={styles.navLink} 
              onClick={closeMenu}
              style={isActive('/blog') || location.pathname.startsWith('/blog/') ? { color: 'var(--color-text-primary)' } : {}}
            >
              Blog
            </Link>
            <Link 
              to="/findings" 
              title="Newsletter digests, written as short notes worth keeping."
              className={styles.navLink} 
              onClick={closeMenu}
              style={isActive('/findings') || location.pathname.startsWith('/findings/') ? { color: 'var(--color-text-primary)' } : {}}
            >
              Findings
            </Link>
            <Link 
              to="/garden" 
              title="Ideas growing at their own pace — from seedlings to evergreen notes."
              className={styles.navLink} 
              onClick={closeMenu}
              style={isActive('/garden') || location.pathname.startsWith('/garden/') ? { color: 'var(--color-text-primary)' } : {}}
            >
              Garden
            </Link>
            <Link 
              to="/til" 
              title="Bite-sized things I pick up every day."
              className={styles.navLink} 
              onClick={closeMenu}
              style={isActive('/til') ? { color: 'var(--color-text-primary)' } : {}}
            >
              TIL
            </Link>
            <Link 
              to="/reviews" 
              title="My thoughts on books, software, hardware, and more."
              className={styles.navLink} 
              onClick={closeMenu}
              style={isActive('/reviews') ? { color: 'var(--color-text-primary)' } : {}}
            >
              Reviews
            </Link>
            <Link 
              to="/about" 
              title="Hi, I'm Numan Syed"
              className={styles.navLink} 
              onClick={closeMenu}
              style={isActive('/about') ? { color: 'var(--color-text-primary)' } : {}}
            >
              About
            </Link>
            <OwnerSignIn signedIn={signedIn} variant="menu" onNavigate={closeMenu} />
          </nav>
        </div>

        <div className={styles.rightSection}>
          <div className={styles.searchContainer} ref={searchContainerRef}>
            <div className={`${styles.searchExpandable} ${searchExpanded ? styles.expanded : ''}`}>
              <input
                ref={searchInputRef}
                type="text"
                className={styles.searchInputField}
                placeholder="Search stories..."
                value={searchQuery}
                onChange={handleSearchChange}
                onBlur={handleSearchBlur}
              />
              {searchResults.length > 0 && (
                <div className={styles.searchDropdown}>
                  {searchResults.map((post) => (
                    <Link
                      key={post.slug}
                      to={`/blog/${post.slug}`}
                      className={styles.searchResultItem}
                      onClick={closeSearch}
                    >
                      <div className={styles.searchResultTitle}>{post.title}</div>
                      <div className={styles.searchResultMeta}>
                        <span>{post.date}</span>
                        <span>·</span>
                        <span>{post.readTime}</span>
                      </div>
                      {post.tags && post.tags.length > 0 && (
                        <div className={styles.searchResultTags}>
                          {post.tags.map(tag => (
                            <Link
                              key={tag}
                              to={`/blog?topic=${encodeURIComponent(tag)}`}
                              className={styles.searchResultTag}
                              onClick={(e) => {
                                e.stopPropagation();
                                closeSearch();
                              }}
                            >
                              {tag}
                            </Link>
                          ))}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <button 
              className={styles.searchButton} 
              aria-label="Search"
              onClick={toggleSearch}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
            </button>
          </div>
          
          {signedIn && (
            <WriteMenu buttonClass={styles.writeButton} routeKey={location.pathname + location.search} onNavigate={closeMenu} />
          )}
          
          <button onClick={toggleTheme} className={styles.themeToggle} aria-label="Toggle theme">
            {currentTheme === 'light' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            )}
          </button>
          
          <OwnerSignIn signedIn={signedIn} />

          <Link to="/about" className={styles.avatar} title="About Numan" aria-label="About Numan">
            <span className={styles.avatarInitial}>N</span>
          </Link>
        </div>

        {signedIn && (
          <WriteMenu wrapperClass={styles.writeMenuMobile} buttonClass={styles.writeButtonMobile} routeKey={location.pathname + location.search} onNavigate={closeMenu} />
        )}

        <button 
          className={styles.menuToggle} 
          onClick={toggleMenu}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>
    </header>
  );
};

export default Header;
