/**
 * Shell MCP Server Documentation
 * Interactive Features & Navigation
 */

// ===================================
// Navigation & Mobile Menu
// ===================================

const navToggle = document.querySelector('.nav-toggle');
const navMenu = document.querySelector('.nav-menu');
const navLinks = document.querySelectorAll('.nav-link');

// Toggle mobile menu
if (navToggle) {
  navToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');
    
    // Animate hamburger icon
    const spans = navToggle.querySelectorAll('span');
    spans[0].style.transform = navMenu.classList.contains('active') 
      ? 'rotate(45deg) translateY(8px)' 
      : 'none';
    spans[1].style.opacity = navMenu.classList.contains('active') ? '0' : '1';
    spans[2].style.transform = navMenu.classList.contains('active') 
      ? 'rotate(-45deg) translateY(-8px)' 
      : 'none';
  });
}

// Close mobile menu when clicking a link
navLinks.forEach(link => {
  link.addEventListener('click', () => {
    navMenu.classList.remove('active');
    
    // Reset hamburger icon
    if (navToggle) {
      const spans = navToggle.querySelectorAll('span');
      spans[0].style.transform = 'none';
      spans[1].style.opacity = '1';
      spans[2].style.transform = 'none';
    }
  });
});

// ===================================
// Smooth Scrolling
// ===================================

// Smooth scroll for all anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    
    // Don't prevent default for empty hash
    if (href === '#' || href === '#top') {
      e.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
      return;
    }
    
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      
      // Calculate offset for sticky navbar
      const navHeight = document.querySelector('.navbar').offsetHeight;
      const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - navHeight - 20;
      
      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
      });
    }
  });
});

// ===================================
// Tab System for Use Cases
// ===================================

const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');

tabButtons.forEach(button => {
  button.addEventListener('click', () => {
    const targetTab = button.dataset.tab;
    
    // Remove active class from all buttons and panes
    tabButtons.forEach(btn => btn.classList.remove('active'));
    tabPanes.forEach(pane => pane.classList.remove('active'));
    
    // Add active class to clicked button and corresponding pane
    button.classList.add('active');
    document.getElementById(targetTab).classList.add('active');
  });
});

// ===================================
// Back to Top Button
// ===================================

const backToTopBtn = document.querySelector('.back-to-top');

// Show/hide back to top button on scroll
window.addEventListener('scroll', () => {
  if (window.pageYOffset > 300) {
    backToTopBtn.classList.add('show');
  } else {
    backToTopBtn.classList.remove('show');
  }
  
  // Add shadow to navbar on scroll
  const navbar = document.querySelector('.navbar');
  if (window.pageYOffset > 50) {
    navbar.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)';
  } else {
    navbar.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)';
  }
});

// Scroll to top when clicking back to top button
if (backToTopBtn) {
  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });
}

// ===================================
// Code Copy Functionality
// ===================================

// Add copy buttons to all code blocks
document.querySelectorAll('pre').forEach((block, index) => {
  // Skip if already has a copy button
  if (block.querySelector('.copy-btn')) return;
  
  // Create copy button
  const copyBtn = document.createElement('button');
  copyBtn.className = 'copy-btn';
  copyBtn.innerHTML = '<i class="fas fa-copy"></i>';
  copyBtn.setAttribute('aria-label', 'Copy code');
  copyBtn.setAttribute('title', 'Copy to clipboard');
  
  // Position the block relatively to hold absolute button
  block.style.position = 'relative';
  
  // Style the copy button
  copyBtn.style.position = 'absolute';
  copyBtn.style.top = '10px';
  copyBtn.style.right = '10px';
  copyBtn.style.padding = '0.5rem';
  copyBtn.style.background = 'rgba(255, 255, 255, 0.1)';
  copyBtn.style.border = '1px solid rgba(255, 255, 255, 0.2)';
  copyBtn.style.borderRadius = '6px';
  copyBtn.style.color = 'white';
  copyBtn.style.cursor = 'pointer';
  copyBtn.style.fontSize = '0.875rem';
  copyBtn.style.transition = 'all 0.3s ease';
  copyBtn.style.display = 'flex';
  copyBtn.style.alignItems = 'center';
  copyBtn.style.justifyContent = 'center';
  copyBtn.style.width = '2rem';
  copyBtn.style.height = '2rem';
  
  // Add hover effect
  copyBtn.addEventListener('mouseenter', () => {
    copyBtn.style.background = 'rgba(255, 255, 255, 0.2)';
  });
  
  copyBtn.addEventListener('mouseleave', () => {
    copyBtn.style.background = 'rgba(255, 255, 255, 0.1)';
  });
  
  // Copy functionality
  copyBtn.addEventListener('click', async () => {
    const code = block.textContent;
    
    try {
      await navigator.clipboard.writeText(code);
      
      // Visual feedback
      copyBtn.innerHTML = '<i class="fas fa-check"></i>';
      copyBtn.style.background = 'rgba(16, 185, 129, 0.8)';
      
      setTimeout(() => {
        copyBtn.innerHTML = '<i class="fas fa-copy"></i>';
        copyBtn.style.background = 'rgba(255, 255, 255, 0.1)';
      }, 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
      
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = code;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.select();
      
      try {
        document.execCommand('copy');
        copyBtn.innerHTML = '<i class="fas fa-check"></i>';
        copyBtn.style.background = 'rgba(16, 185, 129, 0.8)';
        
        setTimeout(() => {
          copyBtn.innerHTML = '<i class="fas fa-copy"></i>';
          copyBtn.style.background = 'rgba(255, 255, 255, 0.1)';
        }, 2000);
      } catch (fallbackErr) {
        console.error('Fallback copy failed:', fallbackErr);
      }
      
      document.body.removeChild(textArea);
    }
  });
  
  block.appendChild(copyBtn);
});

// ===================================
// Intersection Observer for Animations
// ===================================

// Fade in elements as they come into view
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, observerOptions);

// Apply fade-in animation to cards and sections
const animateElements = document.querySelectorAll('.info-card, .conversation-card, .tool-card, .feature-card, .tip-card');

animateElements.forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(20px)';
  el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  observer.observe(el);
});

// ===================================
// Initialize Default Tab
// ===================================

// Set first tab as active by default
if (tabButtons.length > 0 && tabPanes.length > 0) {
  tabButtons[0].classList.add('active');
  tabPanes[0].classList.add('active');
}

// ===================================
// Warning Banner Highlight
// ===================================

// Highlight warning sections when opened via anchor
window.addEventListener('load', () => {
  const hash = window.location.hash;
  if (hash === '#disclaimer') {
    const disclaimer = document.querySelector('.disclaimer-section');
    if (disclaimer) {
      disclaimer.style.animation = 'pulse 2s ease-in-out';
    }
  }
});

// Add pulse animation
const style = document.createElement('style');
style.textContent = `
  @keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.02); }
  }
`;
document.head.appendChild(style);

// ===================================
// Search functionality (optional enhancement)
// ===================================

// This can be expanded to add search functionality
// Currently placeholder for future enhancement
const searchInput = document.querySelector('.search-input');
if (searchInput) {
  searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    // Future: implement search across documentation
    console.log('Search:', searchTerm);
  });
}

// ===================================
// External Link Security
// ===================================

// Add rel="noopener noreferrer" to all external links
document.querySelectorAll('a[href^="http"]').forEach(link => {
  if (!link.href.includes(window.location.hostname)) {
    link.setAttribute('rel', 'noopener noreferrer');
    link.setAttribute('target', '_blank');
  }
});

// ===================================
// Console Warning
// ===================================

// Warn users about console usage (security best practice)
console.log('%c⚠️ SECURITY WARNING', 'color: red; font-size: 20px; font-weight: bold;');
console.log('%cUnless you know what you\'re doing, pasting code here could be dangerous!', 'color: orange; font-size: 14px;');
console.log('%cShell MCP Documentation - https://github.com/luciVuc/shell-mcp', 'color: blue; font-size: 12px;');

// ===================================
// Performance Monitoring (Development)
// ===================================

if (window.performance && window.performance.timing) {
  window.addEventListener('load', () => {
    setTimeout(() => {
      const perfData = window.performance.timing;
      const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart;
      console.log(`%cPage Load Time: ${pageLoadTime}ms`, 'color: green; font-weight: bold;');
    }, 0);
  });
}

// ===================================
// Accessibility Enhancements
// ===================================

// Skip to main content link (for keyboard navigation)
const skipLink = document.createElement('a');
skipLink.href = '#quick-info';
skipLink.className = 'skip-link';
skipLink.textContent = 'Skip to main content';
skipLink.style.position = 'absolute';
skipLink.style.top = '-40px';
skipLink.style.left = '0';
skipLink.style.background = 'var(--primary-color)';
skipLink.style.color = 'white';
skipLink.style.padding = '8px';
skipLink.style.textDecoration = 'none';
skipLink.style.zIndex = '10000';

skipLink.addEventListener('focus', () => {
  skipLink.style.top = '0';
});

skipLink.addEventListener('blur', () => {
  skipLink.style.top = '-40px';
});

document.body.insertBefore(skipLink, document.body.firstChild);

// ===================================
// Dark Mode Toggle (Future Enhancement)
// ===================================

// Placeholder for potential dark mode feature
const darkModeToggle = document.querySelector('.dark-mode-toggle');
if (darkModeToggle) {
  darkModeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
  });
  
  // Check for saved preference
  if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
  }
}

// ===================================
// Ready State Log
// ===================================

console.log('%c✅ Shell MCP Server Documentation Ready', 'color: green; font-size: 14px; font-weight: bold;');
console.log('%cInteractive features loaded successfully!', 'color: blue; font-size: 12px;');
